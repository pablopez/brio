import { useState, type ReactNode } from 'react'
import { ChevronRight, Download, Globe, Info, Linkedin, LogOut, Pencil, Play, Smartphone, MonitorUp, RefreshCw, RotateCw } from 'lucide-react'
import { appVersion, type Preferences } from '@/shared/config'
import { useI18n } from '@/shared/i18n'
import { Dialog } from '@/shared/ui'

interface Props {
  children?: ReactNode
  preferences: Preferences
  onClose: () => void
  session?: {
    onResume: () => void
    onExit: () => void
    onEdit: () => void
    onExport: () => void
  }
}

export function SessionMenu({ preferences, session, onClose, children }: Props) {
  const { t, locale, setLocale } = useI18n()
  const [panel, setPanel] = useState<'main' | 'about' | 'exit'>('main')
  const { keepAwake, onKeepAwake, offlineReady, installed, install, update } = preferences
  const back = () => setPanel('main')
  if (panel === 'exit' && session) return (
    <Dialog title={t('¿Salir del entrenamiento?', 'Exit workout?')} onClose={back}>
      <p className="text-sm text-muted">{t('Perderás el progreso de esta sesión. El entrenamiento seguirá en tu biblioteca.', 'You will lose your progress in this session. The workout will stay in your library.')}</p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button className="btn btn-secondary" onClick={back}>{t('Cancelar', 'Cancel')}</button>
        <button className="btn btn-danger" onClick={session.onExit}>{t('Salir', 'Exit')}</button>
      </div>
    </Dialog>
  )
  if (panel === 'about') return (
    <Dialog title={t('Sobre Brio', 'About Brio')} onClose={back}>
      <p className="text-sm min-[360px]:text-[15px] min-[360px]:leading-relaxed">{t('Un temporizador de intervalos para crear y practicar rutinas HIIT. Tus entrenamientos se guardan en este navegador.', 'An interval timer to create and run HIIT workouts. Your workouts are stored in this browser.')}</p>
      <dl className="my-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm text-muted min-[360px]:my-6 min-[360px]:gap-y-3 [&>dd]:text-right [&>dd]:text-paper">
        <dt>{t('Licencia', 'License')}</dt><dd>MIT</dd>
        <dt>{t('Modo de uso', 'Mode')}</dt><dd>{installed ? t('Aplicación instalada', 'Installed app') : t('Navegador', 'Browser')}</dd>
        <dt>{t('Sin conexión', 'Offline access')}</dt><dd>{offlineReady ? t('Disponible', 'Available') : t('Caché no disponible', 'Not cached')}</dd>
      </dl>
      {!installed && !install && <p className="mb-3 text-sm text-muted min-[360px]:mb-5">{t('Si tu navegador lo admite, usa su menú para añadir Brio a la pantalla de inicio.', 'If supported, use your browser menu to add Brio to your home screen.')}</p>}
      <div className="mb-2 flex flex-col items-center border-t border-line pt-2 text-center text-sm text-muted min-[360px]:mb-4 min-[360px]:pt-4">
        <span>{t('Desarrollado por', 'Developed by')}</span>
        <a href="https://www.linkedin.com/in/pablo-lopez-jimenez/" target="_blank" rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2 font-semibold text-accent underline underline-offset-4 hover:text-paper">
          <Linkedin size={17} aria-hidden="true" />
          Pablo López Jiménez<span className="sr-only">{t(' en LinkedIn', ' on LinkedIn')}</span>
        </a>
        <span className="text-xs">{t('Versión', 'Version')} {appVersion} · © {new Date().getFullYear()}</span>
      </div>
      <button className="btn btn-secondary w-full" onClick={back}>{t('Volver', 'Back')}</button>
    </Dialog>
  )
  return (
    <Dialog title={session ? t('Sesión en pausa', 'Workout paused') : t('Menú', 'Menu')} onClose={onClose}>
      {children}
      {session && <button className="btn btn-primary mb-3 w-full" onClick={session.onResume}><Play size={18} fill="currentColor" /> {t('Reanudar', 'Resume')}</button>}
      {session && <>
        <button className="menu-row" onClick={session.onEdit}><Pencil size={20} /> {t('Editar entrenamiento', 'Edit workout')}</button>
        <button className="menu-row" onClick={session.onExport}><Download size={20} /> {t('Exportar JSON', 'Export JSON')}</button>
      </>}
      <label className="menu-row">
        <Globe size={20} />{t('Idioma', 'Language')}
        <select value={locale} aria-label={t('Idioma', 'Language')}
          onChange={event => setLocale(event.target.value === 'en' ? 'en' : 'es')}
          className="ml-auto cursor-pointer rounded-lg border border-line bg-base px-3 py-2 text-[16px] text-accent">
          <option value="es" lang="es">Español</option>
          <option value="en" lang="en">English</option>
        </select>
      </label>
      <label className="menu-row">
        <RotateCw size={20} />{t('Orientación', 'Orientation')}
        <select value={preferences.orientation} aria-label={t('Orientación', 'Orientation')}
          onChange={event => {
            const value = event.target.value
            preferences.onOrientation(value === 'landscape' || value === 'portrait' ? value : 'auto')
          }}
          className="ml-auto min-w-0 cursor-pointer rounded-lg border border-line bg-base px-3 py-2 text-[16px] text-accent">
          <option value="auto">Auto</option>
          <option value="landscape">{t('Horizontal', 'Landscape')}</option>
          <option value="portrait">{t('Vertical', 'Portrait')}</option>
        </select>
      </label>
      <button className="menu-row" role="switch" aria-checked={keepAwake} onClick={() => onKeepAwake(!keepAwake)}>
        <Smartphone size={20} />{t('Mantener la pantalla encendida', 'Keep screen on')}
        <span className={'ml-auto flex h-6 w-[42px] shrink-0 rounded-full p-1 ' + (keepAwake ? 'bg-accent' : 'bg-[#535552]')}>
          <span className={'size-4 rounded-full transition-transform ' + (keepAwake ? 'translate-x-[18px] bg-base' : 'bg-paper')} />
        </span>
      </button>
      {!session && install && <button className="menu-row" onClick={install}><MonitorUp size={20} />{t('Instalar Brio', 'Install Brio')}</button>}
      {!session && update && <button className="menu-row text-accent" onClick={() => update()}><RefreshCw size={20} />{t('Actualizar Brio', 'Update Brio')}</button>}
      <button className="menu-row" onClick={() => setPanel('about')}><Info size={20} /> {t('Sobre la app', 'About the app')} <ChevronRight className="ml-auto" size={18} /></button>
      {session && <button className="menu-row text-error" onClick={() => setPanel('exit')}><LogOut size={20} /> {t('Salir del entrenamiento', 'Exit workout')}</button>}
    </Dialog>
  )
}
