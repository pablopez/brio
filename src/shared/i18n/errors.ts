import { BRAND_NAME } from '../config/brand'
const english = new Map([
  // Biblioteca y almacenamiento
  ['No hay espacio suficiente en el navegador. Libera espacio y vuelve a intentarlo.',
    'Your browser is out of storage space. Free up some space and try again.'],
  ['No se puede acceder a los datos locales. Revisa los permisos del navegador.',
    `${BRAND_NAME} can’t access local data. Check your browser permissions.`],
  ['Un entrenamiento guardado contiene JSON dañado. Se ha conservado el original.',
    'A saved workout contains corrupted JSON. The original has been preserved.'],
  ['No se reconoce el formato de un entrenamiento guardado. Se ha conservado el original.',
    'A saved workout has an unknown format. The original has been preserved.'],
  ['No se pudo leer la biblioteca.', 'Couldn’t load your library.'],
  ['No se pudo guardar el entrenamiento.', 'Couldn’t save the workout.'],
  ['No se pudo eliminar el entrenamiento del dispositivo.', 'Couldn’t delete the workout from this device.'],

  // Validación del entrenamiento y de cada intervalo
  ['El entrenamiento no es válido.', 'The workout is invalid.'],
  ['Los datos del entrenamiento no son válidos.', 'The workout data is invalid.'],
  ['El nombre debe tener entre 1 y 40 caracteres.', 'The name must be between 1 and 40 characters.'],
  ['El ejercicio admite hasta 40 caracteres.', 'Exercise names can have up to 40 characters.'],
  ['Usa una URL de música HTTP o HTTPS válida.', 'Enter a valid HTTP or HTTPS music URL.'],
  ['El bloque @repeat está vacío.', 'The @repeat block is empty.'],
  ['No hay un bloque @repeat abierto.', 'There is no open @repeat block.'],
  ['La repetición debe ser un entero positivo.', 'The repeat count must be a positive whole number.'],
  ['Se esperaba «between» seguido de una duración.', 'Expected “between” followed by a duration.'],
  ['Usa JSON para conservar saltos de línea o etiquetas que contienen comas.', 'Use JSON to preserve line breaks or tags containing commas.'],
  ['Usa JSON para conservar esta rutina.', 'Use JSON to save this workout.'],
  ['Indica el autor.', 'Enter the author’s name.'],
  ['Las etiquetas deben ser una lista de textos.', 'Tags must be a list of strings.'],
  ['Se admiten hasta 10.000 etiquetas.', 'You can add up to 10,000 tags.'],
  ['Las rondas deben ser un número entero mayor que cero.', 'The number of rounds must be a positive whole number.'],
  ['Añade al menos un intervalo.', 'Add at least one interval.'],
  ['Reduce las rondas o los intervalos. El máximo es de 10.000 intervalos en total.',
    'Reduce the number of rounds or intervals. The limit is 10,000 intervals in total.'],
  ['La duración total es demasiado larga.', 'The total duration is too long.'],
  ['Cada intervalo debe incluir ejercicio, duración y tipo.', 'Each interval must include an exercise, duration and type.'],
  ['Indica el ejercicio.', 'Enter an exercise.'],
  ['La duración debe ser un número entero de segundos mayor que cero.',
    'Duration must be a positive whole number of seconds.'],
  ['El tipo debe ser «work» o «rest».', 'The type must be “work” or “rest”.'],

  // Archivos y descargas
  ['No se pudieron cargar los entrenamientos. Vuelve a intentarlo.', 'Couldn’t load the workouts. Please try again.'],
  ['El enlace de entrenamiento no es válido o está incompleto.', 'The workout link is invalid or incomplete.'],
  ['El JSON debe contener un entrenamiento.', 'The JSON must contain a workout.'],
  ['El JSON del entrenamiento supera el límite de 1 MiB.', 'The workout JSON exceeds the 1 MiB limit.'],
  ['El archivo supera el límite de 1 MiB.', 'The file exceeds the 1 MiB limit.'],
  ['El archivo debe usar codificación UTF-8.', 'The file must use UTF-8 encoding.'],
  ['El archivo debe contener JSON válido en formato UTF-8.', 'The file must contain valid UTF-8 encoded JSON.'],
  ['No se pudo leer el archivo. Vuelve a seleccionarlo.', 'Couldn’t read the file. Select it again.'],
  ['No se pudo importar el entrenamiento.', 'Couldn’t import the workout.'],
  ['Indica la URL completa del archivo.', 'Enter the full URL of the file.'],
  ['Usa un enlace HTTP o HTTPS sin usuario ni contraseña.', 'Use an HTTP or HTTPS link without a username or password.'],
  ['El servidor no ha devuelto ningún archivo.', 'The server didn’t return a file.'],
  ['Descarga cancelada.', 'Download canceled.'],
  [`No se pudo descargar el archivo. Comprueba la conexión y que el servidor permita la descarga desde ${BRAND_NAME}.`,
    `Couldn’t download the file. Check your connection and make sure the server allows downloads from ${BRAND_NAME}.`],

  // Pantalla encendida
  ['Este navegador no permite mantener la pantalla encendida.', 'This browser can’t keep the screen on.'],
  ['La pantalla podría apagarse durante el entrenamiento.', 'Your screen may turn off during the workout.'],
])

export function translateError(message: string, locale: 'es' | 'en'): string {
  if (locale === 'es') return message

  const syntax = /^(Duración inválida|Clave desconocida|Clave duplicada|Directiva desconocida) «(.*)»\.$/.exec(message)
  if (syntax) {
    const labels = new Map([
      ['Duración inválida', 'Invalid duration'], ['Clave desconocida', 'Unknown key'],
      ['Clave duplicada', 'Duplicate key'], ['Directiva desconocida', 'Unknown directive'],
    ])
    return labels.get(syntax[1]) + ' “' + syntax[2] + '”.'
  }

  const interval = /^Intervalo (\d+)\. (.+)$/.exec(message)
  const detail = interval?.[2] ?? message
  const status = /^El servidor devolvió el error HTTP (\d+)\.$/.exec(detail)
  const translated = status
    ? `The server returned HTTP error ${status[1]}.`
    : english.get(detail) ?? detail
  return interval ? `Interval ${interval[1]}. ${translated}` : translated
}
