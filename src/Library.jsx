import { useEffect, useRef, useState } from 'react'
import { useIntl } from 'react-intl'
import { Button, Input } from 'antd'
import { defaultStory, migrate } from './lib.js'
const { TextArea } = Input
import { listStories, createStory, deleteStory, titleTaken } from './api.js'
import { LanguageSwitcher } from './i18n.jsx'
import { Modal, TagChips } from './ui.jsx'

export default function Library({ onOpen }) {
  const intl = useIntl()
  const t = (id, v) => intl.formatMessage({ id }, v)
  const [rows, setRows] = useState(null)
  const [creating, setCreating] = useState(false)
  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')
  const [tags, setTags] = useState([])
  const [err, setErr] = useState('')
  const [deleting, setDeleting] = useState(null)
  const fileRef = useRef(null)

  const refresh = () => listStories().then(setRows)
  useEffect(() => { refresh() }, [])

  // Importar una historia desde un .egoo.json → crea una historia nueva y la abre
  const importFile = async (file) => {
    try {
      const s = migrate(JSON.parse(await file.text()), intl)
      if (!(s.meta.titulo || '').trim()) s.meta.titulo = t('lib.untitled')
      if (await titleTaken(s.meta.titulo, null)) s.meta.titulo = s.meta.titulo + ' (import)'
      await createStory(s)
      refresh()
    } catch { alert(t('import.err')) }
  }

  const openNew = () => { setTitle(''); setDesc(''); setTags([]); setErr(''); setCreating(true) }

  const create = async () => {
    const tt = title.trim()
    if (!tt) { setErr(t('lib.needTitle')); return }
    if (await titleTaken(tt, null)) { setErr(t('lib.dupTitle')); return }
    const base = defaultStory(intl)
    base.meta.titulo = tt
    base.meta.descripcion = desc.trim()
    base.meta.tags = tags
    const s = await createStory(base)
    onOpen(s.id)
  }

  const askDelete = (e, row) => { e.stopPropagation(); setDeleting(row) }
  const confirmDelete = async () => {
    if (!deleting) return
    await deleteStory(deleting.id)
    setDeleting(null)
    refresh()
  }

  return (
    <div className="lib">
      <header className="lib-bar">
        <span className="brand">Egoo <b>Studio</b></span>
        <div className="tools"><LanguageSwitcher /></div>
      </header>

      <div className="lib-body">
        <div className="lib-head">
          <h1>{t('lib.title')}</h1>
          <div className="lib-actions">
            <Button onClick={() => fileRef.current?.click()}>{t('tb.import')}</Button>
            <Button type="primary" onClick={openNew}>{t('lib.new')}</Button>
            <input ref={fileRef} type="file" accept=".json,application/json" style={{ display: 'none' }}
              onChange={(e) => { if (e.target.files[0]) importFile(e.target.files[0]); e.target.value = '' }} />
          </div>
        </div>

        {rows === null ? (
          <p className="hint">…</p>
        ) : rows.length === 0 ? (
          <div className="lib-empty">
            <p>{t('lib.emptyMain')}</p>
            <button className="btn" onClick={openNew}>{t('lib.new')}</button>
          </div>
        ) : (
          <div className="lib-grid">
            {rows.map((r) => (
              <div key={r.id} className="story-card" role="button" tabIndex={0}
                onClick={() => onOpen(r.id)}
                onKeyDown={(e) => { if (e.key === 'Enter') onOpen(r.id) }}>
                <div className="sc-title">{r.title || t('lib.untitled')}</div>
                {r.description && <div className="sc-desc">{r.description}</div>}
                {r.tags && r.tags.length > 0 && (
                  <div className="sc-tags">{r.tags.map((k) => <span key={k} className="sc-tag">{t('tag.' + k)}</span>)}</div>
                )}
                <button className="sc-del" title={t('common.delete')} onClick={(e) => askDelete(e, r)}>
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 6h18" /><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {creating && (
        <Modal title={t('lib.new')} onClose={() => setCreating(false)}>
          <div className="form">
            <label>{t('meta.title')}
              <Input autoFocus value={title} onChange={(e) => { setTitle(e.target.value); setErr('') }} placeholder={t('meta.title')} />
            </label>
            <label>{t('meta.desc')}
              <TextArea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder={t('lib.descPh')} />
            </label>
            <div className="tags-field">
              <span className="tags-l">{t('meta.tags')}</span>
              <TagChips value={tags} onChange={setTags} t={t} />
            </div>
            {err && <p className="hint warn">{err}</p>}
            <div className="modal-actions">
              <Button onClick={() => setCreating(false)}>{t('common.cancel')}</Button>
              <Button type="primary" onClick={create}>{t('lib.create')}</Button>
            </div>
          </div>
        </Modal>
      )}

      {deleting && (
        <Modal title={t('common.delete')} onClose={() => setDeleting(null)}>
          <p>{t('lib.delConfirm')}</p>
          <p className="hint"><b>{deleting.title || t('lib.untitled')}</b></p>
          <div className="modal-actions">
            <Button onClick={() => setDeleting(null)}>{t('common.cancel')}</Button>
            <Button danger type="primary" onClick={confirmDelete}>{t('common.delete')}</Button>
          </div>
        </Modal>
      )}
    </div>
  )
}
