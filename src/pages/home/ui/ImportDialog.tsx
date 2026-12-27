import { useEffect, useRef, useState } from 'react'
import { FileUp, LoaderCircle } from 'lucide-react'
import { ImportError, importFile, importText, importUrl } from '@/features/workout-transfer'
import { decodeImportText, detectFormat, parseRoutine, type ParseError, type Routine } from '@/entities/workout'
import { useI18n, translateError } from '@/shared/i18n'
import { Dialog } from '@/shared/ui'

type Method = 'file' | 'paste' | 'url'

function initialContent(code?: string) {
  if (code === undefined) return { raw: '', errors: [] }
  const raw = decodeImportText(code)
  if (raw && parseRoutine(raw).ok) return { raw, errors: [] }
  return { raw: '', errors: [{ message: 'El enlace de entrenamiento no es válido o está incompleto.' }] }
}

export function ImportDialog({ onClose, onImport, importCode }: {
  importCode?: string
  onClose: () => void
  onImport: (workout: Routine, source: 'remote' | 'imported') => Promise<void>
}) {
  const { locale, t } = useI18n()
  const [initial] = useState(() => initialContent(importCode))
  const [method, setMethod] = useState<Method>(importCode === undefined ? 'file' : 'paste')
  const [address, setAddress] = useState('')
  const [raw, setRaw] = useState(initial.raw)
  const [errors, setErrors] = useState<ParseError[]>(initial.errors)
  const [busy, setBusy] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const textRef = useRef<HTMLTextAreaElement>(null)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])

  async function load(file?: File) {
    if (busy) return
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    setErrors([])
    try {
      const workout = file ? await importFile(file) :
        method === 'paste' ? importText(raw) : await importUrl(address.trim(), controller.signal)
      if (controller.signal.aborted) return
      await onImport(workout, method === 'url' ? 'remote' : 'imported')
      onClose()
    } catch (reason) {
      if (!controller.signal.aborted) {
        setErrors(reason instanceof ImportError ? reason.errors : [
          { message: reason instanceof Error ? reason.message : 'No se pudo importar el entrenamiento.' },
        ])
      }
    } finally {
      setBusy(false)
    }
  }

  function selectLine(line: number) {
    const field = textRef.current
    if (!field) return
    const start = raw.split('\n').slice(0, line - 1).reduce((sum, part) => sum + part.length + 1, 0)
    const end = raw.indexOf('\n', start)
    field.focus()
    field.setSelectionRange(start, end === -1 ? raw.length : end)
  }

  const labels = { file: t('Archivo', 'File'), paste: t('Pegar texto', 'Paste text'), url: 'URL' }
  const action = t('Importar entrenamiento', 'Import workout')
  return (
    <Dialog title={action} onClose={onClose}>
      <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl bg-base p-1">
        {(['file', 'paste', 'url'] as const).map(option =>
          <button key={option} disabled={busy} aria-pressed={option === method}
            className="min-h-10 rounded-lg text-sm font-medium text-muted aria-pressed:bg-line aria-pressed:text-accent"
            onClick={() => { setMethod(option); setErrors([]) }}>
            {labels[option]}
          </button>)}
      </div>
      {method === 'file' ? (
        <>
          <input hidden type="file" accept=".brio,.txt,.json,text/plain,application/json" ref={inputRef}
            aria-label={t('Archivo de entrenamiento', 'Workout file')}
            onChange={event => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) void load(file)
            }} />
          <button disabled={busy} className="btn btn-primary w-full" onClick={() => inputRef.current?.click()}>
            <FileUp size={20} />{t('Elegir archivo', 'Choose file')}
          </button>
          <p className="mt-3 text-center text-sm text-muted">.brio · .brio.txt · .txt · .json · 1 MiB</p>
        </>
      ) : (
        <form noValidate className="grid gap-4" onSubmit={event => { event.preventDefault(); void load() }}>
          {method === 'paste' ? (
            <label className="grid min-w-0 gap-2">
              <span className="flex items-center justify-between text-sm text-muted">
                {t('Texto de la rutina', 'Workout text')}
                <span className="font-mono text-accent" aria-live="polite">
                  {raw.trim() ? detectFormat(raw) === 'json' ? 'JSON' : '.brio' : '.brio / JSON'}
                </span>
              </span>
              <textarea ref={textRef} aria-label={t('Texto de la rutina', 'Workout text')}
                value={raw} onChange={event => { setRaw(event.target.value); setErrors([]) }}
                className="h-52 w-full rounded-xl border border-line bg-base p-3 font-mono text-[16px] leading-relaxed"
                spellCheck={false} autoCapitalize="none" disabled={busy}
                placeholder={t('name: Circuito\n@repeat 4\n40s/20s Sentadillas', 'name: Circuit\n@repeat 4\n40s/20s Squats')} />
            </label>
          ) : (
            <input type="url" disabled={busy} aria-label={t('URL del entrenamiento', 'Workout URL')}
              autoComplete="url" value={address} onChange={event => { setAddress(event.target.value); setErrors([]) }}
              placeholder="https://example.com/hiit.brio" className="min-w-0 rounded-xl border border-line bg-base px-4 py-3" />
          )}
          <button className="btn btn-primary" disabled={busy || !(method === 'paste' ? raw : address).trim()}>
            {t('Importar', 'Import')}
          </button>
        </form>
      )}
      {busy && <p className="mt-4 flex items-center gap-2 text-sm text-muted" role="status">
        <LoaderCircle className="animate-spin" size={18} />{t('Importando…', 'Importing…')}
      </p>}
      {errors.length > 0 && (
        <ul className="notice mt-4 grid max-h-44 gap-2 overflow-auto" role="alert">
          {errors.slice(0, 100).map(({ line, message }, i) => <li key={i}>
            {line && (method === 'paste'
              ? <button className="mr-1 font-semibold underline" onClick={() => selectLine(line)}>{t('Línea', 'Line')} {line}:</button>
              : <strong>{t('Línea', 'Line')} {line}: </strong>)}
            {translateError(message, locale)}
          </li>)}
          {errors.length > 100 && <li>{t('Se muestran los primeros 100 errores.', 'Showing the first 100 errors.')}</li>}
        </ul>
      )}
    </Dialog>
  )
}
