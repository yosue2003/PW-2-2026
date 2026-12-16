export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const slideTypes = new Set(['title', 'content'])
const slideLayouts = new Set(['text-only', 'image-only', 'text-and-image'])

// Comprueba que el campo sea texto antes de guardarlo en SQLite.
function requiredString(value, field, { allowEmpty = true } = {}) {
  if (typeof value !== 'string' || (!allowEmpty && !value.trim())) {
    throw new ApiError(400, `El campo "${field}" debe ser texto${allowEmpty ? '' : ' y no estar vacío'}.`)
  }
  return value.trim()
}

// Si no llega una fecha válida, usamos la fecha y hora actuales.
function timestamp(value) {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value))
    ? value
    : new Date().toISOString()
}

export function validateSlide(value, index = 0, idOverride) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(400, `La diapositiva ${index + 1} no es válida.`)
  }
  if (!slideTypes.has(value.type)) {
    throw new ApiError(400, `El tipo de la diapositiva ${index + 1} no es válido.`)
  }
  if (!slideLayouts.has(value.layout)) {
    throw new ApiError(400, `El diseño de la diapositiva ${index + 1} no es válido.`)
  }

  const slide = {
    id: requiredString(idOverride ?? value.id, `slides[${index}].id`, { allowEmpty: false }),
    type: value.type,
    title: requiredString(value.title, `slides[${index}].title`),
    body: requiredString(value.body, `slides[${index}].body`),
    layout: value.layout,
    createdAt: timestamp(value.createdAt),
    updatedAt: timestamp(value.updatedAt),
  }

  for (const field of ['imageUrl', 'author', 'topic']) {
    if (value[field] !== undefined && value[field] !== null) {
      slide[field] = requiredString(value[field], `slides[${index}].${field}`)
    }
  }
  return slide
}

export function validateProject(value, idOverride) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(400, 'El cuerpo de la solicitud debe ser un proyecto JSON.')
  }
  if (!Array.isArray(value.slides)) {
    throw new ApiError(400, 'El proyecto debe incluir una lista de diapositivas.')
  }

  return {
    id: requiredString(idOverride ?? value.id, 'id', { allowEmpty: false }),
    name: requiredString(value.name, 'name', { allowEmpty: false }),
    author: requiredString(value.author, 'author'),
    topic: requiredString(value.topic, 'topic'),
    createdAt: timestamp(value.createdAt),
    updatedAt: timestamp(value.updatedAt),
    slides: value.slides.map(validateSlide),
  }
}
