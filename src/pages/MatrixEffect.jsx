import { useEffect, useRef } from 'react'
import { lyricLines } from './homeLyricLines.js'

const lyricTexts = lyricLines
  .filter((line) => line.trim())
  .map((line) => Array.from(line))
const uniqueLyricCount = new Set(lyricTexts.map((line) => line.join(''))).size
const theColors = [
  'rgba(244, 244, 245, 0.86)',
  'rgba(244, 244, 245, 0.64)',
  'rgba(212, 212, 216, 0.48)',
  'rgba(212, 212, 216, 0.36)',
  'rgba(196, 181, 253, 0.32)',
]
const flickerSymbols = Array.from('!@#$%^&*()-_=+[]{};:,.<>?/\\|~')
const maxStripLength = 120
const flickersPerStrip = 3
const minFallSpeed = 60 // 31.25
const maxFallSpeed = 75

function MatrixEffect() {
  const canvasRef = useRef(null)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined
    }

    const canvas = canvasRef.current
    if (!canvas) {
      return undefined
    }

    const context = canvas.getContext('2d')
    if (!context) {
      console.error('Unable to create the Matrix effect because 2D canvas is unavailable.')
      return undefined
    }

    let width = 0
    let height = 0
    let strips = []
    let nextLyricIndex = 0
    let animationFrameId
    let lastFrameTime = null

    function resizeCanvas() {
      const pixelRatio = window.devicePixelRatio || 1
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * pixelRatio)
      canvas.height = Math.floor(height * pixelRatio)
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      const stripCount = Math.min(
        uniqueLyricCount,
        Math.max(1, Math.floor(width / 16)),
      )
      strips = []
      nextLyricIndex = 0

      for (let index = 0; index < stripCount; index += 1) {
        const lyricIndex = getNextLyricIndex()
        const lyricText = lyricTexts[lyricIndex]
        strips.push({
          x: ((index + 0.5) * width) / stripCount,
          y: Math.floor(Math.random() * height),
          speed: Math.random() * (maxFallSpeed - minFallSpeed) + minFallSpeed,
          fontSize: Math.max(10, Math.min(16, width / 100)),
          lyricIndex,
          stripLength: Math.min(maxStripLength, lyricText.length - 1),
          characterIndex: Math.floor(Math.random() * lyricText.length),
          characterProgress: 0,
          flickers: [],
          nextFlickerAt: performance.now() + 300 + Math.random() * 1800,
        })
      }
      lastFrameTime = null
    }

    function getNextLyricIndex(stripToReplace) {
      const activeLyrics = new Set(
        strips
          .filter((strip) => strip !== stripToReplace)
          .map((strip) => lyricTexts[strip.lyricIndex].join('')),
      )

      for (let offset = 0; offset < lyricTexts.length; offset += 1) {
        const lyricIndex = (nextLyricIndex + offset) % lyricTexts.length
        if (!activeLyrics.has(lyricTexts[lyricIndex].join(''))) {
          nextLyricIndex = (lyricIndex + 1) % lyricTexts.length
          return lyricIndex
        }
      }

      return stripToReplace?.lyricIndex ?? 0
    }

    function draw(timestamp) {
      const deltaTime = lastFrameTime === null
        ? 0
        : Math.min(timestamp - lastFrameTime, 50)
      lastFrameTime = timestamp
      const now = timestamp
      context.clearRect(0, 0, width, height)
      context.globalCompositeOperation = 'source-over'
      context.textBaseline = 'top'
      context.textAlign = 'center'

      strips.forEach((strip) => {
        const lyricText = lyricTexts[strip.lyricIndex]
        context.font = `${strip.fontSize}px Menlo, Consolas, monospace`

        const hadFlickers = strip.flickers.length > 0
        strip.flickers = strip.flickers.filter((flicker) => now < flicker.until)
        if (hadFlickers && strip.flickers.length === 0) {
          strip.nextFlickerAt = now + 450 + Math.random() * 1350
        }

        if (strip.flickers.length === 0 && now >= strip.nextFlickerAt) {
          const eligibleIndexes = []
          for (let index = 0; index <= strip.stripLength; index += 1) {
            const offset = strip.stripLength - index
            const characterIndex =
              ((strip.characterIndex - offset) % lyricText.length + lyricText.length) %
              lyricText.length
            if (lyricText[characterIndex].trim()) {
              eligibleIndexes.push(index)
            }
          }

          strip.flickers = Array.from(
            { length: Math.min(flickersPerStrip, eligibleIndexes.length) },
            () => {
              const selectedIndex = Math.floor(Math.random() * eligibleIndexes.length)
              const [index] = eligibleIndexes.splice(selectedIndex, 1)
              const symbol = flickerSymbols[
                Math.floor(Math.random() * flickerSymbols.length)
              ]
              return { index, symbol, until: now + 70 }
            },
          )
        }

        for (let index = 0; index <= strip.stripLength; index += 1) {
          const offset = strip.stripLength - index
          const characterIndex =
            ((strip.characterIndex - offset) % lyricText.length + lyricText.length) %
            lyricText.length
          const colorIndex = Math.min(theColors.length - 1, Math.floor(offset / 3))
          const isLeadingCharacter = index === strip.stripLength
          context.fillStyle = isLeadingCharacter ? '#fff' : theColors[colorIndex]
          context.shadowColor = '#fff'
          context.shadowBlur = isLeadingCharacter ? strip.fontSize * 0.75 : 0
          const flicker = strip.flickers.find((item) => item.index === index)
          const character = flicker?.symbol ?? lyricText[characterIndex]
          context.fillText(
            character,
            strip.x,
            strip.y - offset * strip.fontSize,
          )
        }
        context.shadowBlur = 0

        const distance = strip.speed * deltaTime / 1000
        strip.y += distance
        strip.characterProgress += distance
        const characterSteps = Math.floor(strip.characterProgress / strip.fontSize)
        if (characterSteps > 0) {
          strip.characterIndex = (strip.characterIndex + characterSteps) % lyricText.length
          strip.characterProgress -= characterSteps * strip.fontSize
        }

        if (strip.y > height + strip.stripLength * strip.fontSize) {
          strip.y = 0
          strip.lyricIndex = getNextLyricIndex(strip)
          strip.characterIndex = Math.floor(Math.random() * lyricTexts[strip.lyricIndex].length)
          strip.characterProgress = 0
          strip.flickers = []
          strip.nextFlickerAt = now + 300 + Math.random() * 1800
        }
      })

      animationFrameId = window.requestAnimationFrame(draw)
    }

    resizeCanvas()
    animationFrameId = window.requestAnimationFrame(draw)
    window.addEventListener('resize', resizeCanvas)

    return () => {
      window.cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', resizeCanvas)
    }
  }, [])

  return <canvas ref={canvasRef} className="matrix-effect" aria-hidden="true" />
}

export default MatrixEffect
