import {LiveWalk, clamp} from './walk.js'
import {stopGPS, startGPS, chime, enableSound, narrate, silence} from './gps.js'
import {today, firstNewYear, maxFile, maxCards, example, readFile, photograph, timeline, store, restore, download, validateBook} from './book.js'
import {sketchPath} from './map.js'
import {planner} from './planner.js'
import {page, icon} from './page.js'
import {t,translateStatic,switchWords,locale} from './words.js'
import {icons, art, view as classicView, landscape as sunset} from './art.js'
import {modern,mountFrame} from './frame.mjs'

const {view,landscape} = modern ? await import('./new/atlas.js') : {view:classicView,landscape:sunset}

const el = id => document.getElementById(id)
const text = (id,s) => { el(id).textContent = s }
const message = (id,s='') => { text(id,s); el(id).hidden = !s }
function notice(msg) {
  message('notice',msg)
  if (msg) el('notice').scrollIntoView({block:'nearest'})
}
function storageError(error) {
  storageFailure = true
  const msg = error?.message === t.conflict ? t.conflict : t.noStorage
  message('error',msg)
  document.querySelectorAll('.storage').forEach(node=>{node.textContent = msg})
}
const element = (name, content='') => {
  const node = document.createElement(name)
  node.textContent = content
  return node
}

let storageFailure, saving=0
let initial = await restore().catch(error => { storageFailure = error; return {} })
document.body.innerHTML = icons + page
translateStatic()
for (const button of document.querySelectorAll('.close')) button.onclick = () => button.closest('dialog').close()
const stage = el('stage')
const slider = el('slider')
let liveStatus
const signal = msg => {
  liveStatus = typeof msg==='function' ? msg : null
  text('signal', liveStatus ? liveStatus() : msg)
}
let book, cards, stops, route, active = false, progress=null, current, fraction, live
let mapDialog, undo, memoryUndo, homeYear
const commit = changes => {
  saving++
  return store(changes).catch(storageError).finally(()=>{saving--})
}
const navTo = index => seek(stops[index] / route.length,index)
const toTop = () => stage.scrollIntoView({block:'nearest'})

function imageFor(card) {
  if (card.photo) {
    const image = new Image()
    image.dataset.alt = 'photo'
    image.alt = t.photo
    image.src = card.photo
    return image
  }
  if (card.sketch == null) {
    const stamp = element('span')
    stamp.className = 'stamp'
    stamp.dataset.year = t.year(card.year)
    stamp.setAttribute('aria-hidden','true')
    return stamp
  }
  const image = element('div')
  image.innerHTML = art(card.sketch)
  return image.firstElementChild
}

function drawTrail() {
  view(el('trail'),cards,stops.map(n=>n/route.length),fraction,current,active,navTo)
}

function seek(f,selected,refresh=false) {
  fraction = clamp(f,0,1)
  const d = route.length*fraction
  const year = book.start + Math.floor(fraction*(today-book.start)+1e-7)
  slider.value = fraction*10000
  el('ticks').style.setProperty('--distance',fraction*100+'%')
  slider.setAttribute('aria-valuetext',t.current(year,d))
  text('distance', t.metres(d))
  homeYear = year
  text('year',t.year(year))
  const index = selected ?? Math.max(0,stops.findLastIndex(n => n <= d + .0001))
  if (current !== index) {
    if (!active && !refresh) el('recent').replaceChildren()
    if (current != null) el('cards').children[current]?.removeAttribute('aria-current')
    current = index
    const card = cards[current]
    el('cards').children[index]?.setAttribute('aria-current','true')
    el('picture').replaceChildren(imageFor(card))
    text('caption',card.text)
    text('memoryYear',t.year(card.year))
    el('postcard').classList.toggle('long',card.text.length>32)
  }
  el('prev').disabled = active || (index === 0 && d < .001)
  el('next').disabled = active || index === cards.length-1
  drawTrail()
  sketchPath(el('sketch'), book.path,route.at(d))
}

