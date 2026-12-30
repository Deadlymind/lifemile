import {measure, place} from './walk.js'
import {t} from './words.js'

export const today = new Date().getFullYear()
export const maxFile = 32 * 1024 * 1024
export const maxDistance = 80000
export const maxPoints = 10000
export const maxYears = 200
export const maxCards = 200

// Version 1 launched in 2026 with a 200-year window. Its oldest valid
// start stays fixed so a saved walk never ages out, even without a save date.
const firstSavedYear = 1826
export const firstNewYear = Math.max(firstSavedYear,today-maxYears)

// A two-kilometre illustrative rectangle. The app never assumes a made-up
// line is safe to walk. A real route must be drawn or recorded explicitly.
export function example() {
  const start = today - 40
  const a = -0.174, b = 51.505
  const height = 400 / 111195, width = 600 / (111195 * Math.cos((b + height/2) * Math.PI/180))
  const path = [[a,b],[a+width,b],[a+width,b+height],[a,b+height],[a,b]]
  const years = [0, 6, 16, 26, 32, 40]
  const cards = t.examples.map((text, i) => ({year:start+years[i], text, sketch:i, sample:true}))
  return {format:'lifemile/1', path, demo:true, start, cards}
}

export function timeline(book) {
  const route = measure(book.path)
  const cards = book.cards.slice().sort((a,b) => a.year - b.year)
  if (cards[0]?.year !== book.start) cards.unshift({year:book.start, text:t.begins})
  if (cards.at(-1).year !== today) cards.push({year:today, text:t.today})
  const stops = place(cards.map(m => m.year), book.start, today, route.length)
  return {cards, stops, route}
}

export function validatePath(path) {
  if (!Array.isArray(path) || path.length < 2 || path.length > maxPoints ||
      !path.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) &&
        Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 85)) throw Error(t.badPath)
  const {length} = measure(path)
  if (length < 1 || length > maxDistance) throw Error(t.badPath)
  return path
}

export function validateBook(input,local=false) {
  if (input?.format !== 'lifemile/1' || !Number.isInteger(input.start) ||
      input.start < firstSavedYear || input.start >= today ||
      !Array.isArray(input.cards) || input.cards.length > maxCards) throw Error(t.invalid)
  const {start,greeting} = input
  if (greeting != null && (typeof greeting !== 'string' || greeting.length > 600)) throw Error(t.invalid)
  const path = validatePath(input.path)
  const cards = input.cards.map(({year, text, photo, sketch, sample}) => {
    if (!Number.isInteger(year) || year < start || year > today ||
        typeof text !== 'string' || !text.trim() || text.length > 160 ||
        (sketch != null && (!Number.isInteger(sketch) || sketch < 0 || sketch >= t.examples.length)) ||
        (photo != null && (typeof photo !== 'string' || photo.length > 3000000 ||
          !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(photo)))) throw Error(t.invalid)
    // Only locally generated, unedited examples follow the interface.
    // A file's captions are the sender's, including any illustrated cards.
    if (local && sample===true && sketch!=null) return {year,text:t.examples[sketch],sketch,sample:true}
    return {year, text, photo, sketch}
  })
  return {format:'lifemile/1', path, start, cards, demo:input.demo === true,...(greeting ? {greeting} : {})}
}

export async function photograph(file) {
  if (!file.size || file.size > 20*1024*1024) throw Error(t.largePhoto)
  if (!['image/jpeg','image/png','image/webp'].includes(file.type)) throw Error(t.badPhoto)
  const image = new Image()
  image.src = URL.createObjectURL(file)
  try {
    await image.decode()
    if (image.naturalWidth * image.naturalHeight > 64000000) throw Error()
    const ratio = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio))
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(image,0,0,canvas.width,canvas.height)
    return canvas.toDataURL('image/jpeg', .83)
  } catch {
    throw Error(t.badPhoto)
  } finally {
    URL.revokeObjectURL(image.src)
  }
}

