import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {english} from '../src/en.js'
import {t} from '../src/words.js'
const read = file => readFileSync(new URL('../'+file,import.meta.url),'utf8')
for (const file of ['index.html','404.html','_new/index.html','_new/404.html']) {
  const html = read(file)
  for (const [,key,value] of html.matchAll(/data-text="(\w+)">([^<]+)</g)) assert.equal(value,english[key])
  for (const [,key,value] of html.matchAll(/data-(?:content|alt)="(\w+)" (?:content|alt)="([^"]+)"/g)) assert.equal(value,english[key])
}
const manifest = JSON.parse(read('app.webmanifest'))
assert.equal(manifest.name,english.brand)
assert.equal(manifest.short_name,english.brand)
assert(!Object.hasOwn(manifest,'description'),'Keep install metadata language-neutral')
assert.equal(t.scale(1,60),'1 year · 60 m')
assert.equal(t.arrivals(1),'1 memory reached')
assert.equal(t.arrivals(2),'2 memories reached')
assert.equal(t.drawn(1,11),'1 point · 11 m')
assert.equal(t.summary(['A','B']),'A, B')
assert.ok(Object.values(english).every(v=>v.length))
console.log(Object.keys(english).length,'English entries')

// Runs in an isolated browser context. User data is kept as given, even in
// pseudo mode. Include the contents of closed dialogs and of the print view.
export async function pseudo({run,go,wait,modern=false}) {
  const faults = []
  const inspect = async step => {
    const extra = await run(`(${function () {
      const labels=[]
      for (const el of document.querySelectorAll('body *,title,meta[data-content]')) {
        if (el.matches('script,style,option[lang]')) continue
        for (const node of el.childNodes) if (node.nodeType===3) labels.push(node.textContent.trim())
        for (const attr of ['aria-label','aria-valuetext','title','placeholder','alt','content']) {
          if (el.hasAttribute(attr)) labels.push(el.getAttribute(attr))
        }
      }
      return labels.filter(s=>/[a-z]/i.test(s) && !(s.startsWith('⟦') && s.endsWith('⟧')))
    }})()`)
    if (extra.length) faults.push({step,extra})
  }
  const query='?pseudo=1'+(modern?'&look=new':'')
  await go(query)
  await inspect('start and paper')
  await run(`(${function () {
    const q = id=>document.getElementById(id)
    window.press=(...ids)=>ids.forEach(id=>q(id).click())
    window.inject=(id,data)=>{
      const dt=new DataTransfer()
      dt.items.add(new File([data],'file'))
      q(id).files=dt.files
      q(id).dispatchEvent(new Event('change'))
    }
    window.fetch=async()=>new Response('',{status:429})
    window.confirm=()=>true
    Object.defineProperty(navigator,'geolocation',{value:{
      getCurrentPosition(_yes,no){no({code:1})},
      watchPosition(yes){window.point=metres=>yes({coords:{longitude:0,latitude:metres/111195,accuracy:3},timestamp:performance.now()});return 1},
      clearWatch(){}
    }})
    press('next','prev','add')
    inject('photo','invalid')
  }})()`)
  await wait(80)
  await inspect('editor and photo error')
  await run("document.querySelector('#editor').close();press('path','locate','centre');inject('gpx','bad')")
  await wait(360)
  await inspect('map failure and GPX error')
  await run("press('clear','restorePath','discard','new');inject('file','bad')")
  await wait(150)
  await inspect('new walk and invalid backup')
  await run(`inject('file',JSON.stringify({format:'lifemile/1',start:new Date().getFullYear()-1,path:[[0,0],[0,60/111195]],greeting:'⟦Hello⟧',cards:[]}))`)
  await wait(150)
  await inspect('gift')
  await run("press('unwrap','walk');point(0)")
  await wait(60)
  await run("point(1)")
  await wait(150)
  await inspect('active walk')
  await run("press('walk')")
  await inspect('paused walk')
  await run("press('reset','undoChange')")
  await inspect('reset and restored')
  await go('missing'+query)
  await inspect('missing')
  return faults
}