function printList() {
  text('paperTitle',t.summary([book.demo ? t.examplePath : '',el('scale').textContent,el('pace').textContent,el('at').textContent]))
  text('paperGift',book.greeting ?? '')
  sketchPath(el('paperMap'),book.path,book.path[0],true)
  const tbody = document.querySelector('tbody')
  tbody.replaceChildren()
  for (let y=book.start; y<=today; y++) {
    const d = (y-book.start)/(today-book.start)*route.length
    const memories = cards.filter(c=>c.year===y)
    if (!memories.length) memories.push({text:''})
    for (const card of memories) {
      const tr = element('tr')
      const caption = element('td',card.text)
      caption.dir = 'auto'
      tr.append(element('td',t.metres(d)),element('td',t.year(y)),caption)
      tbody.append(tr)
    }
  }
}
window.addEventListener('beforeprint',printList)
function drawRows() {
  const list = el('cards'), ticks = el('ticks')
  list.replaceChildren()
  ticks.replaceChildren()
  cards.forEach((card,i) => {
    const tick = element('span')
    tick.style.left = stops[i]/route.length*100+'%'
    ticks.append(tick)
    const row = element('li')
    const select = element('button')
    const thumb = element('span')
    thumb.className = 'thumb'
    thumb.append(imageFor(card))
    select.append(thumb,element('strong',t.year(card.year)),element('span',card.text),element('span',t.metres(stops[i])))
    select.children[2].dir='auto'
    select.onclick = () => { navTo(i); toTop(); slider.focus({preventScroll:true}) }
    const edit = element('button')
    edit.innerHTML = icon('edit')
    edit.setAttribute('aria-label', t.editYear(card.year))
    edit.onclick = () => openMemory(card)
    row.append(select,edit)
    list.append(row)
  })
}
function render(index=0,refresh=false) {
  ;({cards,stops,route} = timeline(book))
  el('example').hidden = !(book.demo || cards.some(c => c.sketch != null))
  text('begin',t.year(book.start))
  text('end',t.lastYear(today))
  text('routeTitle',book.demo ? t.examplePath : t.customPath)
  text('scale',t.scale(today-book.start,route.length))
  text('pace',t.perYear(route.length / (today-book.start)))
  message('at',book.demo ? '' : t.startAt(t.location(book.path[0])))
  message('warning',stops.some((d,i) => d-stops[i-1]<20) ? t.closeStops : '')
  // Existing walks retain their entire editable span as the finish advances.
  el('start').min = Math.min(book.start,firstNewYear)
  el('start').max = today-1
  if (!refresh) el('start').value = book.start
  el('date').min = el('start').min
  el('date').max = today
  if (!refresh) el('greeting').value = letter ?? book.greeting ?? ''
  el('forget').hidden = !book.greeting && !letter
  drawRows()
  printList()
  current = null
  walkingUI()
  if (refresh) seek(fraction,index,true)
  else navTo(clamp(index,0,cards.length-1))
}

function saveProgress(value) {
  progress = value
  commit({progress})
}
function remember(extra={}) {
  undo = {book,progress,current,fraction,letter,draft:mapDialog.draft,...extra}
  el('undoChange').hidden = false
}
function replace(next, card, discardDraft=false, resetLetter=discardDraft) {
  if (new Blob([JSON.stringify(next)]).size > maxFile) return false
  remember()
  book = next
  progress = null
  if (discardDraft) mapDialog.draft = null
  if (resetLetter) letter = null
  commit({current:book,progress,undo,letter,editing:null,draft:mapDialog.draft})
  notice()
  const selected = card ? timeline(book).cards.indexOf(card) : 0
  render(selected)
  return true
}

el('undoChange').onclick = () => {
  if (!undo || active) return
  const previous = undo
  undo = null
  book = previous.book
  letter = previous.letter
  progress = previous.progress
  mapDialog.draft = previous.draft
  commit({current:book,letter,progress,draft:previous.draft,undo,editing:previous.editing})
  el('undoChange').hidden = true
  notice()
  render(previous.current)
  seek(previous.fraction,previous.current)
  if (progress) signal(()=>t.arrivals(progress.next))
  if (previous.editing) openMemory(book.cards[previous.editing.index],previous.editing)
  else if (previous.reopen) mapDialog.show(book)
  else slider.focus()
}

