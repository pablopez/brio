# Formato de entrenamiento de Brio

Elige **Importar → Pegar texto**, pega el ejemplo y pulsa **Importar**. También puedes abrir un archivo UTF-8 con extensión `.brio`, `.txt` o `.json`. El contenido determina el formato. Una llave de apertura `{` después de los espacios iniciales indica JSON.

```brio
# Circuito · 03:30
name: Circuito
tags: casa, piernas

@warmup
30s Movilidad

@repeat 2 between 30s
40s/20s Sentadillas

@cooldown
30s Respiración
```

El ejemplo dura 210 segundos. Cada ronda conserva los 20 segundos de descanso. Solo hay una pausa adicional de 30 segundos, entre las dos rondas.

## Cabecera

Escribe una propiedad por línea antes del primer intervalo o directiva. No repitas claves. Las líneas vacías y las que empiezan por `#` después de espacios se ignoran. Dentro de un nombre o de un enlace, `#` se conserva.

| Clave | Valor |
| --- | --- |
| `name` | Obligatorio, entre 1 y 40 caracteres. |
| `author` | Si falta o queda vacío, Brio guarda `Anónimo`. |
| `tags` | Etiquetas opcionales separadas por comas. Brio descarta los duplicados y las entradas vacías. |
| `music` | URL HTTPS opcional, escrita directamente, sin sintaxis Markdown. Se guarda como `musicUrl` en JSON. Brio no abre el enlace ni reproduce audio externo. |

## Intervalos

Los nombres de ejercicio y descanso admiten de 1 a 40 caracteres después de recortar los espacios exteriores. Los tiempos se convierten en segundos enteros positivos. Se admiten `45s`, `2m`, `1m20s` y `1:20`. En el último formato, los segundos requieren dos cifras entre 00 y 59.

| Línea | Resultado |
| --- | --- |
| `40s/20s Saltos` | 40 segundos de trabajo y 20 de descanso. |
| `- 15s` | 15 segundos con la etiqueta «Descanso». |
| `- 1m Agua` | Un minuto de descanso con el nombre «Agua». |
| `+ 30s Plancha` | Trabajo, incluso en la vuelta a la calma. |
| `1:20 Caminata` | 80 segundos del tipo predeterminado del bloque. |

## Bloques

| Directiva | Efecto |
| --- | --- |
| `@warmup` | Empieza el calentamiento con trabajo por defecto. |
| `@block Piernas` | Inicia otro bloque de trabajo. El título es opcional. |
| `@cooldown` | Inicia la vuelta a la calma con descanso por defecto. |
| `@repeat 4` | Repite cuatro veces las líneas siguientes. |
| `@repeat 4 between 60s Fuerza` | Inserta tres descansos de 60 segundos entre las cuatro repeticiones. El título es opcional. |
| `@end` | Termina una repetición y permite añadir intervalos sueltos. |

Cada directiva y el final del archivo cierran el bloque previo. Las repeticiones se expanden en una secuencia y el campo global `repeat` queda en 1. Así el calentamiento y la vuelta a la calma se ejecutan una sola vez. Los títulos de bloque y los comentarios se conservan en el texto original. Prueba la [rutina completa de 45 minutos](hiit-45.brio), con 77 intervalos. Su enlace de música contiene el marcador `TU_ID`, que puedes sustituir o eliminar junto con la línea `music`.

## Compartir y conservar una copia

Desde el icono **Compartir** de la tarjeta puedes revisar el texto, copiarlo o descargar el archivo. Si el dispositivo admite compartir archivos, también aparece **Compartir archivo**. WhatsApp y Email reciben una primera línea de resumen que funciona como comentario. Puedes pegar el mensaje completo en Brio. Solo se abre la aplicación externa cuando eliges el enlace.

La app oculta el enlace de Email si su longitud codificada supera 1.800 caracteres y el de WhatsApp si supera 4.000. En esos casos se puede copiar o descargar el texto íntegro. Si el portapapeles no está disponible aparece el texto seleccionado para copiar a mano.

Al descargar una rutina importada sin cambios se recupera su texto original, incluidos los comentarios. Revísalos antes de compartir. Tras modificarla, Brio genera el texto a partir de los datos guardados. Las parejas de trabajo y descanso con etiqueta «Descanso» se compactan en una línea. Para preservar exactamente la estructura de rondas de un JSON, los saltos de línea en los campos o las etiquetas que incluyen comas, utiliza la opción **Exportar JSON**.

Los archivos y el modelo normalizado admiten hasta 1 MiB y hasta 10.000 intervalos después de expandir las repeticiones. Si una importación falla, el entrenamiento no se guarda. En la pestaña **Pegar texto** puedes pulsar un número de línea para seleccionar el texto que debes revisar.
