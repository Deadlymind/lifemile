import {t} from './words.js'
const paths = {
  switch:'M3 4h18v16H3zM10 4v16M3 10h7',
  globe:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0m10-10q-9 10 0 20 9-10 0-20M2 12h20',
  sun:'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1m0-14-1 1M6 18l-1 1',
  night:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',
  open:'M3 18V5h7l2 3h9v3M3 19l3-8h16l-3 8H3Z',
  save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',
  close:'M5 5l14 14M5 19 19 5', plus:'M4 12h16M12 4v16',
  left:'M20 12H4m7-7-7 7 7 7',right:'M4 12h16m-7-7 7 7-7 7',
  path:'M5 16a3 3 0 1 0 .1 0m14-14a3 3 0 1 0 .1 0M5 16c0-6 14 2 14-8',
  edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
  location:'M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M12 2v5m0 10v5M2 12h5m10 0h5',
  pause:'M6 4h4v16H6zM14 4h4v16h-4z',
  walk:'M14 2a2 2 0 1 0 .1 0M4 12l3-4 5-1 4 5h4M12 7l-2 7 5 2 2 6M10 14 7 20 3 21'
}
export const icons = '<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>'+
  Object.entries(paths).map(([id,d]) => '<path id="i-'+id+'" d="'+d+'"/>').join('')+'</defs></svg>'

function random(seed) {
  return () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296
}

function fir(x,y,h,color) {
  const r = random(Math.floor(x*y*100))
  let d = 'M0 0'
  for (let i=1;i<=11;i++) {
    const k = i/12
    d += ' l'+(k*8)+' 2L'+(k*(12+r()*10))+' '+(k*90)+'L'+(k*5)+' '+(k*90-3)
  }
  return '<g transform="translate('+x+' '+y+') scale('+h/100+')" fill="'+color+'"><path d="M-2 0h4v-100h-4z"/><path transform="translate(0 -100)" d="'+d+'Z"/><path transform="translate(0 -100) scale(-1 1)" d="'+d+'Z"/></g>'
}

function cottage(x,y,k) {
  return `<g transform="translate(${x} ${y}) scale(${k})">
    <path fill="#ffecbc" d="M0 0v-33l21-24 22 23V0"/>
    <path fill="#b14b39" d="M43 0v-33h49V0"/>
    <path fill="#30243b" d="M-5-30 19-61h56l23 31H40L20-53 4-30Z M13 0v-20h13V0M71-47v-21h9v25"/>
    <path fill="#ffc163" d="M52-23h10v13H52zm19 0h10v13H71z"/>
  </g>`
}