slider.oninput = () => seek(+slider.value/10000)
el('prev').onclick = () => navTo(Math.max(0,current-(route.length*fraction-stops[current] < .001 ? 1 : 0)))
el('next').onclick = () => navTo(Math.min(cards.length-1,current+1))
el('print').onclick = () => window.print()
el('save').onclick = () => { download(book); notice(t.saved) }
el('open').onclick = () => el('file').click()
let letter, gift, importing = 0, readingFile = false
el('greeting').oninput = event => {
  letter = event.target.value
  el('forget').hidden = !letter && !book.greeting
  commit({letter})
}
el('letter').onsubmit = e => {
  e.preventDefault()
  const greeting = el('greeting').value.trim()
  if (!greeting) return notice(t.missingGreeting)
  if (!replace({...book,greeting},null,false,true)) return notice(t.full)
  download(book)
  notice(t.saved)
}
el('forget').onclick = () => {
  const {greeting,...rest} = book
  replace(rest,null,false,true)
  el('greeting').focus()
}
function openBook(next) {
  if (active || !confirm(t.replace)) return notice()
  if (!replace(next,null,true)) return notice(t.full)
  notice(t.loaded)
}
el('unwrap').onclick = () => {
  el('gift').close()
  openBook(gift)
}
el('gift').onclose = () => {gift = null; el('open').focus({preventScroll:true})}
el('file').onchange = async e => {
  const file = e.target.files[0]
  if (!file) return
  e.target.value = ''
  const token = ++importing
  const original = book
  readingFile = true
  notice(t.reading)
  try {
    const next = await readFile(file)
    if (token !== importing || active || original !== book || document.querySelector('dialog[open]')) return
    if (!next.greeting) return openBook(next)
    gift = next
    text('greetingText',next.greeting)
    notice()
    el('gift').showModal()
  } catch (error) { if (token === importing) notice(error.message) }
  finally { if (token === importing) readingFile = false }
}
el('dates').onsubmit = e => {
  e.preventDefault()
  const start = el('start').valueAsNumber
  if (book.cards.some(c => c.year < start)) {
    notice(t.badYear)
    el('notice').scrollIntoView({block:'nearest'})
    return
  }
  replace({...book,start})
}
el('new').onclick = () => {
  if (!confirm(t.newWalk)) return
  replace({...example(),cards:[]},null,true)
  el('start').focus()
  el('start').select()
}

