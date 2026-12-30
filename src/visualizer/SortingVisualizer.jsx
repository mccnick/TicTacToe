import { useMemo, useState } from 'react'
import { AlgorithmInfo, Legend, OptionPills, Stats, StatusLine, Workspace } from './shared.jsx'
import { createValues, MAX_SIZE, MIN_SIZE, parseValues, PRESETS, SORT_ALGORITHMS, sortSteps } from './sorting.js'
import { usePlayback } from './usePlayback.js'

const LEGEND = [
  ['is-comparing', 'Comparing'],
  ['is-writing', 'Moving'],
  ['is-pivot', 'Pivot / current pick'],
  ['is-sorted', 'In final place'],
]

function barClass(step, index) {
  const classes = ['viz-bar']
  if (step.sorted.has(index)) classes.push('is-sorted')
  if (step.range && (index < step.range[0] || index > step.range[1])) classes.push('is-outside')
  if (step.pivot === index) classes.push('is-pivot')
  if (step.comparing?.includes(index)) classes.push('is-comparing')
  if (step.writing?.includes(index)) classes.push('is-writing')
  return classes.join(' ')
}

function SortingVisualizer() {
  const [algorithmId, setAlgorithmId] = useState('bubble')
  const [preset, setPreset] = useState('random')
  const [size, setSize] = useState(20)
  const [values, setValues] = useState(() => createValues('random', 20))
  const [customText, setCustomText] = useState('')
  const [customError, setCustomError] = useState('')

  const algorithm = SORT_ALGORITHMS.find(({ id }) => id === algorithmId)
  const steps = useMemo(() => sortSteps(algorithmId, values), [algorithmId, values])
  const playback = usePlayback(steps.length, 15)
  const step = steps[playback.index]
  const highest = Math.max(...values)

  function load(nextValues) {
    setValues(nextValues)
    playback.seek(0)
  }

  function regenerate(nextPreset, nextSize) {
    setPreset(nextPreset)
    setSize(nextSize)
    setCustomError('')
    load(createValues(nextPreset, nextSize))
  }

  function submitCustom(event) {
    event.preventDefault()
    const parsed = parseValues(customText)
    setCustomError(parsed.error ?? '')
    if (parsed.error) return
    setPreset('custom')
    setSize(Math.max(MIN_SIZE, parsed.values.length))
    load(parsed.values)
  }

  return (
    <Workspace
      playback={playback}
      picker={(
        <OptionPills
          label="Algorithm"
          options={SORT_ALGORITHMS}
          value={algorithmId}
          onChange={(id) => {
            setAlgorithmId(id)
            playback.seek(0)
          }}
        />
      )}
      tools={(
        <div className="viz-toolbar">
          <OptionPills
            label="Starting order"
            options={PRESETS}
            value={preset}
            onChange={(id) => regenerate(id, size)}
          />
          <label className="viz-slider is-inline">
            <span>Size: {values.length}</span>
            <input
              type="range"
              min={MIN_SIZE}
              max={MAX_SIZE}
              value={size}
              onChange={(event) => regenerate(preset === 'custom' ? 'random' : preset, Number(event.target.value))}
            />
          </label>
        </div>
      )}
      footer={(
        <>
          <StatusLine playing={playback.playing}>{step.note}</StatusLine>
          <div className="viz-footer">
            {customError
              ? <p id="viz-custom-error" className="viz-error" role="alert">{customError}</p>
              : <Legend items={LEGEND} />}
            <form className="viz-form" onSubmit={submitCustom}>
              <label className="viz-sr-only" htmlFor="viz-custom-values">Sort your own numbers</label>
              <input
                id="viz-custom-values"
                className="viz-input"
                value={customText}
                placeholder="Your numbers: 42, 7, 19"
                autoComplete="off"
                aria-invalid={Boolean(customError)}
                aria-describedby={customError ? 'viz-custom-error' : undefined}
                onChange={(event) => {
                  setCustomText(event.target.value)
                  setCustomError('')
                }}
              />
              <button type="submit" className="viz-button">Load</button>
            </form>
          </div>
        </>
      )}
      info={(
        <AlgorithmInfo algorithm={algorithm} activeLine={step.line}>
          <h3>Work done so far</h3>
          <Stats items={[['Comparisons', step.comparisons], ['Array writes', step.writes]]} />
        </AlgorithmInfo>
      )}
    >
      <div className="viz-bars" role="img" aria-label={`Values: ${step.array.join(', ')}`}>
        {step.array.map((value, index) => (
          <div key={index} className={barClass(step, index)} style={{ height: `${(value / highest) * 100}%` }}>
            {values.length <= 20 && <span>{value}</span>}
          </div>
        ))}
      </div>
    </Workspace>
  )
}

export default SortingVisualizer
