import {pseudo} from './words.mjs'
import {checks} from './checks.mjs'
import {calendar,checkYear} from './year.mjs'
import {checkYearFit} from './year-fit.mjs'
import {checkReturn} from './return.mjs'
import {readability} from './readability.mjs'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFile} from 'node:fs/promises'
import {chromium,firefox,webkit} from 'playwright'

const manifest = JSON.parse(await readFile('app.webmanifest','utf8'))
assert.deepEqual(manifest.icons.map(i=>i.sizes),['192x192','512x512'])
for (const size of [180,192,512]) {
  const icon = await readFile('icon-'+size+'.png')
  assert.equal(icon.readUInt32BE(16),size)
  assert.equal(icon.readUInt32BE(20),size)
}
const url = 'http://127.0.0.1:4405/'
const fixture = JSON.parse(await readFile('test/map.json','utf8'))
const server = spawn(process.execPath,['tools/serve.mjs'])
try {
  await once(server.stdout,'data')
  for (const engine of [chromium,firefox,webkit]) {
    const browser = await engine.launch()
    try {
      const context = await browser.newContext({viewport:{width:390,height:844}})
      await context.addInitScript(data => {
        const realFetch = window.fetch.bind(window)
        window.mapCalls = 0
        window.fetch = async (resource,options) => {
          const address = new URL(resource.url ?? resource, location.href)
          if (address.origin === location.origin) return realFetch(resource,options)
          if (address.hostname !== 'tiles.openfreemap.org') throw Error('Unexpected external request')
          window.mapCalls++
          if (address.pathname === '/planet') return Response.json(data.metadata)
          return new Response(Uint8Array.from(atob(data.tile),c => c.charCodeAt(0)))
        }
        Object.defineProperty(navigator,'geolocation',{value:{
          getCurrentPosition(_ok,fail) { fail({code:1}) },
          watchPosition(ok) { window.reading=ok; return 1 },
          clearWatch() { window.reading=null }
        }})
      },fixture)
      const page = await context.newPage()
      const errors = []
      page.on('pageerror',e => errors.push(String(e)))
      page.on('dialog',d => d.accept())
      page.setDefaultTimeout(15000)
      await page.goto(url)
      const click = s => page.locator(s).click()
      const content = s => page.locator(s).textContent()
      const boot = () => page.waitForFunction(() => document.querySelector('#cards li') && !document.body.inert)
      await boot()
      assert.deepEqual(await page.evaluate(async()=>{
        const picture=new Image()
        picture.src=new URL(document.querySelector('[property="og:image"]').content).pathname
        await picture.decode()
        return [picture.naturalWidth,picture.naturalHeight,document.querySelector('link[rel=canonical]').href]
      }),[1200,630,'https://lifemile.deadlymind.com/'])
      assert.equal(await content('#pace'),'50 m per year')
      assert.equal(await page.evaluate(() => window.mapCalls),0)
      for (const width of [1440,360,390]) {
        await page.setViewportSize({width,height:844})
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      }
      await page.focus('#slider')
      await page.keyboard.press('End')
      assert.equal(await content('#distance'),'2,000 m')
      await click('#prev')
      assert.equal(await content('#distance'),'1,600 m')
      await click('#add')
      await page.fill('#date',String((await page.evaluate(()=>new Date().getFullYear()))-2))
      await page.fill('#words','Coffee by the sea')
      await page.setInputFiles('#photo',{name:'wrong.txt',mimeType:'text/plain',buffer:Buffer.from('bad')})
      await page.waitForFunction(()=>document.querySelector('#photoError').textContent.includes('JPG'))
      const png = await page.locator('#landscape').screenshot()
      await page.setInputFiles('#photo',{name:'memory.png',mimeType:'image/png',buffer:png})
      await page.waitForSelector('#preview img')
      await click('#keep')
      assert.equal(await content('#caption'),'Coffee by the sea')
      await page.setInputFiles('#file',{name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')})
      await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('unchanged'))
      await click('#path')
      await page.waitForFunction(()=>window.mapCalls>=2 && !document.querySelector('#mapStatus').textContent)
      await click('#locate')
      assert.match(await content('#pathError'),/Location unavailable/)
      await page.focus('#map')
      for (const key of ['Enter','ArrowRight','ArrowRight','ArrowRight','Enter']) await page.keyboard.press(key)
      assert.match(await content('#points'),/^2 points/)
      await click('#apply')
      await page.waitForSelector('#warning')
      await click('#walk')
      await page.evaluate(()=>window.reading({
        timestamp:Date.now(),coords:{accuracy:4,longitude:-.174,latitude:51.505}
      }))
      assert.match(await content('#signal'),/On the path/)
      await click('#walk')
      const [download] = await Promise.all([page.waitForEvent('download'),click('#save')])
      const backup = await readFile(await download.path())
      const parsed = JSON.parse(backup)
      assert.ok(parsed.cards.at(-1).photo.startsWith('data:image/jpeg'))
      assert.equal(parsed.path.length,2)
      await click('#new')
      await page.setInputFiles('#file',{name:'walk.json',mimeType:'application/json',buffer:backup})
      await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('walk is open'))
      assert.equal(await page.locator('#cards li').count(),7)
      await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
      await context.setOffline(true)
      await page.reload()
      await boot()
      assert.equal(await page.locator('#cards li').count(),7)
      assert.equal(await page.locator('#cards img').count(),1)
      // An outage on this short path makes six memories arrive at once.
      // Observe the visible postcard across frames, independently of the
      // tracker's internal counter, including the memory with the photo.
      await click('#walk')
      await page.evaluate(path => {
        const card = document.getElementById('postcard')
        const caption = document.getElementById('caption')
        window.displayed = []
        new MutationObserver(() => {
          if (card.getClientRects().length) window.displayed.push(caption.textContent)
        }).observe(card,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']})
        const start = Date.now()
        function send(offset,[longitude,latitude]) {
          window.reading({timestamp:start+offset,coords:{longitude,latitude,accuracy:4}})
        }
        send(0,path[0])
        send(1000,path[0])
        send(32000,path[1])
        send(33000,path[1])
      },parsed.path)
      await page.waitForFunction(()=>window.reading===null)
      const expected = parsed.cards.slice().sort((a,b)=>a.year-b.year).map(c=>c.text)
      assert.deepEqual(await page.evaluate(()=>window.displayed),expected)
      assert.equal(await content('#caption'),'Today')
      assert.ok(await page.locator('#recent img').isVisible())
      assert.deepEqual(errors,[])
      const second = await browser.newContext({viewport:{width:320,height:568}})
      const fresh = await second.newPage()
      const reload = async () => {
        await fresh.goto(url)
        await fresh.waitForFunction(() => document.querySelector('#cards li') && !document.body.inert)
      }
      await reload()
      const result = await checks({
        run:s=>fresh.evaluate(s),wait:ms=>fresh.waitForTimeout(ms),reload,
        escape:()=>fresh.keyboard.press('Escape')
      })
      assert.deepEqual(result,[])
      const archive = await browser.newPage({viewport:{width:390,height:844}})
      await archive.addInitScript(calendar)
      await checkYear({
        run:s=>archive.evaluate(s),open:query=>archive.goto(url+query),
        until:condition=>archive.waitForFunction(condition)
      })
      await checkYearFit({
        run:s=>archive.evaluate(s),
        resize:(width,height)=>archive.setViewportSize({width,height}),
        open:async query=>{
          await archive.goto(url+query)
          await archive.waitForFunction(()=>document.querySelector('#cards li') && !document.body.inert)
        }
      })
      await archive.close()
      const historyPage=await browser.newPage()
      const controls={
        run:s=>historyPage.evaluate(s),open:query=>historyPage.goto(url+query),
        until:condition=>historyPage.waitForFunction(condition),
        resize:(width,height)=>historyPage.setViewportSize({width,height})
      }
      await checkReturn(controls)
      await readability(controls)
      await historyPage.close()
      const still = await browser.newPage({javaScriptEnabled:false})
      await still.goto(url)
      assert.ok(await still.locator('main .scene img').isVisible())
      assert.ok((await still.locator('main').innerText()).includes('walk'))
      for (const modern of [false,true]) {
        const strings=await browser.newPage({viewport:{width:390,height:844}})
        const faults=await pseudo({
          modern,run:s=>strings.evaluate(s),wait:ms=>strings.waitForTimeout(ms),
          go:async path=>{await strings.goto(url+path);await strings.waitForTimeout(220)}
        })
        assert.deepEqual(faults,[])
        await strings.close()
      }
      console.log(engine.name(),'passed')
    } finally { await browser.close() }
  }
} finally {
  server.kill()
}
