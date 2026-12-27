import { useState } from 'react'
import { Download, Pencil, Play, Repeat2, Timer, Trash2 } from 'lucide-react'
import { durationSeconds, needsShorterNames, type StoredWorkout } from '@/entities/workout'
import { ShareRoutineControl } from '@/features/share-routine'
import { exportWorkout } from '@/features/workout-transfer'
import { useI18n, translateError } from '@/shared/i18n'
import { Dialog } from '@/shared/ui'
import { formatTime } from '@/shared/lib/format'

interface ListProps {
  workouts: StoredWorkout[]
  onStart: (workout: StoredWorkout) => void
  onEdit: (workout: StoredWorkout) => void
  onDelete: (workout: StoredWorkout) => Promise<void>
}

export function WorkoutList({ workouts, onStart, onEdit, onDelete }: ListProps) {
  const { locale, t } = useI18n()
  const [filter, setFilter] = useState<string>()
  const [selected, setSelected] = useState<StoredWorkout>()
  const [error, setError] = useState('')
  const tags = Array.from(new Set(workouts.flatMap(item => item.tags)))
  const current = filter && tags.includes(filter) ? filter : undefined
  const filtered = current ? workouts.filter(item => item.tags.includes(current)) : workouts
  const close = () => { setSelected(undefined); setError('') }

  return (
    <>
      {tags.length > 0 && (
        <div className="mb-6 flex gap-2 overflow-x-auto py-1.5 px-1" role="group" aria-label={t('Filtrar por etiqueta', 'Filter by tag')}>
          {[undefined, ...tags].map(tag => (
            <button type="button" key={tag ?? ''} aria-pressed={current === tag} onClick={() => setFilter(tag)}
              className="max-w-64 shrink-0 truncate rounded-full border border-line px-4 py-2 text-sm font-medium text-muted aria-pressed:border-accent/40 aria-pressed:bg-accent/10 aria-pressed:text-accent">
              {tag ?? t('Todos', 'All')}
            </button>
          ))}
        </div>
      )}
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map(item => (
          <li key={item.id} className="relative flex min-w-0 flex-col rounded-[22px] border border-line bg-card p-5 transition-colors hover:border-[#51554d] sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-[22px] leading-tight font-bold tracking-tight wrap-anywhere">
                  <button className="text-left after:absolute after:inset-0 after:rounded-[22px]" onClick={() => needsShorterNames(item) ? onEdit(item) : onStart(item)}>{item.name}</button>
                </h2>
                <p className="mt-1 truncate text-sm text-muted">{item.author}</p>
              </div>
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-[#101110]">
                {needsShorterNames(item) ? <Pencil size={20} /> : <Play className="ml-0.5" size={20} fill="currentColor" />}
              </span>
            </div>
            {needsShorterNames(item) && <p className="notice mt-3">{t(
              'Acorta los ejercicios a 40 caracteres para iniciar. Puedes descargar el JSON original.',
              'Shorten exercise names to 40 characters to start. You can download the original JSON.',
            )}</p>}
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-1 text-[15px] font-medium tabular-nums">
              <span className="flex items-center gap-2"><Timer size={17} className="text-muted" />{formatTime(durationSeconds(item))}</span>
              <span className="flex items-center gap-2">
                <Repeat2 size={17} className="text-muted" />
                {item.repeat} {item.repeat === 1 ? t('ronda', 'round') : t('rondas', 'rounds')}
              </span>
            </div>
            <div className="mt-3 mb-5 flex flex-wrap gap-1.5 text-xs text-muted">
              {item.tags.map(tag => <span className="max-w-full truncate rounded-md bg-white/5 px-2.5 py-1" key={tag}>{tag}</span>)}
            </div>
            <div className="mt-auto -mb-2 flex items-center justify-between text-muted">
              <button onClick={() => onEdit(item)} className="relative inline-flex h-10 items-center gap-2 pr-4 text-sm font-medium hover:text-paper" aria-label={t('Editar ', 'Edit ') + item.name} title={t('Editar entrenamiento', 'Edit workout')}>
                <Pencil size={16} />
              </button>
              <div className="relative -mr-2 flex">
                {!needsShorterNames(item) && <ShareRoutineControl routine={item} />}
                <button className="icon-btn hover:text-paper" aria-label={t('Exportar ', 'Export ') + item.name}
                  title={t('Exportar JSON', 'Export JSON')} onClick={() => exportWorkout(item)}><Download size={18} /></button>
                <button className="icon-btn hover:text-error" aria-label={t('Eliminar ', 'Delete ') + item.name}
                  title={t('Eliminar', 'Delete')} onClick={() => setSelected(item)}><Trash2 size={18} /></button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {selected && (
        <Dialog title={t('Eliminar entrenamiento', 'Delete workout')} onClose={close}>
          <p className="text-muted">{t(
            `«${selected.name}» se eliminará de este dispositivo. Esta acción no se puede deshacer.`,
            `“${selected.name}” will be deleted from this device. This cannot be undone.`,
          )}</p>
          {error && <p role="alert" className="notice mt-4">{translateError(error, locale)}</p>}
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button className="btn btn-secondary" onClick={close}>{t('Cancelar', 'Cancel')}</button>
            <button className="btn btn-danger" onClick={async () => {
              try { await onDelete(selected); close() }
              catch { setError('No se pudo eliminar el entrenamiento del dispositivo.') }
            }}>{t('Eliminar', 'Delete')}</button>
          </div>
        </Dialog>
      )}
    </>
  )
}
