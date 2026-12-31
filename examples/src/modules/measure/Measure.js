import { Matrix4, Vector2, Vector3 } from 'three'

import { types } from './types/index.js'
import { meters } from './types/geometry.js'

/** Draw measurements on a map using a caller-provided local point picker. */
export default class Measure {
  static get types() {
    return types
  }

  constructor(mapScene, { anchor, pick, onChange, toGeographic }) {
    this._scene = mapScene
    this._anchor = anchor
    this._pick = pick
    this._toGeographic = toGeographic
    this._onChange = onChange
    this._mode = 'distance'
    this._points = []
    this._completed = []
    this._cursor = null
    this._matrix = new Matrix4()
    this._lastMatrix = new Matrix4()
    this._canvas = document.createElement('canvas')
    this._canvas.style.cssText = 'position:absolute;inset:0;pointer-events:none'
    this._ctx = this._canvas.getContext('2d')
    const map = mapScene.map
    map.getCanvasContainer().append(this._canvas)
    this._onMove = ({ point }) => {
      if (!this._points.length || map.isMoving()) return
      this._cursor = point
      this._dirty = true
    }
    this._hideCursor = () => {
      this._cursor = null
      this._dirty = true
    }
    this._onClick = ({ point }) => {
      const points = this._points
      if (points.length) {
        const last = this._project(points.at(-1))
        if (last && last.distanceTo(point) < 4) return
        const first = this._project(points[0])
        if (
          types[this._mode].closed &&
          this._ready() &&
          first?.distanceTo(point) < 10
        ) {
          this.finish()
          return
        }
      }
      const position = this._pick(point)
      if (!position) {
        this._notify('No hit. Click the model surface.')
        return
      }
      points.push(position.clone())
      if (types[this._mode].fixed && this._ready()) {
        this.finish()
        return
      }
      this._notify()
    }
    this._onFinish = (event) => {
      if (!this._points.length) return
      event.preventDefault()
      this.finish()
    }
    this._onKey = (event) => {
      if (event.key === 'Escape') {
        this._points = []
        this._notify()
      } else if (event.key === 'Enter') this.finish()
    }
    this._render = this._draw.bind(this)
    map.on('click', this._onClick)
    map.on('mousemove', this._onMove)
    map.on('mouseout', this._hideCursor)
    map.on('movestart', this._hideCursor)
    map.on('contextmenu', this._onFinish)
    map.on('dblclick', this._onFinish)
    map.getCanvas().addEventListener('keydown', this._onKey)
    mapScene.on('postRender', this._render)
    this._notify()
  }

  _ready() {
    return this._points.length >= types[this._mode].min
  }

  _notify(message, value) {
    this._hideCursor()
    const count = this._points.length
    const ready = this._ready()
    const type = types[this._mode]
    let hint = type.first || 'Click the model to start.'
    if (ready) {
      hint = type.closed
        ? 'Click the first point to close or right-click to finish.'
        : 'Add points or right-click to finish.'
    } else if (count) {
      hint = (count === 2 && type.last) || type.next || 'Click the next point.'
    }
    this._onChange({
      mode: this._mode,
      ready,
      count,
      empty: !count && !this._completed.length,
      value: value ?? (ready ? type.calculate(this._points).value : ''),
      hint: message || hint,
    })
    this._scene.map.triggerRepaint()
  }

  /** Switch tools, preserving completed measurements. */
  start(mode) {
    if (!Object.hasOwn(types, mode))
      throw new RangeError('Unknown measurement type')
    if (this._mode !== mode) {
      if (this._ready()) this.finish()
      this._points = []
      this._mode = mode
      this._notify()
    }
  }

  /** Finish the current line or polygon and allow another measurement. */
  finish() {
    if (!this._ready()) return
    const result = types[this._mode].calculate(this._points, this._toGeographic)
    this._completed.push({ mode: this._mode, points: this._points, result })
    this._points = []
    this._notify('Click to start another measurement.', result.value)
  }

  /** Remove the last vertex or reopen the last completed measurement. */
  undo() {
    if (this._points.length) this._points.pop()
    else if (this._completed.length) {
      const last = this._completed.pop()
      this._mode = last.mode
      this._points = last.points
      if (types[last.mode].fixed) this._points.pop()
    }
    this._notify()
  }

  /** Remove all measurements. */
  clear() {
    this._points = []
    this._completed = []
    this._notify()
  }

  _project(position) {
    const p = new Vector3().copy(position).applyMatrix4(this._matrix)
    if (Math.abs(p.z) > 1) return null
    return new Vector2(
      ((1 + p.x) * this._width) / 2,
      ((1 - p.y) * this._height) / 2
    )
  }

  _draw() {
    const { camera, map } = this._scene
    const { clientWidth: w, clientHeight: h } = map.getCanvas()
    const ratio = window.devicePixelRatio
    this._matrix
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .multiply(this._anchor.matrixWorld)
    if (w !== this._width || h !== this._height || ratio !== this._ratio) {
      this._width = w
      this._height = h
      this._ratio = ratio
      this._canvas.width = w * ratio
      this._canvas.height = h * ratio
      this._canvas.style.width = w + 'px'
      this._canvas.style.height = h + 'px'
      this._ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    } else if (!this._dirty && this._matrix.equals(this._lastMatrix)) return
    this._lastMatrix.copy(this._matrix)
    this._dirty = false
    this._ctx.clearRect(0, 0, w, h)
    for (const { mode, points, result } of this._completed)
      this._shape(mode, points, null, result)
    if (this._points.length) this._shape(this._mode, this._points, this._cursor)
  }

