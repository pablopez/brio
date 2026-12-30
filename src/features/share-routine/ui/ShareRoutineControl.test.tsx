import { afterEach, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { brioCodec, type Routine } from '@/entities/workout'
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

it('ofrece tres enlaces, copia y descarga sin adjuntos automáticos', async () => {
  const writeText = vi.fn()
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  const save = vi.spyOn(download, 'downloadFile').mockImplementation(() => {})
  open()
  expect(screen.getAllByRole('link')).toHaveLength(3)
  expect(screen.getByRole('link', { name: 'Compartir por email' })).toHaveAttribute('href', expect.stringMatching(/^mailto:/))
  expect(writeText).not.toHaveBeenCalled()
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copiar entrenamiento' })))
  expect(writeText).toHaveBeenCalledWith(brioCodec.serialize(data))
  fireEvent.click(screen.getByRole('button', { name: 'Descargar entrenamiento' }))
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ name: 'dia-1.brio' }), 'dia-1.brio')
})

it('permite copiar manualmente sin portapapeles', async () => {
  vi.stubGlobal('navigator', {})
  open()
  fireEvent.click(screen.getByRole('button', { name: 'Copiar entrenamiento' }))
  expect(await screen.findByRole('textbox')).toHaveValue(brioCodec.serialize(data))
})
