import { lazy, Suspense, type ReactNode } from 'react'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { LangProvider } from './hooks/useLang'
import ShellLayout from './components/layout/ShellLayout'
import NotFoundPage from './components/layout/NotFoundPage'
import HomePage from './pages/HomePage'
import IndexPage from './pages/IndexPage'
import MqttCliPage from './pages/MqttCliPage'
import FilterCliPage from './pages/FilterCliPage'
import FilterGuidePage from './pages/FilterGuidePage'
import FilterCommandsPage from './pages/FilterCommandsPage'
import FilterTemplatesPage from './pages/FilterTemplatesPage'
import FilterTemplatesGuidePage from './pages/FilterTemplatesGuidePage'
import CompanionWebTestPage from './pages/CompanionWebTestPage'
import RxFixTestPage from './pages/RxFixTestPage'
import PhotoLoadPage from './pages/PhotoLoadPage'
import ObserverSettingsPage from './pages/ObserverSettingsPage'
import KeygenPage from './pages/KeygenPage'
import FleetJobsPage from './pages/FleetJobsPage'
import MctoMqttPage from './pages/MctoMqttPage'
import ConnectedProjectsPage from './pages/ConnectedProjectsPage'
import FlasherPage from './pages/FlasherPage'
import FuotaPage from './pages/FuotaPage'
import UsbConfigPage from './pages/UsbConfigPage'
import ChangelogPage from './pages/ChangelogPage'
import CliWikiPage from './pages/CliWikiPage'
import GettingStartedPage from './pages/GettingStartedPage'
import AccessibilityPage from './pages/AccessibilityPage'

// Loaded on first visit: it pulls in Leaflet and the repeater list.
const GeofencePage = lazy(() => import('./pages/GeofencePage'))

function Lazy({ children }: { children: ReactNode }) {
  return <Suspense fallback={<p className="empty-msg">…</p>}>{children}</Suspense>
}

/** Every page renders inside the shared DMC shell (header, drawer, main, footer). */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<ShellLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/channel-browser" element={<IndexPage />} />
        <Route path="/mqtt-cli" element={<MqttCliPage />} />
        <Route path="/filter-cli" element={<FilterCliPage />} />
        <Route path="/filter-commands" element={<FilterCommandsPage />} />
        <Route path="/filter-guide" element={<FilterGuidePage />} />
        <Route path="/filter-templates" element={<FilterTemplatesPage />} />
        <Route path="/filter-templates-guide" element={<FilterTemplatesGuidePage />} />
        <Route path="/geofence" element={<Lazy><GeofencePage /></Lazy>} />
        <Route path="/mcmqtt-toml" element={<MctoMqttPage />} />
        <Route path="/connected-projects" element={<ConnectedProjectsPage />} />
        <Route path="/connected-brokers" element={<Navigate to="/connected-projects" replace />} />
        <Route path="/keygen" element={<KeygenPage />} />
        <Route path="/fleet-jobs" element={<FleetJobsPage />} />
        <Route path="/flasher" element={<FlasherPage />} />
        <Route path="/flasher-fuota" element={<FuotaPage />} />
        <Route path="/companion-web-test" element={<CompanionWebTestPage />} />
        <Route path="/rx-fix-test" element={<RxFixTestPage />} />
        <Route path="/mesh-photos" element={<PhotoLoadPage />} />
        <Route path="/observer-settings" element={<ObserverSettingsPage />} />
        <Route path="/usb-config" element={<UsbConfigPage />} />
        <Route path="/changelog" element={<ChangelogPage />} />
        <Route path="/cli-wiki" element={<CliWikiPage />} />
        <Route path="/getting-started" element={<GettingStartedPage />} />
        <Route path="/accessibility" element={<AccessibilityPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <LangProvider>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </LangProvider>
  )
}
