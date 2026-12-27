import { ArrowLeft, Check, Menu, Music, Play, RotateCcw } from 'lucide-react'
import { durationSeconds, safeMusicUrl, type WorkoutPayload } from '@/entities/workout'
import type { useWorkoutPlayer } from '@/features/workout-player'
import { musicLabel, useI18n, translateError } from '@/shared/i18n'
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
  const rounds = workout.repeat === 1 ? t('ronda', 'round') : t('rondas', 'rounds')
  const description = formatTime(durationSeconds(workout)) + '  ·  ' + workout.repeat + ' ' + rounds
  const phase = current.type === 'work' ? t('Trabajo', 'Work') : t('Descanso', 'Rest')
  const home = t('Volver a Inicio', 'Back to home')
  const music = status === 'ready' && safeMusicUrl(workout.musicUrl)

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
            <button className="stage-start" onClick={start} aria-label={t('Iniciar', 'Start')}>
              <Play fill="currentColor" strokeWidth={1} aria-hidden="true" />
            </button>
            {music && (
              <a className="stage-music" href={music} target="_blank" rel="noopener noreferrer"
                aria-label={musicLabel[locale]} title={musicLabel[locale]} onClick={event => event.stopPropagation()}>
                <Music size={24} aria-hidden="true" />
              </a>
            )}
          </div>
          <span className="stage-hint">{t('Toca para empezar', 'Tap to start')}</span>
        </>
      ) : status === 'finished' ? (
        <div className="stage-end">
          <Check size={52} strokeWidth={3} />
          <h1 className="display">{t('¡Completado!', 'Well done!')}</h1>
          <p>{workout.name} · {description}</p>
          <button className="btn w-full bg-black text-accent" onClick={reset}><RotateCcw size={19} /> {t('Repetir', 'Repeat')}</button>
          <button className="btn w-full border border-black/25" onClick={onExit}>{home}</button>
        </div>
      ) : (
        <>
          <button type="button" className="stage-tap" aria-label={paused ? t('Reanudar', 'Resume') : t('Pausar', 'Pause')} onClick={paused ? resume : pause} />
          <div className="stage-live">
            <div className="stage-topline">
              <span className="stage-phase" role="img" aria-label={phase}>
                <PhaseIcon type={current.type} size={48} />
              </span>
              <div>
                {paused && <span>{t('En pausa', 'Paused')} · </span>}
                <span>{t('Ronda', 'Round')} {current.round} / {workout.repeat}</span>
              </div>
            </div>
            <div className="stage-center">
              <h1 className="display">{current.exercise}</h1>
              <div role="timer" className="stage-count" style={{ fontSize: 'min(' + (150 / value.length) + 'vw, 35dvh)' }}>{value}</div>
            </div>
            <div className="stage-bottom">
              {paused ? (
                <span className="flex items-center justify-center gap-3"><Play fill="currentColor" />{t('Toca para reanudar', 'Tap to resume')}</span>
              ) : (
                <>
                  {next && <p className="truncate">{t('Después', 'Next')} · {next.exercise}</p>}
                  <p className="text-sm">{t('Toca para pausar', 'Tap to pause')}</p>
                  {warning && <p role="status" className="max-w-sm text-xs">{translateError(warning, locale)}</p>}
                </>
              )}
            </div>
          </div>
          {paused && <button className="icon-btn stage-corner stage-menu" onClick={onMenu} aria-label={t('Menú de sesión', 'Session menu')}><Menu size={30} /></button>}
        </>
      )}
    </div>
  )
}
