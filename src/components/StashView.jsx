import { useEffect, useMemo, useState } from 'react'
import Sheet from './Sheet.jsx'
import { Icon } from '../lib/icons.jsx'
import { areaById } from '../lib/storage.js'
import { saveFile, deleteFile, getFileURL } from '../lib/db.js'
import { Select, TextField } from './FinishesForm.jsx'
import { listOf } from '../lib/lists.js'
import ItemResult from './ItemResult.jsx'
import FileThumb from './FileThumb.jsx'

// "Where'd I put this?": a plain list of things and where they were put — the
// spare keys, the passports, the Christmas lights. Type a word and it answers.
// The search also looks through everything already stored in the rooms.
const words = (q) => q.toLowerCase().split(/\s+/).filter(Boolean)
const has = (hay, q) => { const h = hay.toLowerCase(); return words(q).every((w) => h.includes(w)) }
const whereLine = (e) => [e.room, e.holder, e.spot].filter(Boolean).join(' · ') || 'No place written down yet'

// What a thing can be kept in or on. The form shows these A to Z.
export const HOLDERS = ['Attic', 'Bathroom cabinet', 'Bin / tote', 'Bookshelf', 'Box', 'Cabinet', 'Chest / trunk', 'Closet floor', 'Closet shelf',
  'Coat closet', 'Desk', 'Desk drawer', 'Dresser', 'Dresser drawer', 'File cabinet', 'Fire safe', 'Garage shelf', 'Glove box', 'Gun safe',
  'Hall closet', 'Junk drawer', 'Kitchen cabinet', 'Kitchen drawer', 'Linen closet', 'Medicine cabinet', 'Nightstand', 'Pantry', 'Pegboard',
  'Safe', 'Toolbox', 'Tool chest', 'Under the bed', 'Under the sink', 'Workbench']

// A photo you can tap to mark the exact spot. `pin` is { x, y } as fractions of the picture.
function PinPhoto({ file, pin, onPin }) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    let active = true, made = null
    getFileURL(file.id).then((u) => { if (active) { made = u; setUrl(u) } else if (u) URL.revokeObjectURL(u) })
    return () => { active = false; if (made) URL.revokeObjectURL(made) }
  }, [file.id])
  if (!url) return null
  const place = (e) => {
    if (!onPin) return
    const r = e.currentTarget.getBoundingClientRect()
    onPin({ x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) })
  }
  return (
    <div className={'pin-photo' + (onPin ? ' can-pin' : '')} onClick={place}>
      <img src={url} alt={file.name || 'Photo of the spot'} />
      {pin && <span className="pin-dot" style={{ left: pin.x * 100 + '%', top: pin.y * 100 + '%' }} aria-label="It is here" />}
    </div>
  )
}

export default function StashView({ state, stash, today, onSave, onDelete, onOpenItem }) {
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null) // an entry, or {} for a new one
  const q = query.trim()

  const sorted = useMemo(() => [...stash].sort((a, b) => (a.what || '').localeCompare(b.what || '', undefined, { sensitivity: 'base' })), [stash])
  const mine = q ? sorted.filter((e) => has([e.what, e.room, e.holder, e.spot, e.notes].filter(Boolean).join(' '), q)) : sorted
  const vault = useMemo(() => {
    if (!q) return []
    return state.items
      .map((it) => ({ it, area: areaById(state, it.areaId) }))
      .filter(({ it, area }) => has([it.name, it.vendor, it.notes, area?.name].filter(Boolean).join(' '), q))
  }, [state, q])

  return (
    <div className="stash">
      <div className="intake-lede">
        <h2>Where'd I put this?</h2>
        <p>For the things you only look for once in a while: the spare keys, the passports, the Christmas lights,
          a flashlight, the extra car keys. Write down where you put it one time: which room, which cabinet or drawer, and a
          photo with the spot marked if you like. Next time, type a word and HomeVault tells you where it is.</p>
      </div>

      <div className="search-bar">
        <Icon.search size={20} />
        <input type="text" value={query} placeholder="What are you looking for?" onChange={(e) => setQuery(e.target.value)} />
        {query && <button className="clear" onClick={() => setQuery('')} aria-label="Clear">×</button>}
      </div>

      <button className="btn stash-add" onClick={() => setEditing({ what: q })}>
        <Icon.plus size={18} /> {q ? `Tell me where you put "${q}"` : 'Tell me where you put this'}
      </button>

      {q && mine.length === 0 && vault.length === 0 && (
        <div className="pool-summary-empty" style={{ marginTop: 14 }}>
          Nothing written down for "{q}" yet. Once you find it, tap the button above so next time takes two seconds.
        </div>
      )}

      {mine.length > 0 && (
        <>
          <div className="section-row" style={{ marginTop: 18 }}>
            <h3>{q ? 'Where you put it' : 'Everything you have written down'} <span className="fc-count">{mine.length}</span></h3>
          </div>
          <div className="fin-entries">
            {mine.map((e) => (
              <button type="button" className="fin-entry stash-row" key={e.id} onClick={() => setEditing(e)}>
                {e.files?.[0] && <span className="stash-thumb"><FileThumb file={e.files[0]} /></span>}
                <span className="fe-body">
                  <span className="fe-title">{e.what}</span>
                  <span className="stash-where">📍 {whereLine(e)}</span>
                  {e.notes && <span className="fe-sub">{e.notes}</span>}
                </span>
                <span className="profile-chev"><Icon.chevron size={18} /></span>
              </button>
            ))}
          </div>
        </>
      )}

      {vault.length > 0 && (
        <>
          <div className="section-row" style={{ marginTop: 18 }}>
            <h3>Already stored in your rooms <span className="fc-count">{vault.length}</span></h3>
          </div>
          <div className="items">
            {vault.map(({ it, area }) => (
              <ItemResult key={it.id} item={it} area={area} today={today} onClick={() => onOpenItem(it.id)} />
            ))}
          </div>
        </>
      )}

      {!q && stash.length === 0 && (
        <div className="pool-summary-empty" style={{ marginTop: 14 }}>
          Nothing written down yet. Start with the three things you hunt for most.
        </div>
      )}

      <div className="intake-foot" style={{ marginTop: 16 }}>
        <Icon.shield size={18} />
        <span>This list stays on this device. It is for things and places, not for passwords or safe combinations.</span>
      </div>

      {editing && (
        <StashForm entry={editing} areas={state.areas}
          onClose={() => setEditing(null)}
          onSave={(draft) => { onSave(editing.id, draft); setEditing(null); setQuery('') }}
          onDelete={editing.id ? () => { onDelete(editing.id); setEditing(null) } : null} />
      )}
    </div>
  )
}