const paintings = new Map()
export function art(sketch) {
  const key = sketch ?? 5
  if (!paintings.has(key)) paintings.set(key, paint(key))
  return paintings.get(key)
}
function paint(sketch) {
  const night = sketch === 2
  const r = random(2243)
  let stars = '', trees = ''
  for (let i=0;i<110;i++) stars += `<circle fill="#fffbe5" cx="${r()*320}" cy="${r()*120}" r="${r()*1.4}"/>`
  for (let i=0;i<80;i++) {
    const x = r()*320
    trees += fir(x,174,(r()*46+14)*(.55+Math.abs(x-160)/145),'#343151')
  }
  const mountains = `<path fill="#965673" d="M-4 146 47 71l22 19 35-32 41 34 24-16 42 30 49-45 69 48v94H0Z"/>
    <path fill="#ffc5ac" d="m40 100 7-29 22 19-18-7-4 14zm48-4 16-38 41 34-29-14 9 16-17-11-7 14-3-19Z"/>
    <path fill="#544269" d="M0 119 65 91l78 34 44-23 13 6 71-45 63 41v91H0Z"/>`
  const sky = `<rect width="320" height="230" fill="${night?'#423766':'#fa9663'}"/>
    <path fill="${night?'#6e5487':'#ffbe83'}" d="M0 92q127-21 320-26v130H0Z"/>
    ${night?stars:''}
    <circle cx="222" cy="60" r="${night?23:36}" fill="#ffedb8"/>
    ${night?'<circle cx="213" cy="52" r="21" fill="#423766"/>':''}`
  const sea = '<path fill="#537595" d="M0 132h320v98H0z"/><path fill="#ffce8a" d="m205 132 53 3-19 3 26 5-73-4 33-4-20-1m-30 13 86 4-49 3zm20 10 74 6-41 2z"/>'
  const base = '<path fill="#282238" d="M0 175Q116 146 320 173V230H0Z"/>'
  let object
  if (sketch===0) object = mountains+sea+`
    <path d="M0 117 66 144l87 34 36 52H0Z" fill="#353049"/>
    <path d="M75 142 85 47h17l12 103Z" fill="#fff0bc"/>
    <path d="M79 78h27l1 20H77zM72 132l3-19h35l2 20zM78 44l15-16 16 16z" fill="#d54628"/>
    <path fill="#39273e" d="M78 63h31v6H78zM82 44h23v19H82z"/><path fill="#ffce55" d="M86 47h15v12H86z"/>`
  else if (sketch===1) object = mountains+trees+base+`
    <g fill="none" stroke="#fff2ca" stroke-width="6">
      <circle cx="83" cy="153" r="43"/><circle cx="236" cy="153" r="43"/>
      <path stroke="#ff602f" d="m83 153 51-65 28 65H83zm79 0 47-68-75 3m102 65-34-93h28m-91 37-10-30"/>
      <path d="M109 67h37M225 60l9-8"/></g>`
  else if (sketch===2) object = mountains+trees+base+fir(22,200,187,'#241f39')+fir(300,202,138,'#241f39')+ `
    <path fill="#d95129" d="M137 116 222 109 275 182 183 194Z"/>
    <path fill="#ffb04e" d="M66 182 137 116 183 194Z"/>
    <path fill="#ffdf8c" d="M84 183 137 116 162 192Z"/>
    <path fill="#602e36" d="M102 185 136 134 146 189Z"/>
    <path stroke="#efcb91" stroke-width="1.4" fill="none" d="M39 190 137 116l74 85m11-92 74 69"/>
    <path fill="#fb7739" d="M38 181q-12-10 0-21l3 8q2-12 10-18-7 17 5 18 6 11-8 14"/>
    <ellipse cx="45" cy="185" rx="17" ry="2" fill="#ffc556"/>`
  else if (sketch===3) {
    object = mountains
    for (let i=0;i<5;i++) {
      const y = 45+r()*75
      object += `<g transform="translate(${i*68-8} ${y})"><rect width="69" height="196" fill="${['#d65939','#ffcd86','#993f47','#ed8b5c','#555077'][i]}"/><path d="M-5 0 5-27h57L73 0ZM45-22v-18h9v20" fill="#31253d"/>`
      for (let j=0;j<4;j++) object += `<path fill="${j===2?'#ffed9b':'#382a41'}" d="M10 ${12+34*j}h18v22H10zm32 0h18v22H42z"/>`
      object += '</g>'
    }
    object += fir(273,234,172,'#29263b')
  } else if (sketch===4) object = mountains+trees+sea+`
    <path d="M39 150q106 42 242-5l-30 38q-84 15-177 1Z" fill="#ff5d2d"/>
    <path d="M139 219 217 98" stroke="#ffda9e" stroke-width="8"/>
    <path d="m148 181 17 11-22 31h-25z" fill="#ffda9e"/>`
  else object = mountains+trees+base+cottage(86,190,1.6)+fir(58,192,166,'#282238')
  return '<svg aria-hidden="true" viewBox="0 0 320 230" preserveAspectRatio="xMidYMid slice">'+sky+object+'</svg>'
}

