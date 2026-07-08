// Lógica pura del Egoo Studio: modelo, paginación, motor de simulación y validación.
// Sin React, sin localStorage. Todas las funciones reciben `story` explícito.

export const rid = (p = 'n') => p + Math.random().toString(36).slice(2, 8)
export const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
export const OPS = ['>=', '<=', '==', '!=', '>', '<']

// Tags/géneros predefinidos (el escritor elige hasta 3). Etiquetas i18n: tag.<key>
export const TAGS = [
  'fantasy', 'scifi', 'horror', 'noir', 'mystery', 'romance', 'adventure',
  'comedy', 'historical', 'cyberpunk', 'apocalyptic', 'western', 'thriller', 'fairytale',
]
export const MAX_TAGS = 3

export function cmp(op, a, b) {
  a = Number(a) || 0
  b = Number(b) || 0
  switch (op) {
    case '>=': return a >= b
    case '<=': return a <= b
    case '==': return a === b
    case '!=': return a !== b
    case '>': return a > b
    case '<': return a < b
    default: return false
  }
}

// ---- Paginación (device 128×64: 21 car./línea, 4 líneas/página) ----
export const MAX_CHARS = 21
export const LINES_PER_PAGE = 4

export function wrapLines(text, max = MAX_CHARS) {
  const out = []
  for (const p of (text || '').split('\n')) {
    if (p.trim() === '') { out.push(''); continue }
    let line = ''
    for (let word of p.split(/\s+/).filter(Boolean)) {
      while (word.length > max) {
        if (line) { out.push(line); line = '' }
        out.push(word.slice(0, max)); word = word.slice(max)
      }
      if (!line) line = word
      else if ((line + ' ' + word).length <= max) line += ' ' + word
      else { out.push(line); line = word }
    }
    out.push(line)
  }
  return out
}

export function paginate(text, max = MAX_CHARS, per = LINES_PER_PAGE) {
  const lines = wrapLines(text, max)
  const pages = []
  for (let i = 0; i < lines.length; i += per) pages.push(lines.slice(i, i + per))
  if (pages.length === 0) pages.push([''])
  return pages
}

// ---- Modelo ----
export function defaultStory(intl) {
  const inicio = 'inicio'
  return {
    meta: { titulo: '', descripcion: '', tags: [] },
    inicio,
    stats: [],
    items: [],
    nodes: [
      {
        id: inicio,
        type: 'texto',
        position: { x: 240, y: 160 },
        data: {
          titulo: intl.formatMessage({ id: 'node.startTitle' }),
          texto: intl.formatMessage({ id: 'node.startText' }),
          final: false,
        },
      },
    ],
    edges: [],
  }
}

export function migrate(s, intl) {
  const base = defaultStory(intl)
  const nodes = Array.isArray(s.nodes) && s.nodes.length ? s.nodes : base.nodes
  const meta = { ...base.meta, ...(s.meta || {}) }
  if (!Array.isArray(meta.tags)) meta.tags = []
  return {
    id: s.id,
    meta,
    inicio: s.inicio && nodes.some((n) => n.id === s.inicio) ? s.inicio : nodes[0].id,
    stats: Array.isArray(s.stats) ? s.stats : [],
    items: Array.isArray(s.items) ? s.items : [],
    nodes,
    edges: Array.isArray(s.edges) ? s.edges : [],
  }
}

export const nodeById = (story, id) => story.nodes.find((n) => n.id === id) || null
export const statById = (story, id) => story.stats.find((s) => s.id === id) || null
export const itemById = (story, id) => story.items.find((i) => i.id === id) || null
export const outEdges = (story, id) => story.edges.filter((e) => e.source === id)

// ---- Motor de simulación (estado puro) ----
export function initValues(story) {
  const stats = {}
  for (const s of story.stats) stats[s.id] = clamp(Number(s.inicial) || 0, 0, Number(s.max) || 999999)
  return stats
}

function condMet(state, c) {
  if (c.tipo === 'item') return !!state.items[c.item] === (c.tiene !== false)
  return cmp(c.op || '>=', state.stats[c.stat] ?? 0, Number(c.val) || 0)
}

export function edgeAvailable(state, edge) {
  const cs = (edge.data && edge.data.condiciones) || []
  return cs.every((c) => condMet(state, c))
}

function applyEffects(story, state, effects) {
  const stats = { ...state.stats }
  const items = { ...state.items }
  for (const ef of effects || []) {
    if (ef.tipo === 'item') {
      if (ef.accion === 'consumir') delete items[ef.item]
      else items[ef.item] = true
    } else {
      const st = statById(story, ef.stat)
      const max = st ? Number(st.max) || 999999 : 999999
      const cur = stats[ef.stat] ?? 0
      const v = ef.op === 'set' ? Number(ef.val) || 0 : cur + (Number(ef.val) || 0)
      stats[ef.stat] = clamp(v, 0, max)
    }
  }
  return { ...state, stats, items }
}

