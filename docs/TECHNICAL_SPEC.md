# Brio · Especificación técnica del asistente de entrenamiento HIIT

**Estado del RFC** — Especificación de referencia para la v1. Los avisos y el fondo se reinician en cada intervalo, tanto de trabajo como de descanso. Una cortina verde lima sube desde el borde inferior hasta cubrir la pantalla negra.

## 1. Visión general y alcance

Brio es una aplicación web progresiva (PWA) para crear, guardar y ejecutar entrenamientos por intervalos desde el móvil. La interfaz se divide en tres superficies. **Inicio** reúne los entrenamientos guardados, **Entrenando** reproduce una sesión a pantalla completa y **Menú y gestión** permite configurar la aplicación y editar rutinas.

- **v1 · Cliente y uso sin conexión.** Tras la primera carga y el almacenamiento de los recursos de la aplicación, se puede crear, editar, reproducir, importar desde un archivo y exportar sin conexión. Las rutinas y las preferencias se guardan en el navegador. No se requiere un servidor de aplicación.
- **v1 · Descarga por URL.** La importación desde una dirección remota requiere conexión y que el servidor permita la lectura desde el navegador. Una vez guardada, la rutina queda disponible sin conexión.
- **v2 · Servicios remotos.** Los puertos y adaptadores permitirán incorporar una API REST, un catálogo público y sincronización de cuentas sin cambiar las reglas de dominio ni las pantallas.

## 2. Modelo de dominio y contrato de datos

### 2.1. Formato público de intercambio

El mismo esquema de Zod valida en tiempo de ejecución los entrenamientos importados, descargados y exportados. `name` identifica el entrenamiento y `exercise` contiene el texto que aparece en cada intervalo.

`parseRoutine` selecciona el códec JSON si el primer carácter significativo es `{`. Para el resto se aplica la [gramática de Brio](BRIO_FORMAT.md). Ambos producen el mismo modelo validado. Los bloques de un archivo `.brio` se expanden antes de construir la línea temporal.

```json
{
  "name": "Tabata Core 4m",
  "tags": ["hiit", "core", "sin-material"],
  "author": "Pablo",
  "repeat": 4,
  "hiit": [
    {
      "exercise": "Plancha frontal",
      "duration": 40,
      "type": "work"
    },
    {
      "exercise": "Descanso",
      "duration": 20,
      "type": "rest"
    }
  ]
}
```

### 2.2. Validación y normalización

| Campo | Tipo | Regla |
| --- | --- | --- |
| `name` | `string` | Entre 1 y 40 caracteres después de aplicar `trim()`. |
| `tags` | `string[]` | Recortar cada etiqueta, descartar las vacías y eliminar duplicados. Se admite `[]`. |
| `author` | `string` | Nombre o alias. Si se omite o queda vacío, se normaliza a «Anónimo». |
| `musicUrl` | `string` | URL absoluta HTTP o HTTPS opcional. Corresponde a `music` en el formato de texto. La nota junto a Play abre la lista en otra pestaña sin iniciar el temporizador. |
| `repeat` | `number` | Entero positivo. Indica el número total de rondas. |
| `hiit` | `Interval[]` | Secuencia ordenada de al menos un intervalo. |
| `Interval.exercise` | `string` | Entre 1 y 40 caracteres después de recortar espacios. |
| `Interval.duration` | `number` | Duración en segundos enteros, con un mínimo de 1. |
| `Interval.type` | `'work' \| 'rest'` | Fase de trabajo o descanso. |

El editor y las fuentes de importación comparten estas reglas. Si falla la validación, se indica el campo afectado y se conserva la biblioteca sin cambios.

Para evitar que un archivo agote la memoria del dispositivo, la v1 admite hasta 1 MiB por JSON, 10.000 etiquetas y 10.000 intervalos después de expandir las rondas. La duración total en milisegundos debe ser un entero seguro de JavaScript.

### 2.3. Datos públicos y metadatos locales

`WorkoutPayload` contiene los campos del ejemplo y el enlace opcional de música. `StoredWorkout` amplía el contrato con los datos que necesita el repositorio.

