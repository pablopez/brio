import { afterEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import type { Routine } from '@/entities/workout'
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
  expect(screen.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute('rel', 'noopener noreferrer')
  expect(screen.getByRole('link', { name: 'Email' }).getAttribute('href')).toMatch(/^mailto:/)
  fireEvent.click(screen.getByText('Copiar rutina (.brio)'))
  expect(await screen.findByText('Copiado')).toBeVisible()
  expect(writeText).toHaveBeenCalledWith(expect.stringContaining('40s Salto'))
  fireEvent.click(screen.getByText('Compartir archivo'))
  const file = share.mock.calls[0][0].files[0] as File
  expect(file.name).toBe('dia-1.brio')
  expect(file.type).toBe('text/plain;charset=utf-8')
})

it('oculta enlaces demasiado largos y ofrece copia manual si el navegador bloquea el portapapeles', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error()) } })
  open({ ...data, author: 'á'.repeat(900) })
  expect(screen.queryByRole('link')).toBeNull()
  expect(screen.queryByText('Compartir archivo')).toBeNull()
  expect(screen.getByText('Descargar archivo (.brio)')).toBeVisible()
  fireEvent.click(screen.getByText('Copiar rutina (.brio)'))
  const text = await screen.findByRole('textbox') as HTMLTextAreaElement
  expect(text.value).toContain('á'.repeat(900))
  expect(text.selectionEnd).toBe(text.value.length)
})
