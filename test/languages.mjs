// Run on the release runner against the packed site in the local Caddy container.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {languages,loadPack} from '../tools/packs.mjs'
import {makeWords} from '../src/words.js'

const host='https://lifemile.deadlymind.com/'
const full=['ar','ja','ru','de','hi']
const widths=[[320,568],[390,844],[1440,900]]
const route=[[0,0],[0,60/111195]]
const gpx='<gpx><rte><rtept lon="0" lat="0"/><rtept lon="0" lat="'+route[1][1]+'"/></rte></gpx>'
const browser=await chromium.launch({args:['--host-resolver-rules=MAP *.deadlymind.com 127.0.0.1:443','--ignore-certificate-errors']})

function devices() {
  const request=window.fetch.bind(window)
  window.fetch=(url,...rest)=>new URL(url,location.href).origin===location.origin ?
    request(url,...rest) : Promise.resolve(new Response('',{status:429}))
  Object.defineProperty(navigator,'geolocation',{value:{
    watchPosition(ok){ window.fix=ok;return 1 },
    clearWatch(){window.fix=null}
  }})
  window.spoken=[]
  window.pulses=[]
  Object.defineProperty(navigator,'vibrate',{value:n=>{pulses.push(n);return true}})
  Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class {constructor(text){this.text=text}}})
  Object.defineProperty(window,'speechSynthesis',{value:{
    getVoices:()=>[{lang:'en',localService:false},{lang:document.documentElement.lang,localService:true}],
    speak:u=>spoken.push([u.lang,u.text,u.voice.localService]),
    cancel(){}
  }})
}

