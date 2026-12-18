// Puzzles come from the public Dosuku API (https://sudoku-api.vercel.app), with a
// local generator as an offline fallback.
const API_URL = 'https://sudoku-api.vercel.app/api/dosuku?query={newboard(limit:1){grids{value,solution,difficulty}}}'
const PARALLEL_REQUESTS = 4
const REQUEST_TIMEOUT_MS = 6000

export const DIFFICULTIES = [
  { id: 'easy', label: 'EASY', blanks: 40, base: 1000, parSeconds: 600 },
  { id: 'medium', label: 'MEDIUM', blanks: 48, base: 2000, parSeconds: 900 },
  { id: 'hard', label: 'HARD', blanks: 56, base: 3000, parSeconds: 1200 },
]

function shuffle(values) {
  const result = [...values]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1))
    ;[result[index], result[swap]] = [result[swap], result[index]]
  }
  return result
}

function peers(index) {
  const row = Math.floor(index / 9)
  const column = index % 9
  const boxRow = row - (row % 3)
  const boxColumn = column - (column % 3)
  const result = []
  for (let offset = 0; offset < 9; offset += 1) {
    result.push(row * 9 + offset, offset * 9 + column)
    result.push((boxRow + Math.floor(offset / 3)) * 9 + boxColumn + (offset % 3))
  }
  return result.filter((peer) => peer !== index)
}

const PEERS = Array.from({ length: 81 }, (_, index) => peers(index))

export function findConflicts(values) {
  const conflicts = new Set()
  values.forEach((value, index) => {
    if (value && PEERS[index].some((peer) => values[peer] === value)) conflicts.add(index)
  })
  return conflicts
}

export function isSolved(values) {
  return values.every(Boolean) && findConflicts(values).size === 0
}

function fillGrid(values, index = 0) {
  if (index === 81) return true
  if (values[index]) return fillGrid(values, index + 1)
  for (const candidate of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
    if (!PEERS[index].some((peer) => values[peer] === candidate)) {
      values[index] = candidate
      if (fillGrid(values, index + 1)) return true
    }
  }
  values[index] = 0
  return false
}

// Reveal or hide cells until the puzzle has the requested number of blanks.
function withBlankCount(puzzle, solution, blanks) {
  const result = [...puzzle]
  const empty = shuffle(result.flatMap((value, index) => (value ? [] : [index])))
  const filled = shuffle(result.flatMap((value, index) => (value ? [index] : [])))
  while (empty.length > blanks) {
    const index = empty.pop()
    result[index] = solution[index]
  }
  for (let count = empty.length; count < blanks && filled.length; count += 1) {
    result[filled.pop()] = 0
  }
  return result
}

export function generatePuzzle(difficultyId) {
  const difficulty = DIFFICULTIES.find((item) => item.id === difficultyId) ?? DIFFICULTIES[0]
  const solution = Array(81).fill(0)
  fillGrid(solution)
  return { puzzle: withBlankCount(solution, solution, difficulty.blanks), solution, source: 'offline' }
}

async function requestBoard(signal) {
  const response = await fetch(API_URL, { signal })
  if (!response.ok) throw new Error(`Sudoku API failed (${response.status})`)
  const grid = (await response.json())?.newboard?.grids?.[0]
  const puzzle = grid?.value?.flat()
  const solution = grid?.solution?.flat()
  const valid = (cells, allowEmpty) =>
    Array.isArray(cells) && cells.length === 81 &&
    cells.every((value) => Number.isInteger(value) && value >= (allowEmpty ? 0 : 1) && value <= 9)
  if (!valid(puzzle, true) || !valid(solution, false) || !isSolved(solution)) {
    throw new Error('Sudoku API returned an invalid board')
  }
  return { puzzle, solution, difficulty: String(grid.difficulty || '').toLowerCase() }
}

export async function fetchPuzzle(difficultyId, signal) {
  const difficulty = DIFFICULTIES.find((item) => item.id === difficultyId) ?? DIFFICULTIES[0]
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout
  const results = await Promise.allSettled(
    Array.from({ length: PARALLEL_REQUESTS }, () => requestBoard(requestSignal)),
  )
  if (signal?.aborted) throw signal.reason
  const boards = results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []))
  if (!boards.length) throw new Error('Sudoku API unavailable')

  // The API picks a random difficulty, so prefer a matching board and otherwise
  // tune the closest board's blank count to the chosen difficulty.
  const board = boards.find((item) => item.difficulty === difficulty.id) ?? boards[0]
  const puzzle = board.difficulty === difficulty.id
    ? board.puzzle
    : withBlankCount(board.puzzle, board.solution, difficulty.blanks)
  return { puzzle, solution: board.solution, source: 'api' }
}
