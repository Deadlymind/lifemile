import assert from 'node:assert/strict'

// Test-only clock installed before the app's module reads the current year.
export function calendar() {
  const year = Number(new URLSearchParams(location.search).get('testYear'))
  if (!year) return
  window.Date = class extends Date {
    constructor(...args) { super(...(args.length ? args : [year,0,1,12])) }
  }
  window.confirm = () => true
  window.byId = id => document.getElementById(id)
  window.enter = (id,value) => {
    byId(id).value = value
    byId(id).dispatchEvent(new Event('input',{bubbles:true}))
  }
  HTMLAnchorElement.prototype.click = function() {
    window.saved = fetch(this.href).then(response=>response.text())
  }
  window.importWalk = data => {
    const transfer = new DataTransfer()
    transfer.items.add(new File([data],'walk.json',{type:'application/json'}))
    byId('file').files = transfer.files
    byId('file').dispatchEvent(new Event('change'))
  }
}

export async function checkYear({run,open,until}) {
  const trace = {}
  const year = async (now,look) => {
    await open('?testYear='+now+'&look='+look+'&lang=en')
    await until('!!document.querySelector("#cards li") && !document.body.inert')
    assert.equal(await run('new Date().getFullYear()'),now)
  }
  const persisted = () => run(`(async()=>{
    const db = await new Promise(resolve=>{
      const req = indexedDB.open('LifeMile')
      req.onsuccess = ()=>resolve(req.result)
    })
    const tx = db.transaction('books','readonly')
    const current = tx.objectStore('books').get('current')
    return new Promise(resolve=>{tx.oncomplete=()=>{db.close();resolve(current.result.start)}})
  })()`)
  const state = () => run(`[
    byId('start').value,byId('start').min,byId('start').checkValidity(),
    byId('error').textContent,byId('cards').innerText.includes('Archive 1826'),
    document.querySelectorAll('tbody tr').length,document.querySelector('tbody tr:last-child td:nth-child(2)').textContent
  ]`)

  await year(2026,'classic')
  await run(`byId('new').click()
    enter('start',1826)
    byId('dates').requestSubmit()
    byId('add').click()
    enter('date',1826)
    enter('words','Archive 1826')
    byId('keep').click()
    byId('save').click()`)
  const saved = await run('window.saved')
  assert.equal(JSON.parse(saved).cards[0].year,1826)
  assert.equal(await persisted(),1826)
  await year(2026,'new')
  trace.sameYear = await state()
  assert.deepEqual(trace.sameYear,['1826','1826',true,'',true,201,'2026'])

  await year(2027,'classic')
  trace.local = await state()
  await run("byId('new').click()")
  assert.equal(await run("byId('start').min"),'1827')
  await run('importWalk('+JSON.stringify(saved)+')')
  await until('byId("notice").textContent.includes("walk is open") || byId("notice").textContent.includes("unchanged")')
  trace.file = await state()
  console.log('Year change',trace)
  const expected=['1826','1826',true,'',true,202,'2027']
  assert.deepEqual(trace.local,expected,'local restore on January 1')
  assert.deepEqual(trace.file,expected,'import on January 1')

  await run(`document.querySelector('#cards li button:last-child').click()`)
  assert(await run("byId('date').value==='1826' && byId('date').checkValidity()"))
  await run("enter('words','Archive 1826 edited');byId('keep').click();byId('new').click()")
  assert.equal(await persisted(),1987)
  await year(2050,'new')
  assert.equal(await run("byId('error').textContent"),'')
  await run("byId('undoChange').click();byId('save').click()")
  assert.equal(JSON.parse(await run('window.saved')).cards[0].text,'Archive 1826 edited')
  trace.undo = await state()
  assert.deepEqual(trace.undo,['1826','1826',true,'',true,225,'2050'])

  for (const start of [-99999999,1825,1826.5,2050,2051]) {
    const invalid=JSON.stringify({...JSON.parse(saved),start,cards:[]})
    await run('importWalk('+JSON.stringify(invalid)+')')
    await until('byId("notice").textContent.includes("unchanged")')
    assert.deepEqual(await state(),trace.undo)
  }
  return trace
}
