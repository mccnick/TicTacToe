export const EMPTY = 0
export const WALL = 1
export const MUD = 2
export const MUD_COST = 5

export const PATH_ALGORITHMS = [
  {
    id: 'bfs',
    name: 'Breadth-first search',
    short: 'BFS',
    frontier: 'queue',
    summary:
      'Spreads out like a ripple, checking every cell one step away, then two steps away, and so on. The path it finds always has the fewest steps, but it ignores how slow the terrain is.',
    facts: [['Time', 'O(V + E)'], ['Uses', 'Queue'], ['Best path?', 'Fewest steps']],
    code: [
      'queue = [start]',
      'while queue is not empty:',
      '  cell = queue.removeFirst()',
      '  if cell is goal: stop',
      '  add unseen neighbors to the back',
      'walk parents back to start',
    ],
  },
  {
    id: 'dfs',
    name: 'Depth-first search',
    short: 'DFS',
    frontier: 'stack',
    summary:
      'Commits to one direction and follows it until it hits a dead end, then backs up and tries the next option. It is light on memory, but the path it finds is often a long, winding one.',
    facts: [['Time', 'O(V + E)'], ['Uses', 'Stack'], ['Best path?', 'No guarantee']],
    code: [
      'stack = [start]',
      'while stack is not empty:',
      '  cell = stack.pop()',
      '  if cell is goal: stop',
      '  push unvisited neighbors on top',
      'walk parents back to start',
    ],
  },
  {
    id: 'dijkstra',
    name: "Dijkstra's algorithm",
    short: 'Dijkstra',
    frontier: 'priority queue',
    summary:
      'Always expands the cheapest cell reached so far. Because it counts terrain cost, it will walk around mud when the detour is cheaper, and the path it finds is always the cheapest.',
    facts: [['Time', 'O((V + E) log V)'], ['Uses', 'Priority queue'], ['Best path?', 'Lowest cost']],
    code: [
      'cost[start] = 0',
      'while cells remain:',
      '  cell = cheapest unvisited cell',
      '  if cell is goal: stop',
      '  update neighbors if this way is cheaper',
      'walk parents back to start',
    ],
  },
  {
    id: 'astar',
    name: 'A* search',
    short: 'A*',
    frontier: 'priority queue',
    summary:
      'Dijkstra with a sense of direction. It adds an estimate of the distance left to the goal, so it usually explores far fewer cells and still finds the cheapest path. Games use it a lot.',
    facts: [['Time', 'O((V + E) log V)'], ['Uses', 'Priority queue'], ['Best path?', 'Lowest cost']],
    code: [
      'cost[start] = 0',
      'while cells remain:',
      '  cell = lowest cost + distance to goal',
      '  if cell is goal: stop',
      '  update neighbors if this way is cheaper',
      'walk parents back to start',
    ],
  },
  {
    id: 'greedy',
    name: 'Greedy best-first search',
    short: 'Greedy',
    frontier: 'priority queue',
    summary:
      'Always runs toward whichever cell looks closest to the goal. It is often quick, but it never considers the cost so far, so walls and mud can trick it into a bad path.',
    facts: [['Time', 'O((V + E) log V)'], ['Uses', 'Priority queue'], ['Best path?', 'No guarantee']],
    code: [
      'open = [start]',
      'while open is not empty:',
      '  cell = the one nearest to goal',
      '  if cell is goal: stop',
      '  add unseen neighbors to open',
      'walk parents back to start',
    ],
  },
]

function neighborsOf(index, cols, rows) {
  const col = index % cols
  const row = Math.floor(index / cols)
  const neighbors = []
  if (row > 0) neighbors.push(index - cols)
  if (col < cols - 1) neighbors.push(index + 1)
  if (row < rows - 1) neighbors.push(index + cols)
  if (col > 0) neighbors.push(index - 1)
  return neighbors
}

function takeNext(algorithmId, open, cost, distanceToGoal) {
  if (algorithmId === 'bfs') return open.shift()
  if (algorithmId === 'dfs') return open.pop()

  let best = 0
  let bestScore = Infinity
  let bestDistance = Infinity
  open.forEach((cell, position) => {
    const distance = distanceToGoal(cell)
    let score = cost[cell]
    if (algorithmId === 'astar') score += distance
    else if (algorithmId === 'greedy') score = distance
    const winsTie = algorithmId === 'astar' && score === bestScore && distance < bestDistance
    if (score < bestScore || winsTie) {
      best = position
      bestScore = score
      bestDistance = distance
    }
  })
  return open.splice(best, 1)[0]
}

/**
 * Runs a search and records when each cell changes, so any step can be drawn without replaying it.
 * Step 0 is the untouched grid, then one step per visited cell, then one step per path cell.
 */
