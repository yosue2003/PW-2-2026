import './loadEnv.js'
import app from './app.js'
import { database } from './database.js'

// En desarrollo escucha localmente; Docker usa API_HOST=0.0.0.0 para publicar el puerto.
const port = Number(process.env.API_PORT ?? 3001)
const host = process.env.API_HOST ?? '127.0.0.1'
const server = app.listen(port, host, () => {
  console.log(`API REST disponible en http://127.0.0.1:${port}/api`)
})

// Al cerrar el proceso, cerramos primero SQLite para guardar todos los cambios.
function stop() {
  server.close(() => {
    database.close()
    process.exit(0)
  })
}

process.on('SIGINT', stop)
process.on('SIGTERM', stop)
