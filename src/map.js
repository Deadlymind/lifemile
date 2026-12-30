import {clamp} from './walk.js'
import {loadTile, metresAt, toWorld, ZOOM} from './tiles.js'
import {t} from './words.js'

const layers = ['landcover','park','landuse','water','building','transportation','transportation_name','place']
const toPoint = ([x,y]) => [x*360-180, Math.atan(Math.sinh(Math.PI*(1-2*y))) * 180/Math.PI]
const world = ([lng,lat]) => toWorld(lat,lng)

function drawTile(ctx, data, left, top, size) {
  ctx.save()
  ctx.translate(left,top)
  ctx.beginPath()
  ctx.rect(0,0,size,size)
  ctx.clip()
  ctx.fillStyle = '#f5f1eb'
  ctx.fillRect(0,0,size,size)
  const labels = []
  for (const key of layers) {
    const layer = data[key]
    if (!layer) continue
    const factor = size / layer.extent
    const line = key === 'transportation'
    const words = key === 'transportation_name' || key === 'place'
    for (const {props,parts,type} of layer.features) {
      if (words) {
        const name = props.name || props.name_en
        if (!name || !parts[0]) continue
        const p = parts[0]
        const i = 2 * Math.floor(p.length/4)
        labels.push([p[i]*factor,p[i+1]*factor,name])
        continue
      }
      if (type !== (line ? 2 : 3)) continue
      const kind = props.class
      if (key === 'landuse' && !['grass','wood','cemetery','forest','recreation_ground'].includes(kind)) continue
      const trail = ['path','track','footway','cycleway','steps'].includes(kind)
      ctx.beginPath()
      for (const points of parts) {
        ctx.moveTo(points[0] * factor,points[1] * factor)
        for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i] * factor, points[i+1] * factor)
        if (points.closed) ctx.closePath()
      }
      if (line) {
        ctx.lineWidth = trail ? 1.6 : clamp(size/220,2,9)
        ctx.strokeStyle = trail ? '#786b65' : '#b8adb1'
        if (trail) ctx.setLineDash([4,3])
        ctx.stroke()
        if (trail) ctx.setLineDash([])
        else {
          ctx.lineWidth -= 1.6
          ctx.strokeStyle = '#fff'
          ctx.stroke()
        }
      } else {
        ctx.fillStyle = key === 'water' ? '#a2d3ef' : key === 'building' ? '#d6c9c4' : '#c9dfc5'
        ctx.fill('evenodd')
      }
    }
  }
  ctx.textAlign = 'center'
  ctx.font = '12px sans-serif'
  ctx.lineWidth = 3
  ctx.strokeStyle = '#fff'
  ctx.fillStyle = '#484041'
  const used = []
  for (const [x,y,name] of labels.reverse()) {
    if (x < 0 || x > size || y < 0 || y > size || used.some(([a,b]) => Math.abs(x-a)<135 && Math.abs(y-b)<44)) continue
    used.push([x,y])
    ctx.strokeText(name,x,y)
    ctx.fillText(name,x,y)
  }
  ctx.restore()
}

export function strokePath(ctx, points, editing=false) {
  if (!points.length) return
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.beginPath()
  for (const p of points) ctx.lineTo(...p)
  for (const [color,width] of [['#fff',7],['#ce4115',4]]) {
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke()
  }
  ctx.lineWidth = 2
  for (let i=0;i<points.length;i++) {
    const end = i===0 || i===points.length-1
    if (!end && (!editing || points.length>250)) continue
    ctx.fillStyle = i===0 ? '#1f1c33' : '#ce4115'
    ctx.beginPath()
    ctx.arc(...points[i],end ? 6 : 3,0,Math.PI*2)
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.stroke()
  }
}

export function sketchPath(canvas, path, marker,paper=false) {
  const ctx = canvas.getContext('2d')
  const ratio = paper ? 4 : 1
  const w = canvas.width / ratio, h = canvas.height / ratio
  ctx.setTransform(ratio,0,0,ratio,0,0)
  const points = path.map(world)
  const [west,north] = [0,1].map(i => Math.min(...points.map(p => p[i])))
  const [east,south] = [0,1].map(i => Math.max(...points.map(p => p[i])))
  const size = Math.min((w - 32)/(east-west),(h - 32)/(south-north))
  const xy = ([x,y]) => [(x-(west+east)/2)*size+w/2,(y-(north+south)/2)*size+h/2]
  ctx.clearRect(0,0,w,h)
  if (paper) {
    ctx.lineWidth=.4
    ctx.strokeStyle='#d6d0c7'
    for(let x=0;x<=w;x+=16) for(let y=0;y<=h;y+=16) ctx.strokeRect(x,y,16,16)
  }
  strokePath(ctx, points.map(xy))
  ctx.beginPath()
  ctx.arc(...xy(world(marker)),9,0,Math.PI*2)
  ctx.fillStyle = '#241d3a'
  ctx.fill()
  ctx.stroke()
}

