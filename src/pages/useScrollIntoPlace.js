import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Centers the returned ref's element whenever its page is navigated to. `tallBlock` is the edge to line up
 * when the element is taller than the screen. Navigate with `state: { keepScroll: true }` to skip it.
 */
export function useScrollIntoPlace(tallBlock) {
  const ref = useRef(null)
  // The key changes on every navigation, so clicking the nav link while already here scrolls again.
  const { key: navigationKey, state } = useLocation()
  const keepScroll = Boolean(state?.keepScroll)

  useEffect(() => {
    if (keepScroll) return
    const element = ref.current
    const fitsOnScreen = element.offsetHeight <= window.innerHeight
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    element.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: fitsOnScreen ? 'center' : tallBlock,
    })
  }, [navigationKey, keepScroll, tallBlock])

  return ref
}
