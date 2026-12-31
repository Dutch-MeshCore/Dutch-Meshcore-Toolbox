// Chooses the radio setting of the whole page: SF7 or SF8.
import type { Sf } from '../../lib/photoLoad'

export interface SfToggleCopy { sf_label: string; sf7: { name: string }; sf8: { name: string } }

export default function SfToggle({ value, onChange, c }: { value: Sf; onChange: (sf: Sf) => void; c: SfToggleCopy }) {
  return (
    <div className="view-btns" role="group" aria-label={c.sf_label}>
      {([7, 8] as const).map(sf => (
        <button key={sf} type="button" className={`view-btn${value === sf ? ' active' : ''}`} aria-pressed={value === sf} onClick={() => onChange(sf)}>
          {c[`sf${sf}`].name}
        </button>
      ))}
    </div>
  )
}
