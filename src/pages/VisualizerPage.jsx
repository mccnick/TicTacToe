import { useSearchParams } from 'react-router-dom'
import GraphVisualizer from '../visualizer/GraphVisualizer.jsx'
import PathfindingVisualizer from '../visualizer/PathfindingVisualizer.jsx'
import SortingVisualizer from '../visualizer/SortingVisualizer.jsx'
import StructuresVisualizer from '../visualizer/StructuresVisualizer.jsx'
import '../visualizer/visualizer.css'

const views = [
  { id: 'pathfinding', label: 'Pathfinding', component: PathfindingVisualizer },
  { id: 'sorting', label: 'Sorting', component: SortingVisualizer },
  { id: 'graphs', label: 'Graphs', component: GraphVisualizer },
  { id: 'structures', label: 'Stacks & more', component: StructuresVisualizer },
]

function VisualizerPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeView = views.find(({ id }) => id === searchParams.get('view')) ?? views[0]
  const ActiveVisualizer = activeView.component

  return (
    <section className="page-panel viz-panel">
      <p className="eyebrow">Coding</p>
      <h1 className="page-title">Visualizer</h1>
      <p className="page-intro">
        Pick an algorithm, and watch it work one step at a time.
      </p>

      <nav className="viz-tabs" aria-label="Visualizer type">
        {views.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-current={id === activeView.id ? 'page' : undefined}
            onClick={() => setSearchParams({ view: id }, { replace: true })}
          >
            {label}
          </button>
        ))}
      </nav>

      <ActiveVisualizer />
    </section>
  )
}

export default VisualizerPage
