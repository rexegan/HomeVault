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
import { listOf } from '../lib/lists.js'

// Big names to offer when the nearby-store list isn't available yet.
export const HARDWARE_CHAINS = ['Home Depot', "Lowe's", 'Ace Hardware', 'Tractor Supply', 'Harbor Freight', 'True Value', 'Northern Tool', 'Atwoods']

// Sheds, barns and workshops hold tools and equipment, so "where it was bought"
// is a pick-list of the hardware stores near the home.
const isHardwareArea = (area) => area?.variant === 'shed' || /shed|barn|workshop/i.test(area?.name || '')

// Add or edit a stored item (warranty / receipt / manual / appliance / …),
// including photo & PDF attachments.
export default function ItemForm({ item, area, presetName, nearbyStores = [], storesBusy = false, hasAddress = false, onNeedStores, onSave, onDelete, onClose }) {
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
  const [vendor, setVendor] = useState(item?.vendor || '')
  const [vendorOther, setVendorOther] = useState(false)
  const storePick = isHardwareArea(area)

  // One line per store name, closest first: "Name · City · 3.2 mi".
  const nearOptions = (() => {
    const seen = new Set(), out = []
    for (const st of nearbyStores) {
      const key = st.name.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      const city = (st.addr || '').split(', ').pop()
      out.push({ value: st.name, text: [st.name, city, st.distLabel].filter(Boolean).join(' · ') })
    }
    return out
  })()
  // The big chains are always offered, minus any already found nearby.
  const chainOptions = listOf('item.hardwareStore', HARDWARE_CHAINS)
    .filter((n) => !nearOptions.some((o) => sameStore(o.value, n)))
    .map((n) => ({ value: n, text: n }))
  // An item saved as "Harbor Freight" still lines up with "Harbor Freight Tools".
  const allStores = [...nearOptions, ...chainOptions]
  const vendorMatch = allStores.find((o) => o.value === vendor) || allStores.find((o) => sameStore(o.value, vendor))
  const vendorListed = !!vendorMatch

  // Look up the stores near the home the first time this list is needed.
  useEffect(() => {
    if (storePick && !nearbyStores.length) onNeedStores?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storePick])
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
        <label>Type</label>
        <div className="cat-picker">
          {categories().map((c) => (
            <button key={c.id} className={category === c.id ? 'on' : ''} onClick={() => setCategory(c.id)}>{c.label}</button>
          ))}
        </div>
      </div>

      {storePick ? (
        <div className="field">
          <label>Where was it purchased?</label>
          <select
            className="item-quickpick"
            value={vendorOther || (vendor && !vendorListed) ? '__other' : (vendorMatch?.value || '')}
            onChange={(e) => {
              const v = e.target.value
              if (v === '__other') { setVendorOther(true); setVendor('') }
              else { setVendorOther(false); setVendor(v) }
            }}
          >
            <option value="">Pick a store…</option>
            {nearOptions.length > 0 && (
              <optgroup label="Near your home">
                {nearOptions.map((o) => <option key={o.value} value={o.value}>{o.text}</option>)}
              </optgroup>
            )}
            <optgroup label={nearOptions.length ? 'Other big stores' : 'Big stores'}>
              {alphabetize(chainOptions).map((o) => <option key={o.value} value={o.value}>{o.text}</option>)}
            </optgroup>
            <option value="__other">Somewhere else…</option>
          </select>
          {(vendorOther || (vendor && !vendorListed)) && (
            <input type="text" value={vendor} placeholder="Type the store or company"
              onChange={(e) => setVendor(e.target.value)} style={{ marginTop: 8 }} />
          )}
          <div className="hint">
            {storesBusy ? 'Finding the hardware stores near your home…'
              : nearbyStores.length ? 'Hardware stores near your home, closest first, then the big chains.'
              : hasAddress ? 'Could not look up nearby stores just now, so these are the big chains.'
              : 'Add your address in Home Profile and this list will show the hardware stores near you.'}
          </div>
        </div>
      ) : (
        <div className="field">
          <label>Store / brand / company</label>
          <input type="text" value={vendor} placeholder="e.g. Home Depot, LG, ABC Roofing"
            onChange={(e) => setVendor(e.target.value)} />
        </div>
      )}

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
        <textarea value={notes} placeholder="Model #, serial #, where you bought it, anything to remember…"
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
