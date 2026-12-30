import { memo, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import {
  createDefaultBoard,
  createEmptyBoard,
  createMazeBoard,
  createTerrainBoard,
  EMPTY,
  MUD,
  MUD_COST,
  PATH_ALGORITHMS,
  searchGrid,
  WALL,
} from './pathfinding.js'
import { AlgorithmInfo, Legend, OptionPills, StatusLine, Workspace } from './shared.jsx'
import { usePlayback } from './usePlayback.js'

const COMPACT_QUERY = '(max-width: 640px)'

const TOOLS = [
  { id: 'wall', label: 'Wall' },
  { id: 'mud', label: 'Mud' },
  { id: 'erase', label: 'Erase' },
  { id: 'start', label: 'Move S' },
  { id: 'goal', label: 'Move G' },
]
const TOOL_CELLS = { wall: WALL, mud: MUD, erase: EMPTY }

const LEGEND = [
  ['is-start', 'Start'],
  ['is-goal', 'Goal'],
  ['is-wall', 'Wall'],
  ['is-mud', `Mud (costs ${MUD_COST})`],
  ['is-open', 'Up next'],
  ['is-visited', 'Explored'],
  ['is-path', 'Path'],
]

const ARROWS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }

function subscribeToCompact(onChange) {
  const query = window.matchMedia(COMPACT_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function applyTool(board, tool, index) {
  if (index === board.start || index === board.goal) return board
  if (tool === 'start' || tool === 'goal') {
    return board.cells[index] === WALL ? board : { ...board, [tool]: index }
  }
  if (board.cells[index] === TOOL_CELLS[tool]) return board
  const cells = [...board.cells]
  cells[index] = TOOL_CELLS[tool]
  return { ...board, cells }
}

function cellsBetween(from, to, cols) {
  const fromCol = from % cols
  const fromRow = Math.floor(from / cols)
  const dx = (to % cols) - fromCol
  const dy = Math.floor(to / cols) - fromRow
  const length = Math.max(Math.abs(dx), Math.abs(dy), 1)
  return Array.from({ length }, (_, step) => {
    const progress = (step + 1) / length
    return Math.round(fromRow + dy * progress) * cols + Math.round(fromCol + dx * progress)
  })
}

const Cell = memo(function Cell({ className, label }) {
  return <span className={className}>{label}</span>
})

function GridBoard({ cols, rows }) {
  const [algorithmId, setAlgorithmId] = useState('bfs')
  const [tool, setTool] = useState('wall')
  const [board, setBoard] = useState(() => createDefaultBoard(cols, rows))
  const [cursor, setCursor] = useState(board.start)
  const dragRef = useRef(null)

  const algorithm = PATH_ALGORITHMS.find(({ id }) => id === algorithmId)
  const results = useMemo(
    () => Object.fromEntries(PATH_ALGORITHMS.map(({ id }) => [id, searchGrid(id, board)])),
    [board],
  )
  const result = results[algorithmId]
  const playback = usePlayback(result.stepCount, 30)
  const { index: step, finished, playing } = playback
  const isSearching = step > 0 && step <= result.visits.length

  function edit(nextBoard) {
    if (nextBoard === board) return
    setBoard(nextBoard)
    playback.handleEdit()
  }

  function cellAt(event) {
    const bounds = event.currentTarget.getBoundingClientRect()
    const col = Math.floor(((event.clientX - bounds.left) / bounds.width) * cols)
    const row = Math.floor(((event.clientY - bounds.top) / bounds.height) * rows)
    return Math.min(Math.max(row, 0), rows - 1) * cols + Math.min(Math.max(col, 0), cols - 1)
  }

  function handlePointerDown(event) {
    if (event.button !== 0 || dragRef.current) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const index = cellAt(event)
    let dragTool = tool
    if (index === board.start) dragTool = 'start'
    else if (index === board.goal) dragTool = 'goal'
    else if (board.cells[index] === TOOL_CELLS[tool]) dragTool = 'erase'
    dragRef.current = { pointerId: event.pointerId, tool: dragTool, last: index }
    setCursor(index)
    edit(applyTool(board, dragTool, index))
  }

  function handlePointerMove(event) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const index = cellAt(event)
    if (index === drag.last) return
    // Fast drags skip cells, so fill in everything since the last event.
    const nextBoard = cellsBetween(drag.last, index, cols)
      .reduce((current, cell) => applyTool(current, drag.tool, cell), board)
    drag.last = index
    setCursor(index)
    edit(nextBoard)
  }

  function endDrag(event) {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      const isRepeat = board.cells[cursor] === TOOL_CELLS[tool]
      edit(applyTool(board, isRepeat ? 'erase' : tool, cursor))
      return
    }
    const arrow = ARROWS[event.key]
    if (!arrow) return
    event.preventDefault()
    const col = Math.min(Math.max((cursor % cols) + arrow[0], 0), cols - 1)
    const row = Math.min(Math.max(Math.floor(cursor / cols) + arrow[1], 0), rows - 1)
    setCursor(row * cols + col)
  }

  function describeCell(index) {
    let kind = ['empty', 'wall', 'mud'][board.cells[index]]
    if (index === board.start) kind = 'start'
    else if (index === board.goal) kind = 'goal'
    return `Row ${Math.floor(index / cols) + 1}, column ${(index % cols) + 1}, ${kind}`
  }

  function cellClass(index) {
    const classes = ['viz-cell']
    if (board.cells[index] === WALL) classes.push('is-wall')
    if (board.cells[index] === MUD) classes.push('is-mud')
    if (result.visitedAt[index] <= step) classes.push('is-visited')
    else if (step > 0 && result.openedAt[index] <= step) classes.push('is-open')
    if (result.pathAt[index] <= step) classes.push('is-path')
    if (isSearching && result.visits[step - 1] === index) classes.push('is-current')
    if (index === board.start) classes.push('is-start')
    if (index === board.goal) classes.push('is-goal')
    if (index === cursor) classes.push('is-cursor')
    return classes.join(' ')
  }

  function cellLabel(index) {
    if (index === board.start) return 'S'
    if (index === board.goal) return 'G'
    return ''
  }

  let status = 'Draw walls or mud on the grid, drag S and G anywhere, then press play.'
  let activeLine = -1
  if (isSearching) {
    const reachedGoal = result.visits[step - 1] === board.goal
    status = reachedGoal
      ? 'Reached the goal!'
      : `Exploring cell ${step}. ${result.openCounts[step]} waiting in the ${algorithm.frontier}.`
    activeLine = reachedGoal ? 3 : 4
  } else if (step > 0 && !result.found) {
    status = 'No path exists. The goal is completely walled off.'
  } else if (finished) {
    status = `Path found: ${result.path.length - 1} steps with a total cost of ${result.cost}. Try dragging S or G now.`
    activeLine = 5
  } else if (step > 0) {
    status = 'Drawing the path it found.'
    activeLine = 5
  }

  return (
    <Workspace
      playback={playback}
      picker={(
        <OptionPills
          label="Algorithm"
          options={PATH_ALGORITHMS}
          value={algorithmId}
          onChange={(id) => {
            setAlgorithmId(id)
            playback.seek(0)
          }}
        />
      )}
      tools={(
        <div className="viz-toolbar">
          <OptionPills label="Drawing tool" options={TOOLS} value={tool} onChange={setTool} />
          <div className="viz-pills" role="group" aria-label="Grid presets">
            <button type="button" className="viz-button" onClick={() => edit(createMazeBoard(board))}>Maze</button>
            <button type="button" className="viz-button" onClick={() => edit(createTerrainBoard(board))}>Random</button>
            <button type="button" className="viz-button" onClick={() => edit(createEmptyBoard(board))}>Clear</button>
          </div>
        </div>
      )}
      footer={(
        <>
          <StatusLine playing={playing}>{status}</StatusLine>
          <Legend items={LEGEND} />
        </>
      )}
      info={(
        <AlgorithmInfo algorithm={algorithm} activeLine={activeLine}>
          <h3>On this exact grid</h3>
          <table className="viz-table">
            <thead>
              <tr>
                <th scope="col">Algorithm</th>
                <th scope="col">Explored</th>
                <th scope="col">Steps</th>
                <th scope="col">Cost</th>
              </tr>
            </thead>
            <tbody>
              {PATH_ALGORITHMS.map(({ id, short }) => (
                <tr key={id} className={id === algorithmId ? 'is-active' : undefined}>
                  <th scope="row">{short}</th>
                  <td>{results[id].visits.length}</td>
                  <td>{results[id].found ? results[id].path.length - 1 : '–'}</td>
                  <td>{results[id].cost ?? '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </AlgorithmInfo>
      )}
    >
      <div
        className="viz-grid"
        style={{ '--cols': cols, '--rows': rows }}
        role="application"
        tabIndex={0}
        aria-label="Search grid. Use the arrow keys to move and Enter to apply the selected tool."
        aria-describedby="viz-grid-cursor"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={handleKeyDown}
      >
        {board.cells.map((_, index) => (
          <Cell key={index} className={cellClass(index)} label={cellLabel(index)} />
        ))}
      </div>
      <p id="viz-grid-cursor" className="viz-sr-only" aria-live="polite">{describeCell(cursor)}</p>
    </Workspace>
  )
}

function PathfindingVisualizer() {
  const compact = useSyncExternalStore(subscribeToCompact, () => window.matchMedia(COMPACT_QUERY).matches)
  return compact
    ? <GridBoard key="compact" cols={13} rows={13} />
    : <GridBoard key="wide" cols={25} rows={15} />
}

export default PathfindingVisualizer
