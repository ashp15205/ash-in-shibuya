import { streetGraph } from './streetGraph.js'
import { route } from './motion.js'
import { drivetrain } from './drivetrain.js'
import { stops } from './stops.js'

const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d')
const layer = document.createElement('canvas')
layer.width = canvas.width
layer.height = canvas.height
const map = layer.getContext('2d')
const destination = document.querySelector('#destination')
const mode = document.querySelector('#mode')
const button = document.querySelector('button')
const stats = document.querySelector('#stats')
const status = document.querySelector('#status')
for (const name of Object.keys(stops)) destination.add(new Option(name, name))

async function read(file) {
  const response = await fetch(new URL(file, import.meta.url))
  if (!response.ok) throw new Error(file)
  return response.json()
}

function start([roads, tags]) {
  const graphs = [true, false].map(car => streetGraph(roads, tags, car))
  let journey, engine, speed, travelled, frame, previous, scale, offset
  function line(points, width, color) {
    map.beginPath()
    for (const [x, z] of points) map.lineTo(x, z)
    map.lineWidth = width
    map.strokeStyle = color
    map.stroke()
  }

  function render() {
    ctx.drawImage(layer, 0, 0)
    const [x, z] = journey.at(travelled)
    ctx.beginPath()
    ctx.arc(x * scale + offset[0], z * scale + offset[1], 11, 0, Math.PI * 2)
    ctx.fillStyle = '#ff486b'
    ctx.fill()
    ctx.strokeStyle = 'white'
    ctx.lineWidth = 3
    ctx.stroke()
    stats.textContent = Math.ceil(journey.length - travelled) + ' m left · ' +
      Math.round(speed * 3.6) + ' km/h' + (mode.selectedIndex ? '' : ' · Gear ' + engine.gear)
  }

  function reset() {
    cancelAnimationFrame(frame)
    frame = speed = travelled = 0
    engine = drivetrain()
    const points = graphs[mode.selectedIndex].route([0, 0], stops[destination.value])
    button.disabled = points.length < 2
    button.textContent = 'Start'
    status.textContent = 'Route unavailable'
    if (button.disabled) return
    journey = route(points)
    const bounds = [0, 1].map(i => {
      const values = points.map(p => p[i])
      return [Math.min(...values), Math.max(...values)]
    })
    const [[left, right], [top, bottom]] = bounds
    scale = Math.min(1040 / (right - left), 640 / (bottom - top), 2.6)
    offset = [600 - (left + right) * scale / 2, 400 - (top + bottom) * scale / 2]
    map.resetTransform()
    map.fillStyle = '#101d2d'
    map.fillRect(0, 0, layer.width, layer.height)
    map.setTransform(scale, 0, 0, scale, ...offset)
    map.lineCap = map.lineJoin = 'round'
    for (const [, width, , path] of roads.axes)
      line(path, Math.max(1 / scale, width * .65), width > 10 ? '#526881' : '#2a4058')
    for (const path of tags.foot) line(path, 1 / scale, '#253e4b')
    line(points, 13 / scale, '#081222')
    line(points, 7 / scale, '#62efda')
    map.fillStyle = '#ffdb82'
    map.beginPath()
    map.arc(...points.at(-1), 14 / scale, 0, Math.PI * 2)
    map.fill()
    status.textContent = Math.round(journey.length) + ' m · Playback at 8× speed'
    render()
  }

  function step(now) {
    const dt = Math.min(.1, (now - previous) / 1000) * 8
    previous = now
    const remaining = journey.length - travelled
    const walk = mode.selectedIndex === 1
    const limit = Math.min(walk ? 1.45 : 18, Math.sqrt(8 * remaining))
    speed = Math.min(limit, speed + dt * (walk ? 2 : engine.step(speed, dt, true)))
    travelled = Math.min(journey.length, travelled + speed * dt)
    if (travelled === journey.length) {
      frame = speed = 0
      status.textContent = 'Arrived in ' + destination.value
      button.textContent = 'Replay'
    } else frame = requestAnimationFrame(step)
    render()
  }

  button.onclick = () => {
    if (frame) {
      cancelAnimationFrame(frame)
      frame = 0
      button.textContent = 'Resume'
    } else {
      if (travelled === journey.length) reset()
      button.textContent = 'Pause'
      previous = performance.now()
      frame = requestAnimationFrame(step)
    }
  }
  destination.onchange = mode.onchange = reset
  reset()
}
Promise.all([read('roads.json'), read('streetData.json')]).then(start).catch(() => {
  stats.textContent = 'Could not load routes. Run the local server and reload.'
})
