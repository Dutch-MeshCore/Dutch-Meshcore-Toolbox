// A choice between a few named values, shown as joined buttons.

export default function Choice<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void
}) {
  return (
    <div className="view-btns" role="group" aria-label={label}>
      {options.map(([id, name]) => (
        <button key={id} type="button" className={`view-btn${value === id ? ' active' : ''}`} aria-pressed={value === id} onClick={() => onChange(id)}>
          {name}
        </button>
      ))}
    </div>
  )
}
