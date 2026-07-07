import { useEffect } from 'react'
import { TAGS, MAX_TAGS } from './lib.js'

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="modal-back">
      <div className={'modal' + (wide ? ' wide' : '')}>
        <header className="modal-h">
          <span>{title}</span>
          <button className="x" onClick={onClose} aria-label="close">✕</button>
        </header>
        <div className="modal-b">{children}</div>
      </div>
    </div>
  )
}

// Selector de tags (hasta MAX_TAGS chips de una lista predefinida)
export function TagChips({ value, onChange, t }) {
  const val = value || []
  const toggle = (k) => {
    if (val.includes(k)) onChange(val.filter((x) => x !== k))
    else if (val.length < MAX_TAGS) onChange([...val, k])
  }
  return (
    <div className="chips">
      {TAGS.map((k) => {
        const on = val.includes(k)
        const dis = !on && val.length >= MAX_TAGS
        return (
          <button key={k} type="button" className={'chip' + (on ? ' on' : '')} disabled={dis} onClick={() => toggle(k)}>
            {t('tag.' + k)}
          </button>
        )
      })}
    </div>
  )
}