let editing, photo, sketch, version=0, dirty, editorOpener
const editor = el('editor')
function preview() {
  el('preview').replaceChildren()
  el('removePhoto').hidden = !photo && sketch == null
  if (!el('removePhoto').hidden) el('preview').append(imageFor({photo,sketch}))
}
function draftMemory() {
  return {index:book.cards.indexOf(editing),year:el('date').value,
    text:el('words').value,photo,sketch,memoryUndo}
}
function saveForm() {
  dirty = true
  commit({editing:draftMemory()})
}
function openMemory(card,restore) {
  editorOpener = cards.indexOf(card)
  dirty = Boolean(restore)
  memoryUndo = restore?.memoryUndo
  el('undoPhoto').hidden = !memoryUndo
  editing = card
  version++
  photo = card?.photo
  sketch = card?.sketch
  el('date').value = card?.year ?? homeYear
  el('words').value = editing?.text ?? ''
  if (restore) {
    photo = restore.photo
    sketch = restore.sketch
    el('date').value = restore.year
    el('words').value = restore.text
  }
  const exists = book.cards.includes(editing)
  el('delete').hidden = !exists
  el('keep').disabled = false
  el('photo').value = ''
  text('editTitle',exists ? t.edit : t.add)
  text('photoError','')
  preview()
  editor.showModal()
  el('date').focus()
}
el('add').onclick = () => openMemory()
editor.onclose = () => {
  version++
  if (editor.open) return
  if (dirty) {
    remember({editing:draftMemory()})
    commit({editing:null,undo})
  }
  const row = el('cards').children[editorOpener]
  ;(row?.lastElementChild ?? el('add')).focus({preventScroll:true})
}
el('date').oninput = el('words').oninput = saveForm
el('photo').onchange = async e => {
  const file = e.target.files[0]
  if (!file) return
  const request = ++version
  el('keep').disabled = true
  text('photoError',t.reading)
  try {
    const picture = await photograph(file)
    if (request !== version) return
    savePhotoUndo()
    photo = picture
    sketch = undefined
    text('photoError','')
    preview()
    saveForm()
  } catch (error) {
    if (request === version) text('photoError',error.message)
  } finally {
    if (request === version) {
      e.target.value = ''
      el('keep').disabled = false
    }
  }
}
function savePhotoUndo() {
  memoryUndo = {photo,sketch}
  el('undoPhoto').hidden = false
}
el('undoPhoto').onclick = () => {
  if (!memoryUndo) return
  version++
  ;({photo,sketch} = memoryUndo)
  memoryUndo = null
  el('undoPhoto').hidden = true
  el('keep').disabled = false
  text('photoError','')
  preview()
  saveForm()
}
el('removePhoto').onclick = () => {
  savePhotoUndo()
  version++
  el('keep').disabled = false
  photo = sketch = undefined
  preview()
  saveForm()
}
el('delete').onclick = () => {
  if (!confirm(t.remove)) return
  replace({...book,cards:book.cards.filter(c => c!==editing)})
  dirty = false
  editor.close()
}
el('memoryForm').onsubmit = e => {
  e.preventDefault()
  const year = el('date').valueAsNumber
  const words = el('words').value.trim()
  if (!words || !Number.isInteger(year)) return text('photoError',t.required)
  const card = {year,text:words,photo,sketch}
  const next = book.cards.filter(c => c!==editing)
  if (next.length >= maxCards) return text('photoError',t.tooMany)
  next.push(card)
  if (!replace({...book,start:Math.min(book.start,year),cards:next},card)) return text('photoError',t.full)
  dirty = false
  editor.close()
  toTop()
}

