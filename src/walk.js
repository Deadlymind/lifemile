const rad = Math.PI / 180
const metre = 6371000 * rad
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value))
const longitude = d => d > 180 ? d - 360 : d < -180 ? d + 360 : d

// All points are [longitude, latitude]. Distances along the route use the
// haversine formula. For a GPS fix, project onto the local tangent of each
// plausible segment rather than adding distances between noisy reports.
export function distance([lng, lat], [x, y]) {
  const a = Math.sin(rad * (lat - y) / 2) ** 2 +
    Math.cos(rad * lat) * Math.cos(rad * y) * Math.sin(rad * (lng - x) / 2) ** 2
  return 12742000 * Math.asin(Math.sqrt(Math.min(a, 1)))
}

export function measure(points) {
  let length = 0
  const segments = []
  for (let i = 1; i < points.length; i++) {
    const [lng, lat] = points[i - 1]
    const size = distance(points[i - 1], points[i])
    if (size < .01) continue
    const dx = longitude(points[i][0] - lng)
    const dy = points[i][1] - lat
    const east = metre * Math.cos(rad * (lat + dy / 2))
    const x = dx * east
    const y = dy * metre
    segments.push({lng, lat, dx, dy, size, start: length, east, x, y})
    length += size
  }
  function at(d) {
    const s = segments.find(seg => seg.start + seg.size >= d) ?? segments.at(-1)
    if (!s) return points[0]
    const t = clamp((d - s.start) / s.size, 0, 1)
    return [longitude(s.lng + t * s.dx), s.lat + t * s.dy]
  }
  function project([lng, lat], previous, reach) {
    let best = Infinity, match = null
    for (const s of segments) {
      if (s.start > previous + reach) break
      if (s.start + s.size < previous - reach) continue
      const x = longitude(lng - s.lng) * s.east
      const y = (lat - s.lat) * metre
      const t = clamp((x * s.x + y * s.y) / (s.x ** 2 + s.y ** 2), 0, 1)
      const d = s.start + t * s.size
      const offset = Math.hypot(x - t * s.x, y - t * s.y)
      if (Math.abs(d - previous) > reach || offset > 25) continue
      const score = offset + Math.min(7, .12 * Math.abs(d - previous))
      if (score < best) {
        best = score
        match = d
      }
    }
    return match
  }
  return {length, at, project}
}

export function place(years, start, end, length) {
  return years.map(year => length * ((year - start) / (end - start)))
}

// Arrival indices advance only once, while the actual walker can go back.
// A rolling median dampens jumps. Expire stale samples across signal gaps.
export class Walker {
  constructor(route, stops, {position = 0, next = 0} = {}) {
    this.route = route
    this.stops = stops
    this.position = position
    this.next = next
    this.samples = []
  }

  fix(time, point) {
    if (time <= this.time) return []
    const reach = this.time == null ? 85 : 28 + (time - this.time) * 4
    // Try the nearby branch first. If lost, rejoin on the nearest part of
    // the route after several misses, including past a tight hairpin.
    const local = this.route.project(point, this.position, reach)
    const value = local ?? (time - this.time > 5 ? this.route.project(point, this.position, Infinity) : null)
    this.offPath = value == null
    if (this.offPath) return []
    this.time = time
    this.samples = this.samples.filter(p => time - p.time <= 8).slice(-4)
    this.samples.push({time, value})
    const ordered = this.samples.map(p => p.value).sort((a, b) => a - b)
    const mid = Math.floor(ordered.length / 2)
    this.position = (ordered[mid] + ordered[ordered.length - 1 - mid]) / 2
    const arrivals = []
    if (ordered.length < 2) return arrivals
    while (this.next < this.stops.length) {
      const d = this.stops[this.next]
      // At the end projection clips at the final point, so waiting for
      // exactly 100% would miss a walker standing still in GPS noise.
      if (d > this.position + (d === this.route.length ? 6 : 3)) break
      arrivals.push(this.next++)
    }
    if (this.next === this.stops.length) this.position = this.route.length
    return arrivals
  }
}

// The walk and its simulation both drive the same presentation queue. A fix
// can jump over several years. Show every one on its own frame and keep the
// chimes distinct without making later memories wait for a long slideshow.
const screenClock = {
  frame(callback) {
    const id = requestAnimationFrame(callback)
    return () => cancelAnimationFrame(id)
  },
  delay(ms,callback) {
    const id = setTimeout(callback,ms)
    return () => clearTimeout(id)
  }
}

export class LiveWalk {
  constructor(route, stops, progress, display, clock = screenClock) {
    this.walker = new Walker(route,stops,progress)
    this.expected = route.at(this.walker.position)
    this.display = display
    this.clock = clock
    this.queue = []
    this.shown = this.walker.next
    this.stopped = false
  }

  fix(time,point) {
    if (this.stopped) return
    if (this.expected) {
      const away = distance(point,this.expected)
      if (away > 30) return away
      this.expected = null
    }
    this.queue.push(...this.walker.fix(time,point))
    this.present()
  }

  present() {
    if (this.hidden || this.cancel || !this.queue.length || this.stopped) return
    this.cancel = this.clock.frame(() => {
      const index = this.queue.shift()
      this.shown = index + 1
      this.display(index,this.walker.position)
      if (this.stopped || this.shown === this.walker.stops.length) return
      this.cancel = this.clock.delay(650, () => {
        this.cancel = null
        this.present()
      })
    })
  }

  suspend(hidden) {
    this.hidden = hidden
    if (hidden) {
      this.cancel?.()
      this.cancel = null
    } else this.present()
  }

  stop() {
    this.cancel?.()
    this.stopped = true
    this.queue.length = 0
  }
}
