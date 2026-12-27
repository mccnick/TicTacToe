export const MIN_SIZE = 5
export const MAX_SIZE = 60
export const MAX_VALUE = 999

export const SORT_ALGORITHMS = [
  {
    id: 'bubble',
    name: 'Bubble sort',
    short: 'Bubble',
    summary:
      'Compares neighbors and swaps them if they are out of order. After each pass, the largest remaining value has "bubbled" to the end. Simple to understand, slow on big lists.',
    facts: [['Average', 'O(n²)'], ['Worst', 'O(n²)'], ['Memory', 'O(1)'], ['Stable', 'Yes']],
    code: [
      'for end from n-1 down to 1:',
      '  for i from 0 to end-1:',
      '    if a[i] > a[i+1]:',
      '      swap(a[i], a[i+1])',
      '  a[end] is now in place',
      '  if nothing was swapped: stop',
    ],
  },
  {
    id: 'selection',
    name: 'Selection sort',
    short: 'Selection',
    summary:
      'Scans everything that is left to find the smallest value, then swaps it to the front. It always does the same number of comparisons, but very few swaps.',
    facts: [['Average', 'O(n²)'], ['Worst', 'O(n²)'], ['Memory', 'O(1)'], ['Stable', 'No']],
    code: [
      'for i from 0 to n-2:',
      '  min = i',
      '  for j from i+1 to n-1:',
      '    if a[j] < a[min]: min = j',
      '  swap(a[i], a[min])',
    ],
  },
  {
    id: 'insertion',
    name: 'Insertion sort',
    short: 'Insertion',
    summary:
      'Works like sorting a hand of cards: take the next value and slide it left until it fits. It is very fast when the list is already nearly sorted, so try that preset.',
    facts: [['Average', 'O(n²)'], ['Worst', 'O(n²)'], ['Memory', 'O(1)'], ['Stable', 'Yes']],
    code: [
      'for i from 1 to n-1:',
      '  j = i',
      '  while j > 0 and a[j-1] > a[j]:',
      '    swap(a[j-1], a[j]); j = j - 1',
    ],
  },
  {
    id: 'merge',
    name: 'Merge sort',
    short: 'Merge',
    summary:
      'Splits the list in half until every piece has one value, then merges the pieces back together in order. Reliably fast on any input, but it needs extra memory to hold the halves.',
    facts: [['Average', 'O(n log n)'], ['Worst', 'O(n log n)'], ['Memory', 'O(n)'], ['Stable', 'Yes']],
    code: [
      'sort(lo, hi):',
      '  if lo >= hi: return',
      '  sort left half, sort right half',
      '  copy both halves',
      '  while both have values:',
      '    write the smaller front value back',
      '  write back whatever is left',
    ],
  },
  {
    id: 'quick',
    name: 'Quick sort',
    short: 'Quick',
    summary:
      'Picks a pivot, moves smaller values to its left and larger ones to its right, then repeats on each side. Usually very fast, but this last-value pivot struggles on reversed or sorted lists.',
    facts: [['Average', 'O(n log n)'], ['Worst', 'O(n²)'], ['Memory', 'O(log n)'], ['Stable', 'No']],
    code: [
      'sort(lo, hi):',
      '  pivot = a[hi]; p = lo',
      '  for i from lo to hi-1:',
      '    if a[i] < pivot:',
      '      swap(a[i], a[p]); p = p + 1',
      '  swap(a[p], a[hi])',
      '  sort(lo, p-1); sort(p+1, hi)',
    ],
  },
  {
    id: 'heap',
    name: 'Heap sort',
    short: 'Heap',
    summary:
      'Arranges the list into a max-heap, a tree where every parent beats its children, so the largest value is always first. Then it repeatedly moves that value to the end and repairs the heap.',
    facts: [['Average', 'O(n log n)'], ['Worst', 'O(n log n)'], ['Memory', 'O(1)'], ['Stable', 'No']],
    code: [
      'build a max-heap',
      'for end from n-1 down to 1:',
      '  swap(a[0], a[end])',
      '  siftDown(0)',
      'siftDown(parent):',
      '  child = larger of its children',
      '  if child > parent: swap, keep going',
    ],
  },
]

function createRecorder(values) {
  const array = [...values]
  const steps = []
  const sorted = new Set()
  let comparisons = 0
  let writes = 0

  function record(line, note, marks = {}) {
    steps.push({ array: [...array], sorted: new Set(sorted), comparisons, writes, line, note, ...marks })
  }

  return {
    array,
    steps,
    sorted,
    record,
    compare(i, j, line, marks) {
      comparisons += 1
      record(line, `Compare ${array[i]} and ${array[j]}`, { ...marks, comparing: [i, j] })
      return array[i] - array[j]
    },
    compareValues(left, right, line, marks) {
      comparisons += 1
      record(line, `Compare ${left} and ${right}`, marks)
      return left - right
    },
    swap(i, j, line, marks) {
      if (i === j) return
      const note = `Swap ${array[i]} and ${array[j]}`
      ;[array[i], array[j]] = [array[j], array[i]]
      writes += 2
      record(line, note, { ...marks, writing: [i, j] })
    },
    write(index, value, line, marks) {
      array[index] = value
      writes += 1
      record(line, `Write ${value} into position ${index + 1}`, { ...marks, writing: [index] })
    },
  }
}

