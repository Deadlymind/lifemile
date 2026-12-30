import assert from 'node:assert/strict'

export async function readability({run,open,resize,until,capture=async()=>{}}){
  const results=[]
  for(const look of ['classic','new'])for(const [width,height] of [[320,568],[390,844]]){
    await resize(width,height)
    await open('?look='+look+'&lang=en')
    await until('!!document.querySelector("#cards li") && !document.body.inert')
    const stats=await run(`(async()=>{
      window.confirm=()=>true
      window.fetch=async()=>new Response('',{status:429})
      const get=id=>document.getElementById(id)
      get('new').click()
      get('next').click()
      get('path').click()
      get('coords').open=true
      await document.fonts.ready
      const go=document.querySelector('#centreForm button')
      const size=[go.offsetWidth,go.offsetHeight]
      get('discard').click()
      const style=getComputedStyle(document.querySelector('#cards .stamp'))
      const luminance=color=>{
        const [r,g,b]=color.match(/[0-9]+/g).map(n=>n/255)
          .map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4)
        return .2126*r+.7152*g+.0722*b
      }
      const a=luminance(style.color),b=luminance(style.backgroundColor)
      const contrast=(Math.max(a,b)+.05)/(Math.min(a,b)+.05)
      const scale=el=>parseFloat(getComputedStyle(el).fontSize)
      const old=scale(get('memoryYear'))
      Array.from(document.querySelectorAll('body,body *'),e=>[e,scale(e)])
        .forEach(([e,font])=>{e.style.fontSize=font*2+'px'})
      await new Promise(requestAnimationFrame)
      get('stage').scrollIntoView()
      const stamps=[...document.querySelectorAll('.stamp')]
      const clip=stamps.filter(e=>e.scrollWidth>e.clientWidth+1 || e.scrollHeight>e.clientHeight+1).length
      const flag=document.querySelector('.flags .chosen').getBoundingClientRect()
      const trail=get('trail').getBoundingClientRect()
      const inside=flag.left>=trail.left && flag.right<=trail.right
      return {size,contrast,clip,inside,doubled:scale(get('memoryYear'))>=old*2-.1,overflow:document.documentElement.scrollWidth-innerWidth}
    })()`)
    results.push({look,width,...stats})
    await capture(look+'-'+width)
  }
  console.log('Coordinate button, contrast and large print',results)
  for(const {size,contrast,clip,inside,doubled,overflow} of results){
    assert(Math.min(...size)>=44,'Coordinate button '+size)
    assert(contrast>=4.5,'Thumbnail contrast '+contrast)
    assert.equal(clip,0)
    assert(inside)
    assert(doubled)
    assert(overflow<=0)
  }
  return results
}
