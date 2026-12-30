import { useState, type ReactNode } from 'react'
import { ChevronRight, Globe, Info, Linkedin, LogOut, Pencil, Play, Smartphone, MonitorUp, RefreshCw, RotateCw } from 'lucide-react'
import { appVersion, type Preferences } from '@/shared/config'
import { languages, useI18n } from '@/shared/i18n'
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
    <Dialog title={t('exitPrompt')} onClose={back}>
      <p className="text-sm text-muted">{t('exitWarning')}</p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button className="btn btn-secondary" onClick={back}>{t('cancel')}</button>
        <button className="btn btn-danger" onClick={session.onExit}>{t('exit')}</button>
      </div>
    </Dialog>
  )
  if (panel === 'about') return (
    <Dialog title={t('about')} onClose={back}>
      <p className="text-sm min-[360px]:text-[15px] min-[360px]:leading-relaxed">{t('description')}</p>
      <dl className="my-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm text-muted min-[360px]:my-6 min-[360px]:gap-y-3 [&>dd]:text-right [&>dd]:text-paper">
        <dt>{t('license')}</dt><dd>MIT</dd>
        <dt>{t('mode')}</dt><dd>{installed ? t('installed') : t('browser')}</dd>
        <dt>{t('offline')}</dt><dd>{offlineReady ? t('available') : t('notCached')}</dd>
      </dl>
      {!installed && !install && <p className="mb-3 text-sm text-muted min-[360px]:mb-5">{t('installHint')}</p>}
      <div className="mb-2 flex flex-col items-center border-t border-line pt-2 text-center text-sm text-muted min-[360px]:mb-4 min-[360px]:pt-4">
        <span>{t('developer')}</span>
        <a href="https://www.linkedin.com/in/pablo-lopez-jimenez/" target="_blank" rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2 font-semibold text-accent underline underline-offset-4 hover:text-paper">
          <Linkedin size={17} aria-hidden="true" />
          Pablo López Jiménez<span className="sr-only">{t('linkedIn')}</span>
        </a>
        <span className="text-xs">{t('version')} {appVersion} · © {new Date().getFullYear()}</span>
      </div>
      <button className="btn btn-secondary w-full" onClick={back}>{t('back')}</button>
    </Dialog>
  )
  return (
    <Dialog title={session ? t('workoutPaused') : t('menu')} onClose={onClose}>
      {children}
      {session && <button className="btn btn-primary mb-3 w-full" onClick={session.onResume}><Play size={18} fill="currentColor" /> {t('resume')}</button>}
      {session && <button className="menu-row" onClick={session.onEdit}>
        <Pencil size={20} />{t('editWorkout')}
      </button>}
      <label className="menu-row">
        <Globe size={20} />{t('language')}
        <select value={locale} aria-label={t('language')}
          onChange={event => setLocale(event.target.value)}
          className="ml-auto cursor-pointer rounded-lg border border-line bg-base px-3 py-2 text-[16px] text-accent">
          {languages.map(({ code, name }) => <option key={code} value={code} lang={code}>{name}</option>)}
        </select>
      </label>
      <label className="menu-row">
        <RotateCw size={20} />{t('orientation')}
        <select value={preferences.orientation} aria-label={t('orientation')}
          onChange={event => {
            const value = event.target.value
            preferences.onOrientation(value === 'landscape' || value === 'portrait' ? value : 'auto')
          }}
          className="ml-auto min-w-0 cursor-pointer rounded-lg border border-line bg-base px-3 py-2 text-[16px] text-accent">
          <option value="auto">{t('auto')}</option>
          <option value="landscape">{t('landscape')}</option>
          <option value="portrait">{t('portrait')}</option>
        </select>
      </label>
      <button className="menu-row" role="switch" aria-checked={keepAwake} onClick={() => onKeepAwake(!keepAwake)}>
        <Smartphone size={20} />{t('keepScreen')}
        <span className={'ml-auto flex h-6 w-[42px] shrink-0 rounded-full p-1 ' + (keepAwake ? 'bg-accent' : 'bg-[#535552]')}>
          <span className={'size-4 rounded-full transition-transform ' + (keepAwake ? 'translate-x-[18px] bg-base' : 'bg-paper')} />
        </span>
      </button>
      {!session && install && <button className="menu-row" onClick={install}><MonitorUp size={20} />{t('install')}</button>}
      {!session && update && <button className="menu-row text-accent" onClick={() => update()}><RefreshCw size={20} />{t('update')}</button>}
      <button className="menu-row" onClick={() => setPanel('about')}><Info size={20} /> {t('aboutApp')} <ChevronRight className="ml-auto" size={18} /></button>
      {session && <button className="menu-row text-error" onClick={() => setPanel('exit')}><LogOut size={20} /> {t('exitWorkout')}</button>}
    </Dialog>
  )
}
