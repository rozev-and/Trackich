import { UNITS } from '../lib/units'

/** Материал: в чём считать — страницы, уроки, главы… Кнопки-таблетки в строку, с переносом */
export function UnitChips({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {UNITS.map((u) => (
        <button
          key={u.id}
          type="button"
          onClick={() => onChange(u.id)}
          className={`rounded-full px-4 py-2 text-sm transition-colors ${value === u.id ? 'bg-sel font-semibold text-on-sel' : 'bg-card-3 text-muted'}`}
        >
          {u.name}
        </button>
      ))}
    </div>
  )
}
