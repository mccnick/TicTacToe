import { useState } from 'react'
import { AlgorithmInfo, StatusLine, Workspace } from './shared.jsx'
import {
  createRandomTree,
  insertSteps,
  layoutTree,
  MAX_TREE_NODES,
  searchSteps,
  traversalSteps,
} from './tree.js'
import { usePlayback } from './usePlayback.js'

const CAPACITY = 8

const TREE_CODE = {
  search: [
    'node = root',
    'if value == node: found it',
    'if value < node: go left',
    'if value > node: go right',
    'if there is no node: not found',
  ],
  insert: [
    'node = root',
    'if value == node: already here',
    'if value < node: go left',
    'if value > node: go right',
    'if the spot is empty: insert here',
  ],
  traverse: ['visit the left side', 'visit this node', 'visit the right side'],
}

function randomValue() {
  return 1 + Math.floor(Math.random() * 99)
}

/** Returns a whole number from 1 to 99, or null. */
function parseValue(text) {
  const value = Number(text)
  return /^\d+$/.test(text.trim()) && value >= 1 && value <= 99 ? value : null
}

/** Pressing Enter submits, which runs the structure's add action. */
function ValueField({ value, onChange, onSubmit }) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <label className="viz-field">
        <span>Value</span>
        <input
          className="viz-input viz-input-short"
          inputMode="numeric"
          maxLength={2}
          autoComplete="off"
          aria-label="Value from 1 to 99"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
    </form>
  )
}

function LinearStructure({ info }) {
  const kind = info.id
  const isStack = kind === 'stack'
  const [state, setState] = useState(() => ({
    items: [12, 47, 8].map((value, id) => ({ id, value })),
    nextId: 3,
    removed: null,
    peekedId: null,
    note: isStack
      ? 'Push a value onto the top, or pop one off.'
      : 'Add a value to the back, or take one from the front.',
  }))
  const [text, setText] = useState(() => String(randomValue()))
  const { items, removed, peekedId, note } = state
  const nextOut = isStack ? items.at(-1) : items[0]
  const words = isStack
    ? { add: 'Push', remove: 'Pop', end: 'top' }
    : { add: 'Enqueue', remove: 'Dequeue', end: 'front' }

  function update(changes) {
    setState((current) => ({ ...current, removed: null, peekedId: null, ...changes }))
  }

  function add() {
    const value = parseValue(text)
    if (value === null) {
      update({ note: 'Enter a whole number from 1 to 99.' })
      return
    }
    if (items.length === CAPACITY) {
      update({
        note: isStack
          ? `Stack overflow! This one only holds ${CAPACITY}. Pop something first.`
          : `The queue is full at ${CAPACITY}. Dequeue something first.`,
      })
      return
    }
    update({
      items: [...items, { id: state.nextId, value }],
      nextId: state.nextId + 1,
      note: isStack ? `Pushed ${value}. It is now on top.` : `${value} joined the back of the line.`,
    })
    setText(String(randomValue()))
  }

  function remove() {
    update({
      items: isStack ? items.slice(0, -1) : items.slice(1),
      removed: nextOut,
      note: isStack
        ? `Popped ${nextOut.value}, the most recent value.`
        : `Dequeued ${nextOut.value}, the value that waited longest.`,
    })
  }

  function peek() {
    update({
      peekedId: nextOut.id,
      note: `${nextOut.value} is at the ${words.end}. Peeking does not remove it.`,
    })
  }

  return (
    <Workspace
      settings={<ValueField value={text} onChange={setText} onSubmit={add} />}
      actions={[{
        label: info.name,
        items: [
          { label: words.add, keepOpen: true, onSelect: add },
          { label: words.remove, disabled: !nextOut, keepOpen: true, onSelect: remove },
          { label: 'Peek', disabled: !nextOut, keepOpen: true, onSelect: peek },
          {
            label: 'Clear',
            disabled: !nextOut,
            onSelect: () => update({ items: [], note: `The ${kind} is empty.` }),
          },
        ],
      }]}
      footer={<StatusLine>{note}</StatusLine>}
      info={<AlgorithmInfo algorithm={info} />}
    >
      <div className={`viz-linear is-${kind}`}>
        <ol aria-label={isStack ? 'Stack, bottom to top' : 'Queue, front to back'}>
          {items.map((item) => (
            <li key={item.id} className={item.id === peekedId ? 'is-peeked' : undefined}>
              {item.value}
              {item === nextOut && <small>{words.end}</small>}
              {!isStack && item === items.at(-1) && items.length > 1 && <small>back</small>}
            </li>
          ))}
        </ol>
        <p className="viz-removed">
          {removed && <>Removed <strong key={removed.id}>{removed.value}</strong></>}
        </p>
      </div>
    </Workspace>
  )
}

