import { useState } from 'react'
import { Menu, Plus, Upload } from 'lucide-react'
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
  const [dialog, setDialog] = useState<'menu' | 'import' | 'link' | null>(importCode === undefined ? null : 'link')
  const close = () => setDialog(null)
  const empty = workouts.length === 0
  return (
    <div className="home">
      <header className="home-top">
        <Brand />
        <button className="icon-btn relative border border-line bg-card" aria-label={t('Menú', 'Menu')}
          aria-haspopup="dialog" aria-expanded={dialog === 'menu'} onClick={() => setDialog('menu')}>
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
          <h1 className="display">{t('¿Listo para entrenar?', 'Ready to train?')}</h1>
          <p>{t(
            'Abre el menú para crear o importar tu primer entrenamiento.',
            'Open the menu to create or import your first workout.',
          )}</p>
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
