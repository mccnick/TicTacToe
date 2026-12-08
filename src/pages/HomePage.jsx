import { useEffect, useState } from 'react'
import HomeLyrics from './HomeLyrics.jsx'
import WaveVortex from './WaveVortex.jsx'

const asciiLogo = [
  '   __   __          __',
  '  / /  / /__ ____  / /_____ __ ____ __',
  " / _ \\/ / _ `/ _ \\/  '_/ -_) // / // /",
  '/_.__/_/\\_,_/_//_/_/\\_\\\\__/\\_, /\\_, /',
  '                          /___//___/',
].join('\n')
const asciiCharacters = Array.from(asciiLogo)
const scrambleSymbols = Array.from("!\"#$%&'()*+,-./:;<=>?@[\\]^`{|}~")
const initialRandomizationTicks = Math.ceil(1000 / 55)
const WAVE_VORTEX_ENABLED = true
const middleUnderscoreStart = asciiLogo.indexOf('_____')
const randomizedUnderscorePositions = new Set(
  Array.from({ length: 5 }, (_, index) => middleUnderscoreStart + index),
)

function isFixedCharacter(character, index) {
  return character === ' ' || character === '\n' ||
    (character === '_' && !randomizedUnderscorePositions.has(index))
}

const randomizableCharacterPositions = asciiCharacters.flatMap((character, index) =>
  isFixedCharacter(character, index) ? [] : [index],
)

function shufflePositions(positions) {
  const shuffled = [...positions]
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    const characterPosition = shuffled[index]
    shuffled[index] = shuffled[swapIndex]
    shuffled[swapIndex] = characterPosition
  }
  return shuffled
}

function createScrambleFrame(resolvedCount, revealOrder) {
  const resolvedPositions = new Set(revealOrder.slice(0, resolvedCount))

  return asciiCharacters.map((character, index) => {
    if (
      isFixedCharacter(character, index) ||
      resolvedPositions.has(index)
    ) {
      return character
    }

    return scrambleSymbols[Math.floor(Math.random() * scrambleSymbols.length)]
  }).join('')
}

function HomePage() {
  const [prefersReducedMotion] = useState(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false,
  )
  const [revealOrder] = useState(() =>
    shufflePositions(randomizableCharacterPositions),
  )
  const [displayLogo, setDisplayLogo] = useState(() =>
    createScrambleFrame(
      prefersReducedMotion ? randomizableCharacterPositions.length : 0,
      revealOrder,
    ),
  )
  const [isRevealed, setIsRevealed] = useState(prefersReducedMotion)
  const [isReversing, setIsReversing] = useState(false)
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    if (prefersReducedMotion) {
      return undefined
    }

    let resolvedCount = 0
    let randomizationTicksRemaining = initialRandomizationTicks
    const interval = window.setInterval(() => {
      if (randomizationTicksRemaining > 0) {
        randomizationTicksRemaining -= 1
        setDisplayLogo(createScrambleFrame(0, revealOrder))
        return
      }

      resolvedCount = Math.min(
        resolvedCount + 2,
        randomizableCharacterPositions.length,
      )
      setDisplayLogo(createScrambleFrame(resolvedCount, revealOrder))
      if (resolvedCount === randomizableCharacterPositions.length) {
        setIsRevealed(true)
        window.clearInterval(interval)
      }
    }, 55)

    return () => window.clearInterval(interval)
  }, [prefersReducedMotion, revealOrder])

  useEffect(() => {
    if (!isRevealed || isReversing || prefersReducedMotion) {
      return undefined
    }

    const timeout = window.setTimeout(() => setIsReversing(true), 3500)

    return () => window.clearTimeout(timeout)
  }, [isRevealed, isReversing, prefersReducedMotion])

  useEffect(() => {
    if (!isReversing) {
      return undefined
    }

    let resolvedCount = randomizableCharacterPositions.length
    let randomizationTicksRemaining = 0
    const interval = window.setInterval(() => {
      if (resolvedCount > 0) {
        resolvedCount = Math.max(resolvedCount - 2, 0)
        setDisplayLogo(createScrambleFrame(resolvedCount, revealOrder))
        if (resolvedCount === 0) {
          randomizationTicksRemaining = initialRandomizationTicks
        }
        return
      }

      if (randomizationTicksRemaining > 0) {
        randomizationTicksRemaining -= 1
        setDisplayLogo(createScrambleFrame(0, revealOrder))
        return
      }

      setIsVisible(false)
      window.clearInterval(interval)
    }, 55)

    return () => window.clearInterval(interval)
  }, [isReversing, revealOrder])

  return (
    <section className="home-page" aria-label="Home">
      {WAVE_VORTEX_ENABLED && !prefersReducedMotion
        ? <WaveVortex />
        : <HomeLyrics />}
      {isVisible && (
        <pre className="home-ascii" role="img" aria-label="blankeyy">
          {displayLogo}
        </pre>
      )}
    </section>
  )
}

export default HomePage
