import { useEffect, useState } from 'react'
import { useIntl } from 'react-intl'
import { wrapLines, LINES_PER_PAGE, nodeById, outEdges, edgeAvailable, initState, choose } from './lib.js'

export default function DeviceSim({ story, startId }) {
  const intl = useIntl()
  const t = (id, v) => intl.formatMessage({ id }, v)
  const [rt, setRt] = useState(() => initState(story, startId))
  const [off, setOff] = useState(0) // desplazamiento en líneas (scroll línea a línea, como el device)
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    setRt(initState(story, startId))
    setOff(0)
    setMenu(false)
  }, [startId]) // reinicia al cambiar el nodo de arranque

  const node = nodeById(story, rt.current)
  const isFinal = !!(node && node.type === 'texto' && node.data.final)
  const avail = node && node.type === 'texto' ? outEdges(story, node.id).filter((e) => edgeAvailable(rt, e)) : []
  const ended = rt.ended || rt.dead || isFinal || (node && node.type === 'texto' && avail.length === 0)
  const allLines = wrapLines(node ? node.data.texto || '' : '')
  const maxOff = Math.max(0, allLines.length - LINES_PER_PAGE)
  const off2 = Math.min(off, maxOff)
  const rows = allLines.slice(off2, off2 + LINES_PER_PAGE)
  while (rows.length < LINES_PER_PAGE) rows.push('')
  const canScroll = allLines.length > LINES_PER_PAGE
  const shown = avail.slice(0, 2)
  const visibles = story.stats.filter((s) => s.visible).slice(0, 2)

  const pick = (e) => { setRt(choose(story, rt, e)); setOff(0) }
  const restart = () => { setRt(initState(story, startId)); setOff(0); setMenu(false) }

  return (
    <div className="sim-wrap">
      <div className="dp-screen sim-screen">
        <div className="dp-stat">
          {visibles.length ? (
            visibles.map((s) => (
              <span key={s.id}>{(s.nombre || '?').slice(0, 7)}:{rt.stats[s.id] ?? 0}</span>
            ))
          ) : (
            <span className="dp-dim">·</span>
          )}
        </div>

        {menu ? (
          <div className="dp-text sim-menu">
            <div className="sm-h">{t('sim.stats')}</div>
            {story.stats.length ? (
              story.stats.map((s) => <div key={s.id}>{s.nombre}: {rt.stats[s.id] ?? 0}/{s.max}</div>)
            ) : (
              <div className="dp-dim">—</div>
            )}
            <div className="sm-h">{t('sim.inventory')}</div>
            {story.items.filter((i) => rt.items[i.id]).length ? (
              story.items.filter((i) => rt.items[i.id]).map((i) => <div key={i.id}>· {i.nombre}</div>)
            ) : (
              <div className="dp-dim">—</div>
            )}
          </div>
        ) : (
          <div className="dp-text">
            {rows.map((l, i) => (
              <div key={i}>{l || ' '}</div>
            ))}
          </div>
        )}

        <div className="dp-opts">
          {ended ? (
            <span>— {t('sim.end')} —</span>
          ) : shown.length ? (
            <>
              {shown.length === 1 && <span className="opt-spacer" aria-hidden="true" />}
              {shown.map((e) => (
                <button key={e.id} className="opt-btn" onClick={() => pick(e)}>
                  {(e.data && e.data.etiqueta) || e.label || '—'}
                </button>
              ))}
            </>
          ) : (
            <span className="dp-dim">·</span>
          )}
        </div>

        {!menu && !ended && canScroll && <span className="sim-caret">{off2 < maxOff ? '▾' : '▴'}</span>}
      </div>

      <div className="sim-ctrls">
        {canScroll && !menu && !ended && (
          <div className="sim-pg">
            <button onClick={() => setOff((o) => Math.max(0, o - 1))} disabled={off2 === 0}>▲</button>
            <button onClick={() => setOff((o) => Math.min(maxOff, o + 1))} disabled={off2 === maxOff}>▼</button>
          </div>
        )}
        <button className="btn ghost sm" onClick={() => setMenu((m) => !m)}>{t('sim.menu')}</button>
        <button className="btn ghost sm" onClick={restart}>{t('sim.restart')}</button>
      </div>
    </div>
  )
}
