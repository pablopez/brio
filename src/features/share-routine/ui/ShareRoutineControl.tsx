import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy, Download, Link, Mail, Share2, Smartphone } from 'lucide-react'
import { encodeImportText, WorkoutTags, type Routine } from '@/entities/workout'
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

function prepare(routine: Routine) {
  try {
    const payload = buildSharePayload(routine)
    return { payload, link: window.location.origin + '/#import=' + encodeImportText(payload.text) }
  } catch (reason) {
    return { error: reason instanceof Error ? reason.message : 'Usa JSON para conservar esta rutina.' }
  }
}

function ShareOptions({ routine }: { routine: Routine }) {
  const { locale, t } = useI18n()
  const { payload, link, error } = useMemo(() => prepare(routine), [routine])
  const [downloaded, setDownloaded] = useState(false)
  if (!payload) return <p className="notice" role="alert">{translateError(error ?? '', locale)}</p>
  const { file, filename, title } = payload

  async function share() {
    setDownloaded(false)
    try {
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title, files: [file] })
        return
      }
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === 'AbortError') return
    }
    downloadFile(file, file.name)
    setDownloaded(true)
  }

  return (
    <>
      <p className="mb-2 text-sm text-muted wrap-anywhere">{title}</p>
      <WorkoutTags tags={routine.tags} />
      <button className="menu-row mt-3" onClick={share}>
        <Smartphone size={20} />{t('Compartir archivo', 'Share file')}
      </button>
      {downloaded && <p role="status" className="py-2 text-sm text-accent">
        {t('No se pudo compartir directamente. Adjunta el archivo descargado en WhatsApp.',
          'Direct sharing is unavailable. Attach the downloaded file in WhatsApp.')}
      </p>}
      <CopyAction value={link} label={t('Copiar enlace', 'Copy link')} icon={Link} />
      <button className="menu-row" onClick={() => downloadFile(file, filename)}>
        <Download size={20} />{t('Descargar archivo (.brio)', 'Download file (.brio)')}
      </button>
      <CopyAction value={payload.text} label={t('Copiar rutina (.brio)', 'Copy workout (.brio)')} icon={Copy} />
      {payload.mailtoTooLong ? (
        <p role="status" className="mt-3 rounded-xl bg-accent/10 p-3 text-sm text-accent">
          {t('El mensaje es demasiado largo para Email. Copia el enlace o descarga el archivo .brio.',
            'The message is too long for email. Copy the link or download the .brio file.')}
        </p>
      ) : <a className="menu-row" href={payload.mailtoUrl}><Mail size={20} />Email</a>}
      <details className="mt-3 text-sm text-muted">
        <summary className="cursor-pointer">{t('Ver texto y comentarios', 'Preview text and comments')}</summary>
        <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-base p-3 whitespace-pre-wrap wrap-anywhere">{payload.text}</pre>
      </details>
    </>
  )
}

function CopyAction({ value, label, icon: Icon }: { value: string; label: string; icon: typeof Copy }) {
  const { t } = useI18n()
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle')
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

  return (
    <>
      <button className="menu-row" onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          setStatus('copied')
        } catch { setStatus('manual') }
      }}>
        {status === 'copied' ? <Check className="text-accent" size={20} /> : <Icon size={20} />}
        <span aria-live="polite">{status === 'copied' ? t('Copiado', 'Copied') : label}</span>
      </button>
      {status === 'manual' && <label className="block text-sm text-muted">
        {t('No se pudo copiar automáticamente. Copia el texto seleccionado.', 'Copy failed. Copy the selected text manually.')}
        <textarea readOnly ref={manual} value={value} onFocus={event => event.target.select()}
          className="mt-2 h-32 w-full rounded-lg bg-base p-3 font-mono text-sm text-paper" />
      </label>}
    </>
  )
}
