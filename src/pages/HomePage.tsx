import { defineCopy, pickCopy } from '../locales'
import { useLang } from '../hooks/useLang'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import ToolCard from '../components/page/ToolCard'
import CopyButton from '../components/page/CopyButton'
import Freshness from '../components/page/Freshness'
import SearchField from '../components/search/SearchField'
import { NAV, findItem, say, type NavChild } from '../shell/nav'
import { FIRMWARE } from '../data/firmware'
import { COMMUNITY_LINKS, LINKS, REFERENCE_LINKS } from '../data/links'
import { MQTT_COLLECTORS, MQTT_TOPIC_FORMAT } from '../data/mqtt'
import { HOME_ANALYZERS } from '../data/projects'
import { NL_RADIO, NL_RADIO_LIMBURG } from '../data/radio'

const SF = `SF${NL_RADIO.spreadingFactor.value}`
const CR = `CR${NL_RADIO.codingRate.value}`
const CR_WEAK = `CR${NL_RADIO.codingRateWeakLink.value}`
const LIMBURG = `${NL_RADIO_LIMBURG.preset.value}: SF${NL_RADIO_LIMBURG.spreadingFactor.value}, CR${NL_RADIO_LIMBURG.codingRate.value}, ${NL_RADIO_LIMBURG.pathHashBytes.value}-byte path hash`
const FW = `v${FIRMWARE.recommended.value}`
const FW_MIN = FIRMWARE.minimum.value
const ADVERT_HOURS = NL_RADIO.floodAdvertHours.value

