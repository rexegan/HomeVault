import { useState } from 'react'
import Sheet from './Sheet.jsx'
import { Icon } from '../lib/icons.jsx'
import { saveFile, deleteFile } from '../lib/db.js'
import { Select, TextField } from './FinishesForm.jsx'
import MultiSelect from './MultiSelect.jsx'
import FileThumb from './FileThumb.jsx'
import { POISON_CONTROL } from '../lib/roomKits.js'
import { fieldsOf, listOfBy, k as listKey } from '../lib/lists.js'

// One room's medicine cabinet, chemicals shelf or safe: the list of what is in
// it, and the form for adding or changing one thing. Which fields appear comes
// from the kit definition in lib/roomKits.js.
const dollars = (n) => '$' + Math.round(n).toLocaleString()

export default function RoomKit({ kit, area, entries = [], today, onSave, onDelete, onClose }) {
  const [editing, setEditing] = useState(null) // an entry, {} for a new one, or null for the list
  const poison = kit.poison && (
    <a className="poison-pill" href={'tel:' + POISON_CONTROL.replace(/\D/g, '')} aria-label={'Call Poison Control at ' + POISON_CONTROL}>
      <span className="pp-k">Poison Control</span><span className="pp-n">☎ {POISON_CONTROL}</span>
    </a>
  )

  if (editing) {
    return <KitForm kit={kit} area={area} entry={editing} poison={poison}
      onCancel={() => setEditing(null)}
      onSave={(draft) => { onSave(editing.id, draft); setEditing(null) }}
      onDelete={editing.id ? () => { onDelete(editing.id); setEditing(null) } : null}
      onClose={onClose} />
  }

  const sorted = [...entries].sort((a, b) => kit.title(a).localeCompare(kit.title(b), undefined, { sensitivity: 'base' }))
  const total = kit.total ? kit.total(entries) : 0
  return (
    <Sheet title={kit.name + ' · ' + area.name} onClose={onClose} headExtra={poison}
      footer={<><button className="btn secondary" onClick={onClose}>Close</button><button className="btn" onClick={() => setEditing({})}><Icon.plus size={16} /> {kit.add}</button></>}>
      <div className="hint" style={{ margin: '0 2px 12px' }}>{kit.intro}</div>
      {total > 0 && <div className="kit-total"><strong>{dollars(total)}</strong> total value of {entries.length} {entries.length === 1 ? 'item' : 'items'}</div>}
      {sorted.length === 0 ? (
        <div className="pool-summary-empty">Nothing listed yet. Tap <b>{kit.add}</b> to start.</div>
      ) : (
        <div className="fin-entries">
          {sorted.map((e) => (
            <button type="button" className="fin-entry kit-entry" key={e.id} onClick={() => setEditing(e)}>
              {e.files?.[0] && <span className="stash-thumb"><FileThumb file={e.files[0]} /></span>}
              <span className="fe-body">
                <span className="fe-title">{kit.title(e)}
                  {kit.tags(e, today).map(([tone, text]) => <span key={text} className={'tag ' + tone} style={{ marginLeft: 8 }}>{text}</span>)}
                </span>
                <span className="fe-sub">{kit.sub(e) || 'Tap to add the details'}</span>
              </span>
              <span className="fe-meta">
                {kit.meta && kit.meta(e) && <span className="fe-cost">{kit.meta(e)}</span>}
                <span className="profile-chev"><Icon.chevron size={18} /></span>
              </span>
            </button>
          ))}
        </div>
      )}
      <div className="intake-foot" style={{ marginTop: 14 }}><Icon.shield size={18} /><span>{kit.foot}</span></div>
    </Sheet>
  )
}

