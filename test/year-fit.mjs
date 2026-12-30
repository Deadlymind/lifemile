import assert from 'node:assert/strict'

// An unillustrated memory prints its year on the card and on the trail.
export async function checkYearFit({run,open,resize,capture=async()=>{}}) {
  const results=[]
  for(const [look,width,height,lang] of [
    ['classic',844,390,'en'],['new',320,568,'en'],['new',390,660,'en'],
    ['new',320,568,'bn'],['classic',320,568,'bn']
  ]){
    await resize(width,height)
    await open('?look='+look+'&lang='+lang)
    const stats=await run(`(async()=>{
      window.confirm=()=>true
      const get=id=>document.getElementById(id)
      get('new').click()
      get('next').click()
      get('stage').scrollIntoView()
      await document.fonts.ready
      await new Promise(requestAnimationFrame)
      const stamp=get('picture').querySelector('.stamp')
      const trail=get('trail').getBoundingClientRect()
      const flag=document.querySelector('.flags .chosen').getBoundingClientRect()
      return {
        year:stamp.dataset.year,
        matches:stamp.dataset.year===get('memoryYear').textContent,
        stampWidth:stamp.clientWidth,
        content:stamp.scrollWidth,
        top:flag.top-trail.top,bottom:trail.bottom-flag.bottom,
        left:flag.left-trail.left,right:trail.right-flag.right
      }
    })()`)
    results.push({look,width,height,lang,...stats})
    await capture([look,width,height,lang].join('-'))
  }
  const clipped=results.filter(r=>!r.matches || r.stampWidth<r.content || Math.min(r.top,r.bottom,r.left,r.right)<0)
  assert.deepEqual(clipped,[],'clipped year stamp or trail flag: '+JSON.stringify(clipped))
  return results
}