export function routeEditor(canvas, add, status, changeCenter) {
  const ctx = canvas.getContext('2d')
  let center = [.5,.5], zoom = 15, width, height, path = [], recording = false
  let current = 0, timer, pointer
  const cache = new Map()
  const scale = () => 512 * 2 ** zoom
  const screen = p => p.map((v,i) => (v-center[i])*scale() + [width,height][i]/2)
  function shift(x,y) {
    return [clamp(center[0]+x/scale(),0,1),clamp(center[1]+y/scale(),.0017,.9983)]
  }

  function redraw() {
    if (!canvas.offsetWidth) return
    const id = ++current
    width = canvas.clientWidth
    height = canvas.clientHeight
    const ratio = Math.min(devicePixelRatio || 1,2)
    canvas.width = width * ratio
    canvas.height = height * ratio
    ctx.scale(ratio,ratio)
    const z = Math.min(zoom,ZOOM)
    const count = 2**z
    const size = scale() / count
    const [west,north] = shift(-width/2,-height/2)
    const [east,south] = shift(width/2,height/2)
    const pending = []
    let missing = false
    for (let x=Math.floor(west*count);x<=Math.min(count-1, Math.floor(east*count));x++) {
      for (let y=Math.floor(north*count);y<=Math.floor(south*count);y++) {
        const [left,top] = screen([x/count,y/count])
        const key = [x,y,z].join('/')
        const tile = cache.get(key)
        if (tile?.data) drawTile(ctx,tile.data,left,top,size)
        else if (tile?.failed) missing = true
        else pending.push({key,x,y,z})
      }
    }
    strokePath(ctx,path.map(p => screen(world(p))),true)
    ctx.strokeStyle = '#16131e'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(width/2-10,height/2)
    ctx.lineTo(width/2+10,height/2)
    ctx.moveTo(width/2,height/2-10)
    ctx.lineTo(width/2,height/2+10)
    ctx.stroke()
    const point = toPoint(center)
    changeCenter(point)
    const px = 72
    const distance = Math.round(px * metresAt(point[1]) / scale())
    ctx.fillStyle = '#fff'
    ctx.fillRect(8,height-34,px+12,28)
    ctx.fillStyle = '#16131e'
    ctx.fillRect(14,height-13,px,2)
    ctx.textAlign = 'center'
    ctx.font = '12px sans-serif'
    ctx.fillText(t.metres(distance),14+px/2,height-17)
    const offline = !navigator.onLine
    status(missing || (offline && pending.length) ? t.noMap : pending.length ? t.loading : '')
    clearTimeout(timer)
    if (!pending.length || offline) return
    timer = setTimeout(async () => {
      if (!canvas.offsetWidth) return
      await Promise.all(pending.map(async ({key,x,y,z}) => {
        if (cache.has(key)) return cache.get(key).request
        const tile = {}
        cache.set(key,tile)
        tile.request = loadTile({x,y,z},layers)
          .then(data => { tile.data = data })
          .catch(() => { tile.failed = true })
        await tile.request
      }))
      while (cache.size>30) cache.delete(cache.keys().next().value)
      if (current === id) redraw()
    },150)
  }

  function setCenter(point, level=zoom) {
    center = world(point)
    zoom = clamp(level,3,18)
    redraw()
  }
  function move(dx,dy) {
    center = shift(dx,dy)
    redraw()
  }
  function zoomBy(delta) { setCenter(toPoint(center), zoom+delta) }
  function addCenter() { if (!recording) add(toPoint(center)) }

  canvas.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return
    pointer = {x:e.clientX,y:e.clientY,id:e.pointerId,drag:false}
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = e => {
    if (pointer?.id !== e.pointerId) return
    const x = pointer.x-e.clientX, y = pointer.y-e.clientY
    if (!pointer.drag && Math.hypot(x,y)<5) return
    move(x,y)
    pointer = {x:e.clientX,y:e.clientY,id:e.pointerId,drag:true}
  }
  canvas.onpointerup = e => {
    if (pointer?.id !== e.pointerId) return
    if (!pointer.drag && !recording) {
      const bounds = canvas.getBoundingClientRect()
      add(toPoint(shift(e.clientX-bounds.left-width/2,e.clientY-bounds.top-height/2)))
    }
    pointer = null
  }
  canvas.onpointercancel = () => { pointer = null }
  canvas.onkeydown = e => {
    const step = e.shiftKey ? 100 : 16
    const command = {
      ArrowUp:() => move(0,-step), ArrowDown:() => move(0,step),
      ArrowLeft:() => move(-step,0), ArrowRight:() => move(step,0),
      '+':() => zoomBy(1), '-':() => zoomBy(-1), Enter:addCenter
    }[e.key]
    if (typeof command === 'function') { e.preventDefault(); command() }
  }
  new ResizeObserver(redraw).observe(canvas)
  return {
    setCenter, zoomBy, addCenter,
    fit(line) {
      const coords = line.map(world)
      const [west,north] = [0,1].map(i=>Math.min(...coords.map(p=>p[i])))
      const [east,south] = [0,1].map(i=>Math.max(...coords.map(p=>p[i])))
      const span = Math.max((east-west)/(width-60),(south-north)/(height-60))
      setCenter(toPoint([(west+east)/2,(north+south)/2]),Math.floor(Math.log2(1/span/512)))
    },
    update(points, active) { path=points; recording=active; redraw() },
    retry() {
      for (const [key,tile] of cache) if (tile.failed) cache.delete(key)
      redraw()
    }
  }
}
