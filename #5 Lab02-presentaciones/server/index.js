import app from './app.js'
import { database } from './database.js'

const port = Number(process.env.API_PORT ?? 3001)
const server = app.listen(port, '127.0.0.1', () => {
  console.log(`API REST disponible en http://127.0.0.1:${port}/api`)
})

function stop() {
  server.close(() => {
    database.close()
    process.exit(0)
  })
}

process.on('SIGINT', stop)
process.on('SIGTERM', stop)