  _label(text, point, total = false) {
    const ctx = this._ctx
    ctx.font = '600 12px system-ui'
    const width = ctx.measureText(text).width + 14
    ctx.fillStyle = total ? '#0759ad' : '#102339e6'
    ctx.beginPath()
    ctx.roundRect(point.x - width / 2, point.y - 11, width, 22, 5)
    ctx.fill()
    ctx.fillStyle = 'white'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, point.x, point.y)
  }

  _line(path, dashed = false, fill = false) {
    if (path.includes(null)) return
    const ctx = this._ctx
    ctx.beginPath()
    ctx.setLineDash(dashed ? [6, 5] : [])
    ctx.moveTo(path[0].x, path[0].y)
    for (const p of path.slice(1)) ctx.lineTo(p.x, p.y)
    if (fill) {
      ctx.closePath()
      ctx.fillStyle = '#168aff40'
      ctx.fill()
    }
    ctx.stroke()
    ctx.setLineDash([])
  }

  _shape(mode, points, cursor, result) {
    const ctx = this._ctx
    const type = types[mode]
    const screen = points.map((p) => this._project(p))
    if (screen.includes(null)) return
    const first = screen[0]
    const last = screen.at(-1)
    const start = points[0]
    const midpoint = (a, b) => a.clone().lerp(b, 0.5)
    ctx.lineWidth = 3
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#168aff'
    if (!result && points.length >= type.min) result = type.calculate(points)
    if (mode !== 'height' && mode !== 'circle') {
      this._line(screen, false, type.closed && !!result)
    }
    if (cursor) {
      const preview = [last, cursor]
      if (type.closed && screen.length > 1) preview.push(first)
      this._line(preview, true)
    }
    if (result) {
      let label = result.label || result.value
      let at = midpoint(first, last)
      if (result.segments) {
        result.segments.forEach((length, i) => {
          const a = screen[i],
            b = screen[i + 1]
          if (a.distanceTo(b) >= 85 || screen.length === 2) {
            this._label(meters(length), midpoint(a, b))
          }
        })
        label = screen.length > 2 ? 'Total ' + result.value : ''
        at = new Vector2(last.x, last.y - 25)
      } else if (type.closed) {
        at = screen
          .reduce((s, p) => s.add(p), new Vector2())
          .divideScalar(screen.length)
      } else if (result.corner) {
        const corner = this._project(result.corner)
        if (corner) {
          ctx.strokeStyle = '#ffad28'
          this._line([first, corner], true)
          this._line([corner, last], mode !== 'height')
          if (mode === 'height') {
            at = midpoint(corner, last)
            at.x += last.x > this._width - 136 ? -68 : 68
          }
          if (mode === 'triangle') {
            // Keep the three readings legible even when viewed edge-on.
            const centers = [
              midpoint(first, corner).add(
                new Vector2(0, corner.y < last.y ? -18 : 18)
              ),
              midpoint(corner, last).add(
                new Vector2(last.x < first.x ? -60 : 60, 0)
              ),
              at.clone().add(new Vector2(0, corner.y < last.y ? 18 : -18)),
            ]
            const separate = centers.every((p, i) =>
              centers
                .slice(i + 1)
                .every(
                  (q) => Math.abs(p.x - q.x) > 148 || Math.abs(p.y - q.y) > 24
                )
            )
            result.labels.forEach((text, i) => {
              const anchor = separate
                ? centers[i]
                : new Vector2(at.x, at.y + (i - 1) * 24)
              this._label(text, anchor, i === 2)
            })
            label = ''
          }
        }
      } else if (mode === 'position') {
        at.y -= 24
        at.x = Math.max(122, Math.min(this._width - 122, at.x))
      } else if (mode === 'angle' || mode === 'horizontalAngle') {
        const vertex = screen[1]
        const u = first.clone().sub(vertex)
        const v = last.clone().sub(vertex)
        const radius = Math.min(26, u.length() / 2, v.length() / 2)
        const angle = Math.atan2(u.cross(v), u.dot(v))
        ctx.beginPath()
        ctx.arc(
          vertex.x,
          vertex.y,
          radius,
          u.angle(),
          u.angle() + angle,
          angle < 0
        )
        ctx.stroke()
        at = new Vector2(vertex.x, vertex.y - 29)
      } else if (mode === 'heading' && result.length) {
        const north = this._project({
          x: start.x,
          y: start.y + result.length,
          z: start.z,
        })
        if (north) {
          this._line([first, north], true)
          this._label('N', north)
        }
      } else if (mode === 'circle') {
        const ring = Array.from({ length: 96 }, (_, i) => {
          const t = (2 * Math.PI * i) / 96
          return this._project({
            x: start.x + result.radius * Math.cos(t),
            y: start.y + result.radius * Math.sin(t),
            z: start.z,
          })
        })
        this._line(ring, false, true)
        const edge = this._project({ ...points[1], z: start.z })
        this._line([first, edge])
        this._line([edge, last], true)
        at = new Vector2(first.x, first.y - 23)
      }
      if (label) this._label(label, at, true)
    }
    ctx.strokeStyle = 'white'
    ctx.lineWidth = 2
    for (const p of screen) {
      ctx.beginPath()
      ctx.arc(p.x, p.y, p === first ? 5 : 4, 0, Math.PI * 2)
      ctx.fillStyle = '#0874c9'
      ctx.fill()
      ctx.stroke()
    }
  }

  /** Remove the overlay and its map listeners. */
  dispose() {
    const map = this._scene.map
    map.off('click', this._onClick)
    map.off('mousemove', this._onMove)
    map.off('mouseout', this._hideCursor)
    map.off('movestart', this._hideCursor)
    map.off('contextmenu', this._onFinish)
    map.off('dblclick', this._onFinish)
    map.getCanvas().removeEventListener('keydown', this._onKey)
    this._scene.off('postRender', this._render)
    this._canvas.remove()
  }
}