```ts
type StoredWorkout = WorkoutPayload & {
  id: string
  createdAt: string
  updatedAt: string
  source: 'local' | 'imported' | 'remote'
  schemaVersion: 1
  sourceFormat?: 'json' | 'brio'
  rawSource?: string
}
```

Al exportar, se seleccionan explícitamente las propiedades públicas del entrenamiento y de cada intervalo. Al importar, el repositorio asigna los metadatos locales. Un archivo externo no puede imponer un identificador de la biblioteca.

### 2.4. Línea temporal

La función pura `buildWorkoutTimeline(workout)` expande las rondas en una secuencia plana. Cada segmento incluye `index`, `round`, `exercise`, `type`, `durationMs`, `startMs` y `endMs`. El inicio es inclusivo y el final exclusivo. Al alcanzar `totalDurationMs`, la sesión termina.

```text
totalDurationMs = repeat × suma de las duraciones de hiit en segundos × 1000
```

En el ejemplo, la secuencia contiene ocho segmentos y dura `04:00`. El primer descanso empieza en `00:40`, la segunda ronda en `01:00` y el último descanso termina en `04:00`. La duración incluye los descansos de todas las rondas.

Cada segmento tiene cuatro hitos propios. Para cada fracción `f` de `[0.25, 0.5, 0.75, 1]`, el instante del aviso en el reloj de sesión es `startMs + durationMs × f`. La biblioteca muestra la duración total de la rutina. El reproductor calcula el contador, los avisos y la cortina sobre el intervalo actual.

| Intervalo de la primera ronda | Inicio | 25 % | 50 % | 75 % | 100 % |
| --- | ---: | ---: | ---: | ---: | ---: |
| Plancha frontal (40 s) | 00:00 | 00:10 | 00:20 | 00:30 | 00:40 |
| Descanso (20 s) | 00:40 | 00:45 | 00:50 | 00:55 | 01:00 |

Los tiempos de la tabla son absolutos desde el comienzo de la sesión. Al llegar a `00:40`, se emite el cierre de la plancha, empieza el descanso con `00:20` en pantalla y la cortina vuelve a su posición inicial. Al llegar a `04:00`, el último cierre coincide con el fin del entrenamiento y se emite una sola señal.

## 3. Interfaces y flujos de usuario

### 3.1. Inicio · Biblioteca

La cabecera muestra la marca de Brio y un menú de tres líneas. Sus primeras opciones son **Nuevo entrenamiento** e **Importar**. Esta última permite seleccionar un archivo, pegar texto o introducir una URL. Con la biblioteca vacía, la portada muestra el corredor animado y un único botón **¡VAMOS!** en español o **GO!** en inglés.

Al pulsar el botón, Brio lee `/workouts/defaults.json` del mismo dominio, selecciona la lista del idioma activo y valida todas las rutinas antes de guardarlas. El archivo se mantiene en `public/workouts/defaults.json` y se incluye en la caché de la PWA. La carga solo se realiza si la biblioteca sigue vacía. Si falla el guardado, se retiran las rutinas de esa carga y se permite reintentar. Las copias guardadas se pueden editar y no se reemplazan al cambiar de idioma o actualizar la aplicación.

**Compartir archivo** usa Web Share con título y un adjunto de tipo `text/plain`. Si el dispositivo rechaza `.brio`, se prueba `.brio.txt`. Si no puede compartir, se descarga el archivo. Cancelar el menú no inicia ninguna otra operación. Email conserva el resumen comentado y el bloque de texto.

**Copiar enlace** codifica el texto UTF-8 en Base64URL sin relleno en el fragmento `#import=`. Al arrancar, Brio retira el fragmento del historial, valida el contenido y pide confirmación antes de guardar. La copia, el enlace y la descarga de `.brio` conservan la fuente original mientras los datos públicos sigan intactos. Una edición invalida esa copia y el serializador genera un texto actualizado. Los metadatos nunca se exportan al JSON.

