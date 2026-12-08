import { useEffect, useRef } from 'react'
import { leftLyricLines, rightLyricLines } from './homeLyricLines.js'
import './WaveVortex.css'

const lyricRows = Array.from(
  { length: Math.max(leftLyricLines.length, rightLyricLines.length) },
  (_, index) =>
    [leftLyricLines[index], rightLyricLines[index]]
      .filter(Boolean)
      .join('     '),
)

function createRowStream(line, columnCount) {
  const cycle = line ? `${line}   ` : ' '
  return cycle.repeat(Math.ceil(columnCount / cycle.length) + 1)
}

function createSourceGrid(rowCount, columnCount) {
  const middleStart = Math.floor(rowCount / 4)
  const middleEnd = Math.floor((3 * rowCount) / 4)

  return Array.from({ length: rowCount }, (_, row) => {
    const line = lyricRows[row] ?? ''
    const isMiddleBand = row >= middleStart && row < middleEnd
    const text = isMiddleBand ? line : createRowStream(line, columnCount)

    return text.slice(0, columnCount).padEnd(columnCount, ' ')
  })
}

function positiveModulo(value, divisor) {
  return ((value % divisor) + divisor) % divisor
}

function sampleSourceGrid(sourceGrid, column, row) {
  const rowCount = sourceGrid.length
  const columnCount = sourceGrid[0].length
  const left = Math.floor(column)
  const top = Math.floor(row)
  const fractionX = column - left
  const fractionY = row - top
  let bestCharacter = ' '
  let bestWeight = -1

  for (let rowOffset = 0; rowOffset <= 1; rowOffset += 1) {
    const sourceLine = sourceGrid[positiveModulo(top + rowOffset, rowCount)]

    for (let columnOffset = 0; columnOffset <= 1; columnOffset += 1) {
      const character =
        sourceLine[positiveModulo(left + columnOffset, columnCount)]
      const weight =
        (columnOffset ? fractionX : 1 - fractionX) *
        (rowOffset ? fractionY : 1 - fractionY)

      if (character !== ' ' && weight > bestWeight) {
        bestCharacter = character
        bestWeight = weight
      }
    }
  }

  return bestCharacter
}

function getFontSize(width, height) {
  const preferred = Math.min(width * 0.009, height * 0.0105)
  return Math.max(5.6, Math.min(preferred, 11.52))
}

