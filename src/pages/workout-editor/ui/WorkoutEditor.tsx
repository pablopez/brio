import { useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, Check, Minus, Plus, RotateCcw, X } from 'lucide-react'
import {
  durationSeconds, isPresetTag, MAX_NAME_LENGTH, normalizeTag, presetTags, TagIcon, workoutSchema,
  type StoredWorkout, type WorkoutPayload,
} from '@/entities/workout'
import { translateError, useI18n } from '@/shared/i18n'
import { formatTime } from '@/shared/lib/format'
import { exerciseName, IntervalRow, newInterval, type DraftInterval } from './IntervalRow'
import './editor.css'

interface WorkoutEditorProps {
  workout?: StoredWorkout
  onSave: (payload: WorkoutPayload) => Promise<void>
  onCancel: () => void
}

interface FormError {
  field?: string
  message: string
}

function initialIntervals(workout?: StoredWorkout) {
  return workout?.hiit.map((item, id) => ({ ...item, id, duration: String(item.duration) }))
    ?? [newInterval(0, 'work'), newInterval(1, 'rest')]
}

export function WorkoutEditor({ workout, onSave, onCancel }: WorkoutEditorProps) {
  const { locale, t } = useI18n()
  const [name, setName] = useState(workout?.name ?? t('newWorkout'))
  const [author, setAuthor] = useState(workout?.author ?? '')
  const [music, setMusic] = useState(workout?.musicUrl ?? '')
  const [tags, setTags] = useState(workout?.tags ?? [])
  const [rounds, setRounds] = useState(String(workout?.repeat ?? 4))
  const [rows, setRows] = useState(() => initialIntervals(workout))
  const nextId = useRef(rows.length)
  const addButton = useRef<HTMLButtonElement>(null)
  const [error, setError] = useState<FormError | null>(null)
  const [saving, setSaving] = useState(false)

  const repeat = Number(rounds)
  const hiit = rows.map(row => ({
    exercise: exerciseName(row, t('rest')),
    type: row.type,
    duration: Number(row.duration),
  }))
  const roundDuration = durationSeconds({ repeat: 1, hiit })
  const total = durationSeconds({ repeat, hiit })
  const validRound = hiit.every(({ duration }) => Number.isSafeInteger(duration) && duration > 0)
  const validTotal = validRound && Number.isInteger(repeat) && repeat > 0 && Number.isSafeInteger(total * 1000)
  const saveLabel = workout ? t('saveChanges') : t('saveWorkout')
  const totalLabel = t('totalDuration')

  const selectedTags = new Set(tags.map(normalizeTag))
  const customTags = [...selectedTags].filter(tag => !isPresetTag(tag))

  function changeRounds(delta: number) {
    setRounds(String(Math.max(1, Math.floor(repeat) + delta)))
    setError(null)
  }

  function changeRows(updated: DraftInterval[]) {
    setRows(updated)
    setError(null)
  }

  function moveRow(row: DraftInterval, index: number, direction: 1 | -1) {
    const updated = [...rows]
    updated.splice(index, 1)
    updated.splice(index + direction, 0, row)
    changeRows(updated)
  }

  function addRow() {
    const type = rows.at(-1)?.type === 'work' ? 'rest' : 'work'
    changeRows([...rows, newInterval(nextId.current++, type)])
    // Mostrar el intervalo encima del resumen sin abrir el teclado en el móvil.
    requestAnimationFrame(() => addButton.current?.scrollIntoView?.({ block: 'nearest' }))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const result = workoutSchema.safeParse({
      name, author, tags, repeat, hiit,
      ...(music.trim() && { musicUrl: music.trim() }),
    })
    if (!result.success) {
      const issue = result.error.issues[0]
      if (!issue) return
      const field = issue.path.join('.')
      const [group, index] = issue.path
      const prefix = group === 'hiit' && typeof index === 'number' ? `Intervalo ${index + 1}. ` : ''
      setError({ field, message: prefix + issue.message })
      const control = event.currentTarget.elements.namedItem(field)
      if (control instanceof HTMLElement) control.focus()
      return
    }

    setSaving(true)
    setError(null)
    try {
      await onSave(result.data)
    } catch (reason) {
      setError({ message: reason instanceof Error ? reason.message : 'No se pudo guardar el entrenamiento.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="workout-editor">
      <header className="we-header">
        <button type="button" className="icon-btn" aria-label={t('backWithoutSaving')}
          disabled={saving} onClick={onCancel}>
          <ArrowLeft size={22} />
        </button>
        <h1 className="display">
          {workout ? t('editWorkout') : t('newWorkout')}
        </h1>
        <div className="we-total">
          <span>{totalLabel}</span>
          <output className="display" aria-label={totalLabel}>
            {validTotal ? formatTime(total) : '--:--'}
          </output>
        </div>
      </header>

      <form noValidate onSubmit={submit} onChange={() => setError(null)}>
        <fieldset disabled={saving}>
          <div className="we-details">
            <label className="we-name">
              <span className="we-label">
                {t('name')}
                <span className={name.trim().length > MAX_NAME_LENGTH ? 'we-invalid' : ''} aria-hidden="true">
                  {name.trim().length}/{MAX_NAME_LENGTH}
                </span>
              </span>
              <input
                className="we-input" name="name" required placeholder={t('nameExample')}
                value={name} onChange={event => setName(event.target.value)}
                aria-invalid={error?.field === 'name'}
              />
            </label>
            <label>
              <span className="we-label">{t('author')}</span>
              <input
                className="we-input" name="author" placeholder={t('anonymous')}
                value={author} onChange={event => setAuthor(event.target.value)}
                aria-invalid={error?.field === 'author'}
              />
            </label>
            <div>
              <label className="we-label" htmlFor="we-rounds">{t('rounds')}</label>
              <div className="we-stepper">
                <button type="button" aria-label={t('removeRound')}
                  onClick={() => changeRounds(-1)} disabled={repeat <= 1}>
                  <Minus size={17} />
                </button>
                <input
                  type="number" inputMode="numeric" min={1} required id="we-rounds" name="repeat"
                  value={rounds} onChange={event => setRounds(event.target.value)}
                  aria-invalid={error?.field === 'repeat'}
                />
                <button type="button" aria-label={t('addRound')} onClick={() => changeRounds(1)}>
                  <Plus size={17} />
                </button>
              </div>
            </div>
            <div className="we-tags">
              <span id="we-tags" className="we-label">{t('tags')}</span>
              <div className="we-presets" role="group" aria-labelledby="we-tags">
                {presetTags.map(tag => (
                  <button type="button" key={tag} aria-pressed={selectedTags.has(tag)}
                    aria-label={t(`tag.${tag}`)} title={t(`tag.${tag}`)}
                    onClick={() => {
                      setTags(selectedTags.has(tag) ? tags.filter(item => normalizeTag(item) !== tag) : [...tags, tag])
                      setError(null)
                    }}>
                    <TagIcon tag={tag} />
                  </button>
                ))}
              </div>
              {customTags.length > 0 && <div className="we-tag-field">
                {customTags.map(tag => (
                  <button
                    type="button" key={tag} aria-label={t('removeTag', { tag })}
                    onClick={() => { setTags(tags.filter(item => item !== tag)); setError(null) }}
                  >
                    {tag}<X size={14} />
                  </button>
                ))}
              </div>}
            </div>
            <label className="we-tags">
              <span className="we-label">{t('musicLink')}</span>
              <input className="we-input" type="url" name="musicUrl" autoCapitalize="none" placeholder="https://…"
                value={music} onChange={event => setMusic(event.target.value)} aria-invalid={error?.field === 'musicUrl'} />
            </label>
          </div>

          <div className="we-list-title">
            <h2 className="display">{t('intervals')}</h2>
            <span>{validRound ? formatTime(roundDuration) : '--:--'} {t('perRound')}</span>
          </div>
          <div className="we-timeline" aria-hidden="true" style={{ columnGap: `min(4px, ${15 / Math.max(1, rows.length)}%)` }}>
            {rows.map(row => (
              <span key={row.id} data-type={row.type} style={{ flexGrow: validRound ? Number(row.duration) : 1 }} />
            ))}
          </div>
          <ol className="we-list">
            {rows.map((row, index) => (
              <IntervalRow
                key={row.id}
                interval={row} index={index} count={rows.length}
                invalidField={error?.field}
                onChange={updated => changeRows(rows.map(item => item.id === row.id ? updated : item))}
                onMove={direction => moveRow(row, index, direction)}
                onRemove={() => changeRows(rows.filter(item => item.id !== row.id))}
              />
            ))}
          </ol>
          <button type="button" className="btn we-add" ref={addButton} onClick={addRow}>
            <Plus size={19} /> {t('addInterval')}
          </button>
        </fieldset>

        <footer className="we-footer">
          {error && <p role="alert" className="we-invalid">{translateError(error.message, locale)}</p>}
          <div className="we-summary">
            <button type="button" className="btn we-reset" disabled={saving || !rows.length}
              onClick={() => changeRows([])} title={t('clearIntervals')}>
              <RotateCcw size={18} /> {t('reset')}
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving || !rows.length}
              aria-label={saveLabel}>
              <Check size={19} />
              {saving ? t('saving') : saveLabel}
            </button>
          </div>
        </footer>
      </form>
    </main>
  )
}
