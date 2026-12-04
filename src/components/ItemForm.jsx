import { useEffect, useState } from 'react'
import Sheet from './Sheet.jsx'
import { Icon } from '../lib/icons.jsx'
import { categories } from '../lib/defaults.js'
import { saveFile, deleteFile } from '../lib/db.js'
import { formatPrice } from '../lib/storage.js'
import { suggestionsFor } from '../lib/suggestions.js'
import { sameStore } from '../lib/purchases.js'
import FileThumb from './FileThumb.jsx'
import { alphabetize, alphabetizeBy } from '../lib/alpha.js'
import { listOf, k } from '../lib/lists.js'
import { shopKindFor, shopsNear, shopsBackup, shopsOfKind, SHOP_RADIUS } from '../lib/shops.js'

// Sheds, barns and workshops hold tools and equipment. Before "Purchased at" had
// its own line, the store for those items was saved on the store / brand line.
const isHardwareArea = (area) => area?.variant === 'shed' || /shed|barn|workshop/i.test(area?.name || '')

// Add or edit a stored item (warranty / receipt / manual / appliance / …),
// including photo & PDF attachments.
export default function ItemForm({ item, area, presetName, homeAddress = '', onSave, onDelete, onClose }) {
  const suggestions = suggestionsFor(area?.name)
  const editing = !!item
  const [name, setName] = useState(item?.name || presetName || '')
  // The name is dropdown-first; the free-text line appears only for "Something else…"
  const [custom, setCustom] = useState(() => {
    if (item) return !suggestions.includes(item.name)
    if (presetName === '') return true
    return false
  })
  const [category, setCategory] = useState(item?.category || 'warranty')
  const [qty, setQty] = useState(String(item?.qty || '1'))
  const oldStore = !!item && !item.boughtAt && isHardwareArea(area)
  const [vendor, setVendor] = useState(oldStore ? '' : (item?.vendor || ''))
  const [model, setModel] = useState(item?.model || '')
  const [serial, setSerial] = useState(item?.serial || '')
  const [boughtAt, setBoughtAt] = useState(item?.boughtAt || (oldStore ? item.vendor || '' : ''))
  const [boughtAddr, setBoughtAddr] = useState(item?.boughtAddr || '')
  const [boughtPhone, setBoughtPhone] = useState(item?.boughtPhone || '')
  const [boughtOther, setBoughtOther] = useState(false)

  // "Purchased at": the stores near the home that sell this kind of thing.
  const kind = shopKindFor(name, area)
  const [near, setNear] = useState({ shops: [], state: homeAddress ? 'busy' : 'none' })
  const [slow, setSlow] = useState([])
  useEffect(() => {
    if (!homeAddress) return
    let live = true
    shopsNear(homeAddress).then((res) => { if (live) setNear({ shops: res.shops, state: res.ok ? 'ok' : 'down', lat: res.lat, lon: res.lon }) })
      .catch(() => { if (live) setNear({ shops: [], state: 'down' }) })
    return () => { live = false }
  }, [homeAddress])
  useEffect(() => {
    if (near.state !== 'down' || near.lat == null) return
    let live = true
    shopsBackup(kind, near.lat, near.lon).then((list) => { if (live) setSlow(list) })
    return () => { live = false }
  }, [near.state, near.lat, near.lon, kind.id])   // eslint-disable-line react-hooks/exhaustive-deps
  const nearStores = shopsOfKind(near.state === 'ok' ? near.shops : slow, kind)
  const bigNames = listOf(k('item.store', kind.label), kind.chains).filter((n) => !nearStores.some((st) => sameStore(st.name, n)))
  const pickedStore = nearStores.find((st) => st.name === boughtAt) || (boughtAt ? nearStores.find((st) => sameStore(st.name, boughtAt)) : null)
  const boughtListed = !!pickedStore || bigNames.includes(boughtAt)
  const boughtTyped = boughtOther || (boughtAt !== '' && !boughtListed)
  const pickStore = (v) => {
    if (v === '__other') { setBoughtOther(true); setBoughtAt(''); return }
    setBoughtOther(false)
    const st = nearStores.find((x) => x.name === v)
    setBoughtAt(v)
    setBoughtAddr(st?.addr || '')
    setBoughtPhone(st?.phone || '')
  }
  const [purchaseDate, setPurchaseDate] = useState(item?.purchaseDate || '')
  const [warrantyExpires, setWarrantyExpires] = useState(item?.warrantyExpires || '')
  const [price, setPrice] = useState(item?.price || '')
  const [notes, setNotes] = useState(item?.notes || '')
  const [files, setFiles] = useState(item?.files || [])
  const [busy, setBusy] = useState(false)

  const onPick = async (e) => {
    const picked = Array.from(e.target.files || [])
    e.target.value = '' // allow re-picking the same file
    if (!picked.length) return
    setBusy(true)
    try {
      const saved = []
      for (const f of picked) saved.push(await saveFile(f))
      setFiles((prev) => [...prev, ...saved])
    } catch (err) {
      console.warn('Could not save file', err)
    } finally {
      setBusy(false)
    }
  }

  const removeFile = async (id) => {
    setFiles((prev) => prev.filter((f) => f.id !== id))
    try { await deleteFile(id) } catch { /* ignore */ }
  }

  const submit = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    onSave({
      name: trimmed,
      category,
      qty,
      vendor: vendor.trim(),
      model: model.trim(),
      serial: serial.trim(),
      boughtAt: boughtAt.trim(),
      boughtAddr: boughtAt.trim() ? boughtAddr.trim() : '',
      boughtPhone: boughtAt.trim() ? boughtPhone.trim() : '',
      purchaseDate,
      warrantyExpires,
      price: formatPrice(price),
      notes: notes.trim(),
      files,
    })
  }

  return (
    <Sheet
      title={editing ? 'Edit item' : 'Add to this room'}
      onClose={onClose}
      footer={
        <>
          {editing && <button className="link-danger" onClick={onDelete}><Icon.trash size={18} /></button>}
          <button className="btn secondary" onClick={onClose}>Cancel</button>
          <button className="btn" onClick={submit} disabled={!name.trim()}>{editing ? 'Save' : 'Save item'}</button>
        </>
      }
    >
      <div className="field">
        <label>What is it?</label>
        <select
          className="item-quickpick"
          value={custom ? '__other' : (suggestions.includes(name) ? name : '')}
          onChange={(e) => {
            const v = e.target.value
            if (v === '__other') { setCustom(true); setName('') }
            else if (v) { setCustom(false); setName(v) }
          }}
        >
          <option value="">Pick an item…</option>
          {alphabetize(suggestions).map((s) => <option key={s} value={s}>{s}</option>)}
          <option value="__other">Something else…</option>
        </select>
        {custom && (
          <input type="text" value={name} autoFocus
            placeholder="Type what it is (brand, model, anything)"
            onChange={(e) => setName(e.target.value)}
            style={{ marginTop: 8 }} />
        )}
      </div>

      <div className="field">
        <label htmlFor="item-qty">Quantity</label>
        <select id="item-qty" value={qty} onChange={(e) => setQty(e.target.value)} style={{ maxWidth: 140 }}>
          {[...new Set([...Array.from({ length: 12 }, (_, i) => String(i + 1)), qty])].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        {+qty > 1 && <div className="hint">For the price below, put the total you paid for all {qty}.</div>}
      </div>

      <div className="field">
        <label>What kind of record is this?</label>
        <div className="cat-picker" role="radiogroup" aria-label="What kind of record is this?">
          {categories().map((c) => (
            <button key={c.id} type="button" role="radio" aria-checked={category === c.id} className={category === c.id ? 'on' : ''}
              onClick={() => setCategory(c.id)}>{category === c.id ? '✓ ' : ''}{c.label}</button>
          ))}
        </div>
        <div className="hint">A label only: it sets the icon and the tag you see on this item in lists, search and the report. It does not change the boxes below.</div>
      </div>

      <div className="field">
        <label htmlFor="item-vendor">Store / brand</label>
        <input id="item-vendor" type="text" value={vendor} placeholder="e.g. LG, Ashley, La-Z-Boy"
          onChange={(e) => setVendor(e.target.value)} />
      </div>

      <div className="field">
        <label htmlFor="item-model">Model number</label>
        <input id="item-model" type="text" value={model} placeholder="On the tag or the label"
          autoCapitalize="characters" autoCorrect="off" spellCheck={false} onChange={(e) => setModel(e.target.value)} />
      </div>

      <div className="field">
        <label htmlFor="item-serial">Serial number</label>
        <input id="item-serial" type="text" value={serial} placeholder="On the tag or the label"
          autoCapitalize="characters" autoCorrect="off" spellCheck={false} onChange={(e) => setSerial(e.target.value)} />
      </div>

      <div className="field">
        <label htmlFor="item-bought">Purchased at</label>
        <select id="item-bought" className="item-quickpick"
          value={boughtTyped ? '__other' : (pickedStore?.name || boughtAt)}
          onChange={(e) => pickStore(e.target.value)}>
          <option value="">Pick a store…</option>
          {nearStores.length > 0 && (
            <optgroup label={kind.label + ' near your home'}>
              {nearStores.map((st) => <option key={st.name} value={st.name}>{[st.name, st.city, st.distLabel].filter(Boolean).join(' · ')}</option>)}
            </optgroup>
          )}
          <optgroup label={nearStores.length ? 'Other big names' : 'Big names'}>
            {alphabetize(bigNames).map((n) => <option key={n} value={n}>{n}</option>)}
          </optgroup>
          <option value="__other">Somewhere else…</option>
        </select>
        {boughtTyped && (
          <input type="text" value={boughtAt} placeholder="Type the store or company" aria-label="Store name"
            onChange={(e) => setBoughtAt(e.target.value)} style={{ marginTop: 8 }} />
        )}
        <div className="hint">
          {near.state === 'busy' ? 'Finding ' + kind.label.toLowerCase() + ' within ' + SHOP_RADIUS + ' miles of your home…'
            : nearStores.length ? kind.label + ' within ' + SHOP_RADIUS + ' miles of your home, closest first, then the big names.'
            : near.state === 'ok' ? 'The map shows no ' + kind.label.toLowerCase() + ' within ' + SHOP_RADIUS + ' miles, so these are the big names.'
            : near.state === 'down' ? 'Could not reach the map just now, so these are the big names.'
            : 'Add your address in Home Profile and this list will show the stores near you.'}
        </div>
        {(boughtAt.trim() !== '' || boughtAddr || boughtPhone) && (
          <div className="store-card">
            <label htmlFor="item-bought-addr">Store address</label>
            <input id="item-bought-addr" type="text" value={boughtAddr} placeholder="Not on the map — type it in if you want it saved"
              onChange={(e) => setBoughtAddr(e.target.value)} />
            <label htmlFor="item-bought-phone">Store phone</label>
            <input id="item-bought-phone" type="tel" inputMode="tel" value={boughtPhone} placeholder="Not on the map — type it in if you want it saved"
              onChange={(e) => setBoughtPhone(e.target.value)} />
          </div>
        )}
      </div>

      <div className="field-row">
        <div className="field">
          <label>Purchase date</label>
          <input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} />
        </div>
        <div className="field">
          <label>Price</label>
          <input type="text" inputMode="decimal" value={price} placeholder="$"
            onChange={(e) => setPrice(e.target.value)}
            onBlur={() => setPrice(formatPrice(price))} />
        </div>
      </div>

      <div className="field">
        <label>Warranty expires</label>
        <input type="date" value={warrantyExpires} onChange={(e) => setWarrantyExpires(e.target.value)} />
        <div className="hint">We'll flag it on the home screen when it's within 45 days.</div>
      </div>

      <div className="field">
        <label>Notes</label>
        <textarea value={notes} placeholder="Color, size, who it belongs to, anything else to remember…"
          onChange={(e) => setNotes(e.target.value)} />
      </div>

      <div className="field">
        <label>Photos &amp; files (receipts, warranty PDFs…)</label>
        {files.length > 0 && (
          <div className="attach-list">
            {files.map((f) => (
              <div className="attach" key={f.id}>
                <span className="th"><FileThumb file={f} /></span>
                <span className="nm">{f.name}</span>
                <button className="rm" onClick={() => removeFile(f.id)} aria-label="Remove">×</button>
              </div>
            ))}
          </div>
        )}
        <label className="add-file" style={{ marginTop: files.length ? 8 : 0 }}>
          <Icon.plus size={18} /> {busy ? 'Adding…' : 'Add photo or file'}
          <input type="file" accept="image/*,application/pdf" multiple onChange={onPick} />
        </label>
        <div className="hint">Files stay on this device, in your browser.</div>
      </div>
    </Sheet>
  )
}
