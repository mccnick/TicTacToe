import { useMemo, useState } from 'react'
import { createDefaultEdges, createRandomEdges, GRAPH_ALGORITHMS, graphSteps, NODES, routeTo } from './graphs.js'
import { AlgorithmInfo, Legend, OptionPills, StatusLine, Workspace } from './shared.jsx'
import { usePlayback } from './usePlayback.js'

const LEGEND = [
  ['is-current', 'Current'],
  ['is-open', 'Waiting'],
  ['is-visited', 'Visited'],
  ['is-path', 'Chosen edge'],
]
const POSITIONS = Object.fromEntries(NODES.map((node) => [node.id, node]))

function activateOnKey(event, action) {
  if (event.key !== 'Enter' && event.key !== ' ') return
  event.preventDefault()
  action()
}

function GraphVisualizer() {
  const [algorithmId, setAlgorithmId] = useState('dijkstra')
  const [start, setStart] = useState('A')
  const [edges, setEdges] = useState(createDefaultEdges)

  const algorithm = GRAPH_ALGORITHMS.find(({ id }) => id === algorithmId)
  const usesWeights = algorithmId === 'dijkstra' || algorithmId === 'prim'
  const steps = useMemo(() => graphSteps(algorithmId, edges, start), [algorithmId, edges, start])
  const playback = usePlayback(steps.length, 1)
  const step = steps[playback.index]
  const openIds = step.open.map(({ id }) => id)

  function chooseStart(id) {
    setStart(id)
    playback.handleEdit()
  }

  function bumpWeight(id) {
    setEdges((current) => current.map((edge) => (
      edge.id === id ? { ...edge, weight: (edge.weight % 9) + 1 } : edge
    )))
    playback.handleEdit()
  }

  function nodeClass(id) {
    const classes = ['viz-node']
    if (step.current === id) classes.push('is-current')
    else if (step.visited.includes(id)) classes.push('is-visited')
    else if (openIds.includes(id)) classes.push('is-open')
    if (id === start) classes.push('is-start')
    return classes.join(' ')
  }

  function edgeClass({ id, from, to }) {
    const classes = ['viz-edge']
    if (step.parents[from] === to || step.parents[to] === from) classes.push('is-path')
    if (step.activeEdge === id) classes.push('is-active')
    return classes.join(' ')
  }

  return (
    <Workspace
      playback={playback}
      picker={(
        <OptionPills
          label="Algorithm"
          options={GRAPH_ALGORITHMS}
          value={algorithmId}
          onChange={(id) => {
            setAlgorithmId(id)
            playback.seek(0)
          }}
        />
      )}
      tools={(
        <div className="viz-toolbar">
          <p className="viz-tip">
            Click a node to start there{usesWeights && ', or a number to change its weight'}.
          </p>
          <button
            type="button"
            className="viz-button"
            onClick={() => {
              setEdges(createRandomEdges())
              playback.handleEdit()
            }}
          >
            New graph
          </button>
        </div>
      )}
      footer={(
        <>
          <div className="viz-frontier">
            <span>{algorithm.frontier}</span>
            <ol aria-label={algorithm.frontier}>
              {step.open.length === 0 && <li className="is-empty">empty</li>}
              {step.open.map(({ id, value }) => (
                <li key={id}>{id}{usesWeights && <small>{value}</small>}</li>
              ))}
            </ol>
            {step.open.length > 0 && (
              <span className="viz-frontier-hint">{algorithmId === 'dfs' ? 'next out: right' : 'next out: left'}</span>
            )}
          </div>
          <StatusLine playing={playback.playing}>{step.note}</StatusLine>
          <Legend items={LEGEND} />
        </>
      )}
      info={(
        <AlgorithmInfo algorithm={algorithm} activeLine={step.line}>
          <h3>What it knows so far</h3>
          <table className="viz-table">
            <thead>
              <tr>
                <th scope="col">Node</th>
                <th scope="col">{algorithm.measure}</th>
                <th scope="col">Route</th>
              </tr>
            </thead>
            <tbody>
              {NODES.map(({ id }) => (
                <tr key={id} className={step.current === id ? 'is-active' : undefined}>
                  <th scope="row">{id}</th>
                  <td>{step.values[id] ?? (usesWeights ? '∞' : '–')}</td>
                  <td className="viz-route">
                    {id === start || step.parents[id] ? routeTo(id, step.parents).join('›') : '–'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </AlgorithmInfo>
      )}
    >
      <svg className="viz-graph" viewBox="0 20 640 360" role="group" aria-label="Weighted graph">
        {edges.map((edge) => {
          const from = POSITIONS[edge.from]
          const to = POSITIONS[edge.to]
          return (
            <line key={edge.id} className={edgeClass(edge)} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
          )
        })}
        {usesWeights && edges.map((edge) => {
          const x = (POSITIONS[edge.from].x + POSITIONS[edge.to].x) / 2
          const y = (POSITIONS[edge.from].y + POSITIONS[edge.to].y) / 2
          return (
            <g
              key={edge.id}
              className={`viz-weight${step.activeEdge === edge.id ? ' is-active' : ''}`}
              transform={`translate(${x} ${y})`}
              role="button"
              tabIndex={0}
              aria-label={`Edge ${edge.from} to ${edge.to}, weight ${edge.weight}. Increase weight`}
              onClick={() => bumpWeight(edge.id)}
              onKeyDown={(event) => activateOnKey(event, () => bumpWeight(edge.id))}
            >
              <circle className="viz-hit-area" r="30" />
              <circle r="17" />
              <text dy="0.35em">{edge.weight}</text>
            </g>
          )
        })}
        {NODES.map(({ id, x, y }) => (
          <g
            key={id}
            className={nodeClass(id)}
            transform={`translate(${x} ${y})`}
            role="button"
            tabIndex={0}
            aria-pressed={id === start}
            aria-label={`Node ${id}. Start here`}
            onClick={() => chooseStart(id)}
            onKeyDown={(event) => activateOnKey(event, () => chooseStart(id))}
          >
            <circle className="viz-hit-area" r="42" />
            <circle r="29" />
            <text dy="0.35em">{id}</text>
          </g>
        ))}
      </svg>
    </Workspace>
  )
}

export default GraphVisualizer
