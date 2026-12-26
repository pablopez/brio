import { useEffect, useRef, useState } from 'react'
import { FileJson, Link, LoaderCircle } from 'lucide-react'
import { importFile, importUrl } from '@/features/workout-transfer'
import type { WorkoutPayload } from '@/entities/workout'
import { useI18n, translateError } from '@/shared/i18n'
import { Dialog } from '@/shared/ui'

export function ImportDialog({ onClose, onImport }: {
  onClose: () => void
  onImport: (workout: WorkoutPayload, source: 'remote' | 'imported') => Promise<void>
}) {
  const { locale, t } = useI18n()
  const [address, setAddress] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])

  async function load(file?: File) {
    if (busy) return
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    setError('')
    try {
      const workout = file ? await importFile(file) : await importUrl(address.trim(), controller.signal)
      if (controller.signal.aborted) return
      await onImport(workout, file ? 'imported' : 'remote')
      onClose()
    } catch (reason) {
      if (!controller.signal.aborted) {
        setError(reason instanceof Error ? reason.message : 'No se pudo importar el entrenamiento.')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog title={t('Importar JSON', 'Import JSON')} onClose={onClose}>
      <input hidden type="file" accept=".json,application/json" ref={inputRef} aria-label={t('Archivo JSON', 'JSON file')}
        onChange={event => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void load(file)
        }}
      />
      <button disabled={busy} className="btn btn-primary w-full" onClick={() => inputRef.current?.click()}>
        <FileJson size={20} />{t('Elegir archivo JSON', 'Choose JSON file')}
      </button>
      <div className="my-6 flex items-center gap-3 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        {t('o desde una URL', 'or use a URL')}
      </div>
      <form noValidate className="grid gap-3" onSubmit={event => { event.preventDefault(); void load() }}>
        <input type="url" required disabled={busy} aria-label={t('URL del entrenamiento', 'Workout URL')} autoComplete="url"
          value={address} onChange={event => setAddress(event.target.value)}
          placeholder={t('https://ejemplo.com/rutina.json', 'https://example.com/workout.json')}
          className="min-w-0 rounded-xl border border-line bg-base px-4 py-3 placeholder:text-[#858784]" />
        <button className="btn btn-secondary" disabled={busy || !address.trim()}>
          <Link size={18} />{t('Importar desde URL', 'Import from URL')}
        </button>
      </form>
      {busy && <p className="mt-4 flex items-center gap-2 text-sm text-muted" role="status">
        <LoaderCircle className="animate-spin" size={18} />{t('Importando…', 'Importing…')}
      </p>}
      {error && <p className="notice mt-4" role="alert">{translateError(error, locale)}</p>}
    </Dialog>
  )
}
