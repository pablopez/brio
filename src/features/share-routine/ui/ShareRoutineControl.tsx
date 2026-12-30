import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy, Download, Mail, Share2 } from 'lucide-react'
import type { Routine } from '@/entities/workout'
import { downloadFile } from '@/shared/lib/download'
import { useI18n, translateError } from '@/shared/i18n'
import { Dialog } from '@/shared/ui'
import { buildSharePayload } from '../lib/buildSharePayload'

export function ShareRoutineControl({ routine }: { routine: Routine }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const label = t('Compartir', 'Share')
  return (
    <>
      <button className="icon-btn hover:text-paper" title={label} aria-label={label + ' ' + routine.name}
        onClick={() => setOpen(true)}><Share2 size={18} /></button>
      {open && <Dialog title={label} onClose={() => setOpen(false)}>
        <ShareOptions routine={routine} />
      </Dialog>}
    </>
  )
}

function prepare(routine: Routine, locale: string) {
  try {
    return { payload: buildSharePayload(routine, locale) }
  } catch (reason) {
    return { error: reason instanceof Error ? reason.message : 'Usa JSON para conservar esta rutina.' }
  }
}

function ShareOptions({ routine }: { routine: Routine }) {
  const { locale, t } = useI18n()
  const { payload, error } = useMemo(() => prepare(routine, locale), [routine, locale])
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle')
  const manual = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (status === 'copied') {
      const timer = setTimeout(() => setStatus('idle'), 2200)
      return () => clearTimeout(timer)
    }
    if (status === 'manual') manual.current?.select()
  }, [status])

  if (!payload) return <p className="notice" role="alert">{translateError(error ?? '', locale)}</p>
  const whatsapp = t('Compartir por WhatsApp', 'Share via WhatsApp')
  const telegram = t('Compartir por Telegram', 'Share via Telegram')
  const email = t('Compartir por email', 'Share via email')
  const copy = t('Copiar entrenamiento', 'Copy workout')
  const download = t('Descargar entrenamiento', 'Download workout')
  const action = 'grid min-h-11 place-items-center rounded-xl bg-base text-accent hover:bg-accent hover:text-black'
  return (
    <>
      <div className="grid grid-cols-5 gap-1">
        <a className={action} href={payload.whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label={whatsapp} title={whatsapp}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M4 17a10 10 0 1 1 3.2 3.4L2 22z" />
            <path fill="currentColor" stroke="none" d="M8 6.5q-3 2.5 1 7t7 3.5q2-1 1.5-2.5L14.5 13l-1.4 1.5q-2.5-1-3.7-3.6l1.3-1.5-1.2-3z" />
          </svg>
        </a>
        <a className={action} href={payload.telegramUrl} target="_blank" rel="noopener noreferrer" aria-label={telegram} title={telegram}>
          <svg width="25" height="25" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M2 11 21 3q2-.7 1.5 1.6l-3 15q-.3 2-2 1L10 15q-.8-.6.2-1.5l8-7-11 7.3L2 12.2q-1.6-.6 0-1.2" />
          </svg>
        </a>
        <a className={action} href={payload.mailtoUrl} aria-label={email} title={email}><Mail /></a>
        <button className={action} aria-label={copy} title={copy} onClick={async () => {
          try {
            await navigator.clipboard.writeText(payload.text)
            setStatus('copied')
          } catch { setStatus('manual') }
        }}>{status === 'copied' ? <Check /> : <Copy />}</button>
        <button className={action} aria-label={download} title={download}
          onClick={() => downloadFile(payload.file, payload.filename)}><Download /></button>
      </div>
      <span className="sr-only" aria-live="polite">{status === 'copied' && t('Copiado', 'Copied')}</span>
      {status === 'manual' && <label className="block text-sm text-muted">
        {t('No se pudo copiar automáticamente. Copia el texto seleccionado.', 'Copy failed. Copy the selected text manually.')}
        <textarea readOnly ref={manual} value={payload.text} onFocus={event => event.target.select()}
          className="mt-2 h-32 w-full rounded-lg bg-base p-3 font-mono text-sm text-paper" />
      </label>}
    </>
  )
}
