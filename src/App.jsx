// The main component: decides which screen to show.
// "screen" remembers where we are:
//   { name: 'area', areaId: 'work' }       → list of projects in an area
//   { name: 'project', projectId: '...' }  → tasks of one project
import { useState } from 'react'
import { useData } from './storage.js'
import BottomNav from './components/BottomNav.jsx'
import AreaPage from './pages/AreaPage.jsx'
import ProjectPage from './pages/ProjectPage.jsx'

export default function App() {
  const [data, actions] = useData()
  const [screen, setScreen] = useState({ name: 'area', areaId: 'work' })

  const project =
    screen.name === 'project' ? data.projects.find((p) => p.id === screen.projectId) : null

  // The area highlighted in the bottom menu.
  const currentAreaId = project ? project.areaId : screen.areaId

  return (
    <div className="app">
      <main className="content">
        {project ? (
          <ProjectPage
            project={project}
            tasks={data.tasks.filter((t) => t.projectId === project.id)}
            actions={actions}
            onBack={() => setScreen({ name: 'area', areaId: project.areaId })}
          />
        ) : (
          <AreaPage
            areaId={currentAreaId}
            projects={data.projects.filter((p) => p.areaId === currentAreaId)}
            tasks={data.tasks}
            actions={actions}
            onOpenProject={(id) => setScreen({ name: 'project', projectId: id })}
          />
        )}
      </main>
      <BottomNav
        currentAreaId={currentAreaId}
        onSelect={(areaId) => setScreen({ name: 'area', areaId })}
      />
    </div>
  )
}
