PRAGMA foreign_keys = ON;

-- Un proyecto guarda los datos generales de una presentación.
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  author TEXT NOT NULL DEFAULT '',
  topic TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Cada diapositiva pertenece a un proyecto y conserva su orden.
-- ON DELETE CASCADE borra las diapositivas cuando se borra el proyecto.
CREATE TABLE IF NOT EXISTS slides (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('title', 'content')),
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  layout TEXT NOT NULL CHECK (layout IN ('text-only', 'image-only', 'text-and-image')),
  image_url TEXT,
  author TEXT,
  topic TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (project_id, position)
);

CREATE INDEX IF NOT EXISTS slides_project_position_idx ON slides(project_id, position);
