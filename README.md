# Brio

Temporizador HIIT para móvil. Permite crear, editar y guardar rutinas en el navegador, entrenar sin conexión e intercambiar archivos JSON, `.brio` y `.txt`. La interfaz se inicia en español. En **Menú → Idioma** puedes elegir inglés.

## Añadir un idioma

1. Copia [es.json](src/shared/i18n/locales/es.json) en la misma carpeta con el código del idioma, por ejemplo `fr.json` o `pt-BR.json`.
2. Escribe el nombre del idioma en `languageName`, por ejemplo `Français`. Traduce los valores y conserva las claves y los marcadores entre llaves como `{name}`, `{brand}` o `{position}`. Puedes cambiar su orden.
3. Vuelve a compilar y publica la nueva versión. El idioma aparece automáticamente en **Menú → Idioma** y funciona sin conexión.

Los textos ausentes o vacíos usan el español. Para traducir también las rutinas iniciales, añade el mismo código en [defaults.json](public/workouts/defaults.json). Si falta, se cargan las rutinas en español. Los entrenamientos guardados conservan su contenido.

## Probar la aplicación

Usa Node.js 22.18 o posterior y npm. Desde la raíz del proyecto ejecuta lo siguiente.

```sh
npm ci
npm run dev
```

Abre la dirección que muestra Vite. Crea un entrenamiento o importa [Tabata Core 4m](docs/tabata-core-4m.json). El corredor indica trabajo y el personaje dormido indica descanso. La cortina verde y los avisos se reinician en cada intervalo. Toca la pantalla para pausar y abre el menú para editar, exportar o salir.

En **Menú → Orientación** puedes elegir Auto, Horizontal o Vertical. Auto sigue la orientación de la pantalla. En horizontal, durante la sesión solo se ven el ejercicio actual, el contador ampliado y la indicación para pausar. Toca de nuevo para reanudar.

Los últimos cinco segundos de cada ejercicio y descanso tienen un pitido por segundo y una señal larga al terminar. Las dos muestras proceden del WAV aportado `696048__musik-fan__up-to-the-top-of-the-hour-beep.wav` de musik-fan y están incluidas en la aplicación para funcionar sin conexión.

Los entrenamientos y las preferencias se guardan por navegador y origen. Exporta una copia antes de borrar los datos del sitio o cambiar de dispositivo. El JSON contiene exclusivamente la rutina. La descarga por URL necesita conexión y un servidor que permita la lectura desde el navegador.

## Primer entrenamiento

Con la biblioteca vacía, pulsa **¡VAMOS!** o **GO!** para guardar tres entrenamientos en el idioma elegido. Incluyen cardio sin saltos de 15 minutos, fuerza con mancuernas de 30 minutos y una caminata por intervalos de 45 minutos. Puedes editarlos o eliminarlos como cualquier otra rutina.

El [catálogo de entrenamientos](public/workouts/defaults.json) se publica en `/workouts/defaults.json` en el mismo dominio que Brio. Contiene una lista de entrenamientos por idioma (`es` y `en`). La PWA lo guarda en caché para usarlo sin conexión.

## Importar y compartir

Abre el menú de tres líneas para elegir **Nuevo entrenamiento** o **Importar**. Puedes abrir un archivo, pegar una rutina o descargarla desde una URL. Prueba el [ejemplo de 45 minutos](docs/hiit-45.brio) y consulta la [guía del formato .brio](docs/BRIO_FORMAT.md). Desde cada tarjeta puedes compartir por WhatsApp o email, copiar el texto y descargar archivos. Si la rutina tiene música, pulsa la nota junto a las etiquetas para abrir la lista. Tanto el nombre de la rutina como el de cada intervalo admiten hasta 40 caracteres. Si omites el autor, Brio usa «Anónimo».

## PWA y pruebas

```sh
npm run build
npm run preview
```

La compilación de producción en `dist/` incluye el service worker. La instalación y el modo sin conexión requieren HTTPS o un servidor en localhost. Abre la aplicación una vez con conexión y consulta **Menú → Sobre la app** para comprobar el estado de la caché. Los cambios de versión se aplican desde el menú de Inicio, fuera de la sesión.

| Comando | Comprobación |
| --- | --- |
| `npm test` | Dominio, temporizador, audio, pantalla encendida, almacenamiento, intercambio JSON e interfaz en ambos idiomas. |
| `npm run lint` | ESLint y fronteras de dependencias con Steiger. |
| `npm run build` | TypeScript en modo estricto y compilación de producción con Vite y Workbox. |
| `npm run test:browser` | Prueba de la compilación en Chrome local con Playwright, dos tamaños de móvil y recarga sin red. Requiere Chrome y una compilación previa. |

Consulta la [especificación técnica](docs/TECHNICAL_SPEC.md) para ver el contrato JSON, la arquitectura y los criterios de aceptación.
