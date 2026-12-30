<div align="center">
  <img src="public/brio.svg" alt="Brío Logo" width="132" />
  <h1>Brío</h1>
  <p><strong>Temporizador de entrenamientos por intervalos (HIIT) offline-first, minimalista y multiidioma.</strong></p>
  <p>
    <a href="https://brio-ashen.vercel.app/"><strong>Probar Brío en el navegador ↗</strong></a>
  </p>
  <p>
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-7-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 7" />
    <img src="https://img.shields.io/badge/Architecture-FSD-111827?style=flat-square" alt="Feature-Sliced Design" />
    <img src="https://img.shields.io/badge/PWA-Offline--First-10B981?style=flat-square" alt="PWA Offline-First" />
    <img src="https://img.shields.io/badge/License-MIT-F59E0B?style=flat-square" alt="MIT License" />
  </p>
</div>

## ✨ Características principales

- ⏱️ **Reproductor de intervalos:** Ejecución precisa con fases visuales, avisos de audio (`countdown` y `finish`) y controles de sesión en pantalla completa.
- 📱 **PWA & Offline-First:** Instalable en móvil y escritorio. Todos tus entrenamientos se guardan localmente en el navegador sin necesidad de cuentas ni servidores.
- 🔆 **Pantalla siempre encendida:** Soporte nativo de Wake Lock API para evitar que el dispositivo se bloquee durante la sesión.
- 📝 **Editor y formato `.brio` / `.json`:** Crea, edita y gestiona tus propias rutinas o impórtalas/expórtalas fácilmente en formato JSON o mediante el DSL propio `.brio`.
- 🔗 **Compartir rutinas:** Comparte entrenamientos directamente mediante enlace de importación.
- 🏷️ **Etiquetas y música:** Organiza tus rutinas con etiquetas y añade enlaces a tus playlists o sesiones de música.
- 🌍 **Multiidioma (i18n):** Disponible en 8 idiomas: Español, Inglés, Catalán, Euskera, Gallego, Francés, Alemán y Portugués.
- 📐 **Orientación adaptativa:** Interfaz cuidada y legible tanto en vertical como en horizontal.

## 🛠️ Stack tecnológico

- **Core:** React + TypeScript + Vite
- **Arquitectura:** Feature-Sliced Design (FSD) validada con Steiger
- **Estilos:** CSS con tokens de diseño (`src/shared/styles/tokens.css`)
- **Testing:** Vitest (unitarios/integración) y script E2E en navegador (`test/browser.mjs`)
- **Calidad y despliegue:** ESLint, pnpm, Vercel

## 📂 Arquitectura del proyecto

El código sigue estrictamente Feature-Sliced Design:

```text
src/
├── app/       # Punto de entrada, estilos globales, PWA y orientación
├── pages/     # Vistas principales (home, workout-editor, workout-session)
├── widgets/   # Bloques de UI compuestos (workout-list, workout-stage, session-menu-overlay)
├── features/  # Acciones de usuario (workout-player, workout-crud, share-routine, always-on-display, workout-transfer)
├── entities/  # Dominio Workout (schema, repository, códecs .brio/.json, timeline, tags)
└── shared/    # Recursos reutilizables (i18n, audio, clock, storage, wake-lock, UI base)
```

## 🚀 Inicio rápido

```bash
# Instalar dependencias
pnpm install

# Arrancar servidor de desarrollo
pnpm dev

# Ejecutar tests
pnpm test

# Verificar arquitectura FSD (Steiger)
pnpm exec steiger src

# Compilar para producción
pnpm build
```

## 📄 Formato `.brio`

Brío incluye un formato de texto ligero y legible para definir rutinas y compartirlas fácilmente. Puedes consultar la especificación completa y los ejemplos en:

- [`docs/BRIO_FORMAT.md`](docs/BRIO_FORMAT.md) — Especificación del formato `.brio`
- [`docs/hiit-45.brio`](docs/hiit-45.brio) — Ejemplo en formato `.brio`
- [`docs/tabata-core-4m.json`](docs/tabata-core-4m.json) — Ejemplo en formato `.json`
- [`docs/TECHNICAL_SPEC.md`](docs/TECHNICAL_SPEC.md) — Especificación técnica

## 📝 Licencia

Distribuido bajo la licencia [MIT](LICENSE).