El catálogo de etiquetas incluye `cardio`, `strength`, `equipment`, `no-equipment`, `15min`, `30min`, `45min`, `outdoor` e `indoor`. Los alias se agrupan en los filtros y se reconocen al editar. Las etiquetas personalizadas conservan su texto.

Al combinar filtros, la biblioteca muestra los entrenamientos que contienen todas las etiquetas seleccionadas. Volver a pulsar una etiqueta la desactiva y **Todos** elimina la selección. Si ningún entrenamiento cumple la combinación, se ofrece **Limpiar filtros**.

Con entrenamientos guardados, los filtros por etiqueta quedan justo debajo de la cabecera, seguidos de las tarjetas. Cada tarjeta muestra el nombre, el autor, las etiquetas, el número de rondas y la duración total en `mm:ss`. Si hay un enlace de música válido, aparece una nota pulsable junto a las etiquetas. Abre la lista en otra pestaña y mantiene la biblioteca en pantalla. Tocar el resto de la tarjeta abre el reproductor en `ready`. Los controles de edición, compartir, exportación y eliminación funcionan de forma independiente.

### 3.2. Entrenando · Reproductor a pantalla completa

La vista ocupa `100dvh`, sin desplazamiento. En la PWA instalada se usa el modo `standalone`. El reproductor tiene cuatro estados.

| Estado | Presentación | Interacción y efectos |
| --- | --- | --- |
| Preparado (`ready`) | Fondo negro puro, nombre de la rutina y botón de reproducción de gran tamaño en el centro, ambos en verde lima. | Pulsar **Iniciar** habilita el audio, activa el reloj y solicita mantener la pantalla encendida si el usuario ha activado esa opción. |
| En curso (`running`) | En vertical se muestran la fase, la ronda, el ejercicio, la cuenta atrás y el siguiente intervalo. En horizontal solo se muestran el ejercicio actual, el contador ampliado y la indicación de pausa. La cortina verde lima asciende desde abajo. | Tocar cualquier punto pausa la sesión de inmediato. Al terminar un intervalo, el siguiente comienza automáticamente. |
| En pausa (`paused`) | Contador y cortina congelados, icono de menú y botón para continuar. | Se libera el *wake lock*. Tocar **Reanudar** o el fondo de la pausa continúa la sesión. Abrir el menú mantiene la pausa. |
| Finalizado (`finished`) | Fondo verde lima completo, texto negro y acciones **Repetir** y **Volver a Inicio**. | Se detiene el reloj, se emite un único cierre final y se libera el *wake lock*. Repetir prepara la rutina desde el principio. |

El contador muestra los segundos restantes redondeados hacia arriba. El motor conserva la precisión en milisegundos. La transición al siguiente intervalo se produce en el instante previsto, sin añadir un segundo para mostrar `00:00`.

### 3.3. Menú y gestión

Durante el entrenamiento, el icono de menú aparece en pausa. Mientras el menú o un diálogo estén abiertos, sus eventos no deben alcanzar el control de reanudación del fondo. Cerrar el menú devuelve a la pausa. El menú de Inicio también ofrece acceso a las preferencias y a la información de la aplicación.

