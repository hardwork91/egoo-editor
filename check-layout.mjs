import { readFileSync } from 'node:fs'
const story = JSON.parse(readFileSync(new URL('./historia-demo.egoo.json', import.meta.url)))
const { nodes, edges, inicio } = story
const ids = new Set(nodes.map((n) => n.id))
const adj = {}; nodes.forEach((n) => (adj[n.id] = []))
edges.forEach((e) => { if (ids.has(e.source) && ids.has(e.target)) adj[e.source].push(e.target) })
const color = {}, back = new Set()
const dfs = (u) => { color[u] = 1; for (const v of adj[u]) { if (color[v] === 1) back.add(u + '>' + v); else if (color[v] === undefined) dfs(v) } color[u] = 2 }
dfs(inicio); for (const n of nodes) if (color[n.id] === undefined) dfs(n.id)
const seen = new Set(), children = {}, indeg = {}
nodes.forEach((n) => { children[n.id] = []; indeg[n.id] = 0 })
for (const e of edges) { if (!ids.has(e.source) || !ids.has(e.target)) continue; const k = e.source + '>' + e.target; if (back.has(k) || seen.has(k)) continue; seen.add(k); children[e.source].push(e.target); indeg[e.target]++ }
const layer = {}, q = []
nodes.forEach((n) => { if (indeg[n.id] === 0) { layer[n.id] = 0; q.push(n.id) } })
for (let i = 0; i < q.length; i++) { const u = q[i]; for (const v of children[u]) { layer[v] = Math.max(layer[v] ?? 0, layer[u] + 1); if (--indeg[v] === 0) q.push(v) } }
const title = (id) => nodes.find((n) => n.id === id)?.data?.titulo || id
// aristas forward que NO van de izquierda a derecha (violaciones)
let bad = 0
for (const e of edges) { const k = e.source + '>' + e.target; if (back.has(k)) continue; if ((layer[e.target] ?? 0) <= (layer[e.source] ?? 0)) { bad++; console.log('VIOLACIÓN:', title(e.source), '(L' + layer[e.source] + ') →', title(e.target), '(L' + layer[e.target] + ')') } }
console.log('Aristas de retorno (bucles) rotas:', back.size)
console.log('Violaciones izquierda→derecha:', bad)
console.log('Escondrijo L' + layer['ecoOro'], '· Biblioteca L' + layer['biblioteca'], '→', layer['biblioteca'] > layer['ecoOro'] ? 'OK (a la derecha)' : 'MAL')
