export const GRAPH_ALGORITHMS = [
  {
    id: 'dijkstra',
    name: "Dijkstra's algorithm",
    short: 'Dijkstra',
    frontier: 'Priority queue',
    measure: 'Distance',
    summary:
      'Finds the cheapest route from the start to every other node. It always settles the closest unsettled node next, then checks whether going through it shortens the way to its neighbors.',
    facts: [['Time', 'O((V + E) log V)'], ['Uses', 'Priority queue'], ['Used for', 'Maps, routing']],
    code: [
      'distance[start] = 0, others = ∞',
      'while the priority queue has nodes:',
      '  node = remove the closest',
      '  for each unsettled neighbor:',
      '    d = distance[node] + edge weight',
      '    if d < distance[neighbor]: update it',
    ],
  },
  {
    id: 'bfs',
    name: 'Breadth-first search',
    short: 'BFS',
    frontier: 'Queue',
    measure: 'Hops',
    summary:
      'Visits everything one hop away, then two hops away, and so on. The queue is first in, first out, which keeps the search moving outward in layers. Edge weights are ignored.',
    facts: [['Time', 'O(V + E)'], ['Uses', 'Queue'], ['Used for', 'Fewest hops']],
    code: [
      'queue = [start]',
      'while the queue has nodes:',
      '  node = remove from the front',
      '  for each neighbor:',
      '    skip it if already seen',
      '    otherwise add it to the back',
    ],
  },
  {
    id: 'dfs',
    name: 'Depth-first search',
    short: 'DFS',
    frontier: 'Stack',
    measure: 'Order',
    summary:
      'Follows one branch as far as it goes before backing up. The stack is last in, first out, so the newest discovery is always explored next. Edge weights are ignored.',
    facts: [['Time', 'O(V + E)'], ['Uses', 'Stack'], ['Used for', 'Cycles, mazes']],
    code: [
      'stack = [start]',
      'while the stack has nodes:',
      '  node = pop from the top',
      '  for each neighbor:',
      '    skip it if already visited',
      '    otherwise push it on top',
    ],
  },
  {
    id: 'prim',
    name: "Prim's algorithm",
    short: 'Prim (MST)',
    frontier: 'Priority queue',
    measure: 'Edge cost',
    summary:
      'Connects every node using the least total edge weight, called a minimum spanning tree. It grows one tree by always adding the cheapest edge that reaches a new node.',
    facts: [['Time', 'O(E log V)'], ['Uses', 'Priority queue'], ['Used for', 'Network design']],
    code: [
      'tree = {start}',
      'while the priority queue has nodes:',
      '  node = remove the cheapest to connect',
      '  for each neighbor outside the tree:',
      '    look at the edge weight',
      '    if it is cheaper than before: update it',
    ],
  },
]

export const NODES = [
  { id: 'A', x: 50, y: 200 },
  { id: 'B', x: 185, y: 70 },
  { id: 'C', x: 185, y: 330 },
  { id: 'D', x: 290, y: 200 },
  { id: 'E', x: 415, y: 60 },
  { id: 'F', x: 415, y: 340 },
  { id: 'G', x: 455, y: 200 },
  { id: 'H', x: 590, y: 200 },
]

// None of these lines cross, so any subset of them stays readable.
const POSSIBLE_EDGES = [
  'AB', 'AC', 'AD', 'BD', 'CD', 'BE', 'CF', 'DE', 'DF', 'DG', 'EG', 'FG', 'EH', 'FH', 'GH',
]

export function createDefaultEdges() {
  const weights = { AB: 4, AC: 2, AD: 9, BD: 3, CD: 5, BE: 8, CF: 7, DE: 6, DG: 2, FG: 3, EH: 2, GH: 6 }
  return Object.entries(weights).map(([id, weight]) => ({ id, from: id[0], to: id[1], weight }))
}

export function createRandomEdges() {
  const shuffled = POSSIBLE_EDGES
    .map((id) => ({ id, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ id }) => id)
  const group = Object.fromEntries(NODES.map(({ id }) => [id, id]))

  return shuffled
    .filter((id) => {
      const from = group[id[0]]
      const to = group[id[1]]
      if (from === to) return Math.random() < 0.6
      Object.keys(group).forEach((node) => {
        if (group[node] === to) group[node] = from
      })
      return true
    })
    .sort()
    .map((id) => ({ id, from: id[0], to: id[1], weight: 1 + Math.floor(Math.random() * 9) }))
}

