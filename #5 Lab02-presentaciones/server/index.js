import app from './app.js'
import { database } from './database.js'

// El servidor escucha solo en esta computadora. API_PORT permite cambiar el puerto si hace falta.
const port = Number(process.env.API_PORT ?? 3001)
const server = app.listen(port, '127.0.0.1', () => {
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
