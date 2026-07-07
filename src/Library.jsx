import { useEffect, useState } from 'react'
import { useIntl } from 'react-intl'
import { defaultStory } from './lib.js'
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

  const refresh = () => listStories().then(setRows)
  useEffect(() => { refresh() }, [])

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

  const remove = async (e, id) => {
    e.stopPropagation()
    if (!confirm(t('lib.delConfirm'))) return
    await deleteStory(id)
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
          <button className="btn" onClick={openNew}>{t('lib.new')}</button>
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
                <button className="sc-del" title={t('common.delete')} onClick={(e) => remove(e, r.id)}>✕</button>
              </div>
            ))}
          </div>
        )}
      </div>

      {creating && (
        <Modal title={t('lib.new')} onClose={() => setCreating(false)}>
          <div className="form">
            <label>{t('meta.title')}
              <input autoFocus value={title} onChange={(e) => { setTitle(e.target.value); setErr('') }} placeholder={t('meta.title')} />
            </label>
            <label>{t('meta.desc')}
              <textarea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder={t('lib.descPh')} />
            </label>
            <div className="tags-field">
              <span className="tags-l">{t('meta.tags')}</span>
              <TagChips value={tags} onChange={setTags} t={t} />
            </div>
            {err && <p className="hint warn">{err}</p>}
            <div className="modal-actions">
              <button className="btn ghost" onClick={() => setCreating(false)}>{t('common.cancel')}</button>
              <button className="btn" onClick={create}>{t('lib.create')}</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
