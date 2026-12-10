import { Router } from 'express'
import { projectDatabase } from '../database.js'
import { ApiError, validateProject } from '../validation.js'

const router = Router()

function handle(handler) {
  return (request, response, next) => {
    try {
      handler(request, response, next)
    } catch (error) {
      next(error)
    }
  }
}

router.get('/', handle((_request, response) => {
  response.json(projectDatabase.getAll())
}))

router.get('/:id', handle((request, response) => {
  const project = projectDatabase.getById(request.params.id)
  if (!project) throw new ApiError(404, 'No se encontró el proyecto.')
  response.json(project)
}))

router.post('/', handle((request, response) => {
  const project = validateProject(request.body)
  if (projectDatabase.getById(project.id)) {
    throw new ApiError(409, 'Ya existe un proyecto con ese identificador.')
  }
  response.status(201).json(projectDatabase.save(project))
}))

router.put('/:id', handle((request, response) => {
  if (!projectDatabase.getById(request.params.id)) {
    throw new ApiError(404, 'No se encontró el proyecto que se quiere actualizar.')
  }
  const project = validateProject(request.body, request.params.id)
  response.json(projectDatabase.save(project))
}))

router.delete('/:id', handle((request, response) => {
  if (!projectDatabase.delete(request.params.id)) {
    throw new ApiError(404, 'No se encontró el proyecto que se quiere eliminar.')
  }
  response.status(204).end()
}))

export default router
