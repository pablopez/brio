import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy, Download, Mail, MessageCircle, Share2, Smartphone } from 'lucide-react'
import type { Routine } from '@/entities/workout'
import { downloadFile } from '@/shared/lib/download'
import { useI18n, translateError } from '@/shared/i18n'
import { Dialog } from '@/shared/ui'
import { buildSharePayload, BRIO_MIME } from '../lib/buildSharePayload'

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

function prepare(routine: Routine) {
  try {
    const payload = buildSharePayload(routine)
    const file = new File([payload.text], payload.filename, { type: BRIO_MIME })
    let native = false
    try {
      native = typeof navigator.share === 'function' && !!navigator.canShare?.({ files: [file] })
    } catch { /* Clipboard and download are always offered. */ }
    return { payload, file, native }
  } catch (reason) {
    return { error: reason instanceof Error ? reason.message : 'Usa JSON para conservar esta rutina.' }
  }
}

function ShareOptions({ routine }: { routine: Routine }) {
  const { locale, t } = useI18n()
  const { payload, file, native, error } = useMemo(() => prepare(routine), [routine])
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual' | 'failed'>('idle')
  const manual = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (status === 'copied') {
      const timer = setTimeout(() => setStatus('idle'), 2200)
      return () => clearTimeout(timer)
    }
    if (status === 'manual') {
      manual.current?.focus()
      manual.current?.select()
    }
  }, [status])

  if (!payload || !file) return <p className="notice" role="alert">{translateError(error ?? '', locale)}</p>
  const restricted = [payload.whatsappTooLong && 'WhatsApp', payload.mailtoTooLong && 'Email']
    .filter(Boolean).join(' / ')
  const links = (
    <>
      {!payload.whatsappTooLong && <a className="menu-row" href={payload.whatsappUrl} target="_blank" rel="noopener noreferrer">
        <MessageCircle size={20} />WhatsApp
      </a>}
      {!payload.mailtoTooLong && <a className="menu-row" href={payload.mailtoUrl}><Mail size={20} />Email</a>}
    </>
  )

  return (
    <>
      <p className="mb-3 text-sm text-muted wrap-anywhere">{payload.subject}</p>
      {restricted ? (
        <p role="status" className="mb-3 rounded-xl bg-accent/10 p-3 text-sm text-accent">
          {t(`El mensaje es demasiado largo para ${restricted}. Copia la rutina o descarga el archivo .brio.`,
            `The message is too long for ${restricted}. Copy the workout or download the .brio file.`)}
        </p>
      ) : links}
      <button className="menu-row" onClick={async () => {
        try {
          await navigator.clipboard.writeText(payload.text)
          setStatus('copied')
        } catch { setStatus('manual') }
      }}>
        {status === 'copied' ? <Check className="text-accent" size={20} /> : <Copy size={20} />}
        <span aria-live="polite">{status === 'copied' ? t('Copiado', 'Copied') : t('Copiar rutina (.brio)', 'Copy workout (.brio)')}</span>
      </button>
      {status === 'manual' && <label className="block text-sm text-muted">
        {t('No se pudo copiar automáticamente. Copia el texto seleccionado.', 'Copy failed. Copy the selected text manually.')}
        <textarea readOnly ref={manual} value={payload.text} onFocus={event => event.target.select()}
          className="mt-2 h-32 w-full rounded-lg bg-base p-3 font-mono text-sm text-paper" />
      </label>}
      <button className="menu-row" onClick={() => downloadFile(file, payload.filename)}>
        <Download size={20} />{t('Descargar archivo (.brio)', 'Download file (.brio)')}
      </button>
      {native && <button className="menu-row" onClick={async () => {
        setStatus('idle')
        try { await navigator.share({ files: [file] }) }
        catch (reason) {
          if (!(reason instanceof DOMException && reason.name === 'AbortError')) setStatus('failed')
        }
      }}><Smartphone size={20} />{t('Compartir archivo', 'Share file')}</button>}
      {restricted && links}
      {status === 'failed' && <p role="alert" className="notice">{t('No se pudo compartir el archivo.', 'Unable to share the file.')}</p>}
      <details className="mt-3 text-sm text-muted">
        <summary className="cursor-pointer">{t('Ver texto y comentarios', 'Preview text and comments')}</summary>
        <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-base p-3 whitespace-pre-wrap wrap-anywhere">{payload.text}</pre>
      </details>
    </>
  )
}
