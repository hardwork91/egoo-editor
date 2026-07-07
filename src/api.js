// Capa de datos del Egoo Studio — "fake backend".
// Hoy responde desde localStorage, pero la interfaz es async (Promesas) para poder
// cambiar cada función por un fetch a una API real SIN tocar los componentes.
//
// Para migrar a HTTP real: reemplaza el cuerpo de cada función por el fetch equivalente
// (GET /stories, GET /stories/:id, POST /stories, PUT /stories/:id, DELETE /stories/:id).

const IDX_KEY = 'egoo_stories' // índice: [{id,title,description,tags,updatedAt}]
const storyKey = (id) => 'egoo_story_' + id
const newId = () => 's' + Math.random().toString(36).slice(2, 9)
const latency = () => new Promise((r) => setTimeout(r, 40)) // simula red

function readIndex() {
  try { return JSON.parse(localStorage.getItem(IDX_KEY)) || [] } catch { return [] }
}
function writeIndex(list) {
  try { localStorage.setItem(IDX_KEY, JSON.stringify(list)) } catch { /* */ }
}
function rowFromStory(s) {
  const m = s.meta || {}
  return { id: s.id, title: m.titulo || '', description: m.descripcion || '', tags: m.tags || [], updatedAt: Date.now() }
}

// GET /stories → lista (metadatos), más recientes primero
export async function listStories() {
  await latency()
  return readIndex().slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
}

// GET /stories/:id → historia completa
export async function getStory(id) {
  await latency()
  try { return JSON.parse(localStorage.getItem(storyKey(id))) } catch { return null }
}

// POST /stories → crea (recibe historia base ya construida) y devuelve con id
export async function createStory(story) {
  await latency()
  const id = newId()
  const s = { ...story, id }
  localStorage.setItem(storyKey(id), JSON.stringify(s))
  const idx = readIndex()
  idx.push(rowFromStory(s))
  writeIndex(idx)
  return s
}

// PUT /stories/:id → guarda cambios
export async function updateStory(story) {
  await latency()
  const s = { ...story }
  localStorage.setItem(storyKey(s.id), JSON.stringify(s))
  const idx = readIndex()
  const row = rowFromStory(s)
  const i = idx.findIndex((x) => x.id === s.id)
  if (i >= 0) idx[i] = row
  else idx.push(row)
  writeIndex(idx)
  return s
}

// DELETE /stories/:id
export async function deleteStory(id) {
  await latency()
  localStorage.removeItem(storyKey(id))
  writeIndex(readIndex().filter((x) => x.id !== id))
}

// Helper de UI: ¿el título ya existe en otra historia?
export async function titleTaken(title, exceptId) {
  const list = await listStories()
  const t = (title || '').trim().toLowerCase()
  return list.some((x) => x.id !== exceptId && (x.title || '').trim().toLowerCase() === t)
}
