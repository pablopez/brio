import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import type { StoredWorkout } from '@/entities/workout'
import { WorkoutSession } from './WorkoutSession'

function open(musicUrl?: string) {
  const workout: StoredWorkout = {
    id: 'uno', name: 'Circuito', author: 'Ana', repeat: 1, tags: [], musicUrl,
    source: 'local', schemaVersion: 1, createdAt: '', updatedAt: '',
    hiit: [{ duration: 30, exercise: 'Salto', type: 'work' }],
  }
  const preferences = {
    keepAwake: false, onKeepAwake: vi.fn(), installed: false, offlineReady: false,
    orientation: 'auto' as const, onOrientation: vi.fn(),
  }
  render(<WorkoutSession workout={workout} onExit={vi.fn()} onEdit={vi.fn()} preferences={preferences} />)
}

it.each(['https://example.org/#lista', 'http://example.org/lista'])('abre la música sin iniciar la sesión (%s)', url => {
  open(url)
  const link = screen.getByRole('link', { name: 'Abrir lista de música' })
  expect(link).toHaveAttribute('href', url)
  expect(link).toHaveAttribute('title', 'Abrir lista de música')
  expect(link).toHaveAttribute('target', '_blank')
  expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  fireEvent.click(link)
  const play = screen.getByRole('button', { name: 'Iniciar' })
  expect(play.closest('.stage')).toHaveAttribute('data-status', 'ready')
  expect(screen.queryByRole('timer')).toBeNull()
  fireEvent.click(play)
  expect(screen.getByRole('timer')).toBeVisible()
  expect(screen.queryByRole('link')).toBeNull()
})

it.each([undefined, '', 'javascript:alert(1)', 'data:text/plain,x', '/lista', 'https://'])(
  'oculta la nota sin dirección válida (%#)', url => {
    open(url)
    expect(screen.queryByRole('link')).toBeNull()
  },
)
