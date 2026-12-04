import { useMemo, useState } from 'react'
import Sheet from './Sheet.jsx'
import { Icon } from '../lib/icons.jsx'
import { alphabetizeBy } from '../lib/alpha.js'
import { buildCatalog } from '../lib/listCatalog.js'
import {
  loadListEdits, saveListEdits, rowsOf, removedOf, addChoice, removeChoice, renameChoice, restoreChoice, resetList,
} from '../lib/lists.js'

// Settings: every drop-down list in the app, grouped by the screen it lives on.
// Open a list to add a choice, reword one, take one off, or put it back the way
// it came. Changes save as they are made and show up wherever the list is used.

const plural = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many)
const changeCount = (e) => (e ? (e.add?.length || 0) + (e.hide?.length || 0) + Object.keys(e.rename || {}).length : 0)

export default function SettingsView({ address, civicInfo, onFlash }) {
  const [edits, setEdits] = useState(() => loadListEdits())
  const [open, setOpen] = useState(null)        // section id
  const [editing, setEditing] = useState(null)  // list key
  const [q, setQ] = useState('')

  const apply = (next) => { saveListEdits(next); setEdits(next) }
  // Rebuilt after every change: a kind added to one list grows its own lists underneath.
  const sections = useMemo(() => buildCatalog({ address, civicInfo }), [edits, address, civicInfo])
  const all = sections.flatMap((s) => s.lists.map((l) => ({ ...l, section: s })))
  const current = all.find((l) => l.key === editing) || null

  const totalChoices = all.reduce((n, l) => n + rowsOf(edits, l.key, l.base).length, 0)
  const changedLists = all.filter((l) => edits[l.key])

  const term = q.trim().toLowerCase()
  const hits = term ? all.map((l) => {
    const inName = (l.label + ' ' + (l.sub || '') + ' ' + l.section.title).toLowerCase().includes(term)
    const found = rowsOf(edits, l.key, l.base).filter((r) => r.text.toLowerCase().includes(term)).map((r) => r.text)
    return inName || found.length ? { ...l, found } : null
  }).filter(Boolean) : []

  const summary = () => {
    const lines = ['HomeVault: my changes to the drop-down lists', '']
    for (const l of changedLists) {
      const e = edits[l.key]
      lines.push(l.section.title + ' › ' + (l.sub ? l.sub + ' › ' : '') + l.label)
      for (const a of e.add || []) lines.push('  added: ' + a)
      for (const [from, to] of Object.entries(e.rename || {})) lines.push('  reworded: ' + from + ' → ' + to)
      for (const h of e.hide || []) lines.push('  took off: ' + h)
    }
    return lines.join('\n')
  }
  const copyChanges = async () => {
    const text = summary()
    try { await navigator.clipboard.writeText(text); onFlash?.('Copied — paste it into a message or a note') }
    catch { window.prompt('Copy your changes:', text) }
  }

  const row = (l, extra) => (
    <button className="set-list" key={l.key} onClick={() => setEditing(l.key)}>
      <span className="set-list-name">
        {extra?.path && <span className="set-path">{l.section.title}{l.sub ? ' › ' + l.sub : ''}</span>}
        {l.label}
        {extra?.found?.length > 0 && <span className="set-found">{extra.found.slice(0, 4).join(', ')}{extra.found.length > 4 ? ' and ' + (extra.found.length - 4) + ' more' : ''}</span>}
      </span>
      {edits[l.key] && <span className="tag set-changed">{plural(changeCount(edits[l.key]), 'change')}</span>}
      <span className="set-count">{rowsOf(edits, l.key, l.base).length}</span>
      <span className="profile-chev"><Icon.chevron size={18} /></span>
    </button>
  )

  return (
    <div className="settings">
      <div className="intake-lede">
        <h2>Settings</h2>
        <p>Every drop-down list in HomeVault, in one place. Open a list to add a choice, change the wording
          or take one off. A change saves the moment you make it and shows up wherever that list is used.</p>
      </div>

      <div className="set-summary">
        <div><strong>{all.length}</strong> lists · <strong>{totalChoices.toLocaleString()}</strong> choices
          {changedLists.length > 0 && <> · <strong>{plural(changedLists.length, 'list')}</strong> changed by you</>}</div>
        {changedLists.length > 0 && (
          <div className="set-summary-actions">
            <button className="btn secondary small" onClick={copyChanges}>Copy my changes</button>
            <button className="btn secondary small" onClick={() => {
              if (confirm('Put every list back the way it came? This undoes all ' + plural(changedLists.length, 'changed list') + '.')) apply({})
            }}>Undo all my changes</button>
          </div>
        )}
      </div>

      <div className="set-search">
        <Icon.search size={18} />
        <input type="search" value={q} placeholder="Find a list or a choice — try “oak” or “brand”" data-enter-own="1"
          aria-label="Find a list or a choice" onChange={(e) => setQ(e.target.value)} />
      </div>

      {term ? (
        <section className="set-sec open">
          <div className="set-sub">{hits.length ? plural(hits.length, 'list') + ' found' : 'Nothing found for “' + q.trim() + '”'}</div>
          {hits.slice(0, 80).map((l) => row(l, { path: true, found: l.found }))}
          {hits.length > 80 && <div className="hint" style={{ padding: '8px 14px' }}>Showing the first 80. Type more to narrow it down.</div>}
        </section>
      ) : sections.map((sec) => {
        const isOpen = open === sec.id
        const changed = sec.lists.filter((l) => edits[l.key]).length
        let lastSub = null
        return (
          <section className={'set-sec' + (isOpen ? ' open' : '')} key={sec.id}>
            <button className="set-sec-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : sec.id)}>
              <span className="set-icon" aria-hidden="true">{sec.icon}</span>
              <span className="set-sec-title">{sec.title}<small>{plural(sec.lists.length, 'list')}{changed ? ' · ' + changed + ' changed' : ''}</small></span>
              <span className={'profile-chev' + (isOpen ? ' down' : '')}><Icon.chevron size={20} /></span>
            </button>
            {isOpen && sec.lists.map((l) => {
              const head = (l.sub || '') !== (lastSub || '') ? <div className="set-sub" key={'sub-' + l.key}>{l.sub || 'More'}</div> : null
              lastSub = l.sub || ''
              return [head, row(l)]
            })}
          </section>
        )
      })}

      <div className="intake-foot" style={{ marginTop: 16 }}>
        <Icon.shield size={18} />
        <span>These changes are saved on this device and travel in your backup file. Lists the app builds from your own
          home (your rooms, your pros, the stores near you) update on their own and are not listed here.</span>
      </div>

      {current && (
        <ListEditor list={current} edits={edits} onApply={apply} onClose={() => setEditing(null)} />
      )}
    </div>
  )
}

