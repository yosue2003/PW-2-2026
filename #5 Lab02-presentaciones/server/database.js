import Database from 'better-sqlite3'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const serverDirectory = dirname(fileURLToPath(import.meta.url))
const databasePath = process.env.DATABASE_PATH ?? join(serverDirectory, 'data', 'presentations.sqlite')

mkdirSync(dirname(databasePath), { recursive: true })

export const database = new Database(databasePath)
database.pragma('foreign_keys = ON')
database.pragma('journal_mode = WAL')
database.exec(readFileSync(join(serverDirectory, 'schema.sql'), 'utf8'))

const projectRows = database.prepare(`
  SELECT id, name, author, topic, created_at AS createdAt, updated_at AS updatedAt
  FROM projects
  ORDER BY created_at, id
`)
const projectRow = database.prepare(`
  SELECT id, name, author, topic, created_at AS createdAt, updated_at AS updatedAt
  FROM projects WHERE id = ?
`)
const slideRows = database.prepare(`
  SELECT id, type, title, body, layout,
    image_url AS imageUrl, author, topic,
    created_at AS createdAt, updated_at AS updatedAt
  FROM slides WHERE project_id = ? ORDER BY position
`)
const insertProject = database.prepare(`
  INSERT INTO projects (id, name, author, topic, created_at, updated_at)
  VALUES (@id, @name, @author, @topic, @createdAt, @updatedAt)
`)
const updateProject = database.prepare(`
  UPDATE projects SET name = @name, author = @author, topic = @topic,
    created_at = @createdAt, updated_at = @updatedAt
  WHERE id = @id
`)
const deleteProjectSlides = database.prepare('DELETE FROM slides WHERE project_id = ?')
const insertSlide = database.prepare(`
  INSERT INTO slides (
    id, project_id, position, type, title, body, layout, image_url, author, topic,
    created_at, updated_at
  ) VALUES (
    @id, @projectId, @position, @type, @title, @body, @layout, @imageUrl, @author, @topic,
    @createdAt, @updatedAt
  )
`)
const deleteProject = database.prepare('DELETE FROM projects WHERE id = ?')

function mapSlide(row) {
  const slide = {
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    layout: row.layout,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
  if (row.imageUrl !== null) slide.imageUrl = row.imageUrl
  if (row.author !== null) slide.author = row.author
  if (row.topic !== null) slide.topic = row.topic
  return slide
}

function mapProject(row) {
  if (!row) return undefined
  return { ...row, slides: slideRows.all(row.id).map(mapSlide) }
}

export const projectDatabase = {
  getAll() {
    return projectRows.all().map(mapProject)
  },

  getById(id) {
    return mapProject(projectRow.get(id))
  },

  save(project) {
    const transaction = database.transaction((value) => {
      const fields = {
        id: value.id,
        name: value.name,
        author: value.author,
        topic: value.topic,
        createdAt: value.createdAt,
        updatedAt: value.updatedAt,
      }
      if (projectRow.get(value.id)) updateProject.run(fields)
      else insertProject.run(fields)

      deleteProjectSlides.run(value.id)
      value.slides.forEach((slide, position) => {
        insertSlide.run({
          id: slide.id,
          projectId: value.id,
          position,
          type: slide.type,
          title: slide.title,
          body: slide.body,
          layout: slide.layout,
          imageUrl: slide.imageUrl ?? null,
          author: slide.author ?? null,
          topic: slide.topic ?? null,
          createdAt: slide.createdAt,
          updatedAt: slide.updatedAt,
        })
      })
    })
    transaction(project)
    return this.getById(project.id)
  },

  delete(id) {
    return deleteProject.run(id).changes > 0
  },
}
