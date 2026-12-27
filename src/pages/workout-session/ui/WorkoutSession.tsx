import { useState } from 'react'
import type { StoredWorkout } from '@/entities/workout'
import { useWakeLock } from '@/features/always-on-display'
import { useWorkoutPlayer } from '@/features/workout-player'
import { exportWorkout } from '@/features/workout-transfer'
import { WorkoutStage } from '@/widgets/workout-stage'
import { SessionMenu } from '@/widgets/session-menu-overlay'
import type { Preferences } from '@/shared/config'

interface Props {
  workout: StoredWorkout
  preferences: Preferences
  onEdit: () => void
  onExit: () => void
}

export function WorkoutSession({ workout, preferences, onEdit, onExit }: Props) {
  const [menu, setMenu] = useState(false)
  // El enlace externo se valida en la vista y no interviene en la secuencia.
  const player = useWorkoutPlayer({ ...workout, musicUrl: undefined })
  const warning = useWakeLock(player.status === 'running' && preferences.keepAwake)
  return (
    <main>
      <WorkoutStage player={player} workout={workout} onExit={onExit} warning={warning} onMenu={() => setMenu(true)} />
      {menu && <SessionMenu onClose={() => setMenu(false)} preferences={preferences} session={{
        onResume: () => { setMenu(false); player.resume() },
        onEdit: () => { setMenu(false); onEdit() },
        onExport: () => exportWorkout(workout),
        onExit,
      }} />}
    </main>
  )
}
