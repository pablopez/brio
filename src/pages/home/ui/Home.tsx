import { useState } from 'react'
import { Plus, Settings, Upload } from 'lucide-react'
import type { StoredWorkout, Routine } from '@/entities/workout'
import { WorkoutList } from '@/widgets/workout-list'
import { SessionMenu } from '@/widgets/session-menu-overlay'
import type { Preferences } from '@/shared/config'
import { useI18n } from '@/shared/i18n'
import { Brand } from '@/shared/ui'
import { ImportDialog } from './ImportDialog'
import './home.css'

interface HomeProps {
  importCode?: string
  workouts: StoredWorkout[]
  preferences: Preferences
  onStart: (workout: StoredWorkout) => void
  onEdit: (workout?: StoredWorkout) => void
  onDelete: (workout: StoredWorkout) => Promise<void>
  onImport: (workout: Routine, source: 'remote' | 'imported') => Promise<void>
}

export function Home({ workouts, preferences, onStart, onEdit, onDelete, onImport, importCode }: HomeProps) {
  const { t } = useI18n()
  const [dialog, setDialog] = useState<'settings' | 'import' | 'link' | null>(importCode === undefined ? null : 'link')
  const close = () => setDialog(null)
  const empty = workouts.length === 0
  const actions = (
    <div className={empty ? 'welcome-actions' : 'library-actions'}>
      <button className="btn btn-primary" onClick={() => onEdit()}>
        <Plus size={22} strokeWidth={2.25} />
        {empty ? t('Crear entrenamiento', 'Create workout') : t('Nuevo entrenamiento', 'New workout')}
      </button>
      <button className="btn btn-secondary" onClick={() => setDialog('import')}>
        <Upload size={19} />{t('Importar', 'Import')}
      </button>
    </div>
  )
  return (
    <div className="home">
      <header className="home-top">
        <Brand />
        <button className="icon-btn relative border border-line bg-card" aria-label={t('Ajustes', 'Settings')} onClick={() => setDialog('settings')}>
          <Settings strokeWidth={1.8} size={21} />
          {preferences.update && <span className="absolute top-0 right-0 size-2.5 rounded-full bg-accent" />}
        </button>
      </header>
      {empty ? (
        <main className="welcome">
          <picture className="runner">
            <source media="(prefers-reduced-motion: reduce)" srcSet="/favicon.svg" />
            <img src="/brio.svg" width="400" height="256" alt="" fetchPriority="high" />
          </picture>
          <h1 className="display">{t('¿Listo para entrenar?', 'Ready to train?')}</h1>
          <p>{t(
            'Crea tu primer entrenamiento por intervalos o importa una rutina que ya tengas.',
            'Create your first interval workout or import one you already have.',
          )}</p>
          {actions}
        </main>
      ) : (
        <main className="library">
          <div className="library-top">
            <h1 className="display">{t('Mis entrenamientos', 'My workouts')}</h1>
            {actions}
          </div>
          <WorkoutList workouts={workouts} onStart={onStart} onEdit={onEdit} onDelete={onDelete} />
        </main>
      )}
      {(dialog === 'import' || dialog === 'link') &&
        <ImportDialog importCode={dialog === 'link' ? importCode : undefined} onClose={close} onImport={onImport} />}
      {dialog === 'settings' && <SessionMenu onClose={close} preferences={preferences} />}
    </div>
  )
}