function WaveVortex() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas) return undefined
    if (!context) throw new Error('Unable to initialize the lyric vortex canvas.')

    let frameId
    let startTime
    let lastFrameTime = 0
    let width = 0
    let height = 0
    let pixelRatio = 1
    let fontSize = 0
    let characterWidth = 0
    let lineHeight = 0
    let columns = 0
    const rows = lyricRows.length
    let centerColumn = 0
    let centerRow = 0
    let radiusX = 0
    let radiusY = 0
    let mobile = false
    let sourceGrid = []
    let cells = []
    let rings = new Map()
    let logoTextBounds = null
    let lastLogoMeasure = 0

    const render = (time) => {
      frameId = window.requestAnimationFrame(render)
      if (time - lastFrameTime < 1000 / 30) return
      lastFrameTime = time

      const nextWidth = canvas.clientWidth
      const nextHeight = canvas.clientHeight
      if (nextWidth === 0 || nextHeight === 0) return

      const nextPixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      if (
        nextWidth !== width ||
        nextHeight !== height ||
        nextPixelRatio !== pixelRatio
      ) {
        width = nextWidth
        height = nextHeight
        pixelRatio = nextPixelRatio
        canvas.width = Math.round(width * pixelRatio)
        canvas.height = Math.round(height * pixelRatio)
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

        fontSize = getFontSize(width, height)
        context.font = `${fontSize}px Menlo, Consolas, "Liberation Mono", monospace`
        characterWidth = context.measureText('M').width
        lineHeight = height / rows
        columns = Math.max(1, Math.ceil(width / characterWidth))
        sourceGrid = createSourceGrid(rows, columns)

        const homePage = canvas.parentElement?.parentElement
        const homeBounds = homePage?.getBoundingClientRect()
        const centerX = homeBounds
          ? homeBounds.left + homeBounds.width / 2
          : width / 2
        const centerY = homeBounds
          ? homeBounds.top + homeBounds.height / 2
          : height / 2
        centerColumn = centerX / characterWidth
        centerRow = centerY / lineHeight
        mobile = width <= 768
        radiusX = columns * (mobile ? 0.3 : 0.15)
        radiusY = rows * (mobile ? 0.16 : 0.08)

        rings = new Map()
        cells = Array.from({ length: rows * columns }, (_, index) => {
          const column = index % columns
          const row = Math.floor(index / columns)
          const x = (column - centerColumn) / radiusX
          const y = (row - centerRow) / radiusY
          const radius = Math.hypot(x, y)
          const band = Math.round(radius * 50)
          let ring = rings.get(band)

          if (!ring) {
            ring = {
              twist: 1.5 * Math.exp(-3 * radius),
              speed: Math.exp(-band / 50),
            }
            rings.set(band, ring)
          }

          return { x, y, ring }
        })
      }

      if (time - lastLogoMeasure > 200) {
        const homePage = canvas.parentElement?.parentElement
        const logo = homePage?.querySelector('.home-ascii')
        if (logo) {
          const range = document.createRange()
          range.selectNodeContents(logo)
          const bounds = range.getBoundingClientRect()
          logoTextBounds = {
            left: bounds.left,
            top: bounds.top,
            width: bounds.width,
            height: bounds.height,
          }
        }
        lastLogoMeasure = time
      }

      const elapsed = (time - startTime) / 1000
      const slowStartDuration = 1.5
      const initialPhaseSpeed = 0.6
      const timeAfterSlowStart = Math.max(0, elapsed - slowStartDuration)
      const easedElapsed =
        timeAfterSlowStart - 0.75 * (1 - Math.exp(-timeAfterSlowStart))
      const tail = Math.max(0, easedElapsed - 0.3)
      const startupPhase =
        30 * Math.min(easedElapsed, 0.3) +
        28.5 * (1 - Math.exp(-tail)) +
        1.5 * tail
      const phase =
        elapsed <= slowStartDuration
          ? elapsed * initialPhaseSpeed
          : slowStartDuration * initialPhaseSpeed + startupPhase

      for (const ring of rings.values()) {
        const target =
          ring.twist + phase * (mobile ? 0.4 : 1) * ring.speed
        ring.angle =
          ring.angle === undefined
            ? target
            : ring.angle + 0.15 * (target - ring.angle)
        ring.cosine = Math.cos(ring.angle)
        ring.sine = Math.sin(ring.angle)
      }

      context.clearRect(0, 0, width, height)
      context.font = `${fontSize}px Menlo, Consolas, "Liberation Mono", monospace`
      context.fillStyle = 'rgba(244, 244, 245, 0.62)'
      context.textAlign = 'center'
      context.textBaseline = 'middle'

      for (let row = 0; row < rows; row += 1) {
        const y = (row + 0.5) * lineHeight

        for (let column = 0; column < columns; column += 1) {
          const { x, y: normalizedY, ring } = cells[row * columns + column]
          const sourceColumn =
            centerColumn +
            radiusX * (x * ring.cosine - normalizedY * ring.sine)
          const sourceRow =
            centerRow +
            radiusY * (x * ring.sine + normalizedY * ring.cosine)
          const character = sampleSourceGrid(
            sourceGrid,
            sourceColumn,
            sourceRow,
          )

          if (character !== ' ') {
            context.fillText(
              character,
              (column + 0.5) * characterWidth,
              y,
            )
          }
        }
      }

      if (logoTextBounds) {
        context.clearRect(
          logoTextBounds.left,
          logoTextBounds.top,
          logoTextBounds.width,
          logoTextBounds.height,
        )
      }
    }

    startTime = performance.now()
    frameId = window.requestAnimationFrame(render)

    return () => window.cancelAnimationFrame(frameId)
  }, [])

  return (
    <div className="wave-vortex" aria-hidden="true">
      <canvas className="wave-vortex__canvas" ref={canvasRef} />
    </div>
  )
}

export default WaveVortex
