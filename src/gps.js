import {t} from './words.js'
import {distance} from './walk.js'

let watch, wake, current = 0, audio

export function enableSound() {
  try {
    audio ??= new AudioContext()
    audio.resume().catch(() => {})
  } catch {}
}

export function chime() {
  if (audio?.state !== 'running') return
  const when = audio.currentTime
  const bell = audio.createOscillator()
  const level = audio.createGain()
  bell.frequency.value = 880
  level.gain.setValueAtTime(.001,when)
  level.gain.exponentialRampToValueAtTime(.22,when+.018)
  level.gain.exponentialRampToValueAtTime(.001,when+.85)
  bell.connect(level).connect(audio.destination)
  bell.start()
  bell.stop(when+.9)
}

async function keepAwake(token) {
  if (!navigator.wakeLock || document.hidden || wake) return
  try {
    const lock = await navigator.wakeLock.request('screen')
    if (token !== current || watch == null || wake) await lock.release()
    else {
      wake = lock
      lock.addEventListener('release', () => { if (wake === lock) wake = null })
    }
  } catch {}
}

document.addEventListener('visibilitychange', () => {
  if (watch != null) keepAwake(current)
})

export function stopGPS() {
  current++
  if (watch != null) navigator.geolocation.clearWatch(watch)
  watch = null
  wake?.release().catch(() => {})
  wake = null
}

function read(pos) {
  const {latitude,longitude,accuracy} = pos.coords
  return {point:[longitude,latitude], accuracy, time:pos.timestamp/1000}
}

export function locate(ready, failed) {
  if (!navigator.geolocation) return failed(t.denied)
  navigator.geolocation.getCurrentPosition(pos => ready(read(pos)),
    e => failed(e.code === 1 ? t.denied : t.noFix), {enableHighAccuracy:true, timeout:15000})
}

export function startGPS(update, message, failed) {
  stopGPS()
  const token = current
  if (!navigator.geolocation) return failed(t.denied)
  watch = navigator.geolocation.watchPosition(pos => {
    if (token !== current) return
    const fix = read(pos)
    if (fix.accuracy > 40 || Math.abs(fix.point[1]) > 85) return message(t.weak)
    update(fix)
  }, e => {
    if (token !== current) return
    if (e.code === 1) failed(t.denied)
    else message(t.noFix)
  }, {enableHighAccuracy:true,maximumAge:0,timeout:15000})
  keepAwake(token)
}

// Retain the latest five fixes while recording. Ignore small hops around
// the same spot. A restart begins a fresh window at the end of the draft.
export function recorder() {
  let readings = []
  return ({point,time}, path) => {
    readings = readings.filter(v => time-v.time < 12).slice(-4)
    readings.push({point,time})
    if (!path.length) return point
    if (readings.length < 3) return null
    const candidate = [0,1].map(i => readings.map(v => v.point[i])
      .sort((a,b) => a-b)[Math.floor(readings.length/2)])
    return distance(path.at(-1),candidate) >= 9 ? candidate : null
  }
}

// Some platform voices use a network service. Always select an explicit
// local voice for the page language, even when the default is remote.
export function narrate(card, language, unavailable) {
  try {
    const voice = speechSynthesis.getVoices().find(v =>
      v.localService && v.lang.toLowerCase().split(/[-_]/)[0] === language)
    if (!voice) return unavailable()
    const line = new SpeechSynthesisUtterance(t.narration(card.year,card.text))
    line.voice = voice
    line.lang = voice.lang
    line.onerror = event => {
      if (!['interrupted','canceled'].includes(event.error)) unavailable()
    }
    speechSynthesis.speak(line)
  } catch { unavailable() }
}

export function silence() {
  try { speechSynthesis.cancel() } catch {}
}
