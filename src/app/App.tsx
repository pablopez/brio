import { useEffect, useLayoutEffect, useState } from 'react'
import type { StoredWorkout, Routine, WorkoutRepository } from '@/entities/workout'
import { deleteWorkout, saveDefaultWorkouts, saveWorkout } from '@/features/workout-crud'
import { loadDefaultWorkouts } from '@/features/workout-transfer'
import { useScreenPreference } from '@/features/always-on-display'
import { Home } from '@/pages/home'
import { WorkoutEditor } from '@/pages/workout-editor'
import { WorkoutSession } from '@/pages/workout-session'
import { Dialog } from '@/shared/ui'
import { I18nProvider, translateError, useI18n } from '@/shared/i18n'
import { usePwa } from './pwa/usePwa'
import { useOrientation } from './useOrientation'

type View =
  | { page: 'home'; importCode?: string }
  | { page: 'editor'; workout?: StoredWorkout }
  | { page: 'session'; workout: StoredWorkout; editing?: boolean }
  | { page: 'saved'; workout: StoredWorkout }

export function App({ repository }: { repository: WorkoutRepository }) {
  return <I18nProvider><Workspace repository={repository} /></I18nProvider>
}

function Workspace({ repository }: { repository: WorkoutRepository }) {
  const { t, locale } = useI18n()
  const [workouts, setWorkouts] = useState<StoredWorkout[]>()
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [view, setView] = useState<View>(() => {
    const { hash } = window.location
    return { page: 'home', importCode: hash.startsWith('#import=') ? hash.slice('#import='.length) : undefined }
  })
  useLayoutEffect(() => {
    const { hash, pathname, search } = window.location
    if (hash.startsWith('#import=')) window.history.replaceState(null, '', pathname + search)
  }, [])
  const [keepAwake, onKeepAwake] = useScreenPreference()
  const preferences = { keepAwake, onKeepAwake, ...useOrientation(), ...usePwa() }
  const goHome = () => setView({ page: 'home' })
  const start = (workout: StoredWorkout) => setView({ page: 'session', workout })

  useEffect(() => {
    let active = true
    repository.list().then(items => {
      if (active) { setWorkouts(items); setError('') }
    }).catch(reason => {
      if (active) setError(reason instanceof Error ? reason.message : 'No se pudo leer la biblioteca.')
    })
    const refresh = () => setRetry(value => value + 1)
    window.addEventListener('storage', refresh)
    return () => { active = false; window.removeEventListener('storage', refresh) }
  }, [repository, retry])

  const editing = view.page === 'editor' || (view.page === 'session' && view.editing)
  useLayoutEffect(() => {
    window.scrollTo?.(0, 0)
    document.getElementById('root')?.scrollTo?.(0, 0)
  }, [view.page, editing])

  async function save(payload: Routine, existing?: StoredWorkout, source?: StoredWorkout['source']) {
    const stored = await saveWorkout(repository, payload, existing, source)
    setWorkouts(items => [stored, ...(items ?? []).filter(item => item.id !== stored.id)])
    return stored
  }

  if (!workouts && !error) return <p className="p-8 text-center text-muted" role="status">{t('Cargando biblioteca…', 'Loading library…')}</p>
  if (error && view.page === 'home') return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-6 p-6">
      <h1 className="display text-4xl">{t('Biblioteca no disponible', 'Library unavailable')}</h1>
      <p role="alert" className="text-muted">{translateError(error, locale)}</p>
      <button className="btn btn-primary" onClick={() => setRetry(value => value + 1)}>{t('Volver a intentar', 'Try again')}</button>
    </main>
  )

  if (view.page === 'home') return (
    <Home workouts={workouts ?? []} preferences={preferences} onStart={start} importCode={view.importCode}
      onLoadDefaults={async () => {
        const routines = await loadDefaultWorkouts(locale)
        setWorkouts(await saveDefaultWorkouts(repository, routines))
      }}
      onEdit={workout => setView({ page: 'editor', workout })}
      onDelete={async workout => {
        await deleteWorkout(repository, workout.id)
        setWorkouts(items => items?.filter(item => item.id !== workout.id))
      }}
      onImport={async (payload, source) => { await save(payload, undefined, source) }}
    />
  )

  if (view.page === 'saved') return (
    <Dialog title={t('Entrenamiento actualizado', 'Workout updated')} onClose={goHome}>
      <p className="text-muted">{t('Los cambios se han guardado. ¿Quieres empezar de nuevo con la rutina actualizada?', 'Changes saved. Start over with the updated workout?')}</p>
      <div className="mt-6 grid gap-3">
        <button className="btn btn-primary" onClick={() => start(view.workout)}>{t('Reiniciar entrenamiento', 'Restart workout')}</button>
        <button className="btn btn-secondary" onClick={goHome}>{t('Volver a Inicio', 'Back to home')}</button>
      </div>
    </Dialog>
  )

  return (
    <>
      {view.page === 'session' && (
        <div hidden={view.editing}>
          <WorkoutSession workout={view.workout} preferences={preferences}
            onExit={goHome} onEdit={() => setView({ ...view, editing: true })} />
        </div>
      )}
      {editing && <WorkoutEditor
        workout={view.workout}
        onCancel={() => view.page === 'session' ? start(view.workout) : goHome()}
        onSave={async payload => {
          const workout = await save(payload, view.workout)
          if (view.page === 'session') setView({ page: 'saved', workout })
          else goHome()
        }}
      />}
    </>
  )
}