function KitForm({ kit, area, entry, poison, onSave, onDelete, onCancel, onClose }) {
  const [draft, setDraft] = useState(() => ({ files: [], ...entry }))
  const [busy, setBusy] = useState(false)
  const set = (k, val) => setDraft((d) => ({ ...d, [k]: val }))
  const v = (k) => draft[k] || ''
  const editing = !!entry.id

  const onPick = async (e) => {
    const picked = Array.from(e.target.files || []); e.target.value = ''
    if (!picked.length) return
    setBusy(true)
    try {
      const saved = []
      for (const f of picked) saved.push(await saveFile(f))
      setDraft((d) => ({ ...d, files: [...(d.files || []), ...saved] }))
    } catch (err) { console.warn('Could not save photo', err) } finally { setBusy(false) }
  }
  const removeFile = async (id) => {
    setDraft((d) => ({ ...d, files: (d.files || []).filter((f) => f.id !== id) }))
    try { await deleteFile(id) } catch { /* ignore */ }
  }
  const clean = () => { const out = { ...draft }; for (const [k] of kit.fields) if (typeof out[k] === 'string') out[k] = out[k].trim(); return out }
  const hasSomething = kit.fields.some(([k]) => v(k).trim())

  // The choices as changed in Settings. A quick-pick added there fills in just the name.
  const fields = fieldsOf('kit::' + kit.key, kit.fields)
  const picks = kit.pick ? listOfBy(listKey('kit', kit.key, 'pick'), kit.pick.options, (o) => o.label,
    (text, orig) => ({ label: text, fill: orig ? orig.fill : { name: text } })) : []

  return (
    <Sheet title={(editing ? 'Edit' : kit.add) + ' · ' + area.name} onClose={onClose} headExtra={poison}
      footer={
        <>
          {onDelete && (
            <button className="link-danger" onClick={() => { if (confirm('Remove this ' + kit.one + ' from the list?')) onDelete() }}><Icon.trash size={18} /></button>
          )}
          <button className="btn secondary" onClick={onCancel}>Back to the list</button>
          <button className="btn" disabled={!hasSomething} onClick={() => onSave(clean())}>Save</button>
        </>
      }>
      {kit.pick && (
        <div className="intake-field kit-pick" style={{ marginBottom: 14 }}>
          <label htmlFor="kit-pick"><span className="q">{kit.pick.label}</span></label>
          <select id="kit-pick" value=""
            onChange={(e) => { const o = picks.find((x) => x.label === e.target.value); if (o) setDraft((d) => ({ ...d, ...o.fill })) }}>
            <option value="">Pick one to fill in the basics…</option>
            {picks.map((o) => <option key={o.label} value={o.label}>{o.label}</option>)}
          </select>
          <div className="hint" style={{ marginTop: 6 }}>{kit.pick.hint} Not in the list? Just type it in below.</div>
        </div>
      )}

      {fields.map(([k, label, opt]) => (
        opt.multi ? <div key={k} style={{ marginBottom: 12 }}><MultiSelect id={'kit-' + k} label={label} value={v(k)} options={opt.multi} onChange={(val) => set(k, val)} /></div>
          : opt.options ? <Select key={k} id={'kit-' + k} label={label} value={v(k)} options={opt.options} keepOrder={!!opt.keepOrder} onChange={(val) => set(k, val)} otherLabel="Something else…" />
            : <TextField key={k} id={'kit-' + k} label={label} value={v(k)} onChange={(val) => set(k, val)} opt={opt} />
      ))}

      <div className="field">
        <label>Photos (the label, the item, the receipt or the appraisal)</label>
        {(draft.files || []).length > 0 && (
          <div className="attach-list">
            {draft.files.map((f) => (
              <div className="attach" key={f.id}>
                <span className="th"><FileThumb file={f} /></span>
                <span className="nm">{f.name}</span>
                <button type="button" className="rm" onClick={() => removeFile(f.id)} aria-label="Remove">×</button>
              </div>
            ))}
          </div>
        )}
        <label className="add-file" style={{ marginTop: (draft.files || []).length ? 8 : 0 }}>
          <Icon.plus size={18} /> {busy ? 'Adding…' : 'Add photos'}
          <input type="file" accept="image/*,application/pdf" multiple onChange={onPick} />
        </label>
      </div>
      <div className="hint">{kit.foot}</div>
    </Sheet>
  )
}
