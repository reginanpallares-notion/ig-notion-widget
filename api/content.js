// api/content.js
// Consulta tu "Content Database" de Notion en vivo (server-side, el token nunca se expone al navegador)
// y devuelve un JSON limpio para el widget de Instagram.

const NOTION_VERSION = "2022-06-28";

function firstFileUrl(fileProp) {
  if (!fileProp || !Array.isArray(fileProp.files) || fileProp.files.length === 0) return null;
  const f = fileProp.files[0];
  return f.type === "external" ? f.external.url : f.file.url;
}

function allFileUrls(fileProp) {
  if (!fileProp || !Array.isArray(fileProp.files)) return [];
  return fileProp.files.map((f) => (f.type === "external" ? f.external.url : f.file.url));
}

function text(prop) {
  if (!prop) return "";
  if (prop.type === "rich_text") return prop.rich_text.map((t) => t.plain_text).join("");
  if (prop.type === "title") return prop.title.map((t) => t.plain_text).join("");
  if (prop.type === "url") return prop.url || "";
  return "";
}

function select(prop) {
  return prop && prop.select ? prop.select.name : null;
}

function checkbox(prop) {
  return !!(prop && prop.checkbox);
}

function number(prop) {
  return prop && typeof prop.number === "number" ? prop.number : 0;
}

function dateStart(prop) {
  return prop && prop.date ? prop.date.start : null;
}

async function queryDatabase(token, databaseId, filter) {
  const results = [];
  let cursor = undefined;
  do {
    const res = await fetch(`https://api.notion.com/v1/databases/${databaseId}/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Notion-Version": NOTION_VERSION,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        filter,
        start_cursor: cursor,
        page_size: 100,
      }),
    });
    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Notion API error ${res.status}: ${errBody}`);
    }
    const data = await res.json();
    results.push(...data.results);
    cursor = data.has_more ? data.next_cursor : undefined;
  } while (cursor);
  return results;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  const token = process.env.NOTION_TOKEN;
  const databaseId = process.env.NOTION_DATABASE_ID;

  if (!token || !databaseId) {
    res.status(500).json({ error: "Faltan NOTION_TOKEN o NOTION_DATABASE_ID en las variables de entorno." });
    return;
  }

  try {
    // 1. Fila de perfil (Type = "profile")
    const profileRows = await queryDatabase(token, databaseId, {
      property: "Type",
      select: { equals: "profile" },
    });
    const p = profileRows[0]?.properties;

    const profile = p
      ? {
          usuario: text(p["Usuario"]),
          nombre: text(p["Nombre"]),
          bio: text(p["Bio"]),
          sitioWeb: text(p["Sitio web"]) || p["Sitio web"]?.url || "",
          fotoPerfil: firstFileUrl(p["Foto de perfil"]),
          highlights: [1, 2, 3, 4]
            .map((n) => ({
              nombre: text(p[`Highlight ${n} Nombre`]),
              foto: firstFileUrl(p[`Highlight ${n} Foto`]),
            }))
            .filter((h) => h.nombre || h.foto),
        }
      : null;

    // 2. Posts (Type = "post"), excluyendo los marcados "Ocultar"
    const postRows = await queryDatabase(token, databaseId, {
      and: [
        { property: "Type", select: { equals: "post" } },
        { property: "Ocultar", checkbox: { equals: false } },
      ],
    });

    const posts = postRows
      .map((row) => {
        const pr = row.properties;
        const formato = select(pr["Formato"]) || "Photo";
        const imagenDesde = select(pr["Imagen desde"]) || "Archivo";

        let images = allFileUrls(pr["Attachment"]);
        if (imagenDesde === "Link" && text(pr["Link"])) {
          images = [text(pr["Link"])];
        }

        const portadaReel = firstFileUrl(pr["Portada Reel"]) || text(pr["Portada Reel URL"]);

        return {
          id: row.id,
          titulo: text(pr["Título"]),
          formato, // "Photo" | "Reel" | "Carrusel"
          images,
          portada: formato === "Reel" ? portadaReel || images[0] : images[0],
          caption: text(pr["Caption"]),
          hashtags: text(pr["Hashtags"]),
          likes: number(pr["Likes"]),
          fijado: checkbox(pr["Fijado"]),
          fecha: dateStart(pr["Fecha de publicación"]),
          cancion: text(pr["Canción"]),
        };
      })
      // Fijados primero, luego por fecha descendente
      .sort((a, b) => {
        if (a.fijado !== b.fijado) return a.fijado ? -1 : 1;
        return new Date(b.fecha || 0) - new Date(a.fecha || 0);
      });

    res.status(200).json({ profile, posts });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
}
