import { useState } from 'react'
import { LoaderCircle, Menu, Plus, Upload } from 'lucide-react'
import type { StoredWorkout, Routine } from '@/entities/workout'
import { WorkoutList } from '@/widgets/workout-list'
import { SessionMenu } from '@/widgets/session-menu-overlay'
import type { Preferences } from '@/shared/config'
import { translateError, useI18n } from '@/shared/i18n'
import { Brand } from '@/shared/ui'
import { ImportDialog } from './ImportDialog'
import './home.css'

interface HomeProps {
  importCode?: string
  workouts: StoredWorkout[]
  preferences: Preferences
  onStart: (workout: StoredWorkout) => void
  onEdit: (workout?: StoredWorkout) => void
  onLoadDefaults: () => Promise<void>
  onDelete: (workout: StoredWorkout) => Promise<void>
  onImport: (workout: Routine, source: 'remote' | 'imported') => Promise<void>
}

export function Home({ workouts, preferences, onStart, onEdit, onDelete, onImport, onLoadDefaults, importCode }: HomeProps) {
  const { t, locale } = useI18n()
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [dialog, setDialog] = useState<'menu' | 'import' | 'link' | null>(importCode === undefined ? null : 'link')
  const close = () => setDialog(null)
  const empty = workouts.length === 0

  async function getStarted() {
    if (loading) return
    setLoading(true)
    setLoadError('')
    try {
      await onLoadDefaults()
    } catch (reason) {
      setLoadError(reason instanceof Error ? reason.message : 'No se pudieron cargar los entrenamientos. Vuelve a intentarlo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="home">
      <header className="home-top">
        <Brand />
        <button className="icon-btn relative border border-line bg-card" aria-label={t('Menú', 'Menu')}
          aria-haspopup="dialog" aria-expanded={dialog === 'menu'} disabled={loading} onClick={() => setDialog('menu')}>
          <Menu size={24} aria-hidden="true" />
          {preferences.update && <span className="absolute top-0 right-0 size-2.5 rounded-full bg-accent" />}
        </button>
      </header>
      {empty ? (
        <main className="welcome">
          <picture className="runner">
            <source media="(prefers-reduced-motion: reduce)" srcSet="/favicon.svg" />
            <img src="/brio.svg" width="400" height="256" alt="" fetchPriority="high" />
          </picture>
          <button type="button" className="display welcome-start" onClick={getStarted} disabled={loading} aria-busy={loading}>
            {loading && <LoaderCircle className="animate-spin" size={26} aria-hidden="true" />}
            {t('¡VAMOS!', 'GO!')}
          </button>
          {loadError && <p className="notice mt-4 max-w-xs" role="alert">{translateError(loadError, locale)}</p>}
        </main>
      ) : (
        <main className="library">
          <WorkoutList workouts={workouts} onStart={onStart} onEdit={onEdit} onDelete={onDelete} />
        </main>
      )}
      {(dialog === 'import' || dialog === 'link') &&
        <ImportDialog importCode={dialog === 'link' ? importCode : undefined} onClose={close} onImport={onImport} />}
      {dialog === 'menu' && (
        <SessionMenu onClose={close} preferences={preferences}>
          <button className="menu-row text-accent" onClick={() => onEdit()}>
            <Plus size={21} />{t('Nuevo entrenamiento', 'New workout')}
          </button>
          <button className="menu-row" onClick={() => setDialog('import')}>
            <Upload size={20} />{t('Importar', 'Import')}
          </button>
        </SessionMenu>
      )}
    </div>
  )
}