const sorters = {
  bubble({ array, sorted, compare, swap, record }) {
    for (let end = array.length - 1; end > 0; end -= 1) {
      let swapped = false
      const range = [0, end]
      for (let i = 0; i < end; i += 1) {
        if (compare(i, i + 1, 2, { range }) > 0) {
          swap(i, i + 1, 3, { range })
          swapped = true
        }
      }
      sorted.add(end)
      record(4, `${array[end]} is in its final place`)
      if (!swapped) {
        record(5, 'Nothing was swapped, so everything left is already in order')
        return
      }
    }
  },

  selection({ array, sorted, compare, swap, record }) {
    for (let i = 0; i < array.length - 1; i += 1) {
      let min = i
      const range = [i, array.length - 1]
      for (let j = i + 1; j < array.length; j += 1) {
        if (compare(j, min, 3, { range, pivot: min }) < 0) min = j
      }
      swap(i, min, 4, { range })
      sorted.add(i)
      record(4, `${array[i]} is in its final place`)
    }
  },

  insertion({ array, compare, swap, record }) {
    for (let i = 1; i < array.length; i += 1) {
      const range = [0, i]
      record(1, `Pick up ${array[i]} and find where it belongs`, { range, pivot: i })
      for (let j = i; j > 0 && compare(j - 1, j, 2, { range }) > 0; j -= 1) {
        swap(j - 1, j, 3, { range })
      }
    }
  },

  merge({ array, compareValues, write, record }) {
    function sort(lo, hi) {
      if (lo >= hi) return
      const mid = Math.floor((lo + hi) / 2)
      sort(lo, mid)
      sort(mid + 1, hi)

      const range = [lo, hi]
      const left = array.slice(lo, mid + 1)
      const right = array.slice(mid + 1, hi + 1)
      record(3, `Merge positions ${lo + 1}–${mid + 1} with ${mid + 2}–${hi + 1}`, { range })
      let target = lo
      while (left.length > 0 && right.length > 0) {
        const takeLeft = compareValues(left[0], right[0], 4, { range }) <= 0
        write(target, takeLeft ? left.shift() : right.shift(), 5, { range })
        target += 1
      }
      ;[...left, ...right].forEach((value) => {
        write(target, value, 6, { range })
        target += 1
      })
    }
    sort(0, array.length - 1)
  },

  quick({ array, sorted, compare, swap, record }) {
    function sort(lo, hi) {
      if (lo > hi) return
      if (lo === hi) {
        sorted.add(lo)
        return
      }
      const marks = { range: [lo, hi], pivot: hi }
      record(1, `Use ${array[hi]} as the pivot`, marks)
      let boundary = lo
      for (let i = lo; i < hi; i += 1) {
        if (compare(i, hi, 3, marks) < 0) {
          swap(i, boundary, 4, marks)
          boundary += 1
        }
      }
      swap(boundary, hi, 5, { range: [lo, hi] })
      sorted.add(boundary)
      record(5, `Pivot ${array[boundary]} is in its final place`, { range: [lo, hi], pivot: boundary })
      sort(lo, boundary - 1)
      sort(boundary + 1, hi)
    }
    sort(0, array.length - 1)
  },

  heap({ array, sorted, compare, swap, record }) {
    function siftDown(start, size) {
      const range = [0, size - 1]
      let parent = start
      while (parent * 2 + 1 < size) {
        let child = parent * 2 + 1
        if (child + 1 < size && compare(child + 1, child, 5, { range, pivot: parent }) > 0) child += 1
        if (compare(child, parent, 6, { range }) <= 0) return
        swap(child, parent, 6, { range })
        parent = child
      }
    }

    record(0, 'Build a max-heap so the largest value is first')
    for (let i = Math.floor(array.length / 2) - 1; i >= 0; i -= 1) siftDown(i, array.length)
    for (let end = array.length - 1; end > 0; end -= 1) {
      swap(0, end, 2, { range: [0, end] })
      sorted.add(end)
      record(2, `${array[end]} is in its final place`, { range: [0, end - 1] })
      siftDown(0, end)
    }
  },
}

export function sortSteps(algorithmId, values) {
  const recorder = createRecorder(values)
  recorder.record(-1, 'Press play to start sorting')
  sorters[algorithmId](recorder)
  recorder.array.forEach((_, index) => recorder.sorted.add(index))
  recorder.record(-1, 'Sorted!')
  return recorder.steps
}

export const PRESETS = [
  { id: 'random', label: 'Random' },
  { id: 'nearly', label: 'Nearly sorted' },
  { id: 'reversed', label: 'Reversed' },
  { id: 'duplicates', label: 'Few unique' },
]

export function createValues(preset, size) {
  const random = Array.from({ length: size }, () => 5 + Math.floor(Math.random() * 95))
  if (preset === 'reversed') return random.sort((a, b) => b - a)
  if (preset === 'duplicates') return random.map((value) => 20 * Math.ceil(value / 20))
  if (preset === 'nearly') {
    random.sort((a, b) => a - b)
    for (let count = 0; count < Math.ceil(size / 10); count += 1) {
      const i = Math.floor(Math.random() * (size - 1))
      ;[random[i], random[i + 1]] = [random[i + 1], random[i]]
    }
  }
  return random
}

/** Returns `{ values }` or `{ error }`. */
export function parseValues(text) {
  const parts = text.split(/[\s,]+/).filter(Boolean)
  if (parts.some((part) => !/^\d+$/.test(part) || Number(part) < 1 || Number(part) > MAX_VALUE)) {
    return { error: `Use whole numbers from 1 to ${MAX_VALUE}, separated by commas.` }
  }
  if (parts.length < 2 || parts.length > MAX_SIZE) {
    return { error: `Enter between 2 and ${MAX_SIZE} numbers.` }
  }
  return { values: parts.map(Number) }
}