function TreeDiagram({ step }) {
  const nodes = layoutTree(step.tree)
  const depth = Math.max(4, ...nodes.map((node) => node.depth + 1))
  const columnWidth = 640 / Math.max(nodes.length, 1)
  const rowHeight = 68
  const position = (node) => ({ x: (node.column + 0.5) * columnWidth, y: node.depth * rowHeight + 34 })
  const byValue = new Map(nodes.map((node) => [node.value, node]))

  function nodeClass({ value }) {
    const classes = ['viz-node']
    if (step.current === value) classes.push(step.found ? 'is-found' : 'is-current')
    else if (step.path.includes(value)) classes.push('is-visited')
    return classes.join(' ')
  }

  return (
    <svg
      className="viz-graph viz-tree"
      viewBox={`0 0 640 ${depth * rowHeight}`}
      role="img"
      aria-label={nodes.length ? `Tree containing ${nodes.map(({ value }) => value).join(', ')}` : 'Empty tree'}
    >
      {nodes.filter(({ parent }) => parent !== null).map((node) => {
        const from = position(byValue.get(node.parent))
        const to = position(node)
        const onPath = step.path.includes(node.value) || (step.found && step.current === node.value)
        return (
          <line
            key={node.value}
            className={`viz-edge${onPath ? ' is-path' : ''}`}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
          />
        )
      })}
      {nodes.map((node) => {
        const { x, y } = position(node)
        return (
          <g key={node.value} className={nodeClass(node)} transform={`translate(${x} ${y})`}>
            <circle r="21" />
            <text dy="0.35em">{node.value}</text>
          </g>
        )
      })}
      {nodes.length === 0 && <text className="viz-empty-label" x="320" y="140">Empty tree. Insert a value.</text>}
    </svg>
  )
}

function restingSteps(tree, note) {
  return [{ tree, path: [], line: -1, note }]
}

function TreeStructure({ info }) {
  const [tree, setTree] = useState(createRandomTree)
  const [mode, setMode] = useState('search')
  const [steps, setSteps] = useState(() => (
    restingSteps(tree, 'Press Play to walk the tree in order, or insert or search for a value from Actions.')
  ))
  const [text, setText] = useState(() => String(randomValue()))
  const playback = usePlayback(steps.length, 1)
  const step = steps[playback.index]
  const nodeCount = layoutTree(tree).length

  function run(nextMode, nextSteps) {
    setMode(nextMode)
    setSteps(nextSteps)
    playback.restart()
  }

  function rest(nextTree, note) {
    setTree(nextTree)
    setSteps(restingSteps(nextTree, note))
    playback.seek(0)
  }

  function withValue(action) {
    const value = parseValue(text)
    if (value === null) rest(tree, 'Enter a whole number from 1 to 99.')
    else action(value)
  }

  function insert() {
    withValue((value) => {
      if (nodeCount >= MAX_TREE_NODES) {
        rest(tree, `This tree stops at ${MAX_TREE_NODES} values to stay readable. Clear it to start over.`)
        return
      }
      const result = insertSteps(tree, value)
      setTree(result.tree)
      run('insert', result.steps)
      setText(String(randomValue()))
    })
  }

  function walk() {
    run('traverse', traversalSteps(tree))
  }

  return (
    <Workspace
      playback={steps.length > 1 ? playback : null}
      onIdlePlay={nodeCount > 0 ? walk : null}
      settings={<ValueField value={text} onChange={setText} onSubmit={insert} />}
      actions={[{
        label: 'Tree',
        items: [
          { label: 'Insert', onSelect: insert },
          {
            label: 'Search',
            onSelect: () => withValue((value) => run('search', searchSteps(tree, value))),
          },
          {
            label: 'In-order walk',
            disabled: nodeCount === 0,
            onSelect: walk,
          },
          { label: 'Random', onSelect: () => rest(createRandomTree(), 'Here is a fresh random tree.') },
          {
            label: 'Clear',
            disabled: nodeCount === 0,
            onSelect: () => rest(null, 'The tree is empty.'),
          },
        ],
      }]}
      footer={<StatusLine playing={playback.playing}>{step.note}</StatusLine>}
      info={<AlgorithmInfo algorithm={{ ...info, code: TREE_CODE[mode] }} activeLine={step.line} />}
    >
      <TreeDiagram step={step} />
    </Workspace>
  )
}

function StructuresVisualizer({ algorithm }) {
  return algorithm.id === 'tree'
    ? <TreeStructure info={algorithm} />
    : <LinearStructure key={algorithm.id} info={algorithm} />
}

export default StructuresVisualizer