function checkVital(story, state) {
  for (const st of story.stats) {
    if (st.vital && (state.stats[st.id] ?? 0) <= 0) {
      if (st.finalId && nodeById(story, st.finalId)) return { ...state, current: st.finalId, dead: true }
      return { ...state, ended: true, dead: true }
    }
  }
  return state
}

function applyEdge(story, state, edge) {
  let s = applyEffects(story, state, (edge.data && edge.data.efectos) || [])
  s = { ...s, current: edge.target }
  return checkVital(story, s)
}

// Avanza automáticamente por nodos random/dado hasta llegar a un nodo de texto o un fin.
export function resolve(story, state, depth = 0) {
  if (state.ended || state.dead) return state
  if (depth > 60) return { ...state, ended: true, endText: '(loop)' }
  const node = nodeById(story, state.current)
  if (!node) return { ...state, ended: true }
  if (node.type === 'texto') return state
  const outs = outEdges(story, node.id)

  let chosen = null
  if (node.type === 'random') {
    const avail = outs.filter((e) => edgeAvailable(state, e))
    if (!avail.length) return { ...state, ended: true, dead: true }
    chosen = avail[Math.floor(Math.random() * avail.length)]
  } else if (node.type === 'dado') {
    const roll = 1 + Math.floor(Math.random() * 6)
    state = { ...state, lastRoll: roll }
    const interp = node.data.interpretacion || 'umbral'
    if (interp === 'valor') {
      if (node.data.intoStat) state = applyEffects(story, state, [{ tipo: 'stat', stat: node.data.intoStat, op: 'set', val: roll }])
      chosen = outs[0] || null
    } else if (interp === 'cara') {
      chosen = outs.find((e) => ((e.data && e.data.faces) || []).includes(roll)) || null
    } else {
      chosen = outs.find((e) => cmp((e.data && e.data.diceOp) || '>=', roll, (e.data && e.data.diceVal) ?? 4)) || null
    }
    if (!chosen) return { ...state, ended: true, dead: true }
  }

  state = applyEdge(story, state, chosen)
  return resolve(story, state, depth + 1)
}

export function initState(story, startId) {
  const state = {
    stats: initValues(story),
    items: {},
    current: startId || story.inicio,
    ended: false,
    dead: false,
    lastRoll: null,
  }
  return resolve(story, state)
}

export function choose(story, state, edge) {
  const s = applyEdge(story, state, edge)
  return resolve(story, s)
}

// ---- Validación ----
export function validate(story, tr) {
  const problems = []
  const ids = new Set(story.nodes.map((n) => n.id))

  // aristas rotas
  for (const e of story.edges) {
    if (!ids.has(e.target) || !ids.has(e.source)) problems.push({ level: 'error', msg: tr('val.brokenEdge') })
  }

  // alcanzabilidad desde inicio (+ destinos de stats vitales, que se alcanzan por finalId)
  const seen = new Set()
  const stack = [story.inicio, ...story.stats.filter((s) => s.vital && s.finalId).map((s) => s.finalId)]
  while (stack.length) {
    const id = stack.pop()
    if (!id || seen.has(id) || !ids.has(id)) continue
    seen.add(id)
    for (const e of outEdges(story, id)) stack.push(e.target)
  }
  for (const n of story.nodes) {
    if (!seen.has(n.id)) problems.push({ level: 'warn', nodeId: n.id, msg: tr('val.unreachable', { t: n.data?.titulo || n.id }) })
  }

  // texto con >2 opciones (device muestra 2 máx.)
  for (const n of story.nodes) {
    if (n.type === 'texto') {
      const outs = outEdges(story, n.id).length
      if (outs > 2) problems.push({ level: 'warn', nodeId: n.id, msg: tr('val.tooManyOpts', { t: n.data?.titulo || n.id, n: outs }) })
    }
  }

  // escena sin salida que no es final (la historia llega pero no continúa) → debería ser final
  for (const n of story.nodes) {
    if (n.type === 'texto' && !n.data?.final && outEdges(story, n.id).length === 0) {
      problems.push({ level: 'warn', nodeId: n.id, msg: tr('val.deadEnd', { t: n.data?.titulo || n.id }) })
    }
  }

  // ¿hay algún final alcanzable? (nodo final o callejón sin salida de texto)
  let hasEnding = false
  for (const id of seen) {
    const n = nodeById(story, id)
    if (n && n.type === 'texto' && (n.data?.final || outEdges(story, id).length === 0)) { hasEnding = true; break }
  }
  if (!hasEnding) problems.push({ level: 'warn', msg: tr('val.noEnding') })

  return problems
}
