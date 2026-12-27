export const MAX_TREE_NODES = 14

function insertValue(node, value) {
  if (!node) return { value, left: null, right: null }
  return value < node.value
    ? { ...node, left: insertValue(node.left, value) }
    : { ...node, right: insertValue(node.right, value) }
}

export function buildTree(values) {
  return values.reduce(insertValue, null)
}

export function createRandomTree(size = 9) {
  const values = new Set([40 + Math.floor(Math.random() * 20)])
  while (values.size < size) values.add(1 + Math.floor(Math.random() * 99))
  return buildTree([...values])
}

export function layoutTree(root) {
  const nodes = []
  function visit(node, depth, parent) {
    if (!node) return
    const entry = { value: node.value, depth, parent }
    visit(node.left, depth + 1, node.value)
    entry.column = nodes.length
    nodes.push(entry)
    visit(node.right, depth + 1, node.value)
  }
  visit(root, 0, null)
  return nodes
}

function walkTo(root, value) {
  const steps = []
  const path = []
  let node = root
  while (node) {
    path.push(node.value)
    const marks = { tree: root, path: [...path], current: node.value }
    if (value === node.value) {
      steps.push({ ...marks, found: true, note: `${value} is here`, line: 1 })
      return { steps, found: true, path }
    }
    const goLeft = value < node.value
    steps.push({
      ...marks,
      note: `${value} is ${goLeft ? 'less' : 'greater'} than ${node.value}, so go ${goLeft ? 'left' : 'right'}`,
      line: goLeft ? 2 : 3,
    })
    node = goLeft ? node.left : node.right
  }
  return { steps, found: false, path }
}

export function searchSteps(root, value) {
  const { steps, found, path } = walkTo(root, value)
  const count = `${path.length} comparison${path.length === 1 ? '' : 's'}`
  steps.push(found
    ? { ...steps.at(-1), note: `Found ${value} after ${count}` }
    : { tree: root, path, line: 4, note: `${value} is not in the tree (${count})` })
  return steps
}

export function insertSteps(root, value) {
  const { steps, found, path } = walkTo(root, value)
  if (found) {
    steps.push({ ...steps.at(-1), note: `${value} is already in the tree` })
    return { tree: root, steps }
  }
  const tree = insertValue(root, value)
  steps.push({ tree, path, current: value, found: true, line: 4, note: `Empty spot found, so insert ${value}` })
  return { tree, steps }
}

export function traversalSteps(root) {
  const visited = []
  const steps = layoutTree(root).map(({ value }) => {
    visited.push(value)
    return {
      tree: root,
      path: [...visited],
      current: value,
      line: 1,
      note: `Left side first, then the node, then the right: ${visited.join(', ')}`,
    }
  })
  steps.push({ tree: root, path: visited, line: -1, note: `In-order gives sorted values: ${visited.join(', ')}` })
  return steps
}