| Acción | Resultado |
| --- | --- |
| **Reanudar** | Cierra el menú y continúa desde el tiempo acumulado. |
| **Salir del entrenamiento** | Pide confirmación durante una sesión en curso. Confirmar vuelve a Inicio y cancelar conserva la pausa. |
| **Editar entrenamiento** | Abre el formulario con la rutina actual. Tras guardar, ofrece reiniciar con los cambios o volver a Inicio. |
| **Exportar entrenamiento (JSON)** | Descarga `<slug-name>.json` con el contenido de `WorkoutPayload`. En móviles puede añadirse la opción de compartir mediante Web Share API. |
| **Mantener la pantalla encendida (Always-On Display)** | Guarda la preferencia en el dispositivo y la aplica al entrar en `running`. |
| **Orientación** | Auto sigue la pantalla. Horizontal y Vertical giran la interfaz si la pantalla no coincide con la opción elegida. Se guarda en `brio:orientation` y se puede cambiar desde Inicio y en pausa. |
| **Idioma** | Permite elegir Español o English desde el menú de Inicio o el de pausa. |
| **Sobre la app** | Muestra la versión, el propósito, la autoría con enlace al [perfil de LinkedIn de Pablo López Jiménez](https://www.linkedin.com/in/pablo-lopez-jimenez/), la [licencia MIT](../LICENSE), el estado de instalación de la PWA y la disponibilidad sin conexión. |

#### Editor compartido

**Crear** y **Editar** utilizan el mismo formulario. El usuario introduce el nombre, el autor y las rondas, y configura la secuencia de intervalos con ejercicio, duración en segundos y tipo. Las etiquetas se eligen con los nueve botones de icono. Las etiquetas personalizadas anteriores o importadas se conservan y se pueden quitar individualmente. El formulario calcula la duración total a partir de los valores válidos y aplica las reglas de la [sección 2.2](#22-validación-y-normalización) antes de guardar.

Al crear se añade una rutina y al editar se actualiza la existente. Si se cancela una edición iniciada desde el reproductor, se recupera la sesión pausada sin cambios. Al reiniciar tras guardar, el motor reconstruye la línea temporal, pone el reloj a cero y limpia los hitos ya emitidos.

## 4. Arquitectura de software

### 4.1. Tecnologías

| Responsabilidad | Elección |
| --- | --- |
| Interfaz | React 19 y TypeScript con `strict` activado. |
| Compilación y PWA | Vite y `vite-plugin-pwa` con precaché de Workbox. |
| Estilos | Tailwind CSS v4 con configuración en CSS, `@theme` y variables semánticas en `shared/styles`, siguiendo la organización modular de Meeteo. |
| Validación de datos | Zod. |
| Pruebas | Vitest y React Testing Library. |
| Calidad y límites de arquitectura | ESLint y Steiger para comprobar las reglas de Feature-Sliced Design (FSD). |

### 4.2. Capas de Feature-Sliced Design

Las dependencias entre capas siguen el sentido `app → pages → widgets → features → entities → shared`. Cada módulo consume las interfaces públicas de las capas inferiores. No se permiten importaciones cruzadas entre módulos independientes de una misma capa.

```text
src/
├── app/
│   ├── providers/             # Inyección del repositorio, preferencias y rutas
│   ├── pwa/                   # Registro del service worker, instalación y actualizaciones
│   └── styles/                # Entrada de Tailwind y estilos de la aplicación
├── pages/
│   ├── home/                  # Inicio y biblioteca
│   ├── workout-session/       # Sesión a pantalla completa
│   └── workout-editor/        # Creación y edición
├── widgets/
│   ├── workout-list/          # Listado, filtros y estado vacío
│   ├── workout-stage/         # Reproducción, contador y cortina
│   └── session-menu-overlay/  # Menú de pausa y diálogo Sobre la app
├── features/
│   ├── workout-player/        # Estados de sesión, reloj y avisos sonoros
│   ├── workout-crud/          # Crear, editar y eliminar
│   ├── workout-transfer/      # Exportar, importar archivos y descargar por URL
│   └── always-on-display/     # Preferencia de pantalla encendida
├── entities/
│   └── workout/
│       ├── model/             # Esquema Zod, tipos, línea temporal y puerto del repositorio
│       ├── api/               # Adaptador local y futura integración remota
│       └── ui/                # Tarjeta, etiquetas y duración
└── shared/
    ├── lib/
    │   ├── clock/             # Reloj monotónico
    │   ├── audio/             # Muestras WAV y pitidos con Web Audio API
    │   ├── wake-lock/         # Solicitud, liberación y recuperación del bloqueo
    │   └── storage/           # Acceso tipado a IndexedDB o localStorage
    ├── ui/                    # Diálogos, botones de icono, paneles e iconos accesibles
    ├── styles/                # tokens.css, tipografía y sombras de alto contraste
    └── config/                # Versión, constantes y límites
```

### 4.3. Puertos, adaptadores y fuentes de datos

El puerto `WorkoutRepository`, definido en `entities/workout/model`, ofrece `list`, `getById`, `save` y `remove`. En v1, `app/providers` inyecta `LocalWorkoutRepository`. En v2 se podrá sustituir por `HttpWorkoutRepository` o por `CachedRemoteWorkoutRepository` para sincronizar una copia local. Los componentes consumen el puerto sin depender del mecanismo de almacenamiento.

La estrategia `WorkoutSource` de `workout-transfer` devuelve un `WorkoutPayload` validado. `FileJsonSource` lee archivos locales, `UrlJsonSource` obtiene un JSON remoto y `CatalogApiSource` queda reservado para el catálogo de v2. Si la lectura, descarga o validación falla, se informa del problema sin guardar datos parciales.

### 4.4. Máquina de estados del reproductor

`workout-player` gestiona las transiciones con `useReducer`. El reloj solo avanza en `running`.

```text
ready    ── iniciar ────────────────────→ running
running  ── pausar ─────────────────────→ paused
paused   ── reanudar ───────────────────→ running
running  ── terminar el último intervalo → finished
finished ── repetir ────────────────────→ ready
```

El cambio de intervalo o de ronda mantiene el estado `running`. Una segunda pulsación de inicio no puede crear otro reloj. Salir cancela las actualizaciones pendientes y desmonta la sesión.

## 5. Requisitos técnicos para móvil y PWA

### 5.1. Reloj monotónico y avisos

El reloj utiliza `performance.now()`. El estado mantiene `accumulatedMs`, el tiempo activo acumulado hasta la última pausa, y `segmentStartTimestamp`, el instante del último inicio o reanudación. Este último valor marca un tramo de ejecución continua del reloj y se conserva al cambiar de ejercicio.

```text
elapsedMs   = min(totalDurationMs, accumulatedMs + now - segmentStartTimestamp)
intervalMs  = elapsedMs - current.startMs
progress    = clamp(intervalMs / current.durationMs, 0, 1)
remainingMs = current.endMs - elapsedMs
```

Un bucle con `requestAnimationFrame` obtiene el tiempo transcurrido y actualiza la cortina. También se admite un ciclo de 50 ms para el reloj. Queda descartado decrementar el contador con `setInterval(..., 1000)`, porque un retraso en los callbacks se acumularía en la cuenta atrás.

En cada actualización, el motor sigue este orden.

1. Calcula el tiempo absoluto y detecta los hitos que cumplen `previousElapsedMs < milestoneMs <= elapsedMs`. El cálculo incluye los cierres de intervalos que se hayan atravesado entre dos actualizaciones.
2. Compara el intervalo y los segundos restantes con la lectura anterior. Si el navegador se retrasa, emite como máximo una señal por actualización y omite los avisos caducados.
3. Si se alcanzó `totalDurationMs`, pasa a `finished` y deja el fondo verde lima. En otro caso, localiza el segmento que contiene `elapsedMs` y calcula su contador y su progreso local.

Al tocar la pantalla, el motor procesa los hitos hasta el instante del gesto, aunque este caiga entre dos fotogramas. Si ya terminó la rutina, prevalece `finished`. En cualquier otro caso, guarda el tiempo en `accumulatedMs`, congela la imagen y detiene el bucle. Al reanudar, actualiza `segmentStartTimestamp` y conserva los hitos emitidos. El tiempo en pausa queda excluido del cómputo.

### 5.2. Avisos de audio sin conexión

El botón de reproducción crea o reanuda el `AudioContext` durante el gesto del usuario. Vite incluye en el paquete las muestras `countdown.wav` y `finish.wav` extraídas del archivo original de musik-fan. Los dos canales eran idénticos y se conserva uno a 44,1 kHz. Los avisos de cuartos y el sonido de reserva si falla la decodificación utilizan un oscilador.

- Se mantienen los cuartos del 25 %, 50 % y 75 % que precedan a los últimos cinco segundos.
- Al marcar 5, 4, 3, 2 y 1 suena la muestra corta. Al terminar suena la larga una sola vez. Esto también se aplica a los descansos.
- Los intervalos de cinco segundos o menos usan los segundos disponibles. Si el primer pitido coincide con el cierre anterior prevalece la señal larga.

Al pausar o salir se cancelan los sonidos pendientes. Al reanudar se evita repetir los avisos ya registrados.

### 5.3. Pantalla encendida mediante Screen Wake Lock API

`shared/lib/wake-lock` comprueba si existe `'wakeLock' in navigator`. Si la función no está disponible o se rechaza la solicitud, la sesión continúa y la aplicación informa de que la pantalla podría apagarse.

- Al entrar en `running` con la preferencia activa, solicitar `navigator.wakeLock.request('screen')`.
- En `paused`, en `finished` y al desmontar el reproductor, liberar el recurso mediante `sentinel.release()`. Si la solicitud se resuelve cuando ya se ha salido de `running`, liberar también el recurso recibido.
- Escuchar `visibilitychange`. Al recuperar la visibilidad, volver a solicitar el recurso si la sesión sigue en curso, la preferencia continúa activa y no hay un bloqueo vigente.

### 5.4. Instalación y funcionamiento sin conexión

El archivo `manifest.webmanifest` declara `display: "standalone"`, `orientation: "any"`, `theme_color: "#000000"` y `background_color: "#000000"`. Incluye iconos de 192 × 192 y 512 × 512 píxeles y una versión adaptable (`maskable`).

El service worker utiliza Workbox para almacenar de antemano los recursos estáticos necesarios para arrancar y ejecutar sesiones sin conexión. La caché de recursos y el almacenamiento de entrenamientos y preferencias tienen ciclos de vida separados. Una actualización de la aplicación debe conservar las rutinas guardadas.

La pantalla de sesión utiliza `select-none`, `touch-action: manipulation` y `overscroll-behavior: none` para reducir gestos accidentales. Los controles y el texto respetan los márgenes de `env(safe-area-inset-*)`. La cortina cubre la pantalla completa, incluidos esos márgenes.

## 6. Sistema de diseño

### 6.1. Paleta, tipografía y contraste

`src/shared/styles/tokens.css` define las variables de Tailwind CSS v4 mediante `@theme`. El contador utiliza números de ancho fijo (`tabular-nums`) y una escala fluida con `clamp()` para aprovechar el ancho disponible sin desbordar la pantalla.

La paleta de Brio combina verde lima (`#c1fa43`) y negro (`#000000`). Las cifras y las letras de la sesión mantienen el relleno negro y el contorno verde lima durante todo el recorrido de la cortina. La vista se adapta al tamaño efectivo del reproductor sin reiniciar el reloj.

Debe comprobarse la legibilidad sobre negro, sobre verde lima y con el borde de la cortina atravesando el contenido. El objetivo mínimo es contraste AA y se aspira a AAA.

### 6.2. Cortina ascendente de color verde lima

Sobre una base negra (`#000000`), una capa opaca de color verde lima (`#c1fa43`) ocupa todo el ancho y crece desde el borde inferior. El avance es lineal. La zona que queda por encima del borde de la cortina sigue siendo negra. El texto y los controles permanecen en una capa superior.

| Progreso del intervalo | Altura cubierta de verde lima |
| ---: | --- |
| 0 % | Ninguna. Toda la pantalla está negra. |
| 25 % | El cuarto inferior. |
| 50 % | La mitad inferior. |
| 75 % | Los tres cuartos inferiores. |
| 100 % | La pantalla completa. |

El motor escribe el progreso local, de 0 a 1, en `--workout-progress` sobre el escenario. La cortina puede usar `transform-origin: bottom` y `transform: scaleY(var(--workout-progress))`. El objetivo es actualizar la composición a 60 fps sin volver a renderizar todo el árbol de React en cada fotograma.

Al pausar, la cortina se queda a la altura alcanzada. Al cambiar de intervalo, vuelve directamente a cero sin animación descendente ni demora entre ejercicios. Al terminar el último intervalo, se mantiene al 100 %.

### 6.3. Identidad visual y animación

El símbolo de Brio es una figura negra esquemática que corre dentro de un círculo verde lima, con haces de velocidad que acompañan la zancada. Este símbolo identifica la aplicación en el icono de la PWA, el favicon y la marca de la cabecera. La pantalla de arranque y la portada de la biblioteca vacía muestran una versión animada del mismo corredor y sus haces de velocidad.

Con `prefers-reduced-motion: reduce`, se omiten las animaciones decorativas y el corredor se muestra en una pose estática. Esta preferencia conserva el progreso del intervalo, la cuenta atrás y los avisos sonoros.

### 6.4. Iconos de fase e idiomas

Cada intervalo del editor tiene dos botones. El corredor estático representa trabajo y el personaje dormido representa descanso. El botón seleccionado usa fondo lima y expone `aria-pressed`. El reproductor muestra el icono de la fase actual junto al número de ronda, también durante la pausa.

Brio arranca en español y ofrece inglés. La elección se guarda localmente y se aplica de inmediato a la interfaz, las etiquetas accesibles, las validaciones y los mensajes de error. Los datos escritos o importados se conservan en su idioma original. Los valores del contrato JSON siguen siendo `work` y `rest`.

## 7. Decisiones de producto y criterios de aceptación

**Cada intervalo de trabajo o descanso tiene sus propios avisos y su propio progreso.** Una **cortina verde lima sube de abajo arriba** sobre fondo negro.

Los siguientes casos sirven de referencia para las pruebas de dominio con Vitest, las pruebas de interacción con React Testing Library y la verificación en móvil.

| Caso | Resultado esperado |
| --- | --- |
| Cambiar el idioma durante una pausa | Se conserva el tiempo restante, la posición de la cortina y el nombre del ejercicio. Al volver a abrir Brio se recupera el idioma elegido. |
| Cambiar de trabajo a descanso en el editor | El personaje dormido queda seleccionado. Al ejecutar el intervalo se muestra el mismo pictograma. |
| Abrir Brio con la biblioteca vacía | El icono y la marca muestran el corredor dentro del círculo verde lima. El arranque y la portada animan la figura y los haces de velocidad. |
| Activar la reducción de movimiento del dispositivo | La identidad visual se muestra sin animaciones decorativas y se conservan los tiempos y avisos del entrenamiento. |
| Importar y volver a exportar el ejemplo | Se conservan los cinco campos públicos y el orden de los intervalos. Ningún metadato local aparece en el archivo. |
| Importar una rutina con nombre de entrenamiento o de intervalo de 41 caracteres, `hiit` vacío o duración cero | Cada error impide guardar e identifica el campo afectado. La biblioteca permanece intacta. |
| Importar la rutina de referencia de 45 minutos | Se obtienen 77 intervalos y 2.700 segundos, con tres descansos adicionales entre repeticiones. |
| Ejecutar las cuatro rondas del ejemplo | Hay ocho intervalos, 20 avisos de cuartos, 40 pitidos de cuenta atrás y ocho señales de cierre. La última coincide con el final en `04:00`. |
| Pausar la primera plancha a los 20 s y esperar 10 s | El contador permanece en `00:20` y la mitad inferior sigue verde lima. Tras reanudar, el siguiente aviso llega al cabo de 10 s de actividad, sin repetir el del 50 %. |
| Pasar de 39,9 s a 40,1 s entre dos actualizaciones | Se emite una sola señal de cierre. El descanso muestra `00:20` y la cortina refleja los 0,1 s transcurridos del nuevo intervalo. |
| Iniciar un entrenamiento de 1 s | Se oye el pitido corto de inicio y la señal larga al finalizar. |
| Terminar y repetir | El fondo queda verde lima con texto negro al finalizar. Repetir vuelve a `ready` con fondo negro y permite que todos los hitos vuelvan a sonar. |
| Abrir el menú durante una pausa | El reloj se mantiene detenido. Cerrar el menú no reanuda la sesión ni solicita mantener la pantalla encendida. |
| Recuperar la visibilidad con la preferencia activa | Solo se vuelve a solicitar el bloqueo si la sesión sigue en `running` y se ha perdido el anterior. |
| Abrir la PWA sin conexión tras completar la precaché | Se puede consultar la biblioteca, crear, editar, ejecutar una rutina con sonido e importar o exportar archivos locales. |
