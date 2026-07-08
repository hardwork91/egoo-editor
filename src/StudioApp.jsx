import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useIntl } from 'react-intl'
import { Button, Checkbox, Input, InputNumber, Select } from 'antd'
const { TextArea } = Input
import {
  ReactFlow, ReactFlowProvider, Background, Controls, MiniMap, Handle, Position,
  useReactFlow, useNodesState, useEdgesState, addEdge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { LanguageSwitcher } from './i18n.jsx'
import { rid, OPS, paginate, migrate, outEdges, validate } from './lib.js'
import { getStory, updateStory, listStories } from './api.js'
import { Modal, TagChips } from './ui.jsx'
import Library from './Library.jsx'
import DeviceSim from './DeviceSim.jsx'

/* =================== editores cond/efecto =================== */
function CondRow({ c, story, onCh, onDel, t }) {
  return (
    <div className="row">
      <Select size="small" value={c.tipo} popupMatchSelectWidth={false} onChange={(v) => onCh(v === 'stat'
        ? { tipo: 'stat', stat: story.stats[0]?.id, op: '>=', val: 0 }
        : { tipo: 'item', item: story.items[0]?.id, tiene: true })}
        options={[{ value: 'stat', label: t('ed.stat') }, { value: 'item', label: t('ed.item') }]} />
      {c.tipo === 'stat' ? (
        <>
          <Select size="small" value={c.stat} popupMatchSelectWidth={false} onChange={(v) => onCh({ ...c, stat: v })}
            options={story.stats.map((s) => ({ value: s.id, label: s.nombre }))} />
          <Select size="small" value={c.op} popupMatchSelectWidth={false} onChange={(v) => onCh({ ...c, op: v })}
            options={OPS.map((o) => ({ value: o, label: o }))} />
          <InputNumber size="small" value={c.val} onChange={(v) => onCh({ ...c, val: Number(v) })} />
        </>
      ) : (
        <>
          <Select size="small" value={c.item} popupMatchSelectWidth={false} onChange={(v) => onCh({ ...c, item: v })}
            options={story.items.map((i) => ({ value: i.id, label: i.nombre }))} />
          <Select size="small" value={c.tiene ? '1' : '0'} popupMatchSelectWidth={false} onChange={(v) => onCh({ ...c, tiene: v === '1' })}
            options={[{ value: '1', label: t('ed.have') }, { value: '0', label: t('ed.notHave') }]} />
        </>
      )}
      <button className="mini x" onClick={onDel}>✕</button>
    </div>
  )
}

function EffRow({ f, story, onCh, onDel, t }) {
  return (
    <div className="row">
      <Select size="small" value={f.tipo} popupMatchSelectWidth={false} onChange={(v) => onCh(v === 'stat'
        ? { tipo: 'stat', stat: story.stats[0]?.id, op: 'add', val: 1 }
        : { tipo: 'item', accion: 'dar', item: story.items[0]?.id })}
        options={[{ value: 'stat', label: t('ed.stat') }, { value: 'item', label: t('ed.item') }]} />
      {f.tipo === 'stat' ? (
        <>
          <Select size="small" value={f.stat} popupMatchSelectWidth={false} onChange={(v) => onCh({ ...f, stat: v })}
            options={story.stats.map((s) => ({ value: s.id, label: s.nombre }))} />
          <Select size="small" value={f.op} popupMatchSelectWidth={false} onChange={(v) => onCh({ ...f, op: v })}
            options={[{ value: 'add', label: t('ed.add') }, { value: 'set', label: t('ed.set') }]} />
          <InputNumber size="small" value={f.val} onChange={(v) => onCh({ ...f, val: Number(v) })} />
        </>
      ) : (
        <>
          <Select size="small" value={f.accion} popupMatchSelectWidth={false} onChange={(v) => onCh({ ...f, accion: v })}
            options={[{ value: 'dar', label: t('ed.give') }, { value: 'consumir', label: t('ed.consume') }]} />
          <Select size="small" value={f.item} popupMatchSelectWidth={false} onChange={(v) => onCh({ ...f, item: v })}
            options={story.items.map((i) => ({ value: i.id, label: i.nombre }))} />
        </>
      )}
      <button className="mini x" onClick={onDel}>✕</button>
    </div>
  )
}

function ListEditor({ kind, list, story, onChange, t }) {
  const has = story.stats.length || story.items.length
  const Row = kind === 'cond' ? CondRow : EffRow
  const prop = kind === 'cond' ? 'c' : 'f'
  const add = () => {
    const base = story.stats.length
      ? (kind === 'cond' ? { tipo: 'stat', stat: story.stats[0].id, op: '>=', val: 0 } : { tipo: 'stat', stat: story.stats[0].id, op: 'add', val: 1 })
      : (kind === 'cond' ? { tipo: 'item', item: story.items[0]?.id, tiene: true } : { tipo: 'item', accion: 'dar', item: story.items[0]?.id })
    onChange([...(list || []), base])
  }
  return (
    <div className="cc">
      {(list || []).map((x, i) => (
        <Row key={i} {...{ [prop]: x }} story={story} t={t}
          onCh={(nx) => onChange(list.map((y, j) => (j === i ? nx : y)))}
          onDel={() => onChange(list.filter((_, j) => j !== i))} />
      ))}
      {has ? <button className="mini" onClick={add}>+ {kind === 'cond' ? t('ed.conditions') : t('ed.effects')}</button>
        : <span className="hint">{t('ed.needStatsItems')}</span>}
    </div>
  )
}

function EdgeCard({ edge, sourceType, story, nodeTitle, onData, onLabel, onDel, t }) {
  const d = edge.data || {}
  const interp = story._diceInterp && story._diceInterp[edge.source]
  return (
    <div className="edge-card">
      <div className="ec-head">
        {sourceType === 'texto' && (
          <Input size="small" className="ec-label" value={d.etiqueta || ''} placeholder={t('edge.defaultLabel')} onKeyDown={(e) => { if (e.key === ' ') e.preventDefault() }} onChange={(e) => onLabel(e.target.value)} />
        )}
        {sourceType === 'random' && <span className="ec-tag">{t('node.random')}</span>}
        {sourceType === 'dado' && interp === 'cara' && (
          <div className="faces">
            {[1, 2, 3, 4, 5, 6].map((n) => {
              const on = (d.faces || []).includes(n)
              return <button key={n} className={'face' + (on ? ' on' : '')} onClick={() => onData({ faces: on ? (d.faces || []).filter((x) => x !== n) : [...(d.faces || []), n] })}>{n}</button>
            })}
          </div>
        )}
        {sourceType === 'dado' && interp === 'umbral' && (
          <div className="thr">
            <span>{t('dice.roll')}</span>
            <Select size="small" value={d.diceOp || '>='} popupMatchSelectWidth={false} onChange={(v) => onData({ diceOp: v })}
              options={OPS.map((o) => ({ value: o, label: o }))} />
            <InputNumber size="small" min={1} max={6} value={d.diceVal ?? 4} onChange={(v) => onData({ diceVal: Number(v) })} />
          </div>
        )}
        <span className="ec-to" title={nodeTitle(edge.target)}>→ {nodeTitle(edge.target)}</span>
        <button className="mini x" onClick={onDel}>✕</button>
      </div>
      <details className="ec-adv">
        <summary>{sourceType === 'texto' ? t('ed.conditions') + ' / ' + t('ed.effects') : t('ed.effects')}</summary>
        {sourceType === 'texto' && (
          <div className="ec-sub"><span className="sub-l">{t('ed.conditions')}</span>
            <ListEditor kind="cond" list={d.condiciones} story={story} t={t} onChange={(v) => onData({ condiciones: v })} /></div>
        )}
        <div className="ec-sub"><span className="sub-l">{t('ed.effects')}</span>
          <ListEditor kind="eff" list={d.efectos} story={story} t={t} onChange={(v) => onData({ efectos: v })} /></div>
      </details>
    </div>
  )
}

/* =================== nodos =================== */
function TextNode({ data, selected }) {
  const intl = useIntl()
  return (
    <div className={'node-card' + (selected ? ' sel' : '') + (data.final ? ' final' : '')}>
      {!data._start && <Handle type="target" position={Position.Left} />}
      <span className="nc-ico">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="5" y="3" width="14" height="18" rx="2" /><line x1="8" y1="8" x2="16" y2="8" /><line x1="8" y1="12" x2="16" y2="12" /><line x1="8" y1="16" x2="13" y2="16" />
        </svg>
      </span>
      <div className="nc-body">
        <div className="nc-title">{data.titulo || intl.formatMessage({ id: 'node.defaultTitle' })}{data.final && <span className="nc-final" title="final"> ■</span>}</div>
        <div className="nc-desc">{data.texto ? data.texto : <span className="nc-empty">{intl.formatMessage({ id: 'node.empty' })}</span>}</div>
      </div>
      {!data.final && <Handle type="source" position={Position.Right} />}
    </div>
  )
}
function RandomNode({ selected }) {
  const intl = useIntl()
  return (
    <div className={'node-random' + (selected ? ' sel' : '')} title={intl.formatMessage({ id: 'node.random' })}>
      <Handle type="target" position={Position.Left} />
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="16 3 21 3 21 8" /><line x1="4" y1="20" x2="21" y2="3" /><polyline points="21 16 21 21 16 21" /><line x1="15" y1="15" x2="21" y2="21" /><line x1="4" y1="4" x2="9" y2="9" />
      </svg>
      <Handle type="source" position={Position.Right} />
    </div>
  )
}
function DiceNode({ selected }) {
  return (
    <div className={'node-dice' + (selected ? ' sel' : '')}>
      <Handle type="target" position={Position.Left} />
      <span className="dice-glyph">⚄</span>
      <Handle type="source" position={Position.Right} />
    </div>
  )
}
const nodeTypes = { texto: TextNode, random: RandomNode, dado: DiceNode }

/* =================== preview device =================== */
function DevicePreview({ text, options, t }) {
  const pages = paginate(text)
  const [pg, setPg] = useState(0)
  const page = Math.min(pg, pages.length - 1)
  const rows = pages[page].slice(0, 4); while (rows.length < 4) rows.push('')
  const shown = options.slice(0, 2)
  return (
    <div className="dev-preview">
      <div className="dp-screen">
        <div className="dp-stat"><span>1</span><span>▮▮▮ 0 ▮▮▮</span><span>1</span></div>
        <div className="dp-text">{rows.map((l, i) => <div key={i}>{l || ' '}</div>)}</div>
        <div className="dp-opts">{shown.length ? shown.map((o, i) => <span key={i}>{o}</span>) : <span className="dp-dim">·</span>}</div>
      </div>
      <div className="dp-meta">
        {pages.length > 1 && (
          <div className="dp-pager">
            <button onClick={() => setPg((p) => Math.max(0, p - 1))} disabled={page === 0}>‹</button>
            <span>{t('prev.page', { c: page + 1, t: pages.length })}</span>
            <button onClick={() => setPg((p) => Math.min(pages.length - 1, p + 1))} disabled={page === pages.length - 1}>›</button>
          </div>
        )}
        {options.length > 2 && <span className="dp-warn">{t('prev.tooManyOpts', { n: options.length })}</span>}
      </div>
    </div>
  )
}

function CombatModal({ t, stats, onClose, onGen }) {
  const hasVital = stats.some((s) => s.vital)
  const [o, setO] = useState({ enemy: 'Goblin', enemyHp: 6, dmgToEnemy: 2, dmgToYou: 1, threshold: 4, actionAtk: t('combat.atk') })
  const up = (k, v) => setO({ ...o, [k]: v })
  return (
    <Modal title={t('tb.combat')} onClose={onClose}>
      {!hasVital && <p className="hint warn">{t('combat.needVital')}</p>}
      <div className="form">
        <label>{t('combat.enemy')}<Input value={o.enemy} onChange={(e) => up('enemy', e.target.value)} /></label>
        <label>{t('combat.enemyHp')}<InputNumber style={{ width: '100%' }} value={o.enemyHp} onChange={(v) => up('enemyHp', Number(v))} /></label>
        <label>{t('combat.dmgToEnemy')}<InputNumber style={{ width: '100%' }} value={o.dmgToEnemy} onChange={(v) => up('dmgToEnemy', Number(v))} /></label>
        <label>{t('combat.dmgToYou')}<InputNumber style={{ width: '100%' }} value={o.dmgToYou} onChange={(v) => up('dmgToYou', Number(v))} /></label>
        <label>{t('combat.threshold')}<InputNumber style={{ width: '100%' }} min={1} max={6} value={o.threshold} onChange={(v) => up('threshold', Number(v))} /></label>
      </div>
      <div className="modal-actions">
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="primary" onClick={() => onGen(o)}>{t('combat.generate')}</Button>
      </div>
    </Modal>
  )
}

function StatsModal({ initial, nodes, onSave, onClose, t }) {
  const [list, setList] = useState(initial)
  const patch = (i, p) => setList(list.map((x, j) => (j === i ? { ...x, ...p } : x)))
  return (
    <Modal title={t('settings.stats')} onClose={onClose} wide>
      <div className="mng">
        {list.map((s, i) => (
          <div key={s.id} className="mng-row">
            <Input className="w" value={s.nombre} placeholder={t('stats.name')} onChange={(e) => patch(i, { nombre: e.target.value })} />
            <InputNumber className="n" value={s.inicial} title={t('stats.initial')} onChange={(v) => patch(i, { inicial: Number(v) })} />
            <InputNumber className="n" value={s.max} title={t('stats.max')} onChange={(v) => patch(i, { max: Number(v) })} />
            <Checkbox checked={!!s.visible} onChange={(e) => patch(i, { visible: e.target.checked })}>{t('stats.visible')}</Checkbox>
            <Checkbox checked={!!s.vital} onChange={(e) => patch(i, { vital: e.target.checked })}>{t('stats.vital')}</Checkbox>
            {s.vital && (
              <Select value={s.finalId || ''} popupMatchSelectWidth={false} title={t('stats.final')} onChange={(v) => patch(i, { finalId: v })}
                options={[{ value: '', label: t('stats.final') }, ...nodes.filter((n) => n.type === 'texto').map((n) => ({ value: n.id, label: n.data.titulo || n.id }))]} />
            )}
            <button className="mini x" onClick={() => setList(list.filter((_, j) => j !== i))}>✕</button>
          </div>
        ))}
        {!list.length && <p className="hint">{t('stats.none')}</p>}
        <Button onClick={() => setList([...list, { id: rid('s'), nombre: '', inicial: 10, max: 10, visible: list.filter((s) => s.visible).length < 2, vital: false }])}>+ {t('stats.add')}</Button>
      </div>
      <div className="modal-actions">
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="primary" onClick={() => onSave(list.filter((x) => (x.nombre || '').trim()))}>{t('common.save')}</Button>
      </div>
    </Modal>
  )
}

function ItemsModal({ initial, onSave, onClose, t }) {
  const [list, setList] = useState(initial)
  const patch = (i, p) => setList(list.map((x, j) => (j === i ? { ...x, ...p } : x)))
  return (
    <Modal title={t('settings.items')} onClose={onClose} wide>
      <div className="mng">
        {list.map((it, i) => (
          <div key={it.id} className="mng-row">
            <Input className="w" value={it.nombre} placeholder={t('items.name')} onChange={(e) => patch(i, { nombre: e.target.value })} />
            <Input className="w2" value={it.descripcion || ''} placeholder={t('items.desc')} onChange={(e) => patch(i, { descripcion: e.target.value })} />
            <button className="mini x" onClick={() => setList(list.filter((_, j) => j !== i))}>✕</button>
          </div>
        ))}
        {!list.length && <p className="hint">{t('items.none')}</p>}
        <Button onClick={() => setList([...list, { id: rid('i'), nombre: '', descripcion: '' }])}>+ {t('items.add')}</Button>
      </div>
      <div className="modal-actions">
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="primary" onClick={() => onSave(list.filter((x) => (x.nombre || '').trim()))}>{t('common.save')}</Button>
      </div>
    </Modal>
  )
}

function MetaModal({ initial, taken, storyId, onSave, onClose, t }) {
  const [d, setD] = useState(initial)
  const titleEmpty = !(d.titulo || '').trim()
  const dup = taken.some((x) => x.id !== storyId && (x.title || '').trim().toLowerCase() === (d.titulo || '').trim().toLowerCase())
  const canSave = !titleEmpty && !dup
  return (
    <Modal title={t('tb.meta')} onClose={onClose}>
      <div className="form">
        <label>{t('meta.title')}
          <Input autoFocus value={d.titulo || ''} onChange={(e) => setD({ ...d, titulo: e.target.value })} />
        </label>
        {titleEmpty && <p className="hint warn">{t('meta.needTitle')}</p>}
        {!titleEmpty && dup && <p className="hint warn">{t('meta.dup')}</p>}
        <label>{t('meta.desc')}
          <TextArea rows={3} value={d.descripcion || ''} onChange={(e) => setD({ ...d, descripcion: e.target.value })} />
        </label>
        <div className="tags-field">
          <span className="tags-l">{t('meta.tags')}</span>
          <TagChips value={d.tags || []} onChange={(v) => setD({ ...d, tags: v })} t={t} />
        </div>
        <div className="modal-actions">
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="primary" disabled={!canSave} onClick={() => onSave(d)}>{t('common.save')}</Button>
        </div>
      </div>
    </Modal>
  )
}

/* =================== vista de escritura =================== */
function WriteView({ story, order, unreachSet, nodeTitle, onPatch, onEdgeLabel, t }) {
  const scrollTo = (id) => {
    const el = document.getElementById('wv-' + id)
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 900)
  }
  let unreachShown = false
  return (
    <div className="writeview">
      {order.map((id) => {
        const n = story.nodes.find((x) => x.id === id)
        if (!n) return null
        const outs = outEdges(story, id)
        const sep = unreachSet.has(id) && !unreachShown ? (unreachShown = true) : false
        const divider = sep ? <div key={'sep' + id} className="wv-divider">{t('wv.unreached')}</div> : null
        if (n.type !== 'texto') {
          return (
            <div key={id}>
              {divider}
              <section id={'wv-' + id} className="wv-route">
                <span className="wv-route-tag">{n.type === 'dado' ? t('node.dice') : t('node.random')}</span>
                <div className="wv-route-outs">
                  {outs.length ? outs.map((e) => (
                    <button key={e.id} className="wv-link" onClick={() => scrollTo(e.target)}>→ {nodeTitle(e.target)}</button>
                  )) : <span className="wv-end">—</span>}
                </div>
              </section>
            </div>
          )
        }
        return (
          <div key={id}>
            {divider}
            <section id={'wv-' + id} className={'wv-scene' + (n.data.final ? ' final' : '')}>
              <div className="wv-h">
                {id === story.inicio && <span className="wv-start" title={t('rail.start')}>▸</span>}
                <Input variant="borderless" className="wv-title" value={n.data.titulo || ''} placeholder={t('insp.titlePh')} onChange={(e) => onPatch(id, { titulo: e.target.value })} />
                {id !== story.inicio && <Checkbox className="wv-finalchk" checked={!!n.data.final} onChange={(e) => onPatch(id, { final: e.target.checked })}>{t('insp.final')}</Checkbox>}
              </div>
              <TextArea className="wv-text" value={n.data.texto || ''} placeholder={t('insp.textPh')} autoSize={{ minRows: 4 }} onChange={(e) => onPatch(id, { texto: e.target.value })} />
              <div className="wv-opts">
                {outs.length ? outs.map((e) => (
                  <div key={e.id} className="wv-opt">
                    <span className="wv-arrow">↳</span>
                    <Input size="small" className="wv-optlabel" value={(e.data && e.data.etiqueta) || ''} placeholder={t('edge.defaultLabel')}
                      onKeyDown={(ev) => { if (ev.key === ' ') ev.preventDefault() }} onChange={(ev) => onEdgeLabel(e.id, ev.target.value)} />
                    <button className="wv-link" onClick={() => scrollTo(e.target)}>→ {nodeTitle(e.target)}</button>
                  </div>
                )) : <span className="wv-end">— {t('sim.end')} —</span>}
              </div>
            </section>
          </div>
        )
      })}
    </div>
  )
}