const copy = defineCopy('home', {
  nl: {
    url: 'Adres (URL)',
    port: 'Poort',
    enabled: 'aan',
    linksTitle: 'Handige links',
    linksSub: 'Actuele referenties voor MeshCore NL, regio-indeling, firmware en community-tools.',
    communities: 'MeshCore Nederland Communities',
    communitiesSub: 'Handige MeshCore NL-communities om te volgen of aan deel te nemen.',
    analyzers: 'MeshCore Analyzers',
    analyzersSub: 'Dashboards voor live netwerkuitvoer en kanaalactiviteit op het MeshCore-netwerk.',
    mqttTitle: 'DutchMeshCore MQTT verbindingsinformatie',
    radioTitle: 'NL Radio Settings',
    radioSub: 'Aanbevolen radio-instellingen voor MeshCore NL.',
    radioParam: 'Parameter',
    radioValue: 'Waarde',
    radioPreset: 'Radio preset',
    radioPresetValue: NL_RADIO.preset.value,
    radioSf: 'Spreading factor',
    radioSfValue: SF,
    radioCr: 'Coding rate',
    radioCrValue: `${CR} (bij zwakke verbindingen kan ${CR_WEAK}: maakt alleen je eigen zendsignaal sterker en kost meer airtime)`,
    radioFrequency: 'Frequentie',
    radioFrequencyValue: `${NL_RADIO.frequencyMHz.value} MHz`,
    radioBandwidth: 'Bandbreedte',
    radioBandwidthValue: `${NL_RADIO.bandwidthKHz.value} kHz`,
    radioAdvert: 'Advert interval',
    radioAdvertValue: `${ADVERT_HOURS} uur minimum (flood adverts)`,
    radioFirmware: 'Firmware',
    radioFirmwareValue: `${FW} aanbevolen (${FW_MIN} minimum)`,
    radioNodeSettings: 'Node-instellingen',
    tls: 'TLS',
    audience: 'Audience',
    auth: 'Authenticatie',
    topicFormat: 'Topic-formaat',
    collector: 'Collector',
  },
  en: {
    url: 'URL',
    port: 'Port',
    enabled: 'on',
    linksTitle: 'Useful links',
    linksSub: 'Current references for MeshCore NL, region naming, firmware, and community tools.',
    communities: 'MeshCore Nederland Communities',
    communitiesSub: 'Useful MeshCore NL communities to follow or join.',
    analyzers: 'MeshCore Analyzers',
    analyzersSub: 'Dashboards for live network output and channel activity on the MeshCore network.',
    mqttTitle: 'DutchMeshCore MQTT connection info',
    radioTitle: 'NL Radio Settings',
    radioSub: 'Recommended radio settings for MeshCore NL.',
    radioParam: 'Parameter',
    radioValue: 'Value',
    radioPreset: 'Radio preset',
    radioPresetValue: NL_RADIO.preset.value,
    radioSf: 'Spreading factor',
    radioSfValue: SF,
    radioCr: 'Coding rate',
    radioCrValue: `${CR} (for weak links ${CR_WEAK} is possible: it only makes your own transmissions sturdier and costs more airtime)`,
    radioFrequency: 'Frequency',
    radioFrequencyValue: `${NL_RADIO.frequencyMHz.value} MHz`,
    radioBandwidth: 'Bandwidth',
    radioBandwidthValue: `${NL_RADIO.bandwidthKHz.value} kHz`,
    radioAdvert: 'Advert interval',
    radioAdvertValue: `${ADVERT_HOURS} hours minimum (flood adverts)`,
    radioFirmware: 'Firmware',
    radioFirmwareValue: `${FW} recommended (${FW_MIN} minimum)`,
    radioNodeSettings: 'Node Settings',
    tls: 'TLS',
    audience: 'Audience',
    auth: 'Auth',
    topicFormat: 'Topic format',
    collector: 'Collector',
  },
  de: {
    url: 'Adresse (URL)',
    port: 'Port',
    enabled: 'an',
    linksTitle: 'Nützliche Links',
    linksSub: 'Aktuelle Referenzen für MeshCore NL, Regionsbenennung, Firmware und Community-Tools.',
    communities: 'MeshCore Nederland Communities',
    communitiesSub: 'Nützliche MeshCore NL-Communities zum Folgen oder Beitreten.',
    analyzers: 'MeshCore Analyzers',
    analyzersSub: 'Dashboards für Live-Netzwerkausgabe und Kanalaktivität im MeshCore-Netz.',
    mqttTitle: 'DutchMeshCore MQTT-Verbindungsinformationen',
    radioTitle: 'NL Radio Settings',
    radioSub: 'Empfohlene Funkeinstellungen für MeshCore NL.',
    radioParam: 'Parameter',
    radioValue: 'Wert',
    radioPreset: 'Radio preset',
    radioPresetValue: NL_RADIO.preset.value,
    radioSf: 'Spreading factor',
    radioSfValue: SF,
    radioCr: 'Coding rate',
    radioCrValue: `${CR} (bei schwachen Verbindungen ist ${CR_WEAK} möglich: macht nur deine eigenen Aussendungen robuster und kostet mehr Airtime)`,
    radioFrequency: 'Frequenz',
    radioFrequencyValue: `${NL_RADIO.frequencyMHz.value} MHz`,
    radioBandwidth: 'Bandbreite',
    radioBandwidthValue: `${NL_RADIO.bandwidthKHz.value} kHz`,
    radioAdvert: 'Advert interval',
    radioAdvertValue: `${ADVERT_HOURS} Stunden Minimum (flood adverts)`,
    radioFirmware: 'Firmware',
    radioFirmwareValue: `${FW} empfohlen (${FW_MIN} Minimum)`,
    radioNodeSettings: 'Node-Einstellungen',
    tls: 'TLS',
    audience: 'Audience',
    auth: 'Authentifizierung',
    topicFormat: 'Topic-Format',
    collector: 'Collector',
  },
})

/** The menu sections the home page shows as cards. Community is the links panel further down. */
const CARD_SECTIONS = NAV.primary.filter((p) => p.groups && p.id !== 'community')

