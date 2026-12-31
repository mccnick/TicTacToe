export const STRUCTURES = [
  {
    id: 'stack',
    name: 'Stack',
    summary:
      'Last in, first out, like a pile of plates. You can only touch the top. Undo buttons, browser history, and function calls all work this way, and it is what drives depth-first search.',
    facts: [['Push', 'O(1)'], ['Pop', 'O(1)'], ['Peek', 'O(1)'], ['Find', 'O(n)']],
  },
  {
    id: 'queue',
    name: 'Queue',
    summary:
      'First in, first out, like a line at a store. Items join at the back and leave from the front. Print jobs and matchmaking lobbies work this way, and it is what drives breadth-first search.',
    facts: [['Enqueue', 'O(1)'], ['Dequeue', 'O(1)'], ['Peek', 'O(1)'], ['Find', 'O(n)']],
  },
  {
    id: 'tree',
    name: 'Binary search tree',
    summary:
      'Smaller values go left and larger values go right, so each comparison can skip a whole branch. Try inserting 1, 2, 3, 4 into an empty tree to see how it becomes a slow, straight line.',
    facts: [['Search', 'O(log n) avg'], ['Insert', 'O(log n) avg'], ['Worst', 'O(n)']],
  },
]
