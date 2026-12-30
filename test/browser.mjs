import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

async function checkMobile(browser, url, viewport) {
  const context = await browser.newContext({
    viewport,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
    acceptDownloads: true,
  })
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(10_000)
    const errors = []
    page.on('pageerror', error => errors.push(error.stack ?? error.message))

    const button = name => page.getByRole('button', { name, exact: true })
    const tap = name => button(name).tap()
    const heading = name => page.getByRole('heading', { name, exact: true }).waitFor()
    const fill = (label, value) => page.getByLabel(label).fill(value)
    const progress = () => page.locator('.stage').evaluate(stage =>
      Number(stage.style.getPropertyValue('--workout-progress')),
    )
    const waitForProgress = minimum => page.waitForFunction(value => {
      const current = document.querySelector('[data-status="running"]')
      return current && Number(current.style.getPropertyValue('--workout-progress')) > value
    }, minimum)
    async function remove(name) {
      await tap('Eliminar ' + name)
      await tap('Eliminar')
      await button('¡VAMOS!').waitFor()
    }

    await page.goto(url)
    await button('Menú').waitFor()
    await page.waitForFunction(async () => {
      const registration = await navigator.serviceWorker.ready
      return registration.active?.state === 'activated' && navigator.serviceWorker.controller !== null
    }, undefined, { timeout: 30_000 })
    await tap('Menú')
    await tap('Nuevo entrenamiento')
    await fill('Nombre', 'Rutina inicial')
    await fill('Autor', 'Pablo')
    await fill('Rondas', '1')
    await tap('Cardio')
    await tap('Sin material')
    await fill('Enlace de música', 'https://example.org/lista')
    await fill('Ejercicio del intervalo 1', 'Salto')
    await fill('Segundos del intervalo 1', '20')
    await fill('Segundos del intervalo 2', '1')
    await tap('Guardar entrenamiento')
    await button('Rutina inicial').waitFor()
    const playlist = 'https://example.org/lista'
    await context.route(playlist, route => route.fulfill({ contentType: 'text/plain', body: 'Lista de prueba' }))
    const [tab] = await Promise.all([
      context.waitForEvent('page', { timeout: 10000 }),
      page.getByRole('link', { name: 'Abrir lista de música' }).tap(),
    ])
    await tab.waitForURL(playlist)
    await tab.close()
    await context.unroute(playlist)
    assert.ok(await button('Rutina inicial').isVisible())
    await tap('Editar Rutina inicial')
    assert.equal(await button('Sin material').getAttribute('aria-pressed'), 'true')
    await fill('Nombre', 'Rutina editada')
    await tap('Guardar cambios')
    await button('Rutina editada').waitFor()

    // El resto del recorrido transcurre sin red, incluida la descarga local.
    await context.setOffline(true)
    const navigation = await page.reload()
    assert.ok(navigation?.fromServiceWorker(), 'La recarga debe venir del service worker')
    assert.equal(await page.evaluate(() => navigator.onLine), false)
    await page.getByText('00:21', { exact: true }).waitFor()
    await tap('Rutina editada')
    const music = page.getByRole('link', { name: 'Abrir lista de música' })
    assert.equal(await music.getAttribute('href'), 'https://example.org/lista')
    await music.tap({ trial: true })
    await tap('Iniciar')
    await heading('Salto')
    const landscape = { width: viewport.height, height: viewport.width }
    await page.setViewportSize(landscape)
    await page.locator('.stage-topline').waitFor({ state: 'hidden' })
    assert.equal(await page.getByText(/^Después/).isVisible(), false)
    assert.ok(await page.getByRole('timer').evaluate(timer => {
      const style = getComputedStyle(timer)
      return parseFloat(style.fontSize) > innerHeight / 2 && style.webkitTextFillColor === 'rgb(0, 0, 0)' &&
        style.webkitTextStrokeColor === 'rgb(193, 250, 67)' && timer.scrollWidth <= timer.clientWidth
    }))
    await page.setViewportSize(viewport)
    await page.locator('.stage-topline').waitFor()
    await waitForProgress(0.02)
    await tap('Pausar')
    await button('Menú de sesión').waitFor()
    const frozen = await progress()
    const timer = page.getByRole('timer')
    const remaining = await timer.innerText()
    assert.ok(frozen > 0 && frozen < 1)
    const curtain = await page.locator('.curtain').boundingBox()
    assert.ok(Math.abs(curtain.y + curtain.height - viewport.height) < 1, 'La cortina debe subir desde abajo')
    assert.ok(Math.abs(curtain.height / viewport.height - frozen) < 0.001)

    await tap('Menú de sesión')
    const orientation = page.getByLabel('Orientación')
    await orientation.selectOption('landscape')
    await tap('Cerrar')
    await page.locator('.stage-topline').waitFor({ state: 'hidden' })
    assert.equal(await progress(), frozen)
    await tap('Menú de sesión')
    await orientation.selectOption('auto')
    await tap('Editar entrenamiento')
    await fill('Ejercicio del intervalo 1', 'Cambio descartado')
    await tap('Volver sin guardar')
    await button('Menú de sesión').waitFor()
    await heading('Salto')
    assert.equal(await progress(), frozen)
    assert.equal(await timer.innerText(), remaining)
    await tap('Menú de sesión')
    await page.getByRole('dialog').getByRole('button', { name: 'Reanudar' }).tap()
    await waitForProgress(frozen)
    await tap('Pausar')
    await tap('Menú de sesión')
    await tap('Editar entrenamiento')
    await fill('Nombre', 'Saltos 2s')
    await fill('Segundos del intervalo 1', '1')
    await tap('Guardar cambios')
    await tap('Reiniciar entrenamiento')
    await heading('Saltos 2s')
    await button('Iniciar').waitFor()
    assert.equal(await progress(), 0)
    await tap('Volver a Inicio')

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      tap('Exportar Saltos 2s'),
    ])
    assert.equal(download.suggestedFilename(), 'saltos-2s.json')
    const buffer = await readFile(await download.path())
    assert.deepEqual(JSON.parse(buffer.toString('utf8')), {
      name: 'Saltos 2s', author: 'Pablo', tags: ['cardio', 'no-equipment'], repeat: 1,
      musicUrl: 'https://example.org/lista',
      hiit: [
        { exercise: 'Salto', duration: 1, type: 'work' },
        { exercise: 'Descanso', duration: 1, type: 'rest' },
      ],
    })
    await remove('Saltos 2s')
    await tap('Menú')
    await tap('Importar')
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      tap('Elegir archivo'),
    ])
    await chooser.setFiles({ name: download.suggestedFilename(), mimeType: 'application/json', buffer })
    await page.getByText('00:02', { exact: true }).waitFor()
    await tap('Saltos 2s')
    // Comprobar la reproducción de las muestras WAV reales sin conexión.
    await page.evaluate(() => {
      window.cues = []
      const start = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function (...args) {
        window.cues.push(Math.round(this.buffer.duration * 1000))
        return start.apply(this, args)
      }
    })
    await tap('Iniciar')
    await heading('Salto')
    await heading('Descanso')
    await heading('¡Completado!')
    assert.deepEqual(await page.evaluate(() => window.cues), [100, 500, 500])
    assert.equal(await progress(), 1)
    await tap('Repetir')
    await button('Iniciar').waitFor()
    assert.equal(await progress(), 0)
    await tap('Volver a Inicio')
    await remove('Saltos 2s')
    await page.reload()
    await tap('¡VAMOS!')
    await button('Cardio sin saltos').waitFor()
    await button('Fuerza con mancuernas').waitFor()
    await button('Caminata por intervalos').waitFor()
    const titles = await page.getByRole('heading').allTextContents()
    await page.reload()
    await button('Cardio sin saltos').waitFor()
    assert.deepEqual(await page.getByRole('heading').allTextContents(), titles)
    assert.equal(await page.getByRole('listitem').count(), 3)
    await tap('Cardio')
    await tap('Exterior')
    assert.deepEqual(await page.getByRole('heading').allTextContents(), ['Caminata por intervalos'])
    await tap('Interior')
    await tap('Limpiar filtros')
    assert.equal(await page.getByRole('listitem').count(), 3)
    await tap('Menú')
    await tap('Sobre la app')
    const profile = page.getByRole('link', { name: /Pablo López Jiménez en LinkedIn/ })
    assert.equal(await profile.getAttribute('href'), 'https://www.linkedin.com/in/pablo-lopez-jimenez/')
    await profile.tap({ trial: true })
    await tap('Volver')
    await tap('Cerrar')
    assert.deepEqual(errors, [], 'Excepciones sin gestionar en el navegador')
    console.log(`✓ ${viewport.width} × ${viewport.height} · Biblioteca, recarga sin red, sesión e intercambio JSON`)
  } finally {
    await context.close()
  }
}

assert.ok(existsSync(new URL('../dist/sw.js', import.meta.url)), 'Ejecuta npm run build antes de esta prueba.')
const server = await preview({
  configFile: false,
  root: fileURLToPath(new URL('../', import.meta.url)),
  preview: { host: '127.0.0.1', port: 0, strictPort: true, open: false },
})
try {
  const url = `http://127.0.0.1:${server.httpServer.address().port}/`
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    await checkMobile(browser, url, { width: 390, height: 844 })
    await checkMobile(browser, url, { width: 320, height: 568 })
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
