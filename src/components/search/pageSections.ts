// The sections of the long pages, for the search: each page exports the list it renders its
// headings from, so the search cannot name a section the page does not have.
import type { Lang } from '../../i18n'
import type { PageSection } from '../../lib/siteSearch'
import { pageSections as gettingStarted } from '../../pages/GettingStartedPage'
import { pageSections as filterCommands } from '../../pages/FilterCommandsPage'
import { pageSections as filterGuide } from '../../pages/FilterGuidePage'
import { pageSections as companionWebTest } from '../../pages/CompanionWebTestPage'
import { pageSections as photoLoad } from '../../pages/PhotoLoadPage'
import { pageSections as rxFixTest } from '../../pages/RxFixTestPage'
import { pageSections as observerSettings } from '../../pages/ObserverSettingsPage'
import { pageSections as mqttCli } from '../../pages/MqttCliPage'
import { pageSections as mctoMqtt } from '../../pages/MctoMqttPage'

const SOURCES: Record<string, (lang: Lang) => PageSection[]> = {
  '/getting-started': gettingStarted,
  '/filter-commands': filterCommands,
  '/filter-guide': filterGuide,
  '/companion-web-test': companionWebTest,
  '/rx-fix-test': rxFixTest,
  '/mesh-photos': photoLoad,
  '/observer-settings': observerSettings,
  '/mqtt-cli': mqttCli,
  '/mcmqtt-toml': mctoMqtt,
}

export function sectionsOf(route: string, lang: Lang): PageSection[] {
  return SOURCES[route]?.(lang) ?? []
}
