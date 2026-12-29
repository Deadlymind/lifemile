import {distance, measure} from './walk.js'
import {startGPS, stopGPS, recorder, locate} from './gps.js'
import {maxPoints, maxDistance, validatePath, store, load} from './book.js'
import {routeEditor} from './map.js'
import {t} from './en.js'

const el = id => document.getElementById(id)
const say = msg => { el('pathError').textContent = msg }

export async function planner(apply, storageError) {
  let points = [], draft, active = false
  try { draft = await load('draft') } catch { storageError() }
  const dialog = el('planner')
  const map = routeEditor(el('map'), append, msg => {
    el('mapStatus').textContent = msg
    el('retry').hidden = msg !== t.noMap
  }, ([x,y]) => {
    if (!el('coords').open) {
      el('lat').value = y.toFixed(6)
      el('lng').value = x.toFixed(6)
    }
  })

  function render() {
    const n = points.length
    el('points').textContent = t.drawn(n,measure(points).length)
    el('clear').disabled = el('undo').disabled = !n || active
    el('apply').disabled = n < 2 || active
    el('centre').disabled = el('locate').disabled = active
    el('record').textContent = active ? t.pauseRecord : n ? t.moreRecord : t.record
    el('mapHelp').textContent = active ? t.recording : t.hint
    map.update(points,active)
  }
  function saveDraft(value) {
    draft = value
    store('draft',value).catch(storageError)
  }
  function changed() {
    saveDraft(points)
    say('')
    render()
  }
  function append(point) {
    if (points.length && distance(points.at(-1),point) < 1) return say(t.duplicate)
    if (points.length >= maxPoints || measure([...points,point]).length > maxDistance) {
      if (active) stop()
      return say(t.badPath)
    }
    points.push(point)
    changed()
  }
  function stop() {
    if (active) stopGPS()
    active = false
    render()
  }
  el('record').onclick = () => {
    if (active) {
      stop()
      say(t.endRecord)
      return
    }
    const record = recorder()
    active = true
    say(t.finding)
    render()
    startGPS(fix => {
      const point = record(fix,points)
      if (!point) return
      map.setCenter(point,16)
      append(point)
    },say, msg => { stop(); say(msg) })
  }
  el('in').onclick = () => map.zoomBy(1)
  el('out').onclick = () => map.zoomBy(-1)
  el('centre').onclick = map.addCenter
  el('retry').onclick = map.retry
  el('locate').onclick = () => {
    say(t.finding)
    locate(({point}) => {
      if (dialog.open && !active) {
        map.setCenter(point,16)
        say('')
      }
    },say)
  }
  el('centreForm').onsubmit = e => {
    e.preventDefault()
    el('coords').open = false
    map.setCenter([+el('lng').value,+el('lat').value],16)
  }
  el('undo').onclick = () => { points.pop(); changed() }
  el('clear').onclick = () => { if (confirm(t.clearPath)) { points=[]; changed() } }
  el('discard').onclick = () => {
    saveDraft(null)
    dialog.close()
  }
  dialog.onclose = stop
  el('apply').onclick = () => {
    try {
      validatePath(points)
      if (apply(points.slice())) {
        saveDraft(null)
        dialog.close()
      } else say(t.full)
    } catch (e) { say(e.message) }
  }
  return {
    clear:() => saveDraft(null),
    show(book,help) {
      points = draft ?? (book.demo ? [] : book.path.slice())
      say(draft ? t.draft : '')
      dialog.showModal()
      el('coords').open = false
      map.setCenter(points.at(-1) ?? book.path[0],15)
      render()
      if (help) el('mapHelp').textContent = help + ' ' + t.hint
    }
  }
}
