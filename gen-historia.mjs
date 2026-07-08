// Generador de una historia densa y VÁLIDA para Egoo Studio.
// Incluye: escenas, dados (umbral/cara/valor), random, dos combates repetidos,
// stats (2 vitales) e inventario con efectos/condiciones. Salida: historia-demo.egoo.json
import { writeFileSync } from 'node:fs'

const nodes = []
const edges = []
let ec = 0
const N = (id, x, y, data, type = 'texto') => { nodes.push({ id, type, position: { x, y }, data }); return id }
const T = (id, x, y, titulo, texto, final = false) => N(id, x, y, { titulo, texto, final })
const D = (id, x, y, interpretacion, intoStat) => N(id, x, y, intoStat ? { interpretacion, intoStat } : { interpretacion }, 'dado')
const R = (id, x, y) => N(id, x, y, {}, 'random')
// aristas
const eTxt = (s, t, etiqueta, { cond, eff } = {}) => edges.push({ id: 'e' + ++ec, source: s, target: t, label: etiqueta, data: { etiqueta, ...(cond ? { condiciones: cond } : {}), ...(eff ? { efectos: eff } : {}) } })
const eUmb = (s, t, diceOp, diceVal, eff) => edges.push({ id: 'e' + ++ec, source: s, target: t, data: { diceOp, diceVal, ...(eff ? { efectos: eff } : {}) } })
const eCara = (s, t, faces, eff) => edges.push({ id: 'e' + ++ec, source: s, target: t, data: { faces, ...(eff ? { efectos: eff } : {}) } })
const eVal = (s, t) => edges.push({ id: 'e' + ++ec, source: s, target: t, data: {} })
const eRnd = (s, t, { cond, eff } = {}) => edges.push({ id: 'e' + ++ec, source: s, target: t, data: { ...(cond ? { condiciones: cond } : {}), ...(eff ? { efectos: eff } : {}) } })
// helpers de efecto/condición
const stat = (id, op, val) => ({ tipo: 'stat', stat: id, op, val })
const addStat = (id, val) => ({ tipo: 'stat', stat: id, op: 'add', val })
const tiene = (item) => ({ tipo: 'item', item, tiene: true })
const dar = (item) => ({ tipo: 'item', accion: 'dar', item })
const consumir = (item) => ({ tipo: 'item', accion: 'consumir', item })

// ---------- STATS ----------
const stats = [
  { id: 'salud', nombre: 'Salud', inicial: 12, max: 12, visible: true, vital: true, finalId: 'muerte' },
  { id: 'energia', nombre: 'Energía', inicial: 8, max: 8, visible: true, vital: false },
  { id: 'cordura', nombre: 'Cordura', inicial: 6, max: 6, visible: false, vital: true, finalId: 'locura' },
  { id: 'oro', nombre: 'Oro', inicial: 0, max: 99, visible: false, vital: false },
  { id: 'augurio', nombre: 'Augurio', inicial: 0, max: 6, visible: false, vital: false },
  { id: 'hpEsq', nombre: 'Esqueleto PV', inicial: 5, max: 5, visible: false, vital: false },
  { id: 'hpGua', nombre: 'Guardián PV', inicial: 9, max: 9, visible: false, vital: false },
]

// ---------- ITEMS ----------
const items = [
  { id: 'antorcha', nombre: 'Antorcha', descripcion: 'Ilumina los pasajes; espanta lo que acecha.' },
  { id: 'llave', nombre: 'Llave oxidada', descripcion: 'Abre cerraduras antiguas.' },
  { id: 'pocion', nombre: 'Poción de vida', descripcion: 'Restaura 5 de salud al beberla.' },
  { id: 'amuleto', nombre: 'Amuleto de plata', descripcion: 'Protege contra lo espectral.' },
  { id: 'espada', nombre: 'Espada mellada', descripcion: 'Golpea más fuerte que los puños.' },
]

