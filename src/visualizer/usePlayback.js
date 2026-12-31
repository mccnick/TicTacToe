import { useCallback, useEffect, useState } from 'react'

export const SPEEDS = [0.5, 1, 2, 4, 8, 15, 30, 60, 120, 240]

/** Playback rewinds and stops whenever `runId` changes. */
export function usePlayback(stepCount, initialSpeed, runId) {
  const lastIndex = stepCount - 1
  const [requestedIndex, setRequestedIndex] = useState(0)
  const [wantsToPlay, setWantsToPlay] = useState(false)
  const [speedIndex, setSpeedIndex] = useState(() => SPEEDS.indexOf(initialSpeed))
  const [currentRunId, setCurrentRunId] = useState(runId)
  if (runId !== currentRunId) {
    setCurrentRunId(runId)
    setWantsToPlay(false)
    setRequestedIndex(0)
  }

  const index = Math.min(requestedIndex, lastIndex)
  const finished = index === lastIndex
  const playing = wantsToPlay && !finished
  const speed = SPEEDS[speedIndex]

  useEffect(() => {
    if (!playing) return undefined
    let frame
    let previous = null
    let pending = 0

    function tick(now) {
      if (previous !== null) pending += (Math.min(now - previous, 250) * speed) / 1000
      previous = now
      const wholeSteps = Math.floor(pending)
      if (wholeSteps > 0) {
        pending -= wholeSteps
        setRequestedIndex((current) => Math.min(current + wholeSteps, lastIndex))
      }
      frame = window.requestAnimationFrame(tick)
    }

    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [playing, speed, lastIndex])

  const seek = useCallback((nextIndex) => {
    setWantsToPlay(false)
    setRequestedIndex(Math.max(0, nextIndex))
  }, [])

  const restart = useCallback(() => {
    setRequestedIndex(0)
    setWantsToPlay(true)
  }, [])

  function toggle() {
    if (playing) {
      setWantsToPlay(false)
      return
    }
    // Advance right away so slow speeds still respond to the click.
    setRequestedIndex(finished ? 1 : index + 1)
    setWantsToPlay(true)
  }

  /** Call when the input was edited: a finished run stays on its (new) result, anything else rewinds. */
  function handleEdit() {
    setWantsToPlay(false)
    setRequestedIndex(finished ? Infinity : 0)
  }

  return { index, lastIndex, finished, playing, speed, speedIndex, setSpeedIndex, seek, restart, toggle, handleEdit }
}
