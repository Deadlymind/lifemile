import assert from 'node:assert/strict'
import {measure, LiveWalk, place} from '../src/walk.js'

// Only the clock is synthetic. Run the production frame and timeout callbacks
// at their deadlines, even while GPS is unavailable. Allow a full 30 Hz frame
// for each paint. Display time is measured at the actual presentation callback.
function virtualClock() {
  let now = 0
  const tasks = new Set()
  function delay(ms,callback) {
    const task = {at:now+ms,callback}
    tasks.add(task)
    return () => tasks.delete(task)
  }
  return {
    delay, frame:callback => delay(1000/30,callback),
    get time() { return now/1000 },
    advance(seconds) {
      const target = seconds*1000
      while (tasks.size) {
        const first = [...tasks].sort((a,b)=>a.at-b.at)[0]
        if (first.at > target) break
        tasks.delete(first)
        now = first.at
        first.callback()
      }
      now = target
    }
  }
}

let seed = 7741
const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32)
const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.sin(random() * Math.PI * 2)
const rad = Math.PI / 180

// Independent spherical forward solution for the ground truth and error.
function move([lng, lat], length, direction) {
  const a = lat * rad, d = length / 6371000
  const b = Math.asin(Math.sin(a) * Math.cos(d) + Math.cos(a) * Math.sin(d) * Math.cos(direction))
  const c = Math.atan2(Math.sin(direction) * Math.sin(d) * Math.cos(a), Math.cos(d) - Math.sin(a) * Math.sin(b))
  return [lng + c / rad, b / rad]
}

const errors = []
let queued = 0
let nextJump, jumps = 0, readings = 0, gaps = 0, missedSeconds = 0, noise = 0
for (let trial = 0; trial < 300; trial++) {
  const origin = [random() * 340 - 170, random() * 140 - 70]
  const initial = random() * 2 * Math.PI
  const points = [origin]
  const bearings = []
  for (let i = 0; i < 40; i++) {
    const dir = initial + (trial % 3 === 0 ? Math.floor(i / 10) * Math.PI / 2 :
      trial % 3 === 1 ? Math.sin(i / 6) * 1.75 : (random() - .5) * 2.8)
    bearings.push(dir)
    points.push(move(points.at(-1), 50, dir))
  }
  const route = measure(points)
  assert.ok(Math.abs(route.length - 2000) < 1e-4)
  const years = Array.from({length: 81}, (_, i) => 1946 + i)
  const stops = place(years, 1946, 2026, route.length)
  const clock = virtualClock()
  const distanceAt = [], opened = [], displayTimes = [], triggerTimes = []
  const walk = new LiveWalk(route, stops, {}, index => {
    opened.push(index)
    displayTimes.push(clock.time)
  },clock)
  const turn = 250 + random() * 1450
  const back = 50 + random() * 150
  // Spread outages over the whole walked distance, including the return.
  const total = 2000 + back * 2
  const outages = [0, 1, 2].map(i => i * total / 3 + random() * (total / 3 - 74))
  let travelled = 0, wait = 0, speed = 0, until = -1
  for (let time = 0; wait <= 20; time++) {
    assert.ok(time < 4000)
    if (time % 23 === 0) speed = 1 + random()
    const d = Math.min(2000, travelled <= turn ? travelled :
      travelled <= turn + back ? 2 * turn - travelled : travelled - 2 * back)
    distanceAt.push(d)
    clock.advance(time)
    if (d === 2000) wait++
    if (travelled >= outages[0]) {
      until = time + 30
      gaps++
      outages.shift()
    }
    travelled += speed * (.9 + .2 * random())
    if (time < until) {
      missedSeconds++
      continue
    }
    const i = Math.min(39, Math.floor(d / 50))
    const actual = move(points[i], d - i * 50, bearings[i])
    const error = Math.hypot(normal() * 5, normal() * 5)
    noise += error
    let fix = move(actual, error, random() * 2 * Math.PI)
    // One outlier at a random time in every block of 100 readings.
    if (readings % 100 === 0) nextJump = readings + Math.floor(random() * 100)
    if (readings++ === nextJump) {
      fix = move(fix, 20 + 10 * random(), random() * 2 * Math.PI)
      jumps++
    }
    walk.fix(time,fix)
    while (triggerTimes.length < walk.walker.next) triggerTimes.push(time)
  }
  assert.deepEqual(opened, years.map((_, i) => i), 'order and count on walk ' + trial)
  for (const index of opened) {
    const time = displayTimes[index]
    assert.ok(time > triggerTimes[index])
    if (time - triggerTimes[index] > .1) queued++
    if (index) assert.ok(time > displayTimes[index-1])
    const second = Math.floor(time)
    const f = time-second
    assert.ok(second+1 < distanceAt.length)
    const actual = (1-f)*distanceAt[second] + f*distanceAt[second+1]
    errors.push(Math.abs(actual - index * 25))
  }
}

assert.equal(errors.length,24300)
assert.ok(queued > 0)
assert.equal(gaps, 900)
assert.equal(missedSeconds, 27000)
assert.ok(Math.abs(jumps / readings - .01) < .00001)
assert.ok(noise / readings > 6)
errors.sort((a, b) => a - b)
const hits = errors.filter(e => e <= 15).length
console.log({walks: 300, readings, jumps, gaps, missedSeconds, meanRadialNoise: noise / readings,
  opened: errors.length, queued, hits, percent: 100 * hits / errors.length,
  p95: errors[Math.ceil(.95 * errors.length) - 1], max: errors.at(-1)})
assert.ok(hits / errors.length >= .95)

