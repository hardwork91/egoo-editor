import { readFileSync } from 'node:fs'
import { validate, initState, choose, outEdges, edgeAvailable, nodeById } from './src/lib.js'

const story = JSON.parse(readFileSync(new URL('./historia-demo.egoo.json', import.meta.url)))
const tr = (id, v) => id + (v ? ' ' + JSON.stringify(v) : '')

// 1) validador del editor
const problems = validate(story, tr)
console.log('Problemas (validate):', problems.length)
for (const p of problems) console.log('  -', p.level, p.msg)

// 2) 400 partidas aleatorias: detecta cuelgues, finales alcanzados y coberturas
const ends = {}, reached = new Set()
let maxDepth = 0
for (let i = 0; i < 400; i++) {
  let st = initState(story, story.inicio)
  let steps = 0
  reached.add(st.current)
  while (!st.ended && !st.dead && steps < 200) {
    const node = nodeById(story, st.current)
    if (!node || node.type !== 'texto') break // resolve deja siempre en texto o fin
    const opts = outEdges(story, node.id).filter((e) => edgeAvailable(st, e))
    if (!opts.length) { st = { ...st, ended: true }; break }
    st = choose(story, st, opts[(Math.random() * opts.length) | 0])
    reached.add(st.current)
    steps++
  }
  maxDepth = Math.max(maxDepth, steps)
  const key = st.dead ? 'MUERTE/vital(' + st.current + ')' : (st.current || 'ended')
  ends[key] = (ends[key] || 0) + 1
}
console.log('\nFinales alcanzados en 400 partidas:')
for (const [k, v] of Object.entries(ends)) console.log('  ', k, '→', v)
console.log('Pasos máx en una partida:', maxDepth)

// 3) cobertura: nodos jamás visitados
const never = story.nodes.filter((n) => !reached.has(n.id)).map((n) => n.id)
console.log('\nNodos nunca visitados (' + never.length + '):', never.join(', ') || '—')
