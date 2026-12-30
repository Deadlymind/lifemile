import assert from 'node:assert/strict'

// Some automation drivers disable the back/forward cache. Exercise the
// persisted pageshow handler with real same-origin writes from a second page.
export async function checkReturn({run,open,until}) {
  await open('?look=classic&lang=en')
  await until('!!document.querySelector("#cards li") && !document.body.inert')
  await run(`window.confirm=()=>true
    window.q=id=>document.getElementById(id)
    window.changeText=(id,value)=>{
      q(id).value=value
      q(id).dispatchEvent(new Event('input',{bubbles:true}))
    }
    window.settled=()=>new Promise(resolve=>{
      const request=indexedDB.open('LifeMile')
      request.onsuccess=()=>{
        const db=request.result
        const tx=db.transaction('books','readonly')
        tx.objectStore('books').get('revision')
        tx.oncomplete=()=>{db.close();resolve(true)}
      }
    })
    q('new').click()
    settled()`)
  async function otherDesign(caption) {
    await run(`window.peer=document.createElement('iframe')
      peer.src='/?look=new&lang=en'
      document.body.append(peer)
      void 0`)
    await until('!!peer.contentDocument?.querySelector("#cards li") && !peer.contentDocument.body.inert')
    await run(`(()=>{
      const doc=peer.contentDocument
      if (!doc.querySelector('#editor').open) doc.querySelector('#add').click()
      doc.querySelector('#words').value=${JSON.stringify(caption)}
      doc.querySelector('#keep').click()
      return settled()
    })()`)
    await run(`peer.remove()
      window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))
      settled()`)
  }
  await otherDesign('Postcard')
  assert(await run("q('cards').textContent.includes('Postcard')"),'History view missed the newer walk')
  await run("q('add').click();changeText('words','Back edit');q('keep').click();settled()")
  assert.equal(await run("q('error').textContent"),'')
  await run("q('add').click();changeText('words','Still editing');settled()")
  await otherDesign('Peer edit')
  assert(await run("q('editor').open && q('words').value==='Still editing'"))
  assert(await run("q('error').textContent.includes('Another tab')"))
  await open('?look=classic&lang=en')
  await until('!!document.querySelector("#cards li") && !document.body.inert')
  const cards=await run("document.querySelector('#cards').innerText")
  for(const name of ['Postcard','Back edit','Peer edit']) assert(cards.includes(name),name)
  return cards
}