for (const id of ['speak','buzz']) {
  try { el(id).checked = localStorage.getItem('lifemile.'+id)==='yes' } catch {}
  el(id).onchange = () => {
    try { localStorage.setItem('lifemile.'+id,el(id).checked?'yes':'no') } catch {}
    if (id==='speak') {
      if (!el(id).checked) silence()
      else try { speechSynthesis.getVoices() } catch {}
      message('voiceError',el(id).checked && !window.speechSynthesis ? t.noVoice : '')
    } else message('buzzError',el(id).checked && !navigator.vibrate ? t.noBuzz : '')
  }
}
function walkingUI() {
  el('tracking').hidden = !progress && !active
  el('walk').innerHTML = icon(active ? 'pause' : 'walk')
  el('walk').append(active ? t.pause : progress ? t.resume : t.walk)
  for (const node of [el('setup'),slider,el('open'),el('new'),el('undoChange')]) node.inert = active
  slider.disabled = active
}
function pause(finished=false) {
  if (!finished) silence()
  stopGPS()
  active = false
  live?.stop()
  el('postcard').hidden = false
  walkingUI()
  seek(fraction,current)
}
function startWalk() {
  if (active) return pause()
  if (book.demo) return mapDialog.show(book,t.exampleWalk)
  active = true
  enableSound()
  walkingUI()
  signal(t.finding)
  live = new LiveWalk(route,stops,progress ?? {},showArrival)
  live.suspend(document.hidden)
  const walker = live.walker
  const recent = el('recent')
  recent.replaceChildren()
  let previous
  el('postcard').hidden = !live.shown
  seek(walker.position/route.length,Math.max(0,walker.next-1))
  if (stage.getBoundingClientRect().top < 0) stage.scrollIntoView({block:'start'})
  function showArrival(index,position) {
    // Leave the earlier photos readable when several memories arrive together.
    const now = performance.now()
    if (previous && now - previous.at < 5000) {
      const card = cards[previous.index]
      const row = element('li')
      const thumb = element('span')
      thumb.className = 'thumb'
      thumb.append(imageFor(card))
      row.append(thumb,element('strong',t.year(card.year)),element('span',card.text))
      row.dataset.index = previous.index
      row.lastElementChild.dir = 'auto'
      recent.append(row)
      recent.scrollTop = recent.scrollHeight
    } else recent.replaceChildren()
    previous = {at:now,index}
    const last = index === cards.length-1
    seek(last ? 1 : position/route.length,index)
    el('postcard').hidden = false
    chime()
    if (el('buzz').checked) {
      try { if (!navigator.vibrate(90)) message('buzzError',t.noBuzz) }
      catch { message('buzzError',t.noBuzz) }
    }
    if (el('speak').checked) narrate(cards[index],document.documentElement.lang,()=>message('voiceError',t.noVoice))
    if (!last) saveProgress({position,next:index+1})
    if (last) {
      saveProgress(null)
      pause(true)
      notice(t.finish)
    }
  }
  notice()
  startGPS(({point,time}) => {
    const away = live.fix(time,point)
    if (away != null) return signal(()=>t.goTo(away))
    if (document.hidden) return
    if (walker.offPath) return signal(t.offPath)
    signal(()=>walker.next<stops.length ? t.next(stops[walker.next]-walker.position) : t.reached(walker.next))
    if (live.shown === walker.next) {
      seek(walker.position/route.length, Math.max(0,live.shown-1))
      saveProgress({position:walker.position,next:live.shown})
    }
  },signal,msg => { pause(); notice(msg) })
}
el('walk').onclick = startWalk
el('reset').onclick = () => {
  if (!confirm(t.resetWalk)) return
  remember()
  progress = null
  commit({progress,undo})
  pause()
  navTo(0)
}
document.addEventListener('visibilitychange',() => {
  if (document.hidden) silence()
  if (!active) return
  live.suspend(document.hidden)
  if (!document.hidden) signal(t.back)
})
window.addEventListener('pagehide', () => { if (active) pause() })

function frameLabels() {
  for (const select of document.querySelectorAll('[data-language],[data-dialog-language]')) {
    select.title = select.ariaLabel = t.language
    select.value = locale
  }
  const button = document.querySelector('[data-switch]')
  button.title = button.ariaLabel = modern ? t.classicDesign : t.newDesign
  const theme = document.querySelector('[data-theme-toggle]')
  if (theme) theme.title = theme.ariaLabel = document.documentElement.dataset.theme==='dark' ? t.dayMode : t.nightMode
}

// Keep the live GPS matcher, unsaved files and open dialogs in this document.
async function changeLanguage(code) {
  const old = new Map(Object.entries(t).filter(([,v])=>typeof v==='string').map(([key,v])=>[v,key]))
  if (!await switchWords(code)) return
  silence()
  frameLabels()
  for (const node of document.querySelectorAll('#notice,#error,#online,#pathError,#photoError,#voiceError,#buzzError,#signal,.storage')) {
    const key = old.get(node.textContent)
    if (key) node.textContent = t[key]
    else if (node.id==='signal' && liveStatus && (progress||active)) signal(liveStatus)
  }
  for (const walk of [book,undo?.book]) {
    if (walk) for (const card of walk.cards) if (card.sample) card.text = t.examples[card.sketch]
  }
  render(current,true)
  for (const row of el('recent').children) {
    const card = cards[row.dataset.index]
    if (!card) continue
    row.querySelector('strong').textContent = t.year(card.year)
    row.firstElementChild.replaceChildren(imageFor(card))
    row.lastElementChild.textContent = card.text
  }
  if (editor.open) {
    text('editTitle',book.cards.includes(editing) ? t.edit : t.add)
    if (!dirty && editing?.sample) el('words').value = editing.text
  }
  mapDialog.refresh(old.get(el('mapHelp').textContent)==='exampleWalk')
  if (locale!==code) message('online',t.noOffline)
}

