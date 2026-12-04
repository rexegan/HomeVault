// Settings → "Drop-down lists". Every pick-list in the app is read through
// listOf(key, builtIn), so the choices offered are the built-in ones plus
// whatever the owner changed in Settings: choices added, removed or reworded.
//
// Only the changes are saved (not whole lists), so a later version of the app
// can add new built-in choices and they still show up. Saved on this device
// under homevault:lists:v1, which the backup file carries like everything else.
//
//   { [key]: { add: ['New choice'], hide: ['Built-in removed'], rename: { 'Built-in': 'New wording' } } }
//
// Keys are plain text. Lists that hang off another choice (brands for Paint,
// brands for Flooring…) use "parent::choice", however deep that goes.

import { alphabetize, withoutOther } from './alpha.js'

const KEY = 'homevault:lists:v1'
let cache = null

function read() {
  if (cache) return cache
  try { cache = JSON.parse(localStorage.getItem(KEY) || '{}') || {} } catch { cache = {} }
  if (typeof cache !== 'object' || Array.isArray(cache)) cache = {}
  return cache
}

export const loadListEdits = () => read()

export function saveListEdits(next) {
  cache = next
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* storage full or blocked */ }
}

const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase()
export const sep = '::'
export const k = (...parts) => parts.join(sep)

// In development, remember which lists the screens asked for, so a test can
// check that Settings offers every one of them.
const seen = import.meta.env?.DEV && typeof window !== 'undefined' ? (window.__hvLists = window.__hvLists || new Set()) : null

// The choices to offer for one list: built-ins, minus removed, reworded, plus added.
export function listOf(key, base = []) {
  seen?.add(key)
  const e = read()[key]
  if (!e) return base
  const hide = e.hide || [], ren = e.rename || {}
  const out = []
  for (const o of base) {
    if (hide.includes(o)) continue
    const shown = ren[o] || o
    if (!out.some((x) => same(x, shown))) out.push(shown)
  }
  for (const a of e.add || []) if (!out.some((x) => same(x, a))) out.push(a)
  return out
}

// Same, for a list shown under headings: [{ label, options }]. Each heading is its own list.
// A heading whose choices were changed is re-sorted A to Z (unless its order means something).
export const groupsOf = (key, groups = []) =>
  groups.map((g) => {
    const gk = k(key, g.label)
    const options = listOf(gk, g.options)
    return { ...g, options: read()[gk] ? alphabetize(options) : options }
  }).filter((g) => g.options.length > 0)

// Sizes written "12x24": smallest first, so one added in Settings lands in its place.
const dims = (s) => { const m = String(s).match(/^(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)/i); return m ? [+m[1], +m[2]] : null }
export const bySize = (list) => (list.every(dims)
  ? [...list].sort((a, b) => { const x = dims(a), y = dims(b); return x[0] - y[0] || x[1] - y[1] })
  : list)

// Same, for a form described as rows of [key, label, { options | multi }].
const isYesNo = (o) => Array.isArray(o) && o.length === 2 && o[0] === 'Yes' && o[1] === 'No'
export const editable = (o) => Array.isArray(o) && o.length > 0 && !isYesNo(o) && o.every((x) => typeof x === 'string')
export const fieldsOf = (prefix, fields) => fields.map((f) => {
  const [key, label, opt = {}] = f
  if (editable(opt.options)) return [key, label, { ...opt, options: withoutOther(listOf(k(prefix, key), opt.options)) }]
  if (editable(opt.multi)) return [key, label, { ...opt, multi: listOf(k(prefix, key), opt.multi) }]
  return f
})

// For lists of objects (a medicine with the details it fills in): apply the
// changes to the wording and carry the rest of each object along.
export function listOfBy(key, base, pick, make) {
  const byText = new Map(base.map((o) => [pick(o), o]))
  const e = read()[key] || {}
  const back = Object.fromEntries(Object.entries(e.rename || {}).map(([from, to]) => [to, from]))
  return listOf(key, base.map(pick)).map((text) => {
    const orig = byText.get(text) || byText.get(back[text])
    return orig ? (pick(orig) === text ? orig : make(text, orig)) : make(text, null)
  })
}

// ───────── Editing (used by the Settings screen) ─────────

const tidy = (e) => {
  const out = {}
  if (e.add?.length) out.add = e.add
  if (e.hide?.length) out.hide = e.hide
  if (e.rename && Object.keys(e.rename).length) out.rename = e.rename
  return Object.keys(out).length ? out : null
}
const put = (edits, key, e) => {
  const next = { ...edits }
  const t = tidy(e)
  if (t) next[key] = t; else delete next[key]
  return next
}
const get = (edits, key) => ({ add: [...(edits[key]?.add || [])], hide: [...(edits[key]?.hide || [])], rename: { ...(edits[key]?.rename || {}) } })

// One row per choice, for the editor: what shows, where it came from, what it used to say.
export function rowsOf(edits, key, base) {
  const e = edits[key] || {}
  const hide = e.hide || [], ren = e.rename || {}
  const rows = []
  for (const o of base) {
    if (hide.includes(o)) continue
    const shown = ren[o] || o
    if (rows.some((r) => same(r.text, shown))) continue
    rows.push({ text: shown, origin: o, builtIn: true, was: shown !== o ? o : '' })
  }
  for (const a of e.add || []) if (!rows.some((r) => same(r.text, a))) rows.push({ text: a, origin: a, builtIn: false, was: '' })
  return rows
}
export const removedOf = (edits, key, base) => (edits[key]?.hide || []).filter((h) => base.includes(h))

export function addChoice(edits, key, base, text) {
  const t = String(text || '').trim().replace(/\s+/g, ' ')
  if (!t) return edits
  const e = get(edits, key)
  const hidden = e.hide.find((h) => same(h, t))
  if (hidden) { e.hide = e.hide.filter((h) => h !== hidden); return put(edits, key, e) }   // putting a removed one back
  if (rowsOf(edits, key, base).some((r) => same(r.text, t))) return edits                    // already there
  e.add.push(t)
  return put(edits, key, e)
}

export function removeChoice(edits, key, row) {
  const e = get(edits, key)
  if (row.builtIn) { delete e.rename[row.origin]; if (!e.hide.includes(row.origin)) e.hide.push(row.origin) }
  else e.add = e.add.filter((a) => a !== row.origin)
  return put(edits, key, e)
}

export function renameChoice(edits, key, base, row, text) {
  const t = String(text || '').trim().replace(/\s+/g, ' ')
  if (!t || t === row.text) return edits
  if (rowsOf(edits, key, base).some((r) => r !== row && r.origin !== row.origin && same(r.text, t))) return edits
  const e = get(edits, key)
  if (row.builtIn) { if (t === row.origin) delete e.rename[row.origin]; else e.rename[row.origin] = t }
  else e.add = e.add.map((a) => (a === row.origin ? t : a))
  return put(edits, key, e)
}

export function restoreChoice(edits, key, origin) {
  const e = get(edits, key)
  e.hide = e.hide.filter((h) => h !== origin)
  return put(edits, key, e)
}

export const resetList = (edits, key) => { const next = { ...edits }; delete next[key]; return next }
export const isChanged = (edits, key) => !!edits[key]