function ListEditor({ list, edits, onApply, onClose }) {
  const { key, base } = list
  const [text, setText] = useState('')
  const [find, setFind] = useState('')
  const [renaming, setRenaming] = useState(null)   // { origin, text }
  const [note, setNote] = useState('')

  const raw = rowsOf(edits, key, base)
  const rows = list.arrange
    ? list.arrange(raw.map((r) => r.text)).map((t) => raw.find((r) => r.text === t))
    : alphabetizeBy(raw, (r) => r.text, list.ordered)
  const removed = removedOf(edits, key, base)
  const shown = find.trim() ? rows.filter((r) => r.text.toLowerCase().includes(find.trim().toLowerCase())) : rows
  const locked = (r) => r.builtIn && list.addOnly

  const add = () => {
    const t = text.trim()
    if (!t) return
    const next = addChoice(edits, key, base, t)
    setNote(next === edits ? '“' + t + '” is already in this list.' : 'Added “' + t + '”.')
    if (next !== edits) onApply(next)
    setText('')
  }
  const saveRename = (r) => {
    const t = (renaming?.text || '').trim()
    if (t && t !== r.text) {
      const next = renameChoice(edits, key, base, r, t)
      setNote(next === edits ? '“' + t + '” is already in this list.' : 'Changed “' + r.text + '” to “' + t + '”.')
      if (next !== edits) onApply(next)
    }
    setRenaming(null)
  }

  return (
    <Sheet title={list.label} onClose={onClose}
      footer={
        <>
          {edits[key] && (
            <button className="btn secondary" onClick={() => {
              if (confirm('Put “' + list.label + '” back the way it came? Your changes to this one list are undone.')) { onApply(resetList(edits, key)); setNote('This list is back the way it came.') }
            }}>Put this list back</button>
          )}
          <button className="btn" onClick={onClose}>Done</button>
        </>
      }>
      <div className="set-where">{list.section.title}{list.sub ? ' › ' + list.sub : ''}</div>
      <p className="hint" style={{ margin: '4px 0 12px' }}>
        {list.arrange ? 'Sizes show smallest to largest.' : list.ordered ? 'These show in this order. A choice you add goes at the end.' : 'These show A to Z, wherever you add them.'}
        {list.multi ? ' On its screen you can tick more than one.' : ''}
        {list.addOnly ? ' The built-in choices run parts of the app, so they stay as they are. You can add your own.' : ''}
        {list.note ? ' ' + list.note : ''}
      </p>

      <div className="set-add">
        <input type="text" value={text} placeholder="Add a choice…" data-enter-own="1" aria-label="Add a choice" id="set-add-input"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} />
        <button className="btn" onClick={add} disabled={!text.trim()}>Add</button>
      </div>
      {note && <div className="hint set-note" role="status">{note}</div>}

      {rows.length > 12 && (
        <input type="text" inputMode="search" className="set-find" value={find} placeholder={'Find in these ' + rows.length + ' choices…'} data-enter-own="1"
          aria-label="Find in this list" onChange={(e) => setFind(e.target.value)} />
      )}

      <div className="set-rows">
        {rows.length === 0 && <div className="hint" style={{ padding: 12 }}>No choices yet. Until you add one, this is a plain type-it-in line.</div>}
        {shown.map((r) => (
          renaming?.origin === r.origin ? (
            <div className="set-row editing" key={r.origin}>
              <input type="text" value={renaming.text} autoFocus data-enter-own="1" aria-label={'New wording for ' + r.text}
                onChange={(e) => setRenaming({ origin: r.origin, text: e.target.value })}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveRename(r) } if (e.key === 'Escape') { e.stopPropagation(); setRenaming(null) } }} />
              <button className="btn small" onClick={() => saveRename(r)}>Save</button>
              <button className="btn secondary small" onClick={() => setRenaming(null)}>Cancel</button>
            </div>
          ) : (
            <div className="set-row" key={r.origin}>
              <span className="set-row-text">
                {r.text}
                {!r.builtIn && <span className="tag ok">added by you</span>}
                {r.was && <span className="set-was">was “{r.was}”</span>}
              </span>
              {locked(r) ? <span className="set-lock">built in</span> : (
                <>
                  {!(r.builtIn && list.noRename) && (
                    <button className="set-act" aria-label={'Change the wording of ' + r.text} onClick={() => setRenaming({ origin: r.origin, text: r.text })}>
                      <Icon.edit size={17} />
                    </button>
                  )}
                  <button className="set-act danger" aria-label={'Take ' + r.text + ' off the list'}
                    onClick={() => { onApply(removeChoice(edits, key, r)); setNote('Took “' + r.text + '” off the list.') }}>
                    <Icon.trash size={17} />
                  </button>
                </>
              )}
            </div>
          )
        ))}
        {find.trim() && shown.length === 0 && <div className="hint" style={{ padding: 12 }}>Nothing in this list matches “{find.trim()}”.</div>}
      </div>

      {removed.length > 0 && (
        <div className="set-removed">
          <div className="set-sub" style={{ padding: '0 0 6px' }}>Taken off by you ({removed.length})</div>
          {removed.map((h) => (
            <div className="set-row off" key={h}>
              <span className="set-row-text">{h}</span>
              <button className="btn secondary small" onClick={() => { onApply(restoreChoice(edits, key, h)); setNote('Put “' + h + '” back.') }}>Put back</button>
            </div>
          ))}
        </div>
      )}

      <p className="hint" style={{ marginTop: 14 }}>Anything you already saved keeps the wording it was saved with.</p>
    </Sheet>
  )
}
