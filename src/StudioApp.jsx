import { useCallback, useEffect, useState } from 'react'
import { useIntl } from 'react-intl'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  useNodesState,
  useEdgesState,
  addEdge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { LanguageSwitcher } from './i18n.jsx'

const LS_KEY = 'egoo_studio_v1'
const rid = () => 'n' + Math.random().toString(36).slice(2, 8)

function loadInitial(intl) {
  try {
    const s = JSON.parse(localStorage.getItem(LS_KEY))
    if (s && Array.isArray(s.nodes)) return s
  } catch {
    /* ignore */
  }
  return {
    nodes: [
      {
        id: 'inicio',
        type: 'texto',
        position: { x: 240, y: 160 },
        data: {
          titulo: intl.formatMessage({ id: 'node.startTitle' }),
          texto: intl.formatMessage({ id: 'node.startText' }),
        },
      },
    ],
    edges: [],
  }
}

// --- Nodo de texto (custom) ---
function TextNode({ data, selected }) {
  const intl = useIntl()
  return (
    <div className={'node-card' + (selected ? ' sel' : '')}>
      <Handle type="target" position={Position.Left} />
      <div className="node-title">{data.titulo || intl.formatMessage({ id: 'node.defaultTitle' })}</div>
      <div className="node-text">{data.texto ? data.texto : intl.formatMessage({ id: 'node.empty' })}</div>
      <Handle type="source" position={Position.Right} />
    </div>
  )
}

const nodeTypes = { texto: TextNode }

export default function StudioApp() {
  const intl = useIntl()
  const t = useCallback((id, values) => intl.formatMessage({ id }, values), [intl])

  const [init] = useState(() => loadInitial(intl))
  const [nodes, setNodes, onNodesChange] = useNodesState(init.nodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(init.edges)
  const [selId, setSelId] = useState(null)

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ nodes, edges }))
    } catch {
      /* ignore */
    }
  }, [nodes, edges])

  const onConnect = useCallback(
    (c) => {
      const label = t('edge.defaultLabel')
      setEdges((eds) => addEdge({ ...c, label, data: { etiqueta: label } }, eds))
    },
    [setEdges, t],
  )

  const addNode = useCallback(() => {
    const id = rid()
    setNodes((ns) => [
      ...ns,
      {
        id,
        type: 'texto',
        position: { x: 320 + Math.random() * 160, y: 220 + Math.random() * 140 },
        data: { titulo: t('node.defaultTitle'), texto: '' },
      },
    ])
    setSelId(id)
  }, [setNodes, t])

  const sel = nodes.find((n) => n.id === selId) || null
  const updateSel = (patch) =>
    setNodes((ns) => ns.map((n) => (n.id === selId ? { ...n, data: { ...n.data, ...patch } } : n)))
  const deleteSel = () => {
    if (!selId) return
    setEdges((eds) => eds.filter((e) => e.source !== selId && e.target !== selId))
    setNodes((ns) => ns.filter((n) => n.id !== selId))
    setSelId(null)
  }

  return (
    <div className="studio">
      {/* GRAFO */}
      <div className="graph">
        <header className="toolbar">
          <span className="brand">Egoo <b>Studio</b></span>
          <div className="tools">
            <button className="btn" onClick={addNode}>{t('tb.addScene')}</button>
            <button className="btn ghost" onClick={deleteSel} disabled={!selId}>{t('tb.delete')}</button>
            <LanguageSwitcher />
          </div>
        </header>
        <div className="canvas">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            onNodeClick={(_, n) => setSelId(n.id)}
            onPaneClick={() => setSelId(null)}
            fitView
            proOptions={{ hideAttribution: true }}
          >
            <Background gap={18} size={1} color="rgba(24,23,20,.10)" />
            <MiniMap pannable zoomable />
            <Controls />
          </ReactFlow>
        </div>
      </div>

      {/* PANEL DERECHO: escribir (arriba) + simular (abajo) */}
      <aside className="side">
        <section className="inspector">
          {sel ? (
            <div className="fields">
              <label>{t('insp.title')}</label>
              <input
                value={sel.data.titulo || ''}
                onChange={(e) => updateSel({ titulo: e.target.value })}
                placeholder={t('insp.titlePh')}
              />
              <label>{t('insp.text')}</label>
              <textarea
                value={sel.data.texto || ''}
                onChange={(e) => updateSel({ texto: e.target.value })}
                rows={9}
                placeholder={t('insp.textPh')}
              />
              <p className="hint">{t('insp.hint')}</p>
            </div>
          ) : (
            <div className="empty">
              <p>{t('insp.emptyMain', { b: (c) => <b>{c}</b> })}</p>
              <p>{t('insp.emptyHint')}</p>
            </div>
          )}
        </section>
        <section className="sim">
          <div className="sim-title">{t('sim.title')}</div>
          <div className="sim-body">{t('sim.body')}</div>
        </section>
      </aside>
    </div>
  )
}
