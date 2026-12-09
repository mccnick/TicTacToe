import { useEffect, useRef, useState } from 'react'
import HomeLyrics from './HomeLyrics.jsx'
import WaveVortex from './WaveVortex.jsx'

const asciiLogo = [
  '   __   __          __',
  '  / /  / /__ ____  / /_____ __ ____ __',
  " / _ \\/ / _ `/ _ \\/  '_/ -_) // / // /",
  '/_.__/_/\\_,_/_//_/_/\\_\\\\__/\\_, /\\_, /',
  '                          /___//___/',
].join('\n')
const workInProgress = 'work in progress'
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
  const [siteViews, setSiteViews] = useState(null)
  const [viewCountUnavailable, setViewCountUnavailable] = useState(false)
  const siteViewRequest = useRef(null)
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

  useEffect(() => {
    let active = true
    siteViewRequest.current ??= fetch('/api/page-views', {
      method: 'POST',
      cache: 'no-store',
    }).then(async (response) => {
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Unable to load the page view count.')
      }
      if (!Number.isSafeInteger(data.views)) {
        throw new Error('The page view count response was invalid.')
      }
      return data.views
    })

    siteViewRequest.current
      .then((count) => {
        if (active) setSiteViews(count)
      })
      .catch(() => {
        if (active) setViewCountUnavailable(true)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (prefersReducedMotion) {
      return undefined
    }

    let resolvedCount = 0
    let randomizationTicksRemaining = initialRandomizationTicks
    let revealInterval
    const scrambleInterval = window.setInterval(() => {
      if (randomizationTicksRemaining > 0) {
        randomizationTicksRemaining -= 1
        setDisplayLogo(createScrambleFrame(0, revealOrder))
        return
      }

      window.clearInterval(scrambleInterval)
      revealInterval = window.setInterval(() => {
        resolvedCount = Math.min(
          resolvedCount + 1,
          randomizableCharacterPositions.length,
        )
        setDisplayLogo(createScrambleFrame(resolvedCount, revealOrder))

        if (resolvedCount === randomizableCharacterPositions.length) {
          window.clearInterval(revealInterval)
        }
      }, 85)
    }, 55)

    return () => {
      window.clearInterval(scrambleInterval)
      if (revealInterval !== undefined) {
        window.clearInterval(revealInterval)
      }
    }
  }, [prefersReducedMotion, revealOrder])

  return (
    <section className="home-page" aria-label="Home">
      {WAVE_VORTEX_ENABLED && !prefersReducedMotion
        ? <WaveVortex />
        : <HomeLyrics />}
      <div className="home-logo-group">
        <pre className="home-ascii" role="img" aria-label="blankeyy">
          {displayLogo}
        </pre>
        <p className="home-work-in-progress">
          {Array.from(workInProgress).map((character, index) => {
            const lettersToRight = Array.from(workInProgress.slice(index + 1))
              .filter((letter) => letter !== ' ')
              .length

            return (
              <span
                key={index}
                style={{ animationDelay: `${6 + lettersToRight * 0.52}s` }}
              >
                {character}
              </span>
            )
          })}
        </p>
      </div>
      <p className="home-view-count" role="status" aria-live="polite">
        {siteViews !== null
          ? `${new Intl.NumberFormat().format(siteViews)} views`
          : viewCountUnavailable
            ? 'View count unavailable'
            : 'Loading view count…'}
      </p>
    </section>
  )
}

export default HomePage
