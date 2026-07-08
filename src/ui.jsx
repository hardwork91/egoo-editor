import { Modal as AntModal } from 'antd'
import { TAGS, MAX_TAGS } from './lib.js'

// Modal Egoo montado sobre antd: no cierra al hacer click fuera (maskClosable=false),
// sin footer propio (cada modal trae sus botones Guardar/Cancelar).
export function Modal({ title, onClose, children, wide }) {
  return (
    <AntModal
      open
      title={title}
      onCancel={onClose}
      footer={null}
      maskClosable={false}
      centered
      width={wide ? 640 : 460}
    >
      {children}
    </AntModal>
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
