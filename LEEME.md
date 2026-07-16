# Simulador de feed de Instagram — conectado en vivo a tu Content Database

Este proyecto tiene 2 partes:
- `api/content.js` → lee tu base de datos de Notion en el servidor (tu token nunca queda expuesto)
- `public/index.html` → el simulador visual de Instagram que tus clientes verán, embebido en Notion

Todo gratis, en el plan Hobby de Vercel.

## Paso 1 — Crear tu integración de Notion (2 min)

1. Ve a **https://www.notion.so/my-integrations**
2. Click en **"New integration"**
3. Ponle un nombre, ej: `IG Feed Widget`, selecciona tu workspace, guarda
4. Copia el **"Internal Integration Secret"** (empieza con `ntn_...` o `secret_...`) — lo vas a necesitar en el Paso 3

## Paso 2 — Compartir tu Content Database con la integración (1 min)

1. Abre tu página **💽 Content Database** en Notion
2. Arriba a la derecha, click en **"..."** → **"Connections"** (o el ícono de conectar)
3. Busca y selecciona la integración que creaste (`IG Feed Widget`)
4. Confirma el acceso

## Paso 3 — Desplegar el proyecto en Vercel (gratis, sin tarjeta) (5 min)

1. Crea una cuenta gratis en **https://vercel.com** (puedes entrar con GitHub, GitLab o email)
2. Sube esta carpeta a un repositorio de GitHub (o usa el botón "Add New Project" → "Deploy" y arrastra la carpeta si usas la CLI de Vercel)
   - Opción más simple: instala la CLI con `npm i -g vercel`, entra a esta carpeta en tu terminal, corre `vercel` y sigue las instrucciones
3. Cuando te pida variables de entorno (Environment Variables), agrega:
   - `NOTION_TOKEN` = el secret que copiaste en el Paso 1
   - `NOTION_DATABASE_ID` = `4e560d51-8e0b-8367-ac9d-87ba5e7a846b` (el ID de tu Content Database — ya está identificado)
4. Deploy. Vercel te da una URL tipo `https://tu-proyecto.vercel.app`

## Paso 4 — Embeber en Notion para tus clientes (1 min)

1. En la página de Notion donde quieras mostrar el feed (ej. el dashboard que le compartes al cliente), escribe `/embed`
2. Pega tu URL de Vercel (`https://tu-proyecto.vercel.app`)
3. Ajusta el tamaño del bloque — funciona mejor en una columna angosta, como en tu screenshot

Cada vez que actualices tu Content Database (agregues un post, subas una imagen, cambies el orden), el widget se actualiza solo la próxima vez que alguien lo abra — no necesitas volver a desplegar nada.

## Cómo se conecta con tus columnas actuales

| Columna en Notion | Uso en el widget |
|---|---|
| `Type = profile` (una sola fila) | Datos del perfil: Usuario, Nombre, Bio, Sitio web, Foto de perfil, Highlights 1-4 |
| `Type = post` | Cada publicación del grid |
| `Formato` | Photo / Reel / Carrusel — determina el ícono y el comportamiento en el modal |
| `Attachment` | Imágenes (una o varias, para carruseles) |
| `Portada Reel` / `Portada Reel URL` | Miniatura de portada para Reels |
| `Fijado` | Muestra el pin y ordena el post primero |
| `Ocultar` | Si está marcado, el post NO aparece en el widget (perfecto para borradores) |
| `Caption`, `Hashtags`, `Likes`, `Fecha de publicación`, `Canción` | Se muestran al abrir el post |

## Si algo no se ve bien

- **Imágenes que no cargan después de un rato**: Notion genera links temporales para archivos subidos (expiran ~1 hora). Como el widget consulta a Notion en vivo cada vez que se abre, esto no debería pasar — si persiste, avísame y lo revisamos.
- **Quieres cambiar el diseño** (colores, si mostrar "seguidores", etc.): todo está en `public/index.html`, es HTML/CSS/JS plano, sin build step. Tráeme el archivo cuando quieras y lo edito contigo.