function takeNext(algorithmId, open) {
  if (algorithmId === 'bfs') return open.shift()
  if (algorithmId === 'dfs') return open.pop()
  let best = 0
  open.forEach((entry, position) => {
    if (entry.value < open[best].value) best = position
  })
  return open.splice(best, 1)[0]
}

function describeVisit(algorithmId, node, value, parent) {
  if (parent === undefined) return `Start at ${node}`
  if (algorithmId === 'bfs') return `Take ${node} from the front of the queue`
  if (algorithmId === 'dfs') return `Pop ${node} from the top of the stack`
  if (algorithmId === 'prim') return `Connect ${node} to the tree through ${parent} for ${value}`
  return `Settle ${node}: nothing can reach it for less than ${value}`
}

export function graphSteps(algorithmId, edges, start) {
  const usesPriority = algorithmId === 'dijkstra' || algorithmId === 'prim'
  const visited = []
  const values = { [start]: algorithmId === 'dfs' ? undefined : 0 }
  const parents = {}
  const steps = []
  let open = [{ id: start, value: 0 }]

  function record(line, note, marks = {}) {
    steps.push({
      visited: [...visited],
      values: { ...values },
      parents: { ...parents },
      open: open.map((entry) => ({ ...entry })),
      line,
      note,
      ...marks,
    })
  }

  record(0, `Press play to start from ${start}`)

  while (open.length > 0) {
    const { id: current } = takeNext(algorithmId, open)
    visited.push(current)
    if (algorithmId === 'dfs') values[current] = visited.length
    record(2, describeVisit(algorithmId, current, values[current], parents[current]), { current })

    const neighbors = edges
      .filter((edge) => edge.from === current || edge.to === current)
      .map((edge) => ({ edge, next: edge.from === current ? edge.to : edge.from }))
      .filter(({ next }) => !visited.includes(next))
      .sort((a, b) => a.next.localeCompare(b.next))
    // Pushed in reverse so the alphabetically first neighbor ends up on top of the stack.
    if (algorithmId === 'dfs') neighbors.reverse()

    neighbors.forEach(({ edge, next }) => {
      const marks = { current, activeEdge: edge.id }
      const waiting = open.find((entry) => entry.id === next)

      if (algorithmId === 'bfs') {
        if (waiting) {
          record(4, `${next} is already in the queue, so skip it`, marks)
          return
        }
        parents[next] = current
        values[next] = values[current] + 1
        open.push({ id: next, value: values[next] })
        record(5, `Add ${next} to the back of the queue`, marks)
        return
      }

      if (algorithmId === 'dfs') {
        open = open.filter((entry) => entry.id !== next)
        parents[next] = current
        open.push({ id: next })
        record(5, waiting ? `Move ${next} to the top of the stack` : `Push ${next} onto the stack`, marks)
        return
      }

      const value = algorithmId === 'prim' ? edge.weight : values[current] + edge.weight
      const previous = values[next]
      if (previous !== undefined && value >= previous) {
        record(4, `${next} through ${current} costs ${value}, no better than ${previous}`, marks)
        return
      }
      parents[next] = current
      values[next] = value
      if (waiting) waiting.value = value
      else open.push({ id: next, value })
      record(
        5,
        previous === undefined
          ? `Reach ${next} through ${current} for ${value}`
          : `Cheaper way to ${next}: ${value} through ${current} instead of ${previous}`,
        marks,
      )
    })
  }

  const total = visited.reduce((sum, id) => sum + values[id], 0)
  let summary = `Done. Visit order: ${visited.join(' → ')}`
  if (algorithmId === 'dijkstra') summary = `Done. The highlighted edges are the cheapest routes from ${start}`
  if (algorithmId === 'prim') summary = `Done. Every node is connected for a total cost of ${total}`
  record(-1, summary, { finished: true })

  return steps.map((step) => ({
    ...step,
    open: usesPriority ? step.open.sort((a, b) => a.value - b.value) : step.open,
  }))
}

export function routeTo(node, parents) {
  const route = [node]
  while (parents[route[0]]) route.unshift(parents[route[0]])
  return route
}
