import { describe, expect, it } from 'vitest'
import { translateError } from './errors'

describe('translateError', () => {
  it.each([
    ['No hay espacio suficiente en el navegador. Libera espacio y vuelve a intentarlo.', /storage space/],
    ['Un entrenamiento guardado contiene JSON dañado. Se ha conservado el original.', /original has been preserved/],
    ['El nombre debe tener entre 1 y 40 caracteres.', /between 1 and 40 characters/],
    ['El ejercicio admite hasta 40 caracteres.', /up to 40 characters/],
    ['Duración inválida «40x».', /Invalid duration “40x”/],
    ['Se admiten hasta 10.000 etiquetas.', /10,000 tags/],
    ['El archivo supera el límite de 1 MiB.', /file exceeds the 1 MiB limit/],
    ['El archivo debe contener JSON válido en formato UTF-8.', /valid UTF-8 encoded JSON/],
    ['Este navegador no permite mantener la pantalla encendida.', /keep the screen on/],
    ['La pantalla podría apagarse durante el entrenamiento.', /screen may turn off/],
  ] as const)('traduce al inglés y conserva el original en español para %s', (message, expected) => {
    expect(translateError(message, 'en')).toMatch(expected)
    expect(translateError(message, 'es')).toBe(message)
  })

  it('conserva el número de intervalo y traduce la causa', () => {
    const message = 'Intervalo 12. La duración debe ser un número entero de segundos mayor que cero.'
    expect(translateError(message, 'en')).toBe('Interval 12. Duration must be a positive whole number of seconds.')
    expect(translateError(message, 'es')).toBe(message)
  })

  it.each([401, 404, 503])('conserva el estado HTTP %i', code => {
    const message = `El servidor devolvió el error HTTP ${code}.`
    expect(translateError(message, 'en')).toBe(`The server returned HTTP error ${code}.`)
    expect(translateError(message, 'es')).toBe(message)
  })

  it.each(['', 'Failed to fetch', 'Formato AJX desconocido.', 'constructor'])(
    'preserva los mensajes de origen desconocido como %s',
    message => expect(translateError(message, 'en')).toBe(message),
  )
})