async function review(ctx,look,lang) {
  const modern=look==='new'
  const query='?look='+(modern?'new-kept':'classic')+'&lang='+lang
  const pack=await loadPack(lang)
  const w=makeWords(pack)
  const p=await ctx.newPage()
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(host))errors.push(r.url())})
  p.on('dialog',d=>d.accept())
  p.setDefaultTimeout(15000)
  await p.addInitScript(devices)
  const loc=s=>p.locator(s)
  const content=s=>loc(s).textContent()
  const click=s=>loc(s).click()
  const upload=(id,name,mimeType,data)=>p.setInputFiles(id,{name,mimeType,buffer:Buffer.from(data)})
  const wait=code=>p.waitForFunction(code=>document.documentElement.lang===code &&
    document.querySelector('[data-language]')?.value===code && document.querySelector('#walk')?.innerText &&
    !document.documentElement.hasAttribute('data-arriving') && !!navigator.serviceWorker.controller,code)
  const change=async(code,sel='[data-language]')=>{
    await loc(sel).selectOption(code)
    await wait(code)
    assert.equal(new URL(p.url()).searchParams.get('lang'),code)
    assert.equal(await p.evaluate(()=>localStorage.getItem('loadout.language')),code)
  }
  const picture=async name=>{
    const stats=await p.evaluate(async()=>{
      await document.fonts.ready
      const root=document.documentElement
      const boxes=[...document.querySelectorAll('button,a,summary,dialog[open],h1,h2,p,section,nav,header')]
      const cut=boxes.filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+3&&
        ['hidden','clip','auto'].includes(getComputedStyle(e).overflowX)).map(e=>e.id||e.tagName)
      const map=getComputedStyle(document.querySelector('#map'))
      return {overflow:root.scrollWidth-innerWidth,dir:root.dir,map:map.direction,cut}
    })
    assert(stats.overflow<=0,lang+' '+name+' page overflow '+stats.overflow)
    assert.equal(stats.dir,['ar','ur'].includes(lang)?'rtl':'ltr')
    assert.equal(stats.map,'ltr')
    assert.deepEqual(stats.cut,[],lang+' '+name+' clipped '+stats.cut)
    await p.screenshot({path:'checks/'+look+'/'+lang+'-'+p.viewportSize().width+'-'+name+'.png'})
  }

  const head=await ctx.request.get(host+query)
  const source=await head.text()
  assert.equal(head.status(),200)
  assert(source.includes('lang="'+lang+'"'))
  assert.equal((source.match(/hreflang=/g)||[]).length,21)
  assert(source.includes(lang==='en'?'/share.jpg':'/social/'+lang+'.jpg'))
  await p.goto(host+query)
  await wait(lang)
  assert.equal(await p.title(),w.heading)
  assert.equal(await loc('[data-language] option').count(),20)
  assert.equal(await loc('html').getAttribute('data-look')==='new',modern)
  assert.equal(await loc('meta[name="description"]').getAttribute('content'),w.description)
  assert.equal(await loc('[data-language]').getAttribute('aria-label'),w.language)
  const canonical=new URL(host)
  if(modern)canonical.searchParams.set('look','new')
  if(lang!=='en')canonical.searchParams.set('lang',lang)
  assert.equal(await loc('link[rel=canonical]').getAttribute('href'),canonical.href)
  assert.deepEqual(await p.evaluate(async()=>{
    const img=new Image()
    img.src=document.querySelector('[property="og:image"]').content
    await img.decode()
    return [img.width,img.height]
  }),[1200,630])

  const year=await p.evaluate(()=>new Date().getFullYear())
  const greeting=w.examples[2]+' 🎁'
  const gift=JSON.stringify({format:'lifemile/1',start:year-40,path:route,cards:[],greeting})
  const close=async id=>{
    await p.keyboard.press('Escape')
    await loc(id).waitFor({state:'hidden'})
  }
  for(const [width,height] of widths){
    await p.setViewportSize({width,height})
    await p.evaluate(()=>scrollTo(0,0))
    assert.equal(await content('#caption'),w.examples[2])
    await picture('start')
    await click('#cards li:nth-child(3) button:last-child')
    assert.equal(await loc('#words').inputValue(),w.examples[2])
    await picture('editor')
    await close('#editor')
    await click('#path')
    assert.equal(await content('#mapHelp'),w.hint)
    assert.equal(await content('#planner .credit a[href="https://www.openstreetmap.org/copyright"]'),w.contributors)
    await picture('planner')
    await close('#planner')
    await upload('#file','gift.json','application/json',gift)
    await loc('#gift').waitFor()
    await picture('gift')
    await close('#gift')
    await click('#give summary')
    await loc('#give').scrollIntoViewIfNeeded()
    await picture('greeting')
    await click('#give summary')
    await loc('#slider').press('End')
    assert.equal(await content('#caption'),w.examples.at(-1))
    await loc('#stage').evaluate(e=>e.scrollIntoView())
    await picture('result')
    await click('#cards li:nth-child(3) button:first-child')
  }

  if(full.includes(lang)){
    await click('#new')
    await click('#add')
    const caption=w.examples[0]+' 🏕'
    await loc('#date').fill(String(year-20))
    await loc('#words').fill(caption)
    await p.setInputFiles('#photo','icon-192.png')
    await loc('#preview img').waitFor()
    await change('en','#editor select')
    assert.equal(await loc('#words').inputValue(),caption)
    await change(lang,'#editor select')
    assert.equal(await loc('#preview img').getAttribute('alt'),w.photo)
    await click('#keep')
    await click('#path')
    await upload('#gpx','path.gpx','application/gpx+xml',gpx)
    await p.waitForFunction(()=>!document.querySelector('#apply').disabled)
    await change('en','#planner select')
    await change(lang,'#planner select')
    assert.equal(await content('#points'),w.drawn(2,60))
    await click('#apply')
    await click('#give summary')
    await loc('#greeting').fill(greeting)
    await change('en')
    await change(lang)
    assert.equal(await loc('#greeting').inputValue(),greeting)
    const [file]=await Promise.all([p.waitForEvent('download'),click('#wrap')])
    const saved=await readFile(await file.path())
    const parsed=JSON.parse(saved)
    assert(file.suggestedFilename().endsWith('.json'))
    assert.equal(parsed.format,'lifemile/1')
    assert.deepEqual(parsed.path,route)
    assert.equal(parsed.greeting,greeting)
    assert.equal(parsed.cards.length,1)
    assert.equal(parsed.cards[0].year,year-20)
    assert.equal(parsed.cards[0].text,caption)
    assert.match(parsed.cards[0].photo,/^data:image\/jpeg;base64,\/9j\//)
    await click('#new')
    await upload('#file',file.suggestedFilename(),'application/json',saved)
    await loc('#gift').waitFor()
    await change('en','#gift select')
    await change(lang,'#gift select')
    assert.equal(await content('#greetingText'),greeting)
    await click('#unwrap')
    assert.equal(await content('#paperGift'),greeting)
    assert.equal(await content('#paper th:first-child'),w.metresColumn)
    assert.equal(await loc('#paper tbody tr').count(),41)
    assert.equal(await content('#paper tbody tr:nth-child(21) td:last-child'),caption)
    const pdf=await p.pdf({preferCSSPageSize:true,path:'checks/'+look+'/'+lang+'.pdf'})
    assert.equal(pdf.slice(0,5).toString(),'%PDF-')
    await click('#speak')
    await click('#buzz')
    await click('#walk')
    await p.evaluate(()=>{
      window.sendFix=(m,t)=>fix({coords:{latitude:m/111195,longitude:0,accuracy:3},timestamp:t*1000})
      sendFix(0,0)
      sendFix(0,1)
    })
    await p.waitForFunction(()=>spoken.length===1)
    await change('en')
    assert(await loc('#slider').isDisabled())
    await change(lang)
    await p.evaluate(()=>{sendFix(60,32);sendFix(60,33)})
    await p.waitForFunction(()=>window.fix===null)
    assert.equal(await content('#notice'),w.finish)
    assert.deepEqual(await p.evaluate(()=>window.spoken),[
      [lang,w.narration(year-40,w.begins),true],
      [lang,w.narration(year-20,caption),true],
      [lang,w.narration(year,w.today),true]
    ])
    assert.deepEqual(await p.evaluate(()=>window.pulses),[90,90,90])
    await picture('arrivals')
    await p.waitForFunction(async path=>!!(await caches.match(path,{ignoreVary:true})),'/locales/'+lang+'.json')
    await ctx.setOffline(true)
    await change('en')
    await change(lang)
    await p.reload()
    await wait(lang)
    assert.equal(await content('#caption'),w.today)
    assert.equal(await content('#paperGift'),greeting)
    await ctx.setOffline(false)
  }
  const missing=await p.goto(host+'missing'+query)
  assert.equal(missing.status(),404)
  await p.waitForFunction(title=>document.title===title,w.notFound)
  assert.equal(await content('h1'),w.status)
  assert.equal(await content('a'),w.home)
  assert((await loc('h1').boundingBox()).y>0)
  assert((await loc('a').boundingBox()).height>=44)
  assert.equal(await loc('a').getAttribute('href'),canonical.pathname+canonical.search)
  assert.deepEqual(errors,[])
  console.log(look,lang,'three widths, previews, editor, planner, greeting, gift, result and 404',
    full.includes(lang)?'plus JSON round trip, GPX, print, speech, GPS, offline':'')
}