export function searchGrid(algorithmId, board) {
  const { cells, cols, rows, start, goal } = board
  const parent = new Array(cells.length).fill(-1)
  const cost = new Array(cells.length).fill(Infinity)
  const visitedAt = new Array(cells.length).fill(Infinity)
  const openedAt = new Array(cells.length).fill(Infinity)
  const pathAt = new Array(cells.length).fill(Infinity)
  const visits = []
  const openCounts = [1]
  const open = [start]
  let openCount = 1

  function distanceToGoal(cell) {
    return Math.abs((cell % cols) - (goal % cols)) +
      Math.abs(Math.floor(cell / cols) - Math.floor(goal / cols))
  }

  cost[start] = 0
  openedAt[start] = 0

  while (open.length > 0) {
    const current = takeNext(algorithmId, open, cost, distanceToGoal)
    if (visitedAt[current] !== Infinity) continue

    visits.push(current)
    const step = visits.length
    visitedAt[current] = step
    openCount -= 1

    if (current === goal) {
      openCounts.push(openCount)
      break
    }

    const neighbors = neighborsOf(current, cols, rows)
    if (algorithmId === 'dfs') neighbors.reverse()
    neighbors.forEach((next) => {
      if (cells[next] === WALL || visitedAt[next] !== Infinity) return
      const isNew = openedAt[next] === Infinity
      const nextCost = cost[current] + (cells[next] === MUD ? MUD_COST : 1)
      const isBetter = algorithmId === 'dfs' ||
        (algorithmId === 'dijkstra' || algorithmId === 'astar' ? nextCost < cost[next] : isNew)
      if (!isBetter) return

      parent[next] = current
      cost[next] = nextCost
      open.push(next)
      if (isNew) {
        openedAt[next] = step
        openCount += 1
      }
    })
    openCounts.push(openCount)
  }

  const found = visitedAt[goal] !== Infinity
  const path = []
  if (found) {
    for (let cell = goal; cell !== -1; cell = parent[cell]) path.unshift(cell)
    path.forEach((cell, position) => {
      pathAt[cell] = visits.length + 1 + position
    })
  }

  return {
    found,
    visits,
    path,
    cost: found ? cost[goal] : null,
    visitedAt,
    openedAt,
    pathAt,
    openCounts,
    // An unreachable goal gets one closing step so the "no path" message has somewhere to appear.
    stepCount: 1 + visits.length + (found ? path.length : 1),
  }
}

export function createDefaultBoard(cols, rows) {
  const cells = new Array(cols * rows).fill(EMPTY)
  const middleRow = Math.floor(rows / 2)
  const middleCol = Math.floor(cols / 2)
  for (let row = middleRow - 2; row <= middleRow + 2; row += 1) {
    for (let col = middleCol - 2; col <= middleCol; col += 1) {
      cells[row * cols + col] = MUD
    }
  }
  for (let row = middleRow - 1; row <= middleRow + 4; row += 1) {
    cells[row * cols + middleCol + 2] = WALL
  }
  return {
    cols,
    rows,
    cells,
    start: middleRow * cols + 1,
    goal: middleRow * cols + cols - 2,
  }
}

export function createEmptyBoard(board) {
  return { ...board, cells: new Array(board.cells.length).fill(EMPTY) }
}

export function createTerrainBoard(board) {
  let next = createEmptyBoard(board)
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const candidate = {
      ...board,
      cells: board.cells.map((_, index) => {
        if (index === board.start || index === board.goal) return EMPTY
        const roll = Math.random()
        if (roll < 0.24) return WALL
        return roll < 0.44 ? MUD : EMPTY
      }),
    }
    if (searchGrid('bfs', candidate).found) {
      next = candidate
      break
    }
  }
  return next
}

/** Carves a maze with a randomized depth-first walk; expects odd dimensions. */
export function createMazeBoard(board) {
  const { cols, rows } = board
  const cells = new Array(cols * rows).fill(WALL)
  const start = cols + 1
  const goal = (rows - 2) * cols + cols - 2
  const trail = [start]
  cells[start] = EMPTY

  while (trail.length > 0) {
    const current = trail[trail.length - 1]
    const col = current % cols
    const row = Math.floor(current / cols)
    const options = [[0, -2], [2, 0], [0, 2], [-2, 0]].filter(([dx, dy]) => {
      const nextCol = col + dx
      const nextRow = row + dy
      return nextCol > 0 && nextCol < cols - 1 && nextRow > 0 && nextRow < rows - 1 &&
        cells[nextRow * cols + nextCol] === WALL
    })
    if (options.length === 0) {
      trail.pop()
      continue
    }
    const [dx, dy] = options[Math.floor(Math.random() * options.length)]
    cells[current + dx / 2 + (dy / 2) * cols] = EMPTY
    const next = current + dx + dy * cols
    cells[next] = EMPTY
    trail.push(next)
  }

  // Open a few extra gaps so there is more than one route and the algorithms can disagree.
  for (let row = 1; row < rows - 1; row += 1) {
    for (let col = 1; col < cols - 1; col += 1) {
      const isBetweenRooms = (row % 2) !== (col % 2)
      if (isBetweenRooms && Math.random() < 0.1) cells[row * cols + col] = EMPTY
    }
  }

  return { ...board, cells, start, goal }
}
