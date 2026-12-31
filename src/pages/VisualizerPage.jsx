import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { GRAPH_ALGORITHMS } from '../visualizer/graphs.js'
import GraphVisualizer from '../visualizer/GraphVisualizer.jsx'
import { PATH_ALGORITHMS } from '../visualizer/pathfinding.js'
import PathfindingVisualizer from '../visualizer/PathfindingVisualizer.jsx'
import { PlaySlotContext } from '../visualizer/playSlot.js'
import { Select } from '../visualizer/shared.jsx'
import { SORT_ALGORITHMS } from '../visualizer/sorting.js'
import SortingVisualizer from '../visualizer/SortingVisualizer.jsx'
import { STRUCTURES } from '../visualizer/structures.js'
import StructuresVisualizer from '../visualizer/StructuresVisualizer.jsx'
import '../visualizer/visualizer.css'
import { useScrollIntoPlace } from './useScrollIntoPlace.js'

const views = [
  { id: 'pathfinding', label: 'Pathfinding', algorithms: PATH_ALGORITHMS, component: PathfindingVisualizer },
  { id: 'sorting', label: 'Sorting', algorithms: SORT_ALGORITHMS, component: SortingVisualizer },
  { id: 'graphs', label: 'Graphs', algorithms: GRAPH_ALGORITHMS, component: GraphVisualizer },
  { id: 'structures', label: 'Data structures', algorithms: STRUCTURES, component: StructuresVisualizer },
]

function VisualizerPage() {
  const panelRef = useScrollIntoPlace('start')
  const [playSlot, setPlaySlot] = useState(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const activeView = views.find(({ id }) => id === searchParams.get('view')) ?? views[0]
  const algorithm = activeView.algorithms.find(({ id }) => id === searchParams.get('algorithm'))
    ?? activeView.algorithms[0]
  const ActiveVisualizer = activeView.component

  // Different views share algorithm ids (like "bfs"), so option values include the view.
  function choose(value) {
    const [view, algorithmId] = value.split('/')
    setSearchParams({ view, algorithm: algorithmId }, { replace: true, state: { keepScroll: true } })
  }

  return (
    <section ref={panelRef} className="page-panel viz-panel">
      <header className="viz-header">
        <div className="viz-heading">
          <p className="eyebrow">Code</p>
          <h1 className="page-title">Visualizer</h1>
          <p className="page-intro">
            Pick an algorithm and press Play to watch it work.
          </p>
        </div>

        <div className="viz-launch">
          <div ref={setPlaySlot} className="viz-play-slot" />
          <Select label="Algorithm" value={`${activeView.id}/${algorithm.id}`} onChange={choose}>
            {views.map((view) => (
              <optgroup key={view.id} label={view.label}>
                {view.algorithms.map(({ id, name }) => (
                  <option key={id} value={`${view.id}/${id}`}>{name}</option>
                ))}
              </optgroup>
            ))}
          </Select>
        </div>
      </header>

      <PlaySlotContext value={playSlot}>
        <ActiveVisualizer algorithm={algorithm} />
      </PlaySlotContext>
    </section>
  )
}

export default VisualizerPage
