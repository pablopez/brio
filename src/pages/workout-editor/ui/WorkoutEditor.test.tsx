import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { StoredWorkout } from '@/entities/workout'
import { I18nProvider } from '@/shared/i18n'
import { WorkoutEditor } from './WorkoutEditor'

const workout: StoredWorkout = {
  id: 'existing',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  source: 'imported',
  schemaVersion: 1,
  name: 'Fuerza',
  author: 'Ana',
  tags: ['tren, superior', 'casa'],
  repeat: 2,
  hiit: [
    { type: 'work', exercise: 'Flexiones', duration: 30 },
    { type: 'rest', exercise: 'Descanso', duration: 10 },
  ],
}

function openEditor(existing?: StoredWorkout) {
  const onSave = vi.fn().mockResolvedValue(undefined)
  const onCancel = vi.fn()
  render(<WorkoutEditor workout={existing} onSave={onSave} onCancel={onCancel} />)
  const user = userEvent.setup()
  const click = (name: string | RegExp) => user.click(screen.getByRole('button', { name }))
  return { onSave, onCancel, user, click, total: screen.getByLabelText('Duración total') }
}

describe('WorkoutEditor', () => {
  it('propone un nombre y permite vaciar y reconstruir la lista', async () => {
    const { click, total } = openEditor()
    const name = screen.getByLabelText(/^Nombre/)
    expect(name).toHaveValue('Nuevo entrenamiento')
    fireEvent.change(name, { target: { value: 'Sprint' } })
    await click('Reiniciar')
    expect(name).toHaveValue('Sprint')
    expect(total).toHaveTextContent('00:00')
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
    const save = screen.getByRole('button', { name: 'Guardar entrenamiento' })
    expect(save).toBeDisabled()
    await click('Añadir intervalo')
    expect(save).toBeEnabled()
    expect(screen.getByLabelText('Ejercicio del intervalo 1')).toBeVisible()
  })

  it('valida ambos límites, la música HTTPS y el autor en blanco', async () => {
    const { click, onSave } = openEditor()
    const name = 'x'.repeat(40)
    fireEvent.change(screen.getByLabelText(/^Nombre/), { target: { value: name } })
    const exercise = screen.getByLabelText('Ejercicio del intervalo 1')
    fireEvent.change(exercise, { target: { value: name + 'a' } })
    await click('Guardar entrenamiento')
    expect(screen.getByRole('alert')).toHaveTextContent('Intervalo 1. El ejercicio admite hasta 40 caracteres.')
    fireEvent.change(exercise, { target: { value: name } })
    const music = screen.getByLabelText(/^Enlace de música/)
    fireEvent.change(music, { target: { value: 'ftp://example.org' } })
    await click('Guardar entrenamiento')
    expect(screen.getByRole('alert')).toHaveTextContent('HTTPS')
    fireEvent.change(music, { target: { value: 'https://example.org/#a' } })
    await click('Guardar entrenamiento')
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ name, author: 'Anónimo', musicUrl: 'https://example.org/#a' }))
  })
  it('selecciona etiquetas por icono sin campo de texto ni avisos de opcional', async () => {
    const { click, total, onSave } = openEditor()
    expect(total).toHaveTextContent('04:00')
    fireEvent.change(screen.getByLabelText(/^Nombre/), { target: { value: 'Tabata Core 4m' } })
    fireEvent.change(screen.getByLabelText('Autor'), { target: { value: ' Pablo ' } })
    expect(screen.queryByRole('textbox', { name: /Etiquetas/ })).toBeNull()
    expect(screen.queryByText('Opcional')).toBeNull()
    await click('Cardio')
    await click('Sin material')
    expect(onSave).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Ejercicio del intervalo 1'), { target: { value: 'Plancha frontal' } })
    await click('Guardar entrenamiento')
    expect(onSave).toHaveBeenCalledExactlyOnceWith({
      name: 'Tabata Core 4m',
      author: 'Pablo',
      repeat: 4,
      tags: ['cardio', 'no-equipment'],
      hiit: [
        { type: 'work', exercise: 'Plancha frontal', duration: 40 },
        { type: 'rest', exercise: 'Descanso', duration: 20 },
      ],
    })
  })

  it('reordena, añade y quita filas sin mutar el entrenamiento original', async () => {
    const { click, total, onSave, user } = openEditor(workout)
    expect(total).toHaveTextContent('01:20')
    await click('Añadir una ronda')
    expect(total).toHaveTextContent('02:00')
    await click('Subir intervalo 2')
    expect(screen.getByLabelText('Ejercicio del intervalo 2')).toHaveValue('Flexiones')
    await click('Eliminar intervalo 1')
    expect(screen.getByRole('button', { name: 'Eliminar intervalo 1' })).toBeDisabled()
    await click('Añadir intervalo')
    expect(screen.getByRole('button', { name: 'Descanso, intervalo 2', pressed: true })).toBeVisible()
    await click('Trabajo, intervalo 2')
    expect(screen.getByRole('button', { name: 'Trabajo, intervalo 2', pressed: true })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Descanso, intervalo 2', pressed: false })).toBeVisible()
    await user.type(screen.getByLabelText('Ejercicio del intervalo 2'), 'Saltos')
    await click('Quitar etiqueta casa')
    expect(total).toHaveTextContent('02:30')
    await click('Guardar cambios')
    expect(onSave).toHaveBeenCalledExactlyOnceWith({
      name: 'Fuerza', author: 'Ana', tags: ['tren, superior'], repeat: 3,
      hiit: [workout.hiit[0], { type: 'work', duration: 20, exercise: 'Saltos' }],
    })
    expect(workout.repeat).toBe(2)
    expect(workout.hiit[1].exercise).toBe('Descanso')
  })

  it('activa y desactiva alias sin perder las etiquetas personalizadas ni la música', async () => {
    const musicUrl = 'http://example.org/lista'
    const { click, onSave } = openEditor({ ...workout, musicUrl, tags: ['Mi clase', 'FUERZA', 'sin-material'] })
    expect(screen.getByRole('button', { name: 'Fuerza', pressed: true })).toBeVisible()
    await click('Fuerza')
    await click('Exterior')
    await click('30 minutos')
    await click('Guardar cambios')
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      musicUrl, tags: ['Mi clase', 'sin-material', 'outdoor', '30min'],
    }))
  })

  it('identifica y enfoca el primer campo inválido y no guarda datos parciales', async () => {
    const { click, total, onSave } = openEditor(workout)
    const name = screen.getByLabelText(/^Nombre/)
    const seconds = screen.getByLabelText('Segundos del intervalo 2')
    fireEvent.change(name, { target: { value: 'a'.repeat(41) } })
    fireEvent.change(seconds, { target: { value: 0 } })
    expect(total).toHaveTextContent('--:--')
    await click('Guardar cambios')
    expect(name).toHaveFocus()
    expect(screen.getByRole('alert')).toHaveTextContent(/40 caracteres/)
    fireEvent.change(name, { target: { value: 'Tabata' } })
    await click('Guardar cambios')
    expect(seconds).toHaveFocus()
    expect(screen.getByRole('alert')).toHaveTextContent(/Intervalo 2/)
    expect(onSave).not.toHaveBeenCalled()
  })

  it('mantiene los datos si falla la persistencia y permite cancelar', async () => {
    const { onSave, onCancel, click } = openEditor(workout)
    onSave.mockRejectedValueOnce(new Error('Sin espacio disponible.'))
    await click('Guardar cambios')
    expect(await screen.findByRole('alert')).toHaveTextContent('Sin espacio disponible.')
    expect(screen.getByLabelText(/^Nombre/)).toHaveValue('Fuerza')
    await click('Volver sin guardar')
    expect(onCancel).toHaveBeenCalledOnce()
    expect(onSave).toHaveBeenCalledOnce()
  })

  it('traduce los nuevos descansos y los errores sin modificar los textos guardados', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)
    localStorage.setItem('brio:locale', 'en')
    try {
      render(
        <I18nProvider>
          <WorkoutEditor workout={workout} onSave={onSave} onCancel={vi.fn()} />
        </I18nProvider>,
      )
    } finally {
      localStorage.removeItem('brio:locale')
    }

    expect(screen.getByRole('heading', { name: 'Edit workout' })).toBeVisible()
    expect(screen.getByLabelText('Exercise for interval 2')).toHaveValue('Descanso')
    await user.click(screen.getByRole('button', { name: 'Add interval' }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Interval 3. Enter an exercise.')
    await user.click(screen.getByRole('button', { name: 'Rest, interval 3' }))
    expect(screen.getByLabelText('Exercise for interval 3')).toHaveValue('Rest')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      hiit: [...workout.hiit, { type: 'rest', exercise: 'Rest', duration: 40 }],
    }))
  })
})
