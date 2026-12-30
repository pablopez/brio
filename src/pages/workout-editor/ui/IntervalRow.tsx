import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { MAX_NAME_LENGTH, type Interval } from '@/entities/workout'
import { useI18n } from '@/shared/i18n'
import { PhaseIcon } from '@/shared/ui'

export interface DraftInterval {
  id: number
  type: Interval['type']
  duration: string
  // Solo los intervalos nuevos sin editar toman el nombre del idioma activo.
  exercise?: string
}

export function newInterval(id: number, type: Interval['type']): DraftInterval {
  return { id, type, duration: type === 'work' ? '40' : '20' }
}

export function exerciseName(interval: DraftInterval, restLabel: string) {
  return interval.exercise ?? (interval.type === 'rest' ? restLabel : '')
}

interface IntervalRowProps {
  interval: DraftInterval
  index: number
  count: number
  invalidField?: string
  onChange: (value: DraftInterval) => void
  onMove: (direction: 1 | -1) => void
  onRemove: () => void
}

export function IntervalRow({
  interval, index, count, invalidField, onChange, onMove, onRemove,
}: IntervalRowProps) {
  const { t } = useI18n()
  const position = index + 1
  const path = `hiit.${index}`
  const labels = { work: t('Trabajo', 'Work'), rest: t('Descanso', 'Rest') }
  const length = exerciseName(interval, labels.rest).trim().length

  return (
    <li className="we-interval" data-type={interval.type}>
      <span className="we-index display" aria-hidden="true">
        {String(position).padStart(2, '0')}
      </span>
      <div className="we-type" role="group"
        aria-label={t(`Tipo del intervalo ${position}`, `Interval ${position} type`)}>
        {(['work', 'rest'] as const).map(type => (
          <button
            type="button"
            key={type}
            title={labels[type]}
            aria-label={`${labels[type]}, ${t('intervalo', 'interval')} ${position}`}
            aria-pressed={interval.type === type}
            onClick={() => {
              if (interval.type !== type) onChange({ ...interval, type, exercise: interval.exercise || undefined })
            }}
          >
            <PhaseIcon type={type} size={29} />
          </button>
        ))}
      </div>
      <div className="we-exercise min-w-0">
        <input
          className="we-input"
          name={`${path}.exercise`}
          aria-label={t(`Ejercicio del intervalo ${position}`, `Exercise for interval ${position}`)}
          aria-invalid={invalidField === `${path}.exercise` || length > MAX_NAME_LENGTH}
          value={exerciseName(interval, labels.rest)}
          onChange={event => onChange({ ...interval, exercise: event.target.value })}
          placeholder={interval.type === 'work' ? t('Ejercicio Sin Nombre', 'No Name Exercise') : t('Ej. Caminar', 'e.g. Walking')}
          required
        />
        {length >= MAX_NAME_LENGTH - 5 && <span className={'text-xs tabular-nums ' + (length > MAX_NAME_LENGTH ? 'text-error' : 'text-muted')}>
          {length}/{MAX_NAME_LENGTH}
        </span>}
      </div>
      <div className="we-seconds">
        <input
          className="we-input"
          name={`${path}.duration`}
          aria-label={t(`Segundos del intervalo ${position}`, `Seconds for interval ${position}`)}
          aria-invalid={invalidField === `${path}.duration`}
          value={interval.duration}
          onChange={event => onChange({ ...interval, duration: event.target.value })}
          type="number" inputMode="numeric" min={1} required
        />
        <span aria-hidden="true">s</span>
      </div>
      <div className="we-tools">
        <button type="button" disabled={index === 0} onClick={() => onMove(-1)}
          aria-label={t(`Subir intervalo ${position}`, `Move interval ${position} up`)}>
          <ArrowUp size={18} />
        </button>
        <button type="button" disabled={position === count} onClick={() => onMove(1)}
          aria-label={t(`Bajar intervalo ${position}`, `Move interval ${position} down`)}>
          <ArrowDown size={18} />
        </button>
        <button type="button" className="we-remove" disabled={count === 1} onClick={onRemove}
          aria-label={t(`Eliminar intervalo ${position}`, `Delete interval ${position}`)}>
          <Trash2 size={17} />
        </button>
      </div>
    </li>
  )
}