export function landscape(el) {
  const W = el.clientWidth, H = el.clientHeight
  if (!W || !H) return
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d',{alpha:false})
  const k = Math.min(devicePixelRatio || 1,2)
  canvas.width = W*k
  canvas.height = H*k
  ctx.scale(k,k)
  const mobile = matchMedia('(max-width:689px)').matches
  const r = random(201), sx = W*(mobile?.78:.72), sy = H*(mobile?.23:.275)
  function fill(color) { ctx.fillStyle=color; ctx.fill() }
  function peak(points,color) {
    ctx.beginPath()
    for (const [x,y] of points) ctx.lineTo(x,y)
    fill(color)
  }
  const sky = ctx.createLinearGradient(0,0,0,H*.48)
  sky.addColorStop(0,'#ef7355')
  sky.addColorStop(.58,'#ffa56a')
  sky.addColorStop(1,'#ffd38c')
  ctx.fillStyle = sky
  ctx.fillRect(0,0,W,H)
  ctx.beginPath()
  ctx.arc(sx,sy,H*(mobile?.122:.184),0,Math.PI*2)
  fill('#ffefad')
  for (let i=0;i<18;i++) {
    const x = r()*W, y = (.05+r()*.345)*H, w = r()*W*.35
    peak([[x-w*.5,y],[x+w*.05,y-1],[x+w*.16,y-5],[x+w*.43,y+1],[x+w,y+4]],'#ffe8a655')
  }
  for (let i=0;i<6;i++) {
    const x = (mobile?.72:.55)*W+r()*.095*W, y = (.09+r()*.1)*H
    ctx.beginPath()
    ctx.moveTo(x-10,y-3)
    ctx.quadraticCurveTo(x-4,y-3,x,y+2)
    ctx.quadraticCurveTo(x+1,y-2,x+8,y-4)
    ctx.strokeStyle = '#4d3643'
    ctx.lineWidth = r()+.7
    ctx.stroke()
  }
  function tree(x,y,h,color) {
    const points = [[x-h*.02,y],[x,y-h]]
    for (let j=1;j<=12;j++) {
      points.push([x+h*(.015+.14*r())*j/12,y-h*(1-j/13)],[x+h*.023,y-h*(1-j/13)])
    }
    points.push([x+h*.03,y])
    peak(points,color)
    peak(points.map(([a,b])=>[2*x-a,b]),color)
  }
  function layer(values,color,roughness,trees=0) {
    const line = [[0,H]]
    for (let x=0;x<=W+3;x+=3) {
      const z = Math.min(x/W,.99999)*(values.length-1), i = Math.floor(z)
      const y = H*(values[i]+(z-i)*(values[i+1]-values[i]))+roughness*r()
      line.push([x,y])
      if (trees) tree(x,y+4,trees*(.25+r()),color)
    }
    line.push([W,H])
    peak(line,color)
  }
  layer([.39,.34,.42,.36,.27,.44,.365,.435,.335,.23,.42,.28,.37,.29,.365,.39,.34,.28,.32,.24,.28,.2,.24],'#f28658',4)
  layer([.3,.38,.34,.45,.37,.29,.455,.53,.49,.4,.47,.45,.35,.42,.31,.36],'#c95749',5)
  layer([.51,.46,.53,.48,.47,.39,.50,.56,.54,.50,.53,.46,.43,.36,.45,.36],'#98405a',4,5)
  layer([.55,.58,.55,.54,.54,.45,.55,.63,.65,.59,.55,.48,.42,.49,.51],'#67375a',3,15)
  layer([.68,.61,.72,.65,.66,.61,.71,.73,.64,.59,.56,.53],'#462742',4,24)
  layer([.77,.77,.85,.82,.82,.75,.78,.82,.74,.76,.69,.64,.71],'#2c233e',1,38)
  layer([.85,.79,.88,.83,.93,.95,.84,.89,.90,.92,.85,.79,.78],'#1f1b31',3,11)
  for (let i=0;i<45;i++) {
    const left = i%2
    const f = r()*(left?.18:.075)
    tree((left ? f : 1-f)*W,H*1.05,H*(.28+.64*r())*Math.exp(-7*f),'#1f1b31')
  }
  for (let i=0;i<360;i++) {
    const x = W*r(), y = H*(.84+r()*.18)
    const height = H*(r()**3)*.09
    peak([[x,y],[x+height*.22,y-height],[x+2,y]],'#211e31')
    if (r()<.24) {
      ctx.beginPath()
      ctx.ellipse(x+height*.22,y-height,1+r()*2,r()*1.5,r(),0,Math.PI*2)
      fill('#e67d4d')
    }
  }
  const pixels = ctx.getImageData(0,0,canvas.width,canvas.height)
  for (let i=0;i<pixels.data.length;i+=4) {
    const speck = (r()-.5)*21
    for (let j=0;j<3;j++) pixels.data[i+j]+=speck
  }
  ctx.putImageData(pixels,0,0)
  el.replaceChildren(canvas)
}

