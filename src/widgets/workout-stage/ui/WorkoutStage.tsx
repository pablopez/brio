import type { CSSProperties } from 'react'
import { ArrowLeft, Check, Menu, Play, RotateCcw } from 'lucide-react'
import { durationSeconds, MusicLink, type WorkoutPayload } from '@/entities/workout'
import type { useWorkoutPlayer } from '@/features/workout-player'
import { useI18n, translateError } from '@/shared/i18n'
import { PhaseIcon } from '@/shared/ui'
import { formatTime } from '@/shared/lib/format'
import './stage.css'

interface StageProps {
  player: ReturnType<typeof useWorkoutPlayer>
  workout: WorkoutPayload
  onExit: () => void
  onMenu: () => void
  warning: string | null
}

export function WorkoutStage({ player, workout, onExit, onMenu, warning }: StageProps) {
  const { t, locale } = useI18n()
  const { status, current, next, remainingSeconds, stageRef, start, resume, pause, reset } = player
  const paused = status === 'paused'
  const value = formatTime(remainingSeconds)
  const rounds = workout.repeat === 1 ? t('round') : t('roundsLower')
  const description = formatTime(durationSeconds(workout)) + '  ·  ' + workout.repeat + ' ' + rounds
  const phase = current.type === 'work' ? t('work') : t('rest')
  const home = t('home')

  return (
    <div className="stage" ref={stageRef} data-status={status}>
      <div className="curtain" aria-hidden="true" />
      {status === 'ready' ? (
        <>
          <button className="stage-corner icon-btn" aria-label={home} onClick={onExit}><ArrowLeft size={26} /></button>
          <div className="stage-summary">
            <h1 className="display">{workout.name}</h1>
            <p>{description}</p>
          </div>
          <div className="stage-controls">
            <button className="stage-start" onClick={start} aria-label={t('start')}>
              <Play fill="currentColor" strokeWidth={1} aria-hidden="true" />
            </button>
            <MusicLink url={workout.musicUrl} className="stage-music" size={24} />
          </div>
          <span className="stage-hint">{t('tapStart')}</span>
        </>
      ) : status === 'finished' ? (
        <div className="stage-end">
          <Check size={52} strokeWidth={3} />
          <h1 className="display">{t('completed')}</h1>
          <p>{workout.name} · {description}</p>
          <button className="btn w-full bg-black text-accent" onClick={reset}><RotateCcw size={19} /> {t('repeat')}</button>
          <button className="btn w-full border border-black/25" onClick={onExit}>{home}</button>
        </div>
      ) : (
        <>
          <button type="button" className="stage-tap" aria-label={paused ? t('resume') : t('pause')} onClick={paused ? resume : pause} />
          <div className="stage-live">
            <div className="stage-topline">
              <span className="stage-phase" role="img" aria-label={phase}>
                <PhaseIcon type={current.type} size={48} />
              </span>
              <div>
                {paused && <span>{t('paused')} · </span>}
                <span>{t('currentRound')} {current.round} / {workout.repeat}</span>
              </div>
            </div>
            <div className="stage-center" style={{ '--digits': value.length, '--letters': current.exercise.length } as CSSProperties}>
              <h1 className="display">{current.exercise}</h1>
              <div role="timer" className="stage-count">{value}</div>
            </div>
            <div className="stage-bottom">
              {paused ? (
                <span className="flex items-center justify-center gap-3"><Play fill="currentColor" />{t('tapResume')}</span>
              ) : (
                <>
                  {next && <p className="truncate">{t('next')} · {next.exercise}</p>}
                  <p className="stage-pause-hint">{t('tapStop')}</p>
                  {warning && <p role="status" className="max-w-sm text-xs">{translateError(warning, locale)}</p>}
                </>
              )}
            </div>
          </div>
          {paused && <button className="icon-btn stage-corner stage-menu" onClick={onMenu} aria-label={t('sessionMenu')}><Menu size={30} /></button>}
        </>
      )}
    </div>
  )
}
