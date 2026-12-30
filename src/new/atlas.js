import {t} from '../words.js'

// A fictional valley. Chronology winds up the valley. The actual geographic
// route remains separate, in the path editor and on the printed sheet.
function hill(x,y) {
  const a = x+.018*Math.sin(22*y+5*x)+.01*Math.sin(48*y-12*x)
  const b = y+.035*Math.sin(15*x-4*y)+.012*Math.sin(27*y+25*x)
  const ridge = (u,v,s,r)=>Math.exp(-(((a-u)/s)**2+((b-v)/r)**2))
  return .08+.66*ridge(.12,.06,.23,.35)+.35*ridge(.02,.5,.14,.27)
    +.43*ridge(.42,.02,.15,.4)+.72*ridge(.77,.95,.27,.4)
    +.36*ridge(.95,.64,.12,.32)+.36*ridge(.91,.01,.12,.28)
    +.3*ridge(.37,.95,.1,.23)-.2*ridge(.56,.4,.26,.4)
    +.035*Math.sin(23*x+9*y)
}

export function landscape(root) {
  const w = root.clientWidth, h = root.clientHeight
  if (!w || !h) return
  const dark = document.documentElement.dataset.theme==='dark'
  const key = [w,h,dark].join('-')
  if (root.dataset.drawn===key) return
  root.dataset.drawn=key
  const c = document.createElement('canvas')
  const ratio = Math.min(devicePixelRatio,1.75)
  const W = c.width=Math.round(w*ratio), H=c.height=Math.round(h*ratio)
  const ctx = c.getContext('2d',{alpha:false})
  const bitmap = ctx.createImageData(W,H)
  const data = bitmap.data
  const low = dark?[30,55,58]:[239,246,224], high=dark?[63,105,93]:[114,181,144]
  let seed=34567
  const random = () => (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const heights=new Float32Array(W)
  for (let j=0;j<H;j++) {
    let prev=0
    for (let i=0;i<W;i++) {
      const z=hill(i/W,j/H)
      const level=Math.floor(z*22)
      const contour=i && j && (level!==Math.floor(prev*22) || level!==Math.floor(heights[i]*22))
      let shade = j ? (heights[i]-z)*H*6 : 0
      shade += (random()-.5)*11
      if (contour) shade+=(dark?1:-1)*(level%4===0?32:17)
      const idx=(j*W+i)*4
      for (let k=0;k<3;k++) data[idx+k]=low[k]+(high[k]-low[k])*Math.max(0,z)+shade
      data[idx+3]=255
      heights[i]=prev=z
    }
  }
  ctx.putImageData(bitmap,0,0)
  ctx.scale(W/800,H/400)
  const river=new Path2D('M565 -10C616 76 450 71 491 153S423 255 453 287S422 344 395 410')
  const water = dark?'#27647b':'#8bd5e1'
  const shore = dark?'#98c4ab':'#fffef7'
  ctx.lineCap='round'
  for(const [stroke,width] of [[shore,15],[water,10]]) {
    ctx.strokeStyle=stroke
    ctx.lineWidth=width
    ctx.stroke(river)
  }
  const lake=new Path2D('M461 300Q448 293 428 307C417 314 386 304 379 325Q377 340 396 340C433 339 415 354 451 353C476 352 470 323 494 319Q526 308 505 294C485 280 484 309 461 300Z')
  ctx.fillStyle=water
  ctx.strokeStyle=shore
  ctx.lineWidth=4
  ctx.stroke(lake)
  ctx.fill(lake)
  ctx.strokeStyle='#ffffff91'
  ctx.lineWidth=1.5
  for (let i=0;i<22;i++) {
    const x=393+random()*80, y=308+random()*31
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(x+random()*17,y)
    ctx.stroke()
  }

  // Grove silhouettes, with their shadows following the same slope lighting.
  for (const [left,top,spread,number] of [[148,95,102,45],[333,50,46,14],[681,320,98,45],[757,192,70,18],[295,354,78,26],[643,32,36,12],[56,187,44,15]]) {
    const trees = Array.from({length:number},()=>[left+(random()-.5)*spread*1.6,top+(random()-.5)*spread,9+random()*16])
    for (const [x,y,r] of trees.sort((a,b)=>a[1]-b[1])) {
      ctx.fillStyle='#204b3d35'
      ctx.beginPath()
      ctx.ellipse(x+3,y,r*.42,2,-.26,0,Math.PI*2)
      ctx.fill()
      for(const side of [-1,1]) {
        ctx.fillStyle = side>0 ? dark?'#132d2c':'#337763' : dark?'#478774':'#58a279'
        ctx.beginPath()
        ctx.moveTo(x,y)
        ctx.lineTo(x+side*r*.26,y)
        ctx.lineTo(x+side*r*.15,y-r*.32)
        ctx.lineTo(x+side*r*.22,y-r*.32)
        ctx.lineTo(x,y-r)
        ctx.fill()
      }
    }
  }
  ctx.strokeStyle=dark?'#b6d3cd59':'#598d763e'
  ctx.lineWidth=.75
  for(let y=0;y<400;y+=80) for(let x=0;x<800;x+=80) ctx.strokeRect(x,y,80,80)
  root.replaceChildren(c)
}

const points=[[.085,.79],[.225,.69],[.35,.4],[.5,.56],[.66,.35],[.8,.45],[.914,.18]]
function at(f) {
  const u=Math.min(points.length-1.000001,f*(points.length-1)), n=Math.floor(u), z=u-n
  const [a,b]=points[n], [c,d]=points[n+1]
  return [a+(c-a)*z,b+(d-b)*(3-2*z)*z*z]
}
export function view(root,cards,stops,position,selected,active,choose) {
  const w=root.clientWidth,h=root.clientHeight
  if (!w || !h) return
  const xy=f=>{ const [x,y]=at(f);return [x*w,y*h] }
  const format=f=>xy(f).join(',')
  const line=end=>Array.from({length:101},(_,i)=>format(end*i/100)).join(' ')
  const [x,y]=xy(position)
  const focus=document.activeElement?.dataset.trail
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('aria-hidden','true')
  svg.setAttribute('viewBox','0 0 '+w+' '+h)
  const all=line(1)
  svg.innerHTML=`<g stroke-linecap="round" stroke-linejoin="round" fill="none">
    <polyline points="${all}" stroke="#fff" stroke-width="9"/>
    <polyline points="${all}" stroke="#182e36" stroke-width="3.5" stroke-dasharray="5 7"/>
    <polyline points="${line(position)}" stroke="#1451ee" stroke-width="6"/>
    ${stops.map(f=>`<circle cx="${xy(f)[0]}" cy="${xy(f)[1]}" r="6" stroke="#fff" stroke-width="3" fill="${f<=position?'#1451ee':'#182e36'}"/>`).join('')}
    <circle cx="${x}" cy="${y}" r="23" fill="#1451ee35"/>
    <circle cx="${x}" cy="${y}" r="11" stroke="#fff" stroke-width="4" fill="#1451ee"/>
  </g>`
  const flags=document.createElement('div')
  flags.className='flags'
  const taken=[]
  for(const i of new Set([selected,0,cards.length-1,...cards.keys()])) {
    const [x,y]=xy(stops[i])
    const a=Math.min(w-31,Math.max(31,x))
    const b=y<66?y+38:y-38
    if (taken.some(([u,v])=>Math.abs(u-a)<65 && Math.abs(v-b)<48)) continue
    taken.push([a,b])
    const button=document.createElement('button')
    button.dataset.trail=i
    button.classList.toggle('chosen',i===selected)
    button.setAttribute('aria-label',t.choice(cards[i].year))
    button.textContent=t.year(cards[i].year)
    button.style.setProperty('--spot',a+'px')
    button.style.top=b+'px'
    button.disabled=active
    button.onclick=()=>choose(i)
    flags.append(button)
  }
  root.replaceChildren(svg,flags)
  if (focus) flags.querySelector('[data-trail="'+focus+'"]')?.focus({preventScroll:true})
}
