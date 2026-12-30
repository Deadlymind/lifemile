// Shared by the three-engine run and a small local browser check.
export async function checks({run, wait, reload, escape, capture = async () => {}}) {
  const errors = []
  const check = (id, ok, result) => {
    if (!ok) errors.push([id,result])
  }
  const setup = async () => {
    await run(`(${function () {
      window.q = id => document.getElementById(id)
      window.press = (...ids) => ids.forEach(id => q(id)?.click())
      window.fill = (id,value) => {
        q(id).value = value
        q(id).dispatchEvent(new Event('input',{bubbles:true}))
      }
      window.confirm = () => true
      window.send = (id,data,name) => {
        if (!q(id)) return
        const files = new DataTransfer()
        files.items.add(new File([data],name))
        q(id).files = files.files
        q(id).dispatchEvent(new Event('change'))
      }
      window.fetchBlob ??= window.fetch.bind(window)
      window.fetch = async () => new Response('',{status:429})
      Object.defineProperty(navigator,'geolocation',{configurable:true,value:{
        watchPosition(success) {window.fix=success;return 1}, clearWatch() {}
      }})
      window.fixAt = (distance,time) => fix({coords:{longitude:0,latitude:distance/111195,accuracy:4},timestamp:1000*time})
      window.hits = []
      Object.defineProperty(navigator,'vibrate',{value:n=>{hits.push(n); return true}})
      Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class {constructor(text){this.text=text}}})
      const voice = {lang:'en-US',localService:true}
      Object.defineProperty(window,'speechSynthesis',{value:{
        cancel(){},getVoices(){return [{lang:'en-US',localService:false},voice]},
        speak(u){hits.push([u.text,u.voice===voice]); u.onend?.()}
      }})
      window.first = new Date().getFullYear()-40
      window.backup = {
        format:'lifemile/1',start:first,demo:false,path:[[0,0],[0,60/111195]],
        cards:[{year:first,text:'First'}, {year:first+20,text:'Hill'}, {year:first+20,text:'Tree'}]
      }
    }})()`)
  }
  await setup()
  await run("localStorage.walk='{}'")
  await reload()
  check(1,await run("!document.body.inert && /^[0-9]{4}$/.test(document.getElementById('year').textContent) && !document.getElementById('notice').hidden"))
  await run("delete localStorage.walk")
  await reload()
  await setup()
  const small = await run(`Array.from(document.querySelectorAll('button,input,a,summary'))
    .filter(b => b.getClientRects().length && (b.offsetWidth<44 || b.offsetHeight<44))
    .map(b=>b.id||b.textContent)`)
  check(6, !small.length, small)
  await run(`[...document.querySelectorAll('body *')].map(e=>[e,parseFloat(getComputedStyle(e).fontSize)])
    .forEach(([e,size])=>e.style.fontSize=2*size+'px')`)
  await wait(100)
  const overflow = await run('document.documentElement.scrollWidth-document.documentElement.clientWidth')
  check(5, !overflow, overflow)
  await capture('large')
  await reload()
  await setup()
  await run("press('add'); fill('words','draft')")
  await wait(130)
  await reload()
  await setup()
  check('draft',await run("q('editor').open && q('words').value==='draft'"))
  await escape()
  await wait(150)
  check(8,await run("document.activeElement.id==='add'"),await run("document.activeElement.id"))
  await run("q('cards').firstElementChild.lastElementChild.click();press('removePhoto','undoPhoto')")
  check('4 photo',await run("!!q('preview').querySelector('svg')"))
  await run("press('delete')")
  await wait(100)
  await run("press('undoChange')")
  check('4 delete',await run("q('cards').innerText.includes('Home by the sea')"))
  await run("send('file',JSON.stringify(backup),'old.json')")
  await wait(190)
  check('short distance',await run("q('paperTitle').innerText.includes('60 m')"))
  check('legacy',await run("q('cards').textContent.includes('Tree')"))
  await run("press('new')")
  await wait(200)
  await reload()
  await setup()
  await run("press('undoChange')")
  check('4 new',await run("q('cards').textContent.includes('Tree')"))
  await run("send('file',JSON.stringify(backup),'old.json')")
  await wait(190)
  await run("press('speak','buzz','walk'); fixAt(0,1);fixAt(1,2)")
  await wait(180)
  await run("Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));fixAt(40,65);fixAt(40,66)")
  await wait(900)
  const before = await run("q('caption').innerText")
  check(3,before==='First',before)
  await run("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))")
  await wait(1500)
  check('3 return',await run("q('caption').innerText==='Tree'"))
  const hits = await run("hits")
  check('speech',hits.filter(v=>v[1]===true).map(v=>v[0]).join(' ').includes('Tree'),hits)
  check('vibration',hits.filter(v=>v>0 && v<=150).length===3,hits)
  await run("press('reset','undoChange')")
  check('4 reset',await run("q('walk').textContent.includes('Resume')"))
  await run("press('path','clear','restorePath')")
  check('4 path',await run("q('points').textContent.startsWith('2 ')"))
  await run("press('discard','undoChange')")
  check('4 discard',await run("q('planner').open && q('points').textContent.startsWith('2 ')"))
  await run(`send('gpx','<gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><trkseg><trkpt lat="0" lon="0"/><trkpt lat="0" lon=".001"/></trkseg></trk></gpx>','day.gpx')`)
  await wait(160)
  check('gpx',await run("q('points').textContent.includes('111 m')"),await run("[q('points').textContent,q('pathError').textContent]"))
  await run("send('gpx','<gpx><trkpt lat=\"NaN\"/></gpx>','bad.gpx')")
  await wait(100)
  check('bad gpx',await run("q('points').textContent.includes('111 m') && !!q('pathError').textContent"))
  await run("press('discard');send('file',JSON.stringify({...backup,greeting:'<img src=x> مرحبا'}),'gift.json')")
  await wait(200)
  check('gift',await run("!!q('gift')?.open && q('gift').textContent.includes('<img src=x> مرحبا') && !q('gift').querySelector('img')"))
  await run("press('unwrap')")
  check('paper',await run("document.querySelectorAll('#paper tbody tr').length===42 && !!q('paperMap')"))
  const gift = await run(`(async()=>{
    let result
    const click = HTMLAnchorElement.prototype.click
    HTMLAnchorElement.prototype.click = function(){result = this.href}
    try {
      q('give').open=true
      fill('greeting','A road to 東京')
      press('wrap')
      return await (await (await fetchBlob(result)).json()).greeting
    } finally {HTMLAnchorElement.prototype.click = click}
  })()`)
  check('gift export',gift==='A road to 東京',gift)
  await run("window.frameB=document.createElement('iframe');frameB.src='./';document.body.append(frameB);window.peer=frameB.contentWindow;void 0")
  await wait(600)
  await run("press('add'); fill('words','Tab A');press('keep')")
  await wait(200)
  await run(`{
    const doc=peer.document
    doc.getElementById('add').click()
    doc.getElementById('words').value='Tab B'
    doc.getElementById('keep').click()
  }`)
  await wait(260)
  const warning = await run("peer.document.getElementById('error').textContent")
  await run("frameB.remove()")
  await reload()
  check(2,!!warning && await run("document.getElementById('cards').innerText.includes('Tab A')"),warning)
  return errors
}
