import {measure, place} from './walk.js'
import {t} from './en.js'

export const today = new Date().getFullYear()
export const maxFile = 32 * 1024 * 1024
export const maxDistance = 80000
export const maxPoints = 10000
export const maxYears = 200
export const maxCards = 200

// A two-kilometre illustrative rectangle. The app never assumes a made-up
// line is safe to walk. A real route must be drawn or recorded explicitly.
export function example() {
  const start = today - 40
  const a = -0.174, b = 51.505
  const height = 400 / 111195, width = 600 / (111195 * Math.cos((b + height/2) * Math.PI/180))
  const path = [[a,b],[a+width,b],[a+width,b+height],[a,b+height],[a,b]]
  const years = [0, 6, 16, 26, 32, 40]
  const cards = t.examples.map((text, i) => ({year:start+years[i], text, sketch:i}))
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

export function validateBook(input) {
  if (input?.format !== 'lifemile/1' || !Number.isInteger(input.start) ||
      input.start < today-maxYears || input.start >= today ||
      !Array.isArray(input.cards) || input.cards.length > maxCards) throw Error(t.invalid)
  const {start} = input
  const path = validatePath(input.path)
  const cards = input.cards.map(({year, text, photo, sketch}) => {
    if (!Number.isInteger(year) || year < start || year > today ||
        typeof text !== 'string' || !text.trim() || text.length > 160 ||
        (sketch != null && (!Number.isInteger(sketch) || sketch < 0 || sketch >= t.examples.length)) ||
        (photo != null && (typeof photo !== 'string' || photo.length > 3000000 ||
          !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(photo)))) throw Error(t.invalid)
    return {year, text, photo, sketch}
  })
  return {format:'lifemile/1', path, start, cards, demo:input.demo === true}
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

export function download(book) {
  const blob = new Blob([JSON.stringify(book)], {type:'application/json'})
  const anchor = document.createElement('a')
  anchor.download = 'LifeMile-' + book.start + '-' + today + '.json'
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
export async function restore() {
  const db = await database()
  return new Promise((resolve,reject) => {
    const tx = db.transaction('books','readonly')
    const books = tx.objectStore('books')
    const data = {}
    for (const key of ['current','editing','draft','progress','undo','revision']) {
      const query = books.get(key)
      query.onsuccess = () => { data[key] = query.result }
    }
    tx.oncomplete = () => {
      revision = data.revision ?? 0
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
