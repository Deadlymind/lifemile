import {distance, measure} from './walk.js'
import {startGPS, stopGPS, recorder, locate} from './gps.js'
import {maxPoints, maxDistance, validatePath, readGPX} from './book.js'
import {routeEditor} from './map.js'
import {t} from './words.js'

const el = id => document.getElementById(id)
const say = msg => { el('pathError').textContent = msg }

export function planner(apply, draft, commit, discard) {
  let points = [], removed, active = false, request=0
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
    el('restorePath').hidden = !removed || active
    el('clear').disabled = el('undo').disabled = !n || active
    el('apply').disabled = n < 2 || active
    el('pickPath').disabled = el('centre').disabled = el('locate').disabled = active
    el('record').textContent = active ? t.pauseRecord : n ? t.moreRecord : t.record
    el('mapHelp').textContent = active ? t.recording : t.hint
    map.update(points,active)
  }
  function changed() {
    request++
    draft = {points:points.slice(),removed}
    commit({draft})
    say('')
    render()
  }
  function append(point) {
    if (points.length && distance(points.at(-1),point) < 1) return say(t.duplicate)
    if (points.length >= maxPoints || measure([...points,point]).length > maxDistance) {
      if (active) stop()
      return say(t.badPath)
    }
    removed = null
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
    request++
    const record = recorder()
    active = true
    say(t.finding)
    render()
    startGPS(fix => {
      if (document.hidden) return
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
  el('undo').onclick = () => { removed = points.slice(); points.pop(); changed() }
  el('restorePath').onclick = () => { points = removed; removed = null; changed() }
  el('clear').onclick = () => { if (confirm(t.clearPath)) { removed = points; points=[]; changed() } }
  el('discard').onclick = () => {
    if (draft) discard()
    dialog.close()
  }
  el('pickPath').onclick = () => el('gpx').click()
  el('gpx').onchange = async event => {
    const file = event.target.files[0]
    if (!file || active) return
    event.target.value = ''
    const ticket = ++request
    say(t.reading)
    try {
      const line = await readGPX(file)
      if (request !== ticket || !dialog.open) return
      removed = points
      points = line
      map.fit(line)
      changed()
    } catch (error) {
      if (request === ticket) say(error.message)
    }
  }
  dialog.onclose = () => { if (!dialog.open) { request++; stop() } }
  el('apply').onclick = () => {
    try {
      validatePath(points)
      if (apply(points.slice())) {
        dialog.close()
      } else say(t.full)
    } catch (e) { say(e.message) }
  }
  return {
    refresh(example) {
      if (!dialog.open) return
      render()
      if (example) el('mapHelp').textContent = t.exampleWalk
    },
    get draft() { return draft },
    set draft(value) { draft=value },
    show(book,help) {
      request++
      if (active) stop()
      points = (draft?.points ?? draft ?? (book.demo ? [] : book.path)).slice()
      removed = draft?.removed
      say(draft ? t.draft : '')
      dialog.showModal()
      el('coords').open = false
      map.setCenter(points.at(-1) ?? book.path[0],15)
      render()
      if (help) el('mapHelp').textContent = help
    }
  }
}
