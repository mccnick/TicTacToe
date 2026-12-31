import { useContext } from 'react'
import { createPortal } from 'react-dom'
import { ActionsMenu } from './ActionsMenu.jsx'
import { PlaySlotContext } from './playSlot.js'
import { SPEEDS } from './usePlayback.js'

export function Select({ label, value, onChange, children }) {
  return (
    <label className="viz-field">
      <span>{label}</span>
      <select className="viz-button viz-dropdown" value={value} onChange={(event) => onChange(event.target.value)}>
        {children}
      </select>
    </label>
  )
}

const PLAY_ICONS = {
  Play: 'M4 2.5v11l9.5-5.5z',
  Pause: 'M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z',
  Replay: 'M8 3V.5L4 4l4 3.5V5a3.75 3.75 0 1 1-3.75 3.75h-2A5.75 5.75 0 1 0 8 3z',
}

function PlayButton({ playback, onIdlePlay }) {
  const slot = useContext(PlaySlotContext)
  if (!slot || (!playback && !onIdlePlay)) return null

  let label = 'Play'
  if (playback?.playing) label = 'Pause'
  else if (playback?.finished) label = 'Replay'
  const isWaiting = label === 'Play' && !playback?.index

  return createPortal(
    <button
      type="button"
      className={`viz-play${isWaiting ? ' is-waiting' : ''}`}
      onClick={playback ? playback.toggle : onIdlePlay}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d={PLAY_ICONS[label]} /></svg>
      {label}
    </button>,
    slot,
  )
}

function playbackActions({ index, finished, seek }) {
  return {
    label: 'Playback',
    items: [
      { label: 'Step forward', disabled: finished, keepOpen: true, onSelect: () => seek(index + 1) },
      { label: 'Step back', disabled: index === 0, keepOpen: true, onSelect: () => seek(index - 1) },
      { label: 'Reset', disabled: index === 0, onSelect: () => seek(0) },
    ],
  }
}

/**
 * Shared page frame: one row of controls on top, then the drawing (children) beside the info column.
 * `actions` holds the view's own menu groups; playback actions are added in front of them.
 * `onIdlePlay` is what the Play button does while there is no `playback`; without either, it is hidden.
 */
export function Workspace({ playback, onIdlePlay, settings, actions, footer, info, children }) {
  return (
    <div className="viz-workspace">
      <PlayButton playback={playback} onIdlePlay={onIdlePlay} />
      <div className="viz-controls">
        {playback && <PlaybackSliders playback={playback} />}
        {settings}
        <ActionsMenu groups={playback ? [playbackActions(playback), ...actions] : actions} />
      </div>
      <div className="viz-layout">
        <div className="viz-stage">
          <div className="viz-canvas">{children}</div>
          {footer}
        </div>
        {info}
      </div>
    </div>
  )
}

function PlaybackSliders({ playback }) {
  const { index, lastIndex, speed, speedIndex, setSpeedIndex, seek } = playback

  return (
    <>
      <label className="viz-slider viz-timeline">
        <span>Step {index} / {lastIndex}</span>
        <input
          type="range"
          min="0"
          max={lastIndex}
          value={index}
          onChange={(event) => seek(Number(event.target.value))}
        />
      </label>
      <label className="viz-slider">
        <span>Speed: {speed}/s</span>
        <input
          type="range"
          min="0"
          max={SPEEDS.length - 1}
          value={speedIndex}
          aria-valuetext={`${speed} steps per second`}
          onChange={(event) => setSpeedIndex(Number(event.target.value))}
        />
      </label>
    </>
  )
}

export function StatusLine({ playing = false, children }) {
  return <p className="viz-status" role="status" aria-live={playing ? 'off' : 'polite'}>{children}</p>
}

export function Stats({ items }) {
  return (
    <dl className="viz-stats">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Legend({ items }) {
  return (
    <ul className="viz-legend" aria-label="Legend">
      {items.map(([className, label]) => (
        <li key={label}>
          <span className={`viz-swatch ${className}`} aria-hidden="true" />
          {label}
        </li>
      ))}
    </ul>
  )
}

export function AlgorithmInfo({ algorithm, activeLine = -1, children }) {
  return (
    <aside className="viz-info">
      <div className="viz-info-body">
        <div className="viz-info-about">
          <h2>{algorithm.name}</h2>
          <p>{algorithm.summary}</p>
          <Stats items={algorithm.facts} />
        </div>
        {algorithm.code && (
          <ol className="viz-code" aria-label="Pseudocode">
            {algorithm.code.map((line, index) => (
              <li key={line} className={index === activeLine ? 'is-active' : undefined}>
                <code>{line}</code>
              </li>
            ))}
          </ol>
        )}
        {children && <div className="viz-info-data">{children}</div>}
      </div>
    </aside>
  )
}