export default function HomePage() {
  const { lang, t } = useLang()
  const c = pickCopy(copy, lang)

  return (
    <>
      <PageLayout className="home-page">
        <PageHead lead={t('lead_home')} />
        <SearchField />

        {CARD_SECTIONS.map((section) => (
          <section className="home-section" key={section.id} aria-labelledby={`home-${section.id}`}>
            <h2 id={`home-${section.id}`} className="home-section-title">{say(section.label, lang)}</h2>
            {(section.groups ?? []).map((group) => (
              <div className="home-group" key={group.items.join('+')}>
                <h3 className="home-group-title">{say(group.title, lang)}</h3>
                <div className="tool-grid">
                  {group.items.map((id) => <ToolCard key={id} item={findItem(id) as NavChild} />)}
                </div>
              </div>
            ))}
          </section>
        ))}

        <details className="info-panel" open>
          <summary>
            <span>{c.radioTitle}</span>
            <span className="arrow">▼</span>
          </summary>
          <div className="info-panel-body">
            <div className="note">
              <h4>{c.radioSub}</h4>
              <table className="mqtt-table radio-settings-table">
                <thead>
                  <tr>
                    <th>{c.radioParam}</th>
                    <th>{c.radioValue}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td>{c.radioPreset}</td><td><code>{c.radioPresetValue}</code></td></tr>
                  <tr><td>{c.radioSf}</td><td><code>{c.radioSfValue}</code></td></tr>
                  <tr><td>{c.radioCr}</td><td><code>{c.radioCrValue}</code></td></tr>
                  <tr><td>{c.radioFrequency}</td><td><code>{c.radioFrequencyValue}</code></td></tr>
                  <tr><td>{c.radioBandwidth}</td><td><code>{c.radioBandwidthValue}</code></td></tr>
                  <tr><td>{c.radioAdvert}</td><td><code>{c.radioAdvertValue}</code></td></tr>
                  <tr><td>Limburg</td><td><code>{LIMBURG}</code></td></tr>
                  <tr><td>{c.radioFirmware}</td><td><code>{c.radioFirmwareValue}</code></td></tr>
                </tbody>
              </table>
              <Freshness facts={[...Object.values(NL_RADIO), ...Object.values(NL_RADIO_LIMBURG), FIRMWARE.recommended, FIRMWARE.minimum]} />
              <div className="quick-links">
                <a className="quick-link" href={LINKS.settingsGuide.url} target="_blank" rel="noopener noreferrer">{c.radioNodeSettings} ↗</a>
              </div>
            </div>
          </div>
        </details>

        <details className="info-panel" open>
          <summary>
            <span>{c.mqttTitle}</span>
            <span className="arrow">▼</span>
          </summary>
          <div className="info-panel-body">
            <div className="mqtt-collectors-grid">

              {MQTT_COLLECTORS.map((collector, i) => (
                <div className="note" key={collector.host}>
                  <h4>{c.collector} {i + 1}</h4>
                  <table className="mqtt-table">
                    <tbody>
                      <tr>
                        <td>{c.url}</td>
                        <td>
                          <code>{collector.url}</code>
                          <CopyButton text={collector.url} />
                        </td>
                      </tr>
                      <tr>
                        <td>{c.port}</td>
                        <td>
                          <code>{String(collector.port)}</code>
                          <CopyButton text={String(collector.port)} />
                        </td>
                      </tr>
                      <tr>
                        <td>{c.audience}</td>
                        <td>
                          <code>{collector.audience}</code>
                          <CopyButton text={collector.audience} />
                        </td>
                      </tr>
                      <tr><td>{c.auth}</td><td><code>JWT (Ed25519)</code></td></tr>
                      <tr><td>{c.tls}</td><td><code>{c.enabled}</code></td></tr>
                    </tbody>
                  </table>
                </div>
              ))}

            </div>

            <Freshness facts={[...MQTT_COLLECTORS, MQTT_TOPIC_FORMAT]} />

            <div className="mqtt-topic-row">
              <span className="mqtt-topic-label">{c.topicFormat}</span>
              <code>{MQTT_TOPIC_FORMAT.value}</code>
              <CopyButton text={MQTT_TOPIC_FORMAT.value} />
            </div>
          </div>
        </details>

        <details className="info-panel" open>
          <summary>
            <span>{c.linksTitle}</span>
            <span className="arrow">▼</span>
          </summary>
          <div className="info-panel-body">
            <div className="note">
              <h4>{c.linksTitle}</h4>
              <p>{c.linksSub}</p>
              <div className="quick-links">
                {REFERENCE_LINKS.map(l => (
                  <a key={l.url} className="quick-link" href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>
                ))}
              </div>
            </div>

            <div className="note">
              <h4>{c.communities}</h4>
              <p>{c.communitiesSub}</p>
              <div className="quick-links">
                {COMMUNITY_LINKS.map(l => (
                  <a key={l.url} className="quick-link" href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>
                ))}
              </div>
            </div>

            <div className="note">
              <h4>{c.analyzers}</h4>
              <p>{c.analyzersSub}</p>
              <div className="quick-links">
                {HOME_ANALYZERS.map(p => (
                  <a key={p.url} className="quick-link" href={p.url} target="_blank" rel="noopener noreferrer">{p.shortName ?? p.name}</a>
                ))}
              </div>
            </div>

            <Freshness facts={[...REFERENCE_LINKS, ...COMMUNITY_LINKS, ...HOME_ANALYZERS]} />
          </div>
        </details>

      </PageLayout>
    </>
  )
}
