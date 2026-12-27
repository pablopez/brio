import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { I18nProvider } from '@/shared/i18n'
import { normalizeTags, presetTags } from '../model/tags'
import { WorkoutTags } from './WorkoutTags'

const aliases = ['CÁRDIO', 'fuérza', 'con-material', 'sin material', '15 min', '30 MIN', '45 min', 'exterior', 'INTERIOR']

it('agrupa alias y conserva las etiquetas personales', () => {
  expect(normalizeTags([...aliases, 'sin-material', 'con material', 'strength'])).toEqual([
    'cardio', 'strength', 'equipment', 'no-equipment', '15min', '30min', '45min', 'outdoor', 'indoor',
  ])
  render(<WorkoutTags tags={[...aliases, ...presetTags, 'Mi grupo']} />)
  const icons = screen.getAllByRole('img')
  expect(icons).toHaveLength(9)
  const labels = ['Cardio', 'Fuerza', 'Con material', 'Sin material', '15 minutos', '30 minutos', '45 minutos', 'Exterior', 'Interior']
  icons.forEach((icon, index) => {
    expect(icon).toHaveAccessibleName(labels[index])
    expect(icon).toHaveAttribute('title', labels[index])
    if (presetTags[index].endsWith('min')) expect(icon).toHaveTextContent(presetTags[index])
    else expect(icon.querySelector('svg')).toBeInTheDocument()
  })
  expect(screen.getByText('Mi grupo')).toBeVisible()
})

it('traduce etiquetas conocidas sin cambiar las personalizadas', () => {
  localStorage.setItem('brio:locale', 'en')
  try {
    render(<I18nProvider><WorkoutTags tags={['sin-material', 'fuerza', 'exterior', 'Clase A']} /></I18nProvider>)
    for (const name of ['No equipment', 'Strength', 'Outdoor']) {
      expect(screen.getByRole('img', { name })).toHaveAttribute('title', name)
    }
    expect(screen.getByText('Clase A')).toBeVisible()
  } finally { localStorage.removeItem('brio:locale') }
})
