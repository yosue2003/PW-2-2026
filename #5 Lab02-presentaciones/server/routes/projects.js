import { Router } from 'express'
import { projectDatabase } from '../database.js'
import { ApiError, validateProject, validateSlide } from '../validation.js'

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

router.get('/:id/slides', handle((request, response) => {
  const project = projectDatabase.getById(request.params.id)
  if (!project) throw new ApiError(404, 'No se encontró el proyecto.')
  response.json(project.slides)
}))

router.get('/:id/slides/:slideId', handle((request, response) => {
  const project = projectDatabase.getById(request.params.id)
  if (!project) throw new ApiError(404, 'No se encontró el proyecto.')
  const slide = project.slides.find((item) => item.id === request.params.slideId)
  if (!slide) throw new ApiError(404, 'No se encontró la diapositiva.')
  response.json(slide)
}))

router.post('/:id/slides', handle((request, response) => {
  const project = projectDatabase.getById(request.params.id)
  if (!project) throw new ApiError(404, 'No se encontró el proyecto.')
  const slide = validateSlide(request.body)
  if (project.slides.some((item) => item.id === slide.id)) {
    throw new ApiError(409, 'Ya existe una diapositiva con ese identificador.')
  }
  const updated = projectDatabase.save({
    ...project,
    slides: [...project.slides, slide],
    updatedAt: new Date().toISOString(),
  })
  response.status(201).json(updated.slides.find((item) => item.id === slide.id))
}))

router.put('/:id/slides/:slideId', handle((request, response) => {
  const project = projectDatabase.getById(request.params.id)
  if (!project) throw new ApiError(404, 'No se encontró el proyecto.')
  if (!project.slides.some((item) => item.id === request.params.slideId)) {
    throw new ApiError(404, 'No se encontró la diapositiva que se quiere actualizar.')
  }
  const slide = validateSlide(request.body, 0, request.params.slideId)
  const updated = projectDatabase.save({
    ...project,
    slides: project.slides.map((item) => item.id === slide.id ? slide : item),
    updatedAt: new Date().toISOString(),
  })
  response.json(updated.slides.find((item) => item.id === slide.id))
}))

router.delete('/:id/slides/:slideId', handle((request, response) => {
  const project = projectDatabase.getById(request.params.id)
  if (!project) throw new ApiError(404, 'No se encontró el proyecto.')
  if (!project.slides.some((item) => item.id === request.params.slideId)) {
    throw new ApiError(404, 'No se encontró la diapositiva que se quiere eliminar.')
  }
  projectDatabase.save({
    ...project,
    slides: project.slides.filter((item) => item.id !== request.params.slideId),
    updatedAt: new Date().toISOString(),
  })
  response.status(204).end()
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