function loadWalk(data) {
  notice()
  undo = null
  progress = null
  letter = data.letter
  mapDialog.draft = data.draft
  el('undoChange').hidden = true
  try {
    book = data.current ? validateBook(data.current,true) : null
    if (data.undo) {
      undo = {...data.undo,book:validateBook(data.undo.book,true)}
      el('undoChange').hidden = false
    }
  } catch (error) { storageError(error) }
  book ??= example()
  try {
    const saved = data.progress === undefined ? JSON.parse(localStorage.getItem('walk')) : data.progress
    if (saved != null) {
      const {route,cards} = timeline(book)
      if (!Number.isFinite(saved.position) || saved.position < 0 || saved.position > route.length ||
          !Number.isInteger(saved.next) || saved.next < 0 || saved.next >= cards.length) throw Error()
      progress = saved
    }
  } catch { message('notice',t.badProgress) }
  render(book.demo && book.cards.length ? 2 : 0)
  if (progress) {
    seek(progress.position/route.length,clamp(progress.next-1,0,cards.length-1))
    signal(()=>t.arrivals(progress.next))
  }
  restoreView()
  if (data.editing) openMemory(book.cards[data.editing.index],data.editing)
}

// A design change keeps the selected memory within the same tab.
function rememberView() {
  try { sessionStorage.setItem('lifemile.view',JSON.stringify({current,fraction,year:cards[current]?.year,size:cards.length})) } catch {}
}
function restoreView() {
  try {
    const v = JSON.parse(sessionStorage.getItem('lifemile.view'))
    sessionStorage.removeItem('lifemile.view')
    if (!progress && v?.size===cards.length && cards[v.current]?.year===v.year && Number.isFinite(v.fraction)) seek(v.fraction,v.current)
  } catch {}
}
function pending() {
  return active || saving>0 || readingFile || Boolean(storageFailure) ||
    Boolean(document.querySelector('dialog[open]')) || el('start').valueAsNumber!==book.start
}
async function returned(event) {
  if (!event.persisted || storageFailure) return
  // A cached document has its own IndexedDB revision, even in the same tab.
  // Keep open forms intact. A conflict still protects the newer saved copy.
  const lock = !pending()
  if (lock) document.body.inert = true
  try {
    const data = await restore(()=>!pending())
    if (data) loadWalk(data)
    else if (!pending()) restoreView()
  } catch (error) { storageError(error) }
  finally { if (lock) document.body.inert = false }
}

function init() {
  if (storageFailure) storageError(storageFailure)
  mapDialog = planner(path => replace({...book,path,demo:false},null,true,false),initial.draft,commit,()=>{
    remember({reopen:true})
    mapDialog.draft = null
    commit({draft:null,undo})
  })
  el('path').onclick = () => mapDialog.show(book)
  loadWalk(initial)
  initial = null
  window.addEventListener('pagehide',rememberView)
  window.addEventListener('pageshow',returned)
  const draw = () => { landscape(el('landscape')); drawTrail() }
  new ResizeObserver(draw).observe(el('landscape'))
  window.addEventListener('loadout-theme',draw)
  document.querySelector('[data-switch]').addEventListener('click',rememberView)
  mountFrame(t,{onLanguage:changeLanguage,pending})
  const menu = document.querySelector('[data-language]')
  for (const select of document.querySelectorAll('[data-dialog-language]')) {
    select.replaceChildren(...Array.from(menu.options,option => option.cloneNode(true)))
    select.onchange = () => changeLanguage(select.value)
  }
  frameLabels()
  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then(reg=>{
        if (!reg && !navigator.onLine) message('online',t.noOffline)
      }).catch(()=>message('online',t.noOffline))
    } else message('online',t.noOffline)
  } catch { message('online',t.noOffline) }
}
init()