// ---------- ESCENAS PRINCIPALES ----------
T('inicio', 40, 300, 'Entrada de la cripta', 'La escalera de piedra baja hacia una oscuridad húmeda. Un aliento frío sube desde las profundidades. Sobre el dintel, letras muertas: «Los ecos recuerdan».')
T('altar', 40, 520, 'Altar profanado', 'Un altar roto guarda un amuleto de plata empañado. Algo te observa desde las grietas.')
T('vestibulo', 320, 200, 'Vestíbulo en penumbra', 'Antorchas apagadas cuelgan de los muros. El polvo cubre huesos de quienes bajaron antes.')
T('cruce', 600, 300, 'Cruce de túneles', 'Tres bocas de piedra se abren ante ti. De una llega un tintineo metálico; de otra, un susurro.')
T('galeria', 880, 140, 'Galería de estatuas', 'Estatuas de guerreros custodian el pasillo. Una de ellas… se mueve.')
T('pozo', 880, 480, 'El pozo susurrante', 'Un pozo sin fondo exhala un murmullo que forma palabras casi comprensibles.')
T('augurioSc', 1160, 560, 'El augurio', 'El susurro se ordena en tu mente. Ves un fragmento de lo que vendrá.')
T('biblioteca', 1200, 300, 'Biblioteca en ruinas', 'Estantes podridos rebosan de tomos ilegibles. Uno late débilmente, como un corazón.')
T('salaSecreta', 1160, 40, 'Sala secreta', 'Tras la estatua se abre un nicho olvidado. Reina un silencio reparador.')
T('puerta', 1500, 300, 'Puerta sellada', 'Una puerta de hierro con una cerradura enorme cierra el paso al fondo de la cripta.')
T('guardian', 1780, 300, 'El Guardián espectral', 'Una figura translúcida con armadura antigua flota ante la última cámara. Alza una lanza de niebla.')
T('camara', 2060, 300, 'Cámara del tesoro', 'Oro y reliquias se amontonan bajo una grieta por la que entra luz. Hay un cofre sellado.')
T('salida', 2340, 300, 'La grieta de luz', 'Trepas por la grieta hacia el aire libre. La cripta queda atrás, pero sus ecos te seguirán.', true)

// finales / textos de tránsito
T('muerte', 2060, 620, 'Fin del camino', 'Tu cuerpo se suma a los huesos de la cripta. Los ecos tienen una voz más.', true)
T('locura', 1200, 720, 'La cordura se quiebra', 'Los susurros ya no se apagan. Ríes en la oscuridad para siempre.', true)
T('caida', 880, 700, 'Caída', 'La cuerda se rompe. Golpeas la roca húmeda antes de arrastrarte de vuelta.')
T('trampaDano', 760, 40, 'Placa de púas', 'El suelo cede: púas oxidadas te alcanzan antes de saltar atrás.')
T('ecoOro', 520, 40, 'Escondrijo', 'Bajo una losa suelta hallas monedas antiguas.')
T('locuraLeve', 1200, 540, 'Página maldita', 'Lees en voz alta sin querer. Algo dentro de ti se afloja.')

// ---------- DADOS y RANDOM ----------
R('randTrampa', 760, 300)                 // reparte 3 caminos por igual
D('trampaDado', 640, 60, 'cara')          // trampa por cara
D('sneakDice', 1060, 140, 'umbral')       // sigilo
D('climbDice', 1060, 460, 'umbral')       // descenso
D('augurioDice', 1060, 640, 'valor', 'augurio') // fija el augurio (1-6)
D('grimDice', 1400, 460, 'cara')          // leer el grimorio

// ---------- COMBATE (fábrica, reutilizada 2 veces) ----------
function combate(pfx, x, y, enemigo, hpStat, umbral, dmgEnemigo, dmgJugador, winTarget) {
  const round = pfx + '_round', check = pfx + '_check', atk = pfx + '_atk', edie = pfx + '_edie'
  T(round, x, y, enemigo, `El ${enemigo} se yergue frente a ti. El acero decidirá.`)
  R(check, x + 240, y)
  D(atk, x + 480, y - 90, 'umbral')
  D(edie, x + 480, y + 110, 'umbral')
  // opción atacar + beber poción (usa inventario en combate)
  eTxt(round, check, 'Atacar')
  eTxt(round, round, 'Beber', { cond: [tiene('pocion')], eff: [addStat('salud', 5), consumir('pocion')] })
  // router: si el enemigo cae -> victoria; si no -> resolver ataque
  eRnd(check, winTarget, { cond: [stat(hpStat, '<=', 0)] })
  eRnd(check, atk, { cond: [stat(hpStat, '>', 0)] })
  // ataque del jugador (umbral); con espada baja el umbral en 1 (más fácil acertar)
  eUmb(atk, edie, '>=', umbral, [addStat(hpStat, -dmgEnemigo)])
  eUmb(atk, edie, '<', umbral)
  // el enemigo golpea siempre
  eUmb(edie, round, '>=', 1, [addStat('salud', -dmgJugador)])
  return round
}
const combA = combate('cA', 880, 900, 'Esqueleto', 'hpEsq', 4, 2, 2, 'salaSecreta')
const combB = combate('cB', 1780, 900, 'Guardián', 'hpGua', 5, 3, 3, 'camara')

