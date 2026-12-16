const { spawn } = require('node:child_process')

const apiPort = process.env.API_PORT ?? '3001'
const commonEnvironment = { ...process.env, API_PORT: apiPort }
const apiProcess = spawn(process.execPath, ['server/index.js'], {
  cwd: process.cwd(),
  env: commonEnvironment,
  stdio: 'inherit',
})
const children = [apiProcess]
let stopping = false
let webStarted = false

// Cuando se presiona Ctrl+C, cerramos la interfaz y el servidor juntos.
function stop(code = 0, signal = 'SIGTERM') {
  if (stopping) return
  stopping = true
  process.exitCode = code
  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) child.kill(signal)
  }
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => stop(0, signal))
}

apiProcess.on('error', (error) => {
  console.error('No se pudo iniciar el servidor Express:', error)
  stop(1)
})
apiProcess.on('exit', (code) => {
  if (!stopping) stop(code ?? 1)
})

// Espera que Express responda antes de abrir Vite, así la primera carga ya encuentra la API.
async function waitForApi() {
  for (let attempt = 0; attempt < 50 && !stopping; attempt += 1) {
    if (apiProcess.exitCode !== null) return false
    try {
      const response = await fetch(`http://127.0.0.1:${apiPort}/api/health`)
      if (response.ok) return true
    } catch {
      // The API is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  return false
}

waitForApi().then((ready) => {
  if (!ready) {
    console.error('El servidor Express no respondió dentro del tiempo esperado.')
    stop(1)
    return
  }

  webStarted = true
  const webProcess = spawn(process.execPath, ['scripts/vite-safe.cjs', '--host', '127.0.0.1'], {
    cwd: process.cwd(),
    env: { ...commonEnvironment, PROJECT_STORAGE_MODE: 'http' },
    stdio: 'inherit',
  })
  children.push(webProcess)
  webProcess.on('error', (error) => {
    console.error('No se pudo iniciar la interfaz web:', error)
    stop(1)
  })
  webProcess.on('exit', (code) => {
    if (!stopping) stop(code ?? 1)
  })
}).catch((error) => {
  console.error(error)
  stop(1)
})

process.on('beforeExit', () => {
  if (!webStarted && !stopping) stop(1)
})