async function startup(){
  const ctx=await browser.newContext({locale:'fr-CA',ignoreHTTPSErrors:true,serviceWorkers:'block'})
  try {
    const p=await ctx.newPage()
    await p.addInitScript(()=>{
      const request=window.fetch.bind(window)
      window.tables=[]
      window.fetch=(url,opts)=>{
        if(String(url).startsWith('/locales/'))tables.push(url)
        if(url==='/locales/ko.json'){
          return new Promise((_,reject)=>opts.signal.addEventListener('abort',()=>reject(opts.signal.reason)))
        }
        return request(url,opts)
      }
      function firstText(){
        const tag=document.querySelector('[data-text=tagline]')
        if(tag && getComputedStyle(tag).visibility==='visible')window.first=tag.textContent
        else requestAnimationFrame(firstText)
      }
      requestAnimationFrame(firstText)
    })
    for(const [query,lang,requested=lang] of [['','fr'],['?look=new','de'],['?lang=ar','ar'],['?lang=xx','de'],['?lang=ko','en','ko']]){
      await p.goto(host+query)
      await p.waitForFunction(code=>document.querySelector('[data-language]')?.value===code && !!window.first,lang)
      const words=(await loadPack(lang)).words
      assert.equal(await p.title(),words.heading)
      assert.deepEqual(await p.evaluate(()=>window.tables),['/locales/'+requested+'.json'])
      if(requested===lang)assert.equal(await p.evaluate(()=>window.first),words.tagline)
      if(lang==='fr'){
        await p.locator('[data-language]').selectOption('de')
        await p.waitForFunction(()=>document.documentElement.lang==='de')
      }
    }
    console.log('Browser, saved, explicit, unsupported and delayed language selection passed')
  } finally {await ctx.close()}
}

try{
  await startup()
  for(const look of ['classic','new'])for(const lang of languages){
    const ctx=await browser.newContext({ignoreHTTPSErrors:true,reducedMotion:'reduce',colorScheme:'light'})
    try {await review(ctx,look,lang)}
    finally {await ctx.close()}
  }
}finally{await browser.close()}