function StashForm({ entry, areas, onSave, onDelete, onClose }) {
  const [draft, setDraft] = useState(() => ({ what: '', room: '', holder: '', spot: '', notes: '', files: [], pin: null, ...entry }))
  const [busy, setBusy] = useState(false)
  const set = (k, val) => setDraft((d) => ({ ...d, [k]: val }))
  const v = (k) => draft[k] || ''
  const editing = !!entry.id
  const photo = (draft.files || []).find((f) => f.type?.startsWith('image/'))

  const onPick = async (e) => {
    const picked = Array.from(e.target.files || [])
    e.target.value = ''
    if (!picked.length) return
    setBusy(true)
    try {
      const saved = []
      for (const f of picked) saved.push(await saveFile(f))
      setDraft((d) => ({ ...d, files: [...(d.files || []), ...saved] }))
    } catch (err) { console.warn('Could not save photo', err) } finally { setBusy(false) }
  }
  const removeFile = async (id) => {
    setDraft((d) => ({ ...d, files: (d.files || []).filter((f) => f.id !== id), pin: d.files?.[0]?.id === id ? null : d.pin }))
    try { await deleteFile(id) } catch { /* ignore */ }
  }

  return (
    <Sheet title={editing ? 'Where it is' : 'Tell me where you put this'} onClose={onClose}
      footer={
        <>
          {onDelete && (
            <button className="link-danger" onClick={() => { if (confirm('Remove this from the list?')) onDelete() }}>
              <Icon.trash size={18} />
            </button>
          )}
          <button className="btn secondary" onClick={onClose}>Cancel</button>
          <button className="btn" disabled={!v('what').trim()}
            onClick={() => onSave({ ...draft, what: v('what').trim(), room: v('room').trim(), holder: v('holder').trim(), spot: v('spot').trim(), notes: v('notes').trim() })}>Save</button>
        </>
      }>
      <TextField id="st-what" label="What is it?" value={v('what')} onChange={(val) => set('what', val)}
        opt={{ hint: 'e.g. Spare truck key, passports, Christmas lights' }} />
      <Select id="st-room" label="Which room or area?" value={v('room')} options={areas.map((a) => a.name)}
        onChange={(val) => set('room', val)} otherLabel="Somewhere else…" />
      <Select id="st-holder" label="What is it in or on?" value={v('holder')} options={listOf('stash.holder', HOLDERS)}
        onChange={(val) => set('holder', val)} otherLabel="Something else…" />
      <TextField id="st-spot" label="Which drawer, shelf or spot?" value={v('spot')} onChange={(val) => set('spot', val)}
        opt={{ hint: 'e.g. Second drawer down, left side' }} />
      <TextField id="st-notes" label="Notes" value={v('notes')} onChange={(val) => set('notes', val)}
        opt={{ hint: 'Anything that will help you find it' }} />

      <div className="field">
        <label>Photo of the room or the spot (optional)</label>
        {photo && (
          <>
            <PinPhoto file={photo} pin={draft.pin} onPin={(pin) => set('pin', pin)} />
            <div className="hint" style={{ margin: '6px 0 10px' }}>
              {draft.pin ? 'The green marker shows where it is. Tap the photo again to move it.' : 'Tap the photo right on the dresser, cabinet or drawer to mark the spot.'}
              {draft.pin && <> <button type="button" className="care-undo" onClick={() => set('pin', null)}>Remove the marker</button></>}
            </div>
          </>
        )}
        {(draft.files || []).length > 0 && (
          <div className="attach-list">
            {draft.files.map((f) => (
              <div className="attach" key={f.id}>
                <span className="th"><FileThumb file={f} /></span>
                <span className="nm">{f.name}</span>
                <button className="rm" onClick={() => removeFile(f.id)} aria-label="Remove">×</button>
              </div>
            ))}
          </div>
        )}
        <label className="add-file" style={{ marginTop: (draft.files || []).length ? 8 : 0 }}>
          <Icon.plus size={18} /> {busy ? 'Adding…' : 'Add a photo'}
          <input type="file" accept="image/*" multiple onChange={onPick} />
        </label>
        <div className="hint">Not for passwords or safe combinations.</div>
      </div>
    </Sheet>
  )
}
