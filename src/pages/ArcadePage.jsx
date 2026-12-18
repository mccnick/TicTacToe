import { useEffect, useState } from 'react'

const comingSoon = 'coming soon'
const comingSoonCharacters = Array.from(comingSoon)
const comingSoonLetterIndexes = comingSoonCharacters.flatMap(
  (character, index) => character === ' ' ? [] : [index],
)

function ArcadePage() {
  const [prefersReducedMotion] = useState(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false,
  )
  const [readableLetters, setReadableLetters] = useState(
    () => new Set(prefersReducedMotion ? comingSoonLetterIndexes : []),
  )

  useEffect(() => {
    if (prefersReducedMotion) {
      return undefined
    }

    let active = true
    const timeouts = new Set()

    function schedule(callback, delay) {
      const timeout = window.setTimeout(() => {
        timeouts.delete(timeout)
        if (active) callback()
      }, delay)
      timeouts.add(timeout)
    }

    function runSequence(order, readable, onComplete) {
      let position = 0

      function flipNextLetter() {
        if (!active) return
        if (position === order.length) {
          onComplete()
          return
        }

        const letterIndex = order[position]
        setReadableLetters((current) => {
          const next = new Set(current)
          if (readable) {
            next.add(letterIndex)
          } else {
            next.delete(letterIndex)
          }
          return next
        })
        position += 1
        schedule(flipNextLetter, 520)
      }

      flipNextLetter()
    }

    function runLoop() {
      runSequence([...comingSoonLetterIndexes].reverse(), true, () => {
        runSequence(comingSoonLetterIndexes, false, runLoop)
      })
    }

    schedule(runLoop, 6000)

    return () => {
      active = false
      timeouts.forEach((timeout) => window.clearTimeout(timeout))
    }
  }, [prefersReducedMotion])

  return (
    <section className="arcade-page" aria-label="Arcade">
      <p className="arcade-coming-soon">
        {comingSoonCharacters.map((character, index) => (
          <span
            key={index}
            style={{
              transform: `rotateY(${readableLetters.has(index) ? 0 : 180}deg)`,
            }}
          >
            {character}
          </span>
        ))}
      </p>
    </section>
  )
}

export default ArcadePage
