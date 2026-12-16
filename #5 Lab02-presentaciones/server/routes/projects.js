import { Router } from 'express'
import { projectDatabase } from '../database.js'
import { ApiError, validateProject, validateSlide } from '../validation.js'

const router = Router()

// PROJECTS
// GET /api/projects — devuelve todos los proyectos.
router.get('/', (_request, response) => {
  response.json(projectDatabase.getAll())
})

// GET /api/projects/:id — devuelve un proyecto y sus diapositivas.
router.get('/:id', (request, response) => {
  const project = projectDatabase.getById(request.params.id)
  if (!project) return response.status(404).json({ error: 'No se encontró el proyecto.' })
  response.json(project)
})

// POST /api/projects — crea un proyecto nuevo con los datos del JSON recibido.
router.post('/', (request, response) => {
  const project = validateProject(request.body)
  if (projectDatabase.getById(project.id)) {
    return response.status(409).json({ error: 'Ya existe un proyecto con ese identificador.' })
  }
  response.status(201).json(projectDatabase.save(project))
})

// PUT /api/projects/:id — reemplaza los datos de un proyecto existente.
router.put('/:id', (request, response) => {
  const currentProject = projectDatabase.getById(request.params.id)
  if (!currentProject) {
    return response.status(404).json({ error: 'No se encontró el proyecto que se quiere actualizar.' })
  }

  // El ID de la URL manda; así no se puede cambiar el ID enviando otro en el JSON.
  const project = validateProject(request.body, request.params.id)
  response.json(projectDatabase.save(project))
})

// DELETE /api/projects/:id — elimina el proyecto y sus diapositivas relacionadas.
router.delete('/:id', (request, response) => {
  if (!projectDatabase.delete(request.params.id)) {
    return response.status(404).json({ error: 'No se encontró el proyecto que se quiere eliminar.' })
  }
  response.status(204).end()
})

// SLIDES
// Las rutas anidadas indican a qué proyecto pertenece cada diapositiva.

// GET /api/projects/:id/slides — lista las diapositivas de un proyecto.
router.get('/:id/slides', (request, response) => {
  const project = projectDatabase.getById(request.params.id)
  if (!project) return response.status(404).json({ error: 'No se encontró el proyecto.' })
  response.json(project.slides)
})

// POST /api/projects/:id/slides — añade una diapositiva al final de la lista.
router.post('/:id/slides', (request, response) => {
  const project = projectDatabase.getById(request.params.id)
  if (!project) return response.status(404).json({ error: 'No se encontró el proyecto.' })

  const slide = validateSlide(request.body)
  if (project.slides.some((item) => item.id === slide.id)) {
    return response.status(409).json({ error: 'Ya existe una diapositiva con ese identificador.' })
  }

  const updatedProject = {
    ...project,
    slides: [...project.slides, slide],
    updatedAt: new Date().toISOString(),
  }
  const savedProject = projectDatabase.save(updatedProject)
  const savedSlide = savedProject.slides.find((item) => item.id === slide.id)
  response.status(201).json(savedSlide)
})

// GET /api/projects/:id/slides/:slideId — obtiene una diapositiva.
router.get('/:id/slides/:slideId', (request, response) => {
  const project = projectDatabase.getById(request.params.id)
  if (!project) return response.status(404).json({ error: 'No se encontró el proyecto.' })

  const slide = project.slides.find((item) => item.id === request.params.slideId)
  if (!slide) return response.status(404).json({ error: 'No se encontró la diapositiva.' })
  response.json(slide)
})

// PUT /api/projects/:id/slides/:slideId — reemplaza el contenido de una diapositiva.
router.put('/:id/slides/:slideId', (request, response) => {
  const project = projectDatabase.getById(request.params.id)
  if (!project) return response.status(404).json({ error: 'No se encontró el proyecto.' })

  const slideExists = project.slides.some((item) => item.id === request.params.slideId)
  if (!slideExists) {
    return response.status(404).json({ error: 'No se encontró la diapositiva que se quiere actualizar.' })
  }

  // El ID de la diapositiva también se toma de la URL.
  const slide = validateSlide(request.body, 0, request.params.slideId)
  const updatedProject = {
    ...project,
    slides: project.slides.map((item) => item.id === slide.id ? slide : item),
    updatedAt: new Date().toISOString(),
  }
  const savedProject = projectDatabase.save(updatedProject)
  response.json(savedProject.slides.find((item) => item.id === slide.id))
})

// DELETE /api/projects/:id/slides/:slideId — elimina una diapositiva.
router.delete('/:id/slides/:slideId', (request, response) => {
  const project = projectDatabase.getById(request.params.id)
  if (!project) return response.status(404).json({ error: 'No se encontró el proyecto.' })

  const slideExists = project.slides.some((item) => item.id === request.params.slideId)
  if (!slideExists) {
    return response.status(404).json({ error: 'No se encontró la diapositiva que se quiere eliminar.' })
  }

  projectDatabase.save({
    ...project,
    slides: project.slides.filter((item) => item.id !== request.params.slideId),
    updatedAt: new Date().toISOString(),
  })
  response.status(204).end()
})

export default router