// ---------- CONEXIONES ----------
// inicio
eTxt('inicio', 'vestibulo', 'Descender')
eTxt('inicio', 'altar', 'Rezar', { eff: [addStat('cordura', 1)] })
// altar
eTxt('altar', 'galeria', 'Tomar', { eff: [dar('amuleto'), addStat('cordura', -1)] })
eTxt('altar', 'vestibulo', 'Ignorar')
// vestibulo
eTxt('vestibulo', 'cruce', 'Antorcha', { eff: [dar('antorcha')] })
eTxt('vestibulo', 'cruce', 'Avanzar')
// cruce
eTxt('cruce', 'galeria', 'Izquierda')
eTxt('cruce', 'randTrampa', 'Derecha')
// random de trampa: 3 salidas equiprobables
eRnd('randTrampa', 'pozo')
eRnd('randTrampa', 'trampaDado')
eRnd('randTrampa', 'biblioteca')
// dado cara de la trampa (cubre 1-6)
eCara('trampaDado', 'trampaDano', [1, 2], [addStat('salud', -4)])
eCara('trampaDado', 'biblioteca', [3, 4])
eCara('trampaDado', 'ecoOro', [5, 6], [addStat('oro', 5)])
eTxt('trampaDano', 'biblioteca', 'Seguir')
eTxt('ecoOro', 'biblioteca', 'Seguir')
// galeria: luchar o escabullirse
eTxt('galeria', combA, 'Luchar')
eTxt('galeria', 'sneakDice', 'Escabullirse')
eUmb('sneakDice', 'biblioteca', '>=', 4)
eUmb('sneakDice', combA, '<', 4)
// sala secreta (victoria combate A)
eTxt('salaSecreta', 'biblioteca', 'Salir')
eTxt('salaSecreta', 'biblioteca', 'Descansar', { eff: [addStat('salud', 2), addStat('energia', 2)] })
// pozo
eTxt('pozo', 'climbDice', 'Bajar')
eTxt('pozo', 'augurioDice', 'Escuchar')
eUmb('climbDice', 'puerta', '>=', 3, [addStat('energia', -2)])
eUmb('climbDice', 'caida', '<', 3, [addStat('salud', -3)])
eTxt('caida', 'cruce', 'Arrastrarte')
// augurio: valor -> escena; opción condicional según el valor
eVal('augurioDice', 'augurioSc')
eTxt('augurioSc', 'biblioteca', 'Alejarte', { eff: [addStat('cordura', -1)] })
eTxt('augurioSc', 'biblioteca', 'Comprender', { cond: [stat('augurio', '>=', 4)], eff: [addStat('cordura', 2)] })
// biblioteca
eTxt('biblioteca', 'grimDice', 'Leer')
eTxt('biblioteca', 'puerta', 'Buscar poción', { eff: [dar('pocion')] })
eCara('grimDice', 'locuraLeve', [1], [addStat('cordura', -3)])
eCara('grimDice', 'puerta', [2, 3, 4])
eCara('grimDice', 'puerta', [5, 6], [dar('llave')])
eTxt('locuraLeve', 'puerta', 'Cerrar el libro')
// puerta sellada
eTxt('puerta', 'guardian', 'Abrir', { cond: [tiene('llave')], eff: [consumir('llave')] })
eTxt('puerta', 'guardian', 'Forzar', { eff: [addStat('energia', -3)] })
// guardián: amuleto lo aplaca (evita combate) o luchar
eTxt('guardian', 'camara', 'Mostrar amuleto', { cond: [tiene('amuleto')], eff: [addStat('cordura', 1)] })
eTxt('guardian', combB, 'Luchar')
// cámara del tesoro
eTxt('camara', 'salida', 'Coger el oro', { eff: [addStat('oro', 20)] })
eTxt('camara', 'salida', 'Abrir el cofre', { cond: [tiene('llave')], eff: [addStat('oro', 40), dar('espada')] })

// ---------- SALIDA ----------
const story = {
  meta: {
    titulo: 'La Cripta de los Ecos',
    descripcion: 'Un descenso denso: dados, azar, dos combates, dos estadísticas vitales (Salud y Cordura) e inventario que abre y cierra caminos.',
    tags: ['fantasy', 'horror', 'adventure'],
  },
  inicio: 'inicio',
  stats, items, nodes, edges,
}

writeFileSync(new URL('./historia-demo.egoo.json', import.meta.url), JSON.stringify(story, null, 2))
console.log('OK', nodes.length, 'nodos,', edges.length, 'aristas,', stats.length, 'stats,', items.length, 'items')