/* =================== editor =================== */
function EditorInner({ story, onBack }) {
  const intl = useIntl()
  const t = useCallback((id, values) => intl.formatMessage({ id }, values), [intl])
  const rf = useReactFlow()
  const canvasRef = useRef(null)
  const clipRef = useRef(null) // portapapeles de nodo (sin aristas)
  const mouseRef = useRef({ x: 0, y: 0, inside: false }) // posición del ratón sobre el canvas
  const storyId = story.id

  const [nodes, setNodes, onNodesChange] = useNodesState(story.nodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(story.edges)
  const [stats, setStats] = useState(story.stats)
  const [items, setItems] = useState(story.items)
  const [meta, setMeta] = useState(story.meta)
  const [inicio] = useState(story.inicio)
  const [selId, setSelId] = useState(null)
  const [selEdgeId, setSelEdgeId] = useState(null)
  const [view, setView] = useState('graph') // graph | write
  const [query, setQuery] = useState('')
  const [modal, setModal] = useState(null) // meta | stats | items | problems | combat
  const [playId, setPlayId] = useState(null)
  const [addOpen, setAddOpen] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [taken, setTaken] = useState([])

  // -------- historial (undo / redo) --------
  const liveRef = useRef(null)
  liveRef.current = { nodes, edges, stats, items, meta }
  const pastRef = useRef([])
  const futureRef = useRef([])
  const presentRef = useRef({ nodes: story.nodes, edges: story.edges, stats: story.stats, items: story.items, meta: story.meta })
  const restoringRef = useRef(false)
  const histTimer = useRef(null)
  const [, setHistV] = useState(0)
  const bump = () => setHistV((v) => v + 1)

  const flushHist = useCallback(() => {
    if (!histTimer.current) return
    clearTimeout(histTimer.current); histTimer.current = null
    pastRef.current.push(presentRef.current)
    if (pastRef.current.length > 80) pastRef.current.shift()
    futureRef.current = []
    presentRef.current = liveRef.current
  }, [])
  const restore = useCallback((s) => {
    restoringRef.current = true
    presentRef.current = s
    setNodes(s.nodes); setEdges(s.edges); setStats(s.stats); setItems(s.items); setMeta(s.meta)
    setSelId(null); setSelEdgeId(null); setDirty(true); bump()
  }, [setNodes, setEdges])
  const undo = useCallback(() => {
    flushHist()
    if (!pastRef.current.length) return
    futureRef.current.push(presentRef.current)
    restore(pastRef.current.pop())
  }, [flushHist, restore])
  const redo = useCallback(() => {
    if (histTimer.current) { clearTimeout(histTimer.current); histTimer.current = null }
    if (!futureRef.current.length) return
    pastRef.current.push(presentRef.current)
    restore(futureRef.current.pop())
  }, [restore])

  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    setDirty(true)
    if (restoringRef.current) { restoringRef.current = false; presentRef.current = liveRef.current; return }
    if (histTimer.current) clearTimeout(histTimer.current)
    histTimer.current = setTimeout(() => {
      histTimer.current = null
      pastRef.current.push(presentRef.current)
      if (pastRef.current.length > 80) pastRef.current.shift()
      futureRef.current = []
      presentRef.current = liveRef.current
      bump()
    }, 350)
  }, [nodes, edges, stats, items, meta])
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return
      const k = e.key.toLowerCase()
      if (k !== 'z' && k !== 'y') return
      const el = document.activeElement
      const tag = el && el.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el && el.isContentEditable)) return
      e.preventDefault()
      if (k === 'y' || (k === 'z' && e.shiftKey)) redo(); else undo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo])
  useEffect(() => { listStories().then(setTaken) }, [])
  useEffect(() => {
    const h = (e) => { if (dirty) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])

  const diceInterp = {}
  for (const n of nodes) if (n.type === 'dado') diceInterp[n.id] = n.data.interpretacion || 'umbral'
  const st = { meta, inicio, stats, items, nodes, edges, _diceInterp: diceInterp }

  const titleEmpty = !(meta.titulo || '').trim()
  const dup = taken.some((x) => x.id !== storyId && (x.title || '').trim().toLowerCase() === (meta.titulo || '').trim().toLowerCase())
  const canSave = !titleEmpty && !dup

  const save = async () => {
    if (!canSave || saving) return
    setSaving(true)
    await updateStory({ id: storyId, meta, inicio, stats, items, nodes, edges })
    setDirty(false); setSaving(false)
    listStories().then(setTaken)
  }
  const back = () => { if (dirty && !confirm(t('back.confirm'))) return; onBack() }

  const nodeTitle = (id) => {
    const n = nodes.find((x) => x.id === id)
    if (!n) return id
    if (n.type === 'random') return t('node.random')
    if (n.type === 'dado') return t('node.dice')
    return n.data.titulo || t('node.defaultTitle')
  }
  const onConnect = useCallback((c) => {
    const src = nodes.find((n) => n.id === c.source)
    const isTexto = src && src.type === 'texto'
    const label = isTexto ? t('edge.defaultLabel') : undefined
    setEdges((eds) => {
      if (isTexto && eds.filter((e) => e.source === c.source).length >= 2) { alert(t('edge.maxTwo')); return eds }
      return addEdge({ ...c, label, data: { etiqueta: label } }, eds)
    })
  }, [setEdges, nodes, t])
  const addNode = (type) => {
    const id = rid()
    const data = type === 'texto' ? { titulo: t('node.defaultTitle'), texto: '', final: false } : type === 'dado' ? { interpretacion: 'umbral' } : {}
    // centro del viewport actual (según cómo esté encuadrado el canvas)
    let pos = { x: 400, y: 300 }
    const el = canvasRef.current
    if (el && rf.screenToFlowPosition) {
      const r = el.getBoundingClientRect()
      const c = rf.screenToFlowPosition({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
      pos = { x: c.x - 95, y: c.y - 45 } // resto medio nodo para centrarlo
    }
    setNodes((ns) => [...ns, { id, type, position: pos, data }])
    setSelId(id)
  }
  // Auto-organiza el grafo por capas de izquierda a derecha; cada hijo queda estrictamente a la derecha de su padre.
  const autoLayout = () => {
    if (!nodes.length) return
    const XG = 600, YG = 176
    const ids = new Set(nodes.map((n) => n.id))
    const adj = {}
    for (const n of nodes) adj[n.id] = []
    for (const e of edges) if (ids.has(e.source) && ids.has(e.target)) adj[e.source].push(e.target)

    // 1) detectar aristas de retorno (ciclos, p.ej. bucles de combate) con DFS para romperlas
    const color = {} // undefined=blanco, 1=gris (en pila), 2=negro
    const back = new Set() // claves "src>tgt"
    const dfs = (u) => {
      color[u] = 1
      for (const v of adj[u]) {
        if (color[v] === 1) back.add(u + '>' + v)
        else if (color[v] === undefined) dfs(v)
      }
      color[u] = 2
    }
    dfs(inicio)
    for (const n of nodes) if (color[n.id] === undefined) dfs(n.id)

    // 2) DAG hacia adelante (sin aristas de retorno, sin duplicados) + padres
    const seen = new Set()
    const children = {}, parents = {}, indeg = {}
    for (const n of nodes) { children[n.id] = []; parents[n.id] = []; indeg[n.id] = 0 }
    for (const e of edges) {
      if (!ids.has(e.source) || !ids.has(e.target)) continue
      const k = e.source + '>' + e.target
      if (back.has(k) || seen.has(k)) continue
      seen.add(k)
      children[e.source].push(e.target); parents[e.target].push(e.source); indeg[e.target]++
    }

    // 3) capa por CAMINO MÁS LARGO (topológico Kahn) → forward edge ⇒ hijo a la derecha
    const layer = {}
    const queue = []
    for (const n of nodes) if (indeg[n.id] === 0) { layer[n.id] = 0; queue.push(n.id) }
    for (let i = 0; i < queue.length; i++) {
      const u = queue[i]
      for (const v of children[u]) {
        layer[v] = Math.max(layer[v] ?? 0, layer[u] + 1)
        if (--indeg[v] === 0) queue.push(v)
      }
    }

    // 4) agrupar por capa y ordenar por baricentro de padres (varias pasadas, reduce cruces)
    const byLayer = {}
    let maxL = 0
    for (const n of nodes) { const L = layer[n.id] ?? 0; (byLayer[L] || (byLayer[L] = [])).push(n.id); if (L > maxL) maxL = L }
    const pos = {}
    for (let L = 0; L <= maxL; L++) (byLayer[L] || []).forEach((id, i) => { pos[id] = { x: L * XG, y: i * YG } })
    for (let s = 0; s < 4; s++) {
      for (let L = 1; L <= maxL; L++) {
        const arr = byLayer[L]; if (!arr) continue
        const bary = {}
        for (const id of arr) {
          const ys = parents[id].map((p) => pos[p]?.y).filter((v) => v !== undefined)
          bary[id] = ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : pos[id].y
        }
        arr.sort((a, b) => bary[a] - bary[b])
        arr.forEach((id, i) => { pos[id].y = i * YG })
      }
    }

    // 5) centrar cada capa verticalmente
    const maxCount = Math.max(1, ...Object.values(byLayer).map((l) => l.length))
    for (let L = 0; L <= maxL; L++) {
      const arr = byLayer[L]; if (!arr) continue
      const offset = ((maxCount - arr.length) / 2) * YG
      arr.forEach((id, i) => { pos[id] = { x: L * XG, y: offset + i * YG } })
    }

    setNodes((ns) => ns.map((n) => (pos[n.id] ? { ...n, position: pos[n.id] } : n)))
    setSelId(null); setSelEdgeId(null)
    setTimeout(() => rf.fitView({ duration: 500, padding: 0.15 }), 60)
  }
  const sel = nodes.find((n) => n.id === selId) || null
  const selEdge = !sel && selEdgeId ? edges.find((e) => e.id === selEdgeId) || null : null
  const selEdgeSrcType = selEdge ? (nodes.find((n) => n.id === selEdge.source)?.type || 'texto') : null
  const outs = sel ? outEdges(st, sel.id) : []
  const opts = outs.map((e) => (e.data && e.data.etiqueta) || e.label || '—')
  const patchNode = (patch) => setNodes((ns) => ns.map((n) => (n.id === selId ? { ...n, data: { ...n.data, ...patch } } : n)))
  const patchNodeById = (id, patch) => setNodes((ns) => ns.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...patch } } : n)))
  const setEdgeData = (eid, patch) => setEdges((eds) => eds.map((e) => (e.id === eid ? { ...e, data: { ...e.data, ...patch } } : e)))
  const setEdgeLabel = (eid, val) => { const v = (val || '').replace(/\s+/g, ''); setEdges((eds) => eds.map((e) => (e.id === eid ? { ...e, label: v, data: { ...e.data, etiqueta: v } } : e))) }
  const delEdge = (eid) => setEdges((eds) => eds.filter((e) => e.id !== eid))
  const deleteSel = () => {
    if (!selId) return
    setEdges((eds) => eds.filter((e) => e.source !== selId && e.target !== selId))
    setNodes((ns) => ns.filter((n) => n.id !== selId))
    setSelId(null)
  }

  const q = query.trim().toLowerCase()
  const results = q ? nodes.filter((n) => n.type === 'texto' && (((n.data.titulo || '').toLowerCase().includes(q)) || ((n.data.texto || '').toLowerCase().includes(q)))).slice(0, 8) : []
  const goTo = (n) => { setSelId(n.id); setQuery(''); rf.setCenter(n.position.x + 95, n.position.y + 45, { zoom: 1.2, duration: 400 }) }

  // Delete: elimina el elemento seleccionado · Espacio: centra el canvas en el nodo seleccionado
  useEffect(() => {
    const onKey = (e) => {
      const el = document.activeElement
      const tag = el && el.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el && el.isContentEditable)) return
      const ctrl = e.ctrlKey || e.metaKey
      const k = e.key.toLowerCase()
      if (ctrl && k === 'c') {
        const n = nodes.find((x) => x.id === selId)
        if (n) clipRef.current = { type: n.type, data: JSON.parse(JSON.stringify(n.data || {})), position: n.position }
      } else if (ctrl && k === 'v') {
        if (clipRef.current) {
          e.preventDefault()
          const id = rid()
          let pos = { x: (clipRef.current.position?.x ?? 240) + 40, y: (clipRef.current.position?.y ?? 200) + 40 }
          const el = canvasRef.current
          const m = mouseRef.current
          if (el && rf.screenToFlowPosition) {
            const r = el.getBoundingClientRect()
            // en el ratón si está dentro del canvas; si no, en el centro del encuadre actual
            const pt = m.inside ? { x: m.x, y: m.y } : { x: r.left + r.width / 2, y: r.top + r.height / 2 }
            const c = rf.screenToFlowPosition(pt)
            pos = { x: c.x - 95, y: c.y - 45 } // centrar el nodo bajo el punto
          }
          setNodes((ns) => [...ns, { id, type: clipRef.current.type, position: pos, data: JSON.parse(JSON.stringify(clipRef.current.data || {})) }])
          setSelId(id); setSelEdgeId(null)
        }
      } else if (e.key === 'Delete') {
        if (selId) { e.preventDefault(); deleteSel() }
        else if (selEdgeId) { e.preventDefault(); delEdge(selEdgeId); setSelEdgeId(null) }
      } else if (e.code === 'Space') {
        const n = nodes.find((x) => x.id === selId)
        if (n) { e.preventDefault(); rf.setCenter(n.position.x + 95, n.position.y + 45, { zoom: 1.2, duration: 400 }) }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selId, selEdgeId, nodes, rf]) // eslint-disable-line react-hooks/exhaustive-deps

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify({ id: storyId, meta, inicio, stats, items, nodes, edges }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = (meta.titulo ? meta.titulo.replace(/\s+/g, '-').toLowerCase() : 'historia') + '.egoo.json'
    a.click(); URL.revokeObjectURL(a.href)
  }
  const usb = async () => {
    if (!('serial' in navigator)) { alert(t('usb.unsupported')); return }
    try {
      const port = await navigator.serial.requestPort(); await port.open({ baudRate: 115200 })
      const w = port.writable.getWriter()
      await w.write(new TextEncoder().encode('PUT ' + JSON.stringify({ id: storyId, meta, inicio, stats, items, nodes, edges }) + '\n'))
      w.releaseLock(); await port.close(); alert(t('usb.sent'))
    } catch { alert(t('usb.error')) }
  }

  const genCombat = (o) => {
    const vital = stats.find((s) => s.vital)
    const enemyStat = { id: rid('s'), nombre: o.enemy + ' PV', inicial: o.enemyHp, max: o.enemyHp, visible: false, vital: false }
    const P = { x: 360, y: 380 }
    const round = { id: rid(), type: 'texto', position: { x: P.x, y: P.y }, data: { titulo: o.enemy, texto: o.enemy + '…' } }
    const check = { id: rid(), type: 'random', position: { x: P.x + 230, y: P.y }, data: {} } // router auto (1 salida activa por condición)
    const atkDice = { id: rid(), type: 'dado', position: { x: P.x + 470, y: P.y - 80 }, data: { interpretacion: 'umbral' } }
    const enemyDice = { id: rid(), type: 'dado', position: { x: P.x + 470, y: P.y + 120 }, data: { interpretacion: 'umbral' } }
    const win = { id: rid(), type: 'texto', position: { x: P.x + 700, y: P.y - 120 }, data: { titulo: t('combat.win'), texto: t('combat.win'), final: false } }
    const lose = { id: rid(), type: 'texto', position: { x: P.x + 700, y: P.y + 200 }, data: { titulo: t('combat.lose'), texto: t('combat.lose'), final: true } }
    const E = (source, target, extra = {}) => ({ id: 'e' + rid(), source, target, ...extra })
    const newEdges = [
      E(round.id, check.id, { label: o.actionAtk, data: { etiqueta: o.actionAtk } }),
      // check (random auto): si PV enemigo <= 0 -> victoria; si no -> resolver ataque
      E(check.id, win.id, { data: { condiciones: [{ tipo: 'stat', stat: enemyStat.id, op: '<=', val: 0 }] } }),
      E(check.id, atkDice.id, { data: { condiciones: [{ tipo: 'stat', stat: enemyStat.id, op: '>', val: 0 }] } }),
      E(atkDice.id, enemyDice.id, { data: { diceOp: '>=', diceVal: o.threshold, efectos: [{ tipo: 'stat', stat: enemyStat.id, op: 'add', val: -o.dmgToEnemy }] } }),
      E(atkDice.id, enemyDice.id, { data: { diceOp: '<', diceVal: o.threshold } }),
      E(enemyDice.id, round.id, { data: { diceOp: '>=', diceVal: 1, efectos: vital ? [{ tipo: 'stat', stat: vital.id, op: 'add', val: -o.dmgToYou }] : [] } }),
    ]
    setStats((s) => [...s, enemyStat])
    setNodes((ns) => [...ns, round, check, atkDice, enemyDice, win, lose])
    setEdges((es) => [...es, ...newEdges])
    setModal(null); setSelId(round.id)
  }

  const problems = validate(st, t)

  // orden de lectura (BFS desde el inicio); las inalcanzables van al final
  const [order, unreachSet] = useMemo(() => {
    const seen = new Set(); const q = [inicio]; const out = []
    while (q.length) {
      const id = q.shift()
      if (!id || seen.has(id) || !nodes.some((n) => n.id === id)) continue
      seen.add(id); out.push(id)
      for (const e of edges.filter((x) => x.source === id)) q.push(e.target)
    }
    const un = new Set()
    for (const n of nodes) if (!seen.has(n.id)) { out.push(n.id); un.add(n.id) }
    return [out, un]
  }, [nodes, edges, inicio])

  // escenas: marcar inicio (sin handle izq); las finales ya ocultan el handle der por data.final
  const rfNodes = useMemo(
    () => nodes.map((n) => (n.type === 'texto' ? { ...n, data: { ...n.data, _start: n.id === inicio } } : n)),
    [nodes, inicio],
  )
  // aristas de dado: mostrar la condición definida en el dado como etiqueta (no editable)
  const rfEdges = useMemo(() => edges.map((e) => {
    const src = nodes.find((n) => n.id === e.source)
    if (!src || src.type !== 'dado') return e
    const interp = src.data.interpretacion || 'umbral'
    const d = e.data || {}
    let label
    if (interp === 'umbral') label = (d.diceOp || '>=') + (d.diceVal ?? 4)
    else if (interp === 'cara' && (d.faces || []).length) label = [...d.faces].sort((a, b) => a - b).join(',')
    return { ...e, label }
  }), [edges, nodes])

  return (
    <div className="studio">
      <aside className="rail">
        <div className="rail-sec scenes">
          <div className="rail-h">
            <span>{t('rail.scenes')} <span className="count">{nodes.filter((n) => n.type === 'texto').length}</span></span>
            <button className="rail-edit" onClick={() => addNode('texto')} title={t('rail.newScene')}>+</button>
          </div>
          <ul className="scene-list">
            {nodes.filter((n) => n.type === 'texto').map((n) => (
              <li key={n.id} className={n.id === selId ? 'on' : ''} onClick={() => goTo(n)}>
                {n.id === inicio && <span className="badge-start" title={t('rail.start')}>▸</span>}
                <span className="sl-name">{n.data.titulo || t('node.defaultTitle')}</span>
                {n.data.final && <span className="badge-final">■</span>}
              </li>
            ))}
          </ul>
        </div>
        <div className="rail-sec">
          <div className="rail-h">{t('settings.stats')} <button className="rail-edit" onClick={() => setModal('stats')} title={t('rail.manage')}>✎</button></div>
          <ul className="mini-list">
            {stats.length ? stats.map((s) => (
              <li key={s.id}>
                <span className="ml-name">{s.nombre}</span>
                <span className="ml-val">{s.inicial}/{s.max}{s.vital ? ' ·V' : ''}</span>
              </li>
            )) : <li className="dim">—</li>}
          </ul>
        </div>
        <div className="rail-sec">
          <div className="rail-h">{t('settings.items')} <button className="rail-edit" onClick={() => setModal('items')} title={t('rail.manage')}>✎</button></div>
          <ul className="mini-list">
            {items.length ? items.map((i) => (<li key={i.id}><span className="ml-name">{i.nombre}</span></li>)) : <li className="dim">—</li>}
          </ul>
        </div>
      </aside>
      <header className="toolbar">
          <button className="btn ghost sm" onClick={back} title={t('common.back')}>←</button>
          <button className="story-name" onClick={() => setModal('meta')} title={t('tb.meta')}>
            {meta.titulo || t('lib.untitled')}
          </button>
          <button className="btn ghost sm" onClick={undo} disabled={!(pastRef.current.length || histTimer.current)} title={t('tb.undo')}>↶</button>
          <button className="btn ghost sm" onClick={redo} disabled={!futureRef.current.length} title={t('tb.redo')}>↷</button>
          {view === 'graph' && (
            <button className="btn ghost sm" onClick={autoLayout} title={t('tb.tidy')}>
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="2" y="9" width="6" height="6" rx="1" /><rect x="15" y="3" width="7" height="5" rx="1" /><rect x="15" y="16" width="7" height="5" rx="1" /><path d="M8 12h4M12 12v-6.5h3M12 12v6.5h3" />
              </svg>
              <span>{t('tb.tidy')}</span>
            </button>
          )}
          <div className="view-toggle">
            <button className={view === 'graph' ? 'on' : ''} onClick={() => setView('graph')}>{t('tb.graph')}</button>
            <button className={view === 'write' ? 'on' : ''} onClick={() => setView('write')}>{t('tb.write')}</button>
          </div>
          <div className="search-box">
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('search.ph')} aria-label={t('search.ph')} />
            {q && (
              <ul className="search-results">
                {results.length === 0 ? <li className="search-none">{t('search.none')}</li>
                  : results.map((n) => (
                    <li key={n.id} onClick={() => goTo(n)}>
                      <div className="sr-title">{n.data.titulo || t('node.defaultTitle')}</div>
                      {n.data.texto && <div className="sr-snippet">{n.data.texto}</div>}
                    </li>
                  ))}
              </ul>
            )}
          </div>
          <div className="tools">
            <button className={'btn ghost' + (problems.length ? ' has-warn' : '')} onClick={() => setModal('problems')}>{t('tb.check')}{problems.length ? ' (' + problems.length + ')' : ''}</button>
            <span className="sep" />
            <button className="btn ghost" onClick={exportJSON}>{t('tb.export')}</button>
            <button className="btn ghost" onClick={usb}>{t('tb.usb')}</button>
            <span className="sep" />
            <button className="btn" onClick={save} disabled={!canSave || saving}>{dirty ? t('common.save') : t('common.saved')}</button>
            <LanguageSwitcher />
          </div>
        </header>
        {view === 'graph' ? (
        <div className="canvas" ref={canvasRef}
          onMouseMove={(e) => { mouseRef.current = { x: e.clientX, y: e.clientY, inside: true } }}
          onMouseLeave={() => { mouseRef.current.inside = false }}>
          <ReactFlow nodes={rfNodes} edges={rfEdges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
            onConnect={onConnect} nodeTypes={nodeTypes} onNodeClick={(_, n) => { setSelId(n.id); setSelEdgeId(null) }}
            onEdgeClick={(_, e) => { const src = nodes.find((n) => n.id === e.source); if (src && src.type === 'dado') { setSelId(src.id); setSelEdgeId(null) } else { setSelEdgeId(e.id); setSelId(null) } }}
            onPaneClick={() => { setSelId(null); setSelEdgeId(null) }} fitView maxZoom={1} proOptions={{ hideAttribution: true }}
            defaultEdgeOptions={{ labelBgPadding: [10, 6], labelBgBorderRadius: 16 }}>
            <Background gap={18} size={1} color="rgba(24,23,20,.10)" />
            <MiniMap pannable zoomable />
            <Controls />
          </ReactFlow>
          <div className="fab">
            <button className="fab-btn" onClick={() => setAddOpen((o) => !o)}>{t('tb.add')} <span className="fab-ico">{addOpen ? '✕' : '+'}</span></button>
            {addOpen && (
              <div className="fab-menu">
                <button onClick={() => { addNode('texto'); setAddOpen(false) }}>{t('tb.addScene')}</button>
                <button onClick={() => { addNode('dado'); setAddOpen(false) }}>{t('tb.addDice')}</button>
                <button onClick={() => { addNode('random'); setAddOpen(false) }}>{t('tb.addRandom')}</button>
                <button onClick={() => { setModal('combat'); setAddOpen(false) }}>{t('tb.combat')}</button>
              </div>
            )}
          </div>
        </div>
        ) : (
          <WriteView story={st} order={order} unreachSet={unreachSet} nodeTitle={nodeTitle}
            onPatch={patchNodeById} onEdgeLabel={setEdgeLabel} t={t} />
        )}

      <aside className="side">
        <section className="inspector">
          {selEdge ? (
            <div className="fields">
              <label>{t('edge.title')}</label>
              <p className="hint">{t('edge.from')}: <b>{nodeTitle(selEdge.source)}</b> → {nodeTitle(selEdge.target)}</p>
              <EdgeCard edge={selEdge} sourceType={selEdgeSrcType} story={st} nodeTitle={nodeTitle} t={t}
                onData={(p) => setEdgeData(selEdge.id, p)} onLabel={(v) => setEdgeLabel(selEdge.id, v)} onDel={() => { delEdge(selEdge.id); setSelEdgeId(null) }} />
              {selEdgeSrcType === 'texto' && <p className="hint">{t('edge.oneWord')}</p>}
              <Button danger block className="block" onClick={() => { delEdge(selEdge.id); setSelEdgeId(null) }}>{t('insp.delEdge')}</Button>
            </div>
          ) : !sel ? (
            <div className="empty">
              <p>{t('insp.emptyMain', { b: (c) => <b>{c}</b> })}</p>
              <p>{t('insp.emptyHint')}</p>
            </div>
          ) : sel.type === 'random' ? (
            <div className="fields">
              <label>{t('node.random')}</label>
              <p className="rnd-note">{t('insp.randomInfo')}</p>
              <label>{t('insp.options')}</label>
              {outs.length ? outs.map((e) => (
                <EdgeCard key={e.id} edge={e} sourceType="random" story={st} nodeTitle={nodeTitle} t={t} onData={(p) => setEdgeData(e.id, p)} onLabel={() => {}} onDel={() => delEdge(e.id)} />
              )) : <p className="hint">{t('insp.noOptions')}</p>}
            </div>
          ) : sel.type === 'dado' ? (
            <div className="fields">
              <label>{t('node.dice')} · d6</label>
              <Select value={sel.data.interpretacion || 'umbral'} onChange={(v) => patchNode({ interpretacion: v })}
                options={[{ value: 'umbral', label: t('dice.threshold') }, { value: 'cara', label: t('dice.face') }, { value: 'valor', label: t('dice.value') }]} />
              {sel.data.interpretacion === 'valor' && (
                <>
                  <label>{t('dice.intoStat')}</label>
                  <Select value={sel.data.intoStat || ''} onChange={(v) => patchNode({ intoStat: v })}
                    options={[{ value: '', label: '—' }, ...stats.map((s) => ({ value: s.id, label: s.nombre }))]} />
                </>
              )}
              <label>{t('insp.options')}</label>
              {outs.length ? outs.map((e) => (
                <EdgeCard key={e.id} edge={e} sourceType="dado" story={st} nodeTitle={nodeTitle} t={t} onData={(p) => setEdgeData(e.id, p)} onLabel={() => {}} onDel={() => delEdge(e.id)} />
              )) : <p className="hint">{t('insp.noOptions')}</p>}
            </div>
          ) : (
            <div className="fields">
              <label>{t('insp.title')}</label>
              <Input value={sel.data.titulo || ''} onChange={(e) => patchNode({ titulo: e.target.value })} placeholder={t('insp.titlePh')} />
              <label>{t('insp.text')}</label>
              <TextArea value={sel.data.texto || ''} onChange={(e) => patchNode({ texto: e.target.value })} rows={5} placeholder={t('insp.textPh')} />
              {sel.id !== inicio && <Checkbox checked={!!sel.data.final} onChange={(e) => patchNode({ final: e.target.checked })}>{t('insp.final')}</Checkbox>}
              {(outs.length || !sel.data.final) && <label>{t('insp.options')}</label>}
              {outs.length ? outs.map((e) => (
                <EdgeCard key={e.id} edge={e} sourceType="texto" story={st} nodeTitle={nodeTitle} t={t} onData={(p) => setEdgeData(e.id, p)} onLabel={(v) => setEdgeLabel(e.id, v)} onDel={() => delEdge(e.id)} />
              )) : (!sel.data.final && <p className="hint">{t('insp.noOptions')}</p>)}
            </div>
          )}
          {sel && <Button danger block className="block" onClick={deleteSel}>{t('insp.delNode')}</Button>}
        </section>

        <section className="sim">
          <div className="sim-title">
            <span>{t('sim.title')}</span>
            <button className="btn ghost sm" onClick={() => setPlayId(sel && sel.type === 'texto' ? sel.id : inicio)}>{t('sim.play')}</button>
          </div>
          <div className="sim-body">
            <DeviceSim key={(playId || inicio) + ':' + stats.map((s) => s.id).join(',')} story={st} startId={playId || inicio} />
          </div>
        </section>
      </aside>

      {modal === 'meta' && (
        <MetaModal initial={meta} taken={taken} storyId={storyId} t={t}
          onClose={() => setModal(null)}
          onSave={(d) => { setMeta(d); setModal(null) }} />
      )}

      {modal === 'stats' && (
        <StatsModal initial={stats} nodes={nodes} t={t}
          onClose={() => setModal(null)}
          onSave={(v) => { setStats(v); setModal(null) }} />
      )}

      {modal === 'items' && (
        <ItemsModal initial={items} t={t}
          onClose={() => setModal(null)}
          onSave={(v) => { setItems(v); setModal(null) }} />
      )}

      {modal === 'problems' && (
        <Modal title={t('problems.title')} onClose={() => setModal(null)}>
          {problems.length ? (
            <ul className="probs">
              {problems.map((p, i) => {
                const n = p.nodeId ? nodes.find((x) => x.id === p.nodeId) : null
                return n
                  ? <li key={i} className={p.level + ' clickable'} role="button" tabIndex={0}
                      onClick={() => { goTo(n); setModal(null) }}
                      onKeyDown={(e) => { if (e.key === 'Enter') { goTo(n); setModal(null) } }}>{p.msg}</li>
                  : <li key={i} className={p.level}>{p.msg}</li>
              })}
            </ul>
          ) : <p className="ok">{t('problems.none')}</p>}
          <div className="modal-actions">
            <Button type="primary" onClick={() => setModal(null)}>{t('common.close')}</Button>
          </div>
        </Modal>
      )}

      {modal === 'combat' && <CombatModal t={t} stats={stats} onClose={() => setModal(null)} onGen={genCombat} />}
    </div>
  )
}

function EditorLoader({ storyId, onBack }) {
  const intl = useIntl()
  const [story, setStory] = useState(null)
  useEffect(() => { getStory(storyId).then((s) => setStory(s ? migrate(s, intl) : null)) }, [storyId, intl])
  if (!story) return <div className="loading">…</div>
  return (
    <ReactFlowProvider>
      <EditorInner key={storyId} story={story} onBack={onBack} />
    </ReactFlowProvider>
  )
}

export default function StudioApp() {
  const [openId, setOpenId] = useState(null)
  return openId
    ? <EditorLoader storyId={openId} onBack={() => setOpenId(null)} />
    : <Library onOpen={setOpenId} />
}