const walker = `
  <ellipse cy="0" rx="13" ry="3" fill="#332432" opacity=".35"/>
  <path d="m-6-23-3 12-7 9h6l8-8 4-8 7 10-1 6h7L13-14 6-27Z" fill="#201a2d"/>
  <rect x="-15" y="-44" width="11" height="22" rx="4" fill="#39263d"/>
  <path d="M-10-22 0-46q11 0 12 19L8-20Z" fill="#ff602c"/>
  <path d="M5-38 11-26 19-30" stroke="#ffbd79" stroke-width="4" stroke-linecap="round" fill="none"/>
  <path d="M18-33 23 0" stroke="#23172c" stroke-width="2.5"/>
  <circle cx="4" cy="-51" r="7" fill="#ffe0a7"/>
  <path d="M5-45q-11 0-8-12l8-2Z" fill="#201a2d"/>
  <path d="M-5-52q2-16 14-7l7 3-1 2Z" fill="#fc5220"/>
  <path d="M7-46Q-6-50-18-42l-16-3 11 9 23-5Z" fill="#f94b22"/>
`

export function view(root,cards,stops,position,selected,active,choose) {
  const W = root.clientWidth, H = root.clientHeight, mobile = matchMedia('(max-width:689px)').matches
  if (!W || !H) return
  const x = f => (mobile ? .09+f*.82 : .37+f*.565)*W
  const y = f => H*((mobile?.89:.86)-f*(mobile?.205:.38)+.047*Math.sin(f*Math.PI*4-.5))
  const line = Array.from({length:201},(_,i)=>x(i/200)+','+y(i/200)).join(' ')
  const scale = mobile ? .82 : 1.24
  const selectedX = x(position), selectedY = y(position)
  const focus = document.activeElement?.dataset.trail
  if (root.dataset.size !== W+'x'+H) {
    root.dataset.size = W+'x'+H
    root.innerHTML = `<svg aria-hidden="true" viewBox="0 0 ${W} ${H}">
      <polyline points="${line}" fill="none" stroke="#fff2bd" stroke-width="${mobile?8:13}" stroke-linecap="round"/>
      <polyline class="done" points="${line}" fill="none" stroke="#ff632d" pathLength="1" stroke-width="${mobile?6:10}" stroke-linecap="round"/>
      <g class="posts"></g><g class="walker">${walker}</g></svg><div class="flags"></div>`
  }
  root.querySelector('.done').setAttribute('stroke-dasharray',position+' 1')
  root.querySelector('.walker').setAttribute('transform',`translate(${selectedX} ${selectedY}) scale(${scale})`)
  const posts = root.querySelector('.posts')
  const flags = root.querySelector('.flags')
  const order = [...new Set([selected,0,cards.length-1,...cards.keys()])]
  const taken = []
  let svg = ''
  const labels = []
  for (const i of order) {
    const a = x(stops[i]), b = y(stops[i]), exact = Math.abs(a-selectedX)<22
    const dx = 0
    // Keep the flag clear of the walker's head and inside short landscapes.
    const above = scale*65+24
    const below = b-above < 26 || (mobile && b < .82*H && H-b >= 54)
    const dy = exact ? (below ? -30 : above) : mobile ? 35 : 52
    if (mobile && a < .6*W && b-dy < .56*H) continue
    if (taken.some(([left,top]) => Math.abs(left-a-dx)<(mobile ? 49:70) && Math.abs(top-b+dy)<48)) continue
    taken.push([a+dx,b-dy])
    svg += `<path d="M${a} ${b}v${-dy}" stroke="#271f35" stroke-width="2.5"/>
      <circle cx="${a}" cy="${b}" r="${mobile?5:7}" fill="#fff9dd" stroke="#271f35" stroke-width="3"/>`
    const button = document.createElement('button')
    button.textContent = t.year(cards[i].year)
    button.className = i===selected?'chosen':''
    button.disabled = active
    button.dataset.trail = i
    button.setAttribute('aria-label',t.choice(cards[i].year))
    button.style.setProperty('--spot',a+dx+'px')
    button.style.top = b-dy+'px'
    button.onclick = () => choose(i)
    labels.push(button)
  }
  posts.innerHTML = svg
  flags.replaceChildren(...labels)
  if (focus) flags.querySelector('[data-trail="'+focus+'"]')?.focus({preventScroll:true})
}
