# Lab02: editor de presentaciones con API REST

Aplicación local para crear, editar y presentar diapositivas. La interfaz está hecha con React y TypeScript; el servidor HTTP usa Express y guarda proyectos y diapositivas en SQLite.

## Ejecutar en esta computadora

Requiere Node.js 22 o posterior. Desde esta carpeta:

```bash
npm ci
cp .env.example .env
# Edita .env y cambia el correo y la contraseña de ejemplo.
npm run dev
```

El comando inicia la API Express en `http://127.0.0.1:3001` y la interfaz Vite en `http://127.0.0.1:5173`. Abre la dirección de Vite en el navegador. La interfaz usa la API REST; Vite reenvía las llamadas `/api` al servidor Express.

La base se crea automáticamente en `server/data/presentations.sqlite`. El esquema está en `server/schema.sql`. El archivo de base de datos es local y no se incluye en Git.

## Deploy local en Linux con Docker

Requiere Docker Engine y el complemento Docker Compose. Desde esta carpeta, crea `.env` con las credenciales de acceso de la aplicación y ejecuta:

    docker compose up --build -d

Abre `http://localhost:3001`. Para ver los registros del servidor:

    docker compose logs -f

Para detener el servicio:

    docker compose down

Docker compila la interfaz de Vite y Express la sirve en producción. La base SQLite persiste en el volumen `presentaciones-data`, por lo que conserva los proyectos al recrear el contenedor.

## Inicio de sesión y tokens

La API comprueba las credenciales configuradas en `.env` (`API_USER_EMAIL` y `API_USER_PASSWORD`). La interfaz pide ese correo y contraseña al iniciar sesión. Si son válidos, el servidor entrega un token Bearer aleatorio que la interfaz envía en cada llamada a la API. El token dura una hora por defecto; `API_TOKEN_TTL_SECONDS` permite cambiar ese tiempo. Los tokens activos se guardan en memoria y se invalidan al reiniciar el servidor.

`GET /api/health` y `POST /api/auth/token` son públicos. Todas las demás rutas bajo `/api` requieren `Authorization: Bearer <token>`; si falta el token, es inválido o venció, la API responde `401 No autorizado`. `DELETE /api/auth/token` invalida el token de la sesión actual. La primera versión usa una sola cuenta configurada en variables de entorno.

## Qué permite hacer

- Crear, listar y eliminar proyectos.
- Crear una portada y diapositivas de desarrollo con diseños de texto, imagen o texto e imagen.
- Editar títulos, contenido, metadatos y URLs de imágenes.
- Presentar a pantalla completa con las flechas izquierda/derecha y salir con `Esc`.
- Copiar o trasladar una diapositiva a otro proyecto.
- Descargar una versión HTML e imprimirla o guardarla como PDF desde el navegador.
- Guardar los proyectos y sus diapositivas en la base SQLite del servidor.

## API REST

La API acepta y devuelve JSON. Se puede explorar con Postman importando `postman/Programacion-Web.postman_collection.json`: completa las variables `email` y `password`, ejecuta «Obtener token» y copia el `accessToken` de la respuesta a `accessToken`. La colección envía ese token en las rutas protegidas.

| Método | Ruta | Acción |
| --- | --- | --- |
| `GET` | `/api/health` | Comprobar que el servidor está activo |
| `POST` | `/api/auth/token` | Validar correo y contraseña y obtener un token |
| `DELETE` | `/api/auth/token` | Cerrar sesión e invalidar el token actual |
| `GET` | `/api/projects` | Listar proyectos con sus diapositivas |
| `GET` | `/api/projects/:id` | Obtener un proyecto |
| `POST` | `/api/projects` | Crear un proyecto |
| `PUT` | `/api/projects/:id` | Reemplazar los datos y diapositivas de un proyecto |
| `DELETE` | `/api/projects/:id` | Eliminar un proyecto y sus diapositivas |
| `GET` | `/api/projects/:id/slides` | Listar diapositivas del proyecto |
| `GET` | `/api/projects/:id/slides/:slideId` | Obtener una diapositiva |
| `POST` | `/api/projects/:id/slides` | Añadir una diapositiva |
| `PUT` | `/api/projects/:id/slides/:slideId` | Actualizar una diapositiva |
| `DELETE` | `/api/projects/:id/slides/:slideId` | Eliminar una diapositiva |

Los proyectos contienen sus diapositivas como arreglo. En SQLite se almacenan en tablas relacionadas: `projects` y `slides`. Al eliminar un proyecto, SQLite elimina sus diapositivas relacionadas.

## Arquitectura

- `src/models/`: modelos `Project` y `Slide`, y contrato del repositorio.
- `src/infrastructure/`: persistencia SQLite vía API REST y adaptador IndexedDB usado por las pruebas existentes.
- `src/controllers/`: reglas de negocio de proyectos y diapositivas.
- `src/views/`: editor, layouts y modo de presentación.
- `server/`: servidor Express, autenticación Bearer, validación JSON, acceso a SQLite y esquema.
- `Dockerfile` y `docker-compose.yml`: construcción y ejecución local del deploy.
- `postman/`: colección para probar los recursos REST.

## Material del curso relacionado

- [Tutorial Express de MDN](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Server-side/Express_Nodejs/Tutorial_local_library_website)
- [Rutas de Express](https://expressjs.com/en/guide/routing/)
- [Presentación REST del curso](https://plataforma.umss.edu.bo/mod/url/view.php?id=16564)
- [API RESTful del curso](https://plataforma.umss.edu.bo/mod/url/view.php?id=16565)
- [ReqRes para explorar APIs](https://plataforma.umss.edu.bo/mod/url/view.php?id=16566)
- [Introducción a Postman](https://plataforma.umss.edu.bo/mod/url/view.php?id=16568)