export async function readFile(file) {
  if (file.size > maxFile) throw Error(t.largeFile)
  try {
    const book = validateBook(JSON.parse(await file.text()))
    for (const card of book.cards) {
      if (!card.photo) continue
      const image = new Image()
      image.src = card.photo
      await image.decode()
      if (Math.max(image.naturalWidth,image.naturalHeight) > 1200) throw Error()
    }
    return book
  } catch {
    throw Error(t.invalid)
  }
}

// Joining disconnected tracks invents distances. Only accept one continuous
// segment or a single route, in document order, and ignore all metadata.
export async function readGPX(file) {
  if (!file.size || file.size > 4*1024*1024) throw Error(t.gpxError)
  const xml = await file.text()
  if (/<!DOCTYPE/i.test(xml)) throw Error(t.gpxError)
  const root = new DOMParser().parseFromString(xml,'application/xml').documentElement
  const children = (node,name) => Array.from(node.children).filter(c=>c.localName===name)
  const paths = [...children(root,'rte'),...children(root,'trk').flatMap(track=>children(track,'trkseg'))]
  if (root.localName!=='gpx' || root.querySelector('parsererror') || paths.length!==1) throw Error(t.gpxError)
  const [path] = paths
  const points = children(path,path.localName==='rte'?'rtept':'trkpt')
  if (points.length<2 || points.length>maxPoints) throw Error(t.badPath)
  const coordinate = (node,key) => {
    const value = node.getAttribute(key)?.trim() || ''
    if (!/^[+-]?(?:[0-9]+(?:[.][0-9]*)?|[.][0-9]+)$/.test(value)) throw Error(t.gpxError)
    return Number(value)
  }
  return validatePath(points.map(node=>[coordinate(node,'lon'),coordinate(node,'lat')]))
}

export function download(book) {
  const blob = new Blob([JSON.stringify(book,(key,value)=>key==='sample'?undefined:value)], {type:'application/json'})
  const anchor = document.createElement('a')
  anchor.download = t.download(book.start,today)
  anchor.href = URL.createObjectURL(blob)
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(anchor.href), 30000)
}

let db
function database() {
  return db ??= new Promise((resolve,reject) => {
    const open = indexedDB.open('LifeMile',1)
    open.onupgradeneeded = () => open.result.createObjectStore('books')
    open.onsuccess = () => resolve(open.result)
    open.onerror = () => reject(open.error)
  })
}

// Read a consistent snapshot even if another tab is saving simultaneously.
// Old records used the same keys for the book and drafts, plus a local
// storage bookmark. Keep that fallback until the first progress write.
let revision, failed
export async function restore(canRefresh) {
  const db = await database()
  return new Promise((resolve,reject) => {
    const tx = db.transaction('books','readonly')
    const books = tx.objectStore('books')
    const data = {}
    for (const key of ['current','editing','draft','progress','undo','revision','letter']) {
      const query = books.get(key)
      query.onsuccess = () => { data[key] = query.result }
    }
    tx.oncomplete = () => {
      const saved = data.revision ?? 0
      // Returning from history can revive an old document. Never advance
      // its write revision if it still contains edits we can't replace.
      if (canRefresh && revision===saved) return resolve(null)
      if (canRefresh && !canRefresh()) return reject(new Error(t.conflict))
      revision = saved
      resolve(data)
    }
    tx.onabort = reject
  })
}

export async function store(changes) {
  const db = await database()
  if (failed) throw failed
  return new Promise((resolve,reject) => {
    const tx = db.transaction('books','readwrite')
    const books = tx.objectStore('books')
    const check = books.get('revision')
    check.onsuccess = () => {
      if (failed || revision !== (check.result ?? 0)) {
        failed ??= new Error(t.conflict)
        tx.abort()
        return
      }
      for (const [key,value] of Object.entries(changes)) {
        if (value == null && key !== 'progress') books.delete(key)
        else books.put(value,key)
      }
      books.put(++revision,'revision')
    }
    tx.oncomplete = () => resolve()
    tx.onabort = () => { failed ??= new Error(t.noStorage); reject(failed) }
  })
}
