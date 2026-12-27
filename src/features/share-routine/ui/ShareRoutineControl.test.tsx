import { afterEach, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { brioCodec, decodeImportText, type Routine } from '@/entities/workout'
import * as download from '@/shared/lib/download'
import { ShareRoutineControl } from './ShareRoutineControl'

const data: Routine = {
  name: 'Día 1', author: 'Pablo', repeat: 1, tags: [], hiit: [{ exercise: 'Salto', duration: 40, type: 'work' }],
}
function open(routine = data) {
  render(<ShareRoutineControl routine={routine} />)
  fireEvent.click(screen.getByRole('button', { name: 'Compartir Día 1' }))
}
afterEach(() => vi.unstubAllGlobals())

it('no comparte hasta la pulsación y confirma la copia del texto', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  const share = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText }, share, canShare: () => true })
  open()
  expect(share).not.toHaveBeenCalled()
  expect(writeText).not.toHaveBeenCalled()
  expect(screen.queryByRole('link', { name: 'WhatsApp' })).toBeNull()
  expect(screen.getByRole('link', { name: 'Email' }).getAttribute('href')).toMatch(/^mailto:/)
  fireEvent.click(screen.getByText('Copiar rutina (.brio)'))
  expect(await screen.findByText('Copiado')).toBeVisible()
  expect(writeText).toHaveBeenCalledWith(expect.stringContaining('40s Salto'))
  fireEvent.click(screen.getByText('Compartir archivo'))
  const file = share.mock.calls[0][0].files[0] as File
  expect(file.name).toBe('dia-1.brio')
  expect(file.type).toBe('text/plain')
  expect(share.mock.calls[0][0]).toStrictEqual({ title: 'Día 1 · 00:40', files: [file] })
})

it('oculta enlaces demasiado largos y ofrece copia manual si el navegador bloquea el portapapeles', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error()) } })
  open({ ...data, author: 'á'.repeat(900) })
  expect(screen.queryByRole('link')).toBeNull()
  expect(screen.getByText('Compartir archivo')).toBeVisible()
  expect(screen.getByText('Descargar archivo (.brio)')).toBeVisible()
  fireEvent.click(screen.getByText('Copiar rutina (.brio)'))
  const text = await screen.findByRole('textbox') as HTMLTextAreaElement
  expect(text.value).toContain('á'.repeat(900))
  expect(text.selectionEnd).toBe(text.value.length)
})

it('comparte solo el archivo .brio.txt si se rechaza .brio y copia el enlace por separado', async () => {
  const share = vi.fn().mockResolvedValue(undefined)
  const writeText = vi.fn().mockResolvedValue(undefined)
  const canShare = ({ files }: ShareData) => files?.[0].name.endsWith('.txt')
  vi.stubGlobal('navigator', { share, canShare, clipboard: { writeText } })
  open()
  fireEvent.click(screen.getByText('Compartir archivo'))
  expect(share).toHaveBeenCalledExactlyOnceWith({
    title: expect.any(String), files: [expect.objectContaining({ name: 'dia-1.brio.txt', type: 'text/plain' })],
  })
  expect(writeText).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText('Copiar enlace'))
  await screen.findByText('Copiado')
  const link = writeText.mock.calls[0][0]
  expect(link.startsWith(window.location.origin + '/#import=')).toBe(true)
  expect(decodeImportText(link.split('#import=')[1])).toBe(brioCodec.serialize(data))
  expect(share).toHaveBeenCalledOnce()
})

it('cancela el menú sin descargar, copiar ni mostrar errores', async () => {
  const save = vi.spyOn(download, 'downloadFile').mockImplementation(() => {})
  const writeText = vi.fn()
  const share = vi.fn().mockRejectedValue(new DOMException('Cancelado', 'AbortError'))
  vi.stubGlobal('navigator', { share, canShare: () => true, clipboard: { writeText } })
  open()
  await act(async () => { fireEvent.click(screen.getByText('Compartir archivo')) })
  expect(share).toHaveBeenCalledOnce()
  expect(save).not.toHaveBeenCalled()
  expect(writeText).not.toHaveBeenCalled()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.queryByRole('status')).toBeNull()
})

it.each([
  [{}, 'dia-1.brio'],
  [{ share: vi.fn(), canShare: (): boolean => false }, 'dia-1.brio.txt'],
  [{ share: () => Promise.reject(new Error()), canShare: (): boolean => true }, 'dia-1.brio'],
  [{ share: vi.fn(), canShare: () => { throw new Error() } }, 'dia-1.brio'],
] as const)('descarga si no puede compartir (%#)', async (browser, name) => {
  const save = vi.spyOn(download, 'downloadFile').mockImplementation(() => {})
  vi.stubGlobal('navigator', browser)
  open()
  fireEvent.click(screen.getByText('Compartir archivo'))
  expect(await screen.findByRole('status')).toHaveTextContent('WhatsApp')
  expect(save).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ name, type: 'text/plain' }), name)
})
