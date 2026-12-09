import { useState } from 'react'
import { useStore, PROJECT_COLORS, type GoalKind, type Project } from '../store'
import { HmInput, Sheet } from '../components/ui'
import { GOAL_KINDS } from '../lib/time'
import { Pic, PhotoSheet } from '../components/Photo'

/** Новый проект или правка: имя, цвет, цель по часам, ставка */
export function ProjectEditor({ project, onClose, onCreated }: { project?: Project; onClose: () => void; onCreated?: (id: string) => void }) {
  const { addProject, updateProject, projects, prefs } = useStore()
  const [name, setName] = useState(project?.name ?? '')
  const [color, setColor] = useState(project?.color ?? PROJECT_COLORS[projects.length % PROJECT_COLORS.length])
  const [goalKind, setGoalKind] = useState<GoalKind | null>(project?.goal?.kind ?? null)
  const g = project?.goal?.ms ?? 0
  const [gh, setGh] = useState(g ? String(Math.floor(g / 3600000)) : '')
  const [gm, setGm] = useState(g && g % 3600000 ? String(Math.floor((g % 3600000) / 60000)) : '')
  const [rate, setRate] = useState(project?.rate ? String(project.rate) : '')
  const [photo, setPhoto] = useState(project?.photo)
  const [icon, setIcon] = useState(project?.icon)
  const [iconColor, setIconColor] = useState(project?.iconColor)
  const [photoOpen, setPhotoOpen] = useState(false)

  const submit = () => {
    const n = name.trim()
    if (!n) return
    const ms = ((Number(gh) || 0) * 60 + (Number(gm) || 0)) * 60000
    const data = {
      name: n,
      color,
      goal: goalKind && ms > 0 ? { kind: goalKind, ms } : undefined,
      rate: Number(rate) > 0 ? Number(rate) : undefined,
      photo,
      icon,
      iconColor,
    }
    if (project) {
      updateProject(project.id, data)
      onClose()
    } else onCreated?.(addProject(data))
  }

  return (
    <Sheet onClose={onClose} title={project ? 'Проект' : 'Новый проект'}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <div className="mb-4 flex items-center gap-3">
          <button type="button" onClick={() => setPhotoOpen(true)} className="shrink-0" aria-label="Иконка проекта">
            <Pic src={photo} icon={icon} iconColor={iconColor} fallback={name || '+'} color={color} size={52} />
          </button>
          <input className="field text-lg" placeholder="Например, Диплом" value={name} onChange={(e) => setName(e.target.value)} autoFocus={!project} maxLength={60} />
        </div>

        <div className="label mb-2 mt-5 text-muted">Цель</div>
        <div className="mb-2 flex flex-wrap gap-1.5">
          {[{ id: null, name: 'Без цели' }, ...GOAL_KINDS].map((k) => (
            <button
              type="button"
              key={k.id ?? 'none'}
              onClick={() => setGoalKind(k.id)}
              className={`rounded-full px-3.5 py-2 text-sm ${goalKind === k.id ? 'bg-sel text-on-sel' : 'bg-card-2'}`}
            >
              {k.name}
            </button>
          ))}
        </div>
        {goalKind && <HmInput h={gh} m={gm} onH={setGh} onM={setGm} />}

        {/* ставка — не при создании: о деньгах спрашивает «Работа» в «+»; общую ставку проекта можно задать потом в «Изменить» */}
        {project && (
          <>
            <div className="label mb-2 mt-5 text-muted">Ставка в час (если это работа)</div>
            <label className="flex items-center gap-2">
              <input className="field" inputMode="decimal" placeholder="0" value={rate} onChange={(e) => setRate(e.target.value.replace(',', '.').replace(/[^\d.]/g, ''))} />
              <span className="label text-muted">{prefs.currency}/ч</span>
            </label>
          </>
        )}

        <button type="submit" disabled={!name.trim()} className="mt-6 w-full rounded-full bg-sel py-3.5 font-semibold text-on-sel disabled:opacity-40">
          {project ? 'Сохранить' : 'Создать'}
        </button>
      </form>
      {photoOpen && (
        <PhotoSheet
          title="Иконка проекта"
          src={photo}
          onChange={(p) => {
            setPhoto(p)
            if (p) {
              setIcon(undefined)
              setIconColor(undefined)
            }
          }}
          icon={icon}
          iconColor={iconColor}
          color={color}
          onColor={(c) => {
            setColor(c)
            if (icon) setIconColor(c)
          }}
          onIcon={(k, c) => {
            setIcon(k)
            setIconColor(c)
            if (k) setPhoto(undefined)
          }}
          onClose={() => setPhotoOpen(false)}
        />
      )}
    </Sheet>
  )
}
