import { SPEEDS } from './usePlayback.js'

export function OptionPills({ label, options, value, onChange }) {
  return (
    <div className="viz-pills" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          className="viz-pill"
          aria-pressed={option.id === value}
          onClick={() => onChange(option.id)}
        >
          {option.short ?? option.label}
        </button>
      ))}
    </div>
  )
}

/** Shared page frame: selections and playback on top, then the drawing (children) beside the info column. */
export function Workspace({ picker, playback, tools, footer, info, children }) {
  return (
    <div className="viz-workspace">
      <div className="viz-controls">
        {picker}
        {playback && <PlaybackControls playback={playback} />}
      </div>
      <div className="viz-layout">
        <div className="viz-stage">
          {tools}
          <div className="viz-canvas">{children}</div>
          {footer}
        </div>
        {info}
      </div>
    </div>
  )
}

function PlaybackControls({ playback }) {
  const { index, lastIndex, finished, playing, speed, speedIndex, setSpeedIndex, seek, toggle } = playback
  let playLabel = 'Play'
  if (playing) playLabel = 'Pause'
  else if (finished) playLabel = 'Replay'

  return (
    <div className="viz-playback">
      <div className="viz-playback-buttons">
        <button type="button" className="viz-button is-primary" onClick={toggle}>{playLabel}</button>
        <button type="button" className="viz-button" disabled={index === 0} onClick={() => seek(index - 1)}>
          Back
        </button>
        <button type="button" className="viz-button" disabled={finished} onClick={() => seek(index + 1)}>
          Step
        </button>
        <button type="button" className="viz-button" disabled={index === 0} onClick={() => seek(0)}>
          Reset
        </button>
      </div>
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
    </div>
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
