// The "Your radio" panel of the filter templates page and the geofence generator:
// connect over USB serial, read the filter, read again, disconnect. Extra controls for
// a connected radio go in `children`.
import { defineCopy, pickCopy } from '../../locales'
import type { ReactNode } from 'react'
import { useLang } from '../../hooks/useLang'
import SectionHeading from '../page/SectionHeading'
import type { useFilterRadio } from '../../hooks/useFilterRadio'

const copy = defineCopy('filterRadio', {
  en: {
    radio: 'Your radio',
    connect: 'Connect over USB',
    disconnect: 'Disconnect',
    connecting: 'Connecting…',
    connected: 'Connected. The filter was read from the radio; previews now show what would change on it.',
    nofilter: 'This radio did not answer the filter command: it needs DMC repeater firmware.',
    noSerial: 'Your browser has no Web Serial. Use Chrome or Edge on a computer to send commands to a radio; you can still preview and download.',
    reread: 'Read again',
  },
  nl: {
    radio: 'Je radio',
    connect: 'Verbinden via USB',
    disconnect: 'Verbinding verbreken',
    connecting: 'Verbinden…',
    connected: 'Verbonden. Het filter is van de radio gelezen; de voorbeelden tonen nu wat er op de radio zou veranderen.',
    nofilter: 'Deze radio antwoordde niet op de filteropdracht: er is DMC-repeaterfirmware nodig.',
    noSerial: 'Je browser heeft geen Web Serial. Gebruik Chrome of Edge op een computer om opdrachten naar een radio te sturen; bekijken en downloaden kan wel.',
    reread: 'Opnieuw lezen',
  },
  de: {
    radio: 'Dein Funkgerät',
    connect: 'Per USB verbinden',
    disconnect: 'Trennen',
    connecting: 'Verbinden…',
    connected: 'Verbunden. Der Filter wurde vom Funkgerät gelesen; die Vorschauen zeigen jetzt, was sich darauf ändern würde.',
    nofilter: 'Dieses Funkgerät hat nicht auf den Filterbefehl geantwortet: es braucht DMC-Repeater-Firmware.',
    noSerial: 'Dein Browser hat kein Web Serial. Nutze Chrome oder Edge auf einem Computer, um Befehle an ein Funkgerät zu senden; ansehen und herunterladen geht trotzdem.',
    reread: 'Erneut lesen',
  },
} as const)

export default function FilterRadioConnect({ radio, children }: {
  radio: ReturnType<typeof useFilterRadio>
  children?: ReactNode
}) {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  return (
    <div className="panel">
      <SectionHeading id="radio" className="panel-legend">{c.radio}</SectionHeading>
      {!radio.supported ? (
        <p className="field-hint">{c.noSerial}</p>
      ) : radio.state === 'disconnected' ? (
        <button type="button" className="btn" onClick={radio.connect}>{c.connect}</button>
      ) : radio.state === 'connecting' ? (
        <p>{c.connecting}</p>
      ) : (
        <>
          <p>{radio.state === 'nofilter' ? c.nofilter : c.connected}</p>
          <div className="row">
            <button type="button" className="btn" onClick={() => radio.read()} disabled={radio.busy}>{c.reread}</button>
            <button type="button" className="btn" onClick={radio.disconnect} disabled={radio.busy}>{c.disconnect}</button>
          </div>
        </>
      )}
      {children}
    </div>
  )
}
