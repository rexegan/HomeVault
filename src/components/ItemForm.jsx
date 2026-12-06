import { useEffect, useRef, useState } from 'react'
import Sheet from './Sheet.jsx'
import { Icon } from '../lib/icons.jsx'
import { categories } from '../lib/defaults.js'
import { saveFile, deleteFile } from '../lib/db.js'
import { formatPrice } from '../lib/storage.js'
import { suggestionsFor } from '../lib/suggestions.js'
import { sameStore } from '../lib/purchases.js'
import FileThumb from './FileThumb.jsx'
import { alphabetize, withoutOther } from '../lib/alpha.js'
import { listOf, k } from '../lib/lists.js'
import { shopKindFor, shopsNear, shopsQuick, shopPhone, shopsOfKind, shopsSplit, SHOP_RADIUS, SHOP_CLOSE } from '../lib/shops.js'

// Sheds, barns and workshops hold tools and equipment. Before "Purchased at" had
// its own line, the store for those items was saved on the brand line (then called "Store / brand").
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

  // The item's name decides the kind of thing it is, and that sets both lists:
  // the brands that make it, and the stores that sell it within about an hour's drive.
  const kind = shopKindFor(name, area)
  const brands = alphabetize(withoutOther(listOf(k('item.brand', kind.label), kind.brands)))
  const brandListed = brands.find((b) => b.toLowerCase() === vendor.trim().toLowerCase()) || ''
  const [brandOther, setBrandOther] = useState(() => vendor !== '' && !brandListed)
  const brandTyped = brandOther || (vendor !== '' && !brandListed)

  // Two answers feed the list. The full one (every kind of store, with phone
  // numbers) is asked for once when the app opens and kept for a month; until it
  // is in, a quick search for just this kind of store fills the list.
  const [full, setFull] = useState(null)
  const [quick, setQuick] = useState({ id: '', shops: [], ok: false })
  useEffect(() => {
    if (!homeAddress) return
    let live = true
    shopsNear(homeAddress).then((res) => { if (live && res.ok) setFull(res.shops) }).catch(() => {})
    return () => { live = false }
  }, [homeAddress])
  useEffect(() => {
    if (!homeAddress || full) return
    let live = true
    // While the name is being typed, wait for a pause before searching.
    const t = setTimeout(() => {
      shopsQuick(homeAddress, kind).then((res) => { if (live) setQuick({ id: kind.id, shops: res.shops, ok: res.ok }) })
    }, custom ? 700 : 0)
    return () => { live = false; clearTimeout(t) }
  }, [homeAddress, kind.id, !!full])   // eslint-disable-line react-hooks/exhaustive-deps
  const quickHere = quick.id === kind.id
  const lookup = !homeAddress ? 'none' : full || (quickHere && quick.ok) ? 'ok' : quickHere ? 'down' : 'busy'
  const split = shopsSplit(full ? shopsOfKind(full, kind) : quickHere ? quick.shops : [])
  const nearStores = [...split.near, ...split.far]
  const bigNames = listOf(k('item.store', kind.label), kind.chains).filter((n) => !nearStores.some((st) => sameStore(st.name, n)))
  const pickedStore = nearStores.find((st) => st.name === boughtAt) || (boughtAt ? nearStores.find((st) => sameStore(st.name, boughtAt)) : null)
  // A store saved earlier stays picked while the map is still being asked.
  const boughtListed = !!pickedStore || bigNames.includes(boughtAt)
  const boughtTyped = boughtOther || (boughtAt !== '' && !boughtListed && lookup !== 'busy')
  useEffect(() => {
    // Fill in what the map knows about the picked store, without touching what is already there.
    if (!pickedStore) return
    if (!boughtAddr && pickedStore.addr) setBoughtAddr(pickedStore.addr)
    if (!boughtPhone && pickedStore.phone) setBoughtPhone(pickedStore.phone)
  }, [pickedStore?.name, pickedStore?.phone])   // eslint-disable-line react-hooks/exhaustive-deps
  const pickedNow = useRef('')
  const [phoneBusy, setPhoneBusy] = useState(false)
  const pickStore = (v) => {
    if (v === '__other') { pickedNow.current = ''; setPhoneBusy(false); setBoughtOther(true); setBoughtAt(''); return }
    setBoughtOther(false)
    const st = nearStores.find((x) => x.name === v)
    setBoughtAt(v)
    setBoughtAddr(st?.addr || '')
    setBoughtPhone(st?.phone || '')
    // The quick list has no phone numbers: ask the map for this one store's.
    pickedNow.current = v
    if (st && !st.phone && st.osm) {
      setPhoneBusy(true)
      shopPhone(st.osm).then((ph) => {
        if (pickedNow.current !== v) return
        setPhoneBusy(false)
        if (ph) setBoughtPhone((cur) => cur || ph)
      })
    } else setPhoneBusy(false)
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
        <label htmlFor="item-vendor">Brand</label>
        <select id="item-vendor" className="item-quickpick" value={brandTyped ? '__other' : brandListed}
          onChange={(e) => {
            const v = e.target.value
            if (v === '__other') { setBrandOther(true); setVendor('') } else { setBrandOther(false); setVendor(v) }
          }}>
          <option value="">Pick a brand…</option>
          <optgroup label={kind.id === 'general' ? 'Brands' : 'Brands: ' + kind.thing.toLowerCase()}>
            {brands.map((b) => <option key={b} value={b}>{b}</option>)}
          </optgroup>
          <option value="__other">Another brand…</option>
        </select>
        {brandTyped && (
          <input id="item-vendor-other" type="text" value={vendor} placeholder="Type the brand or maker" aria-label="Brand name"
            onChange={(e) => setVendor(e.target.value)} style={{ marginTop: 8 }} />
        )}
        <div className="hint">
          {kind.id === 'general'
            ? 'Pick what it is at the top and this list changes to the brands that make that kind of thing.'
            : 'The brands that make ' + kind.thing.toLowerCase() + ', matched to what you picked at the top.'}
        </div>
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
          {lookup === 'busy' && boughtAt && !boughtListed && <option value={boughtAt}>{boughtAt}</option>}
          {split.near.length > 0 && (
            <optgroup label={'Close to home (within ' + SHOP_CLOSE + ' miles)'}>
              {split.near.map((st) => <option key={st.name} value={st.name}>{[st.name, st.city, st.distLabel].filter(Boolean).join(' · ')}</option>)}
            </optgroup>
          )}
          {split.far.length > 0 && (
            <optgroup label={'Within about an hour’s drive (' + SHOP_CLOSE + ' to ' + SHOP_RADIUS + ' miles)'}>
              {split.far.map((st) => <option key={st.name} value={st.name}>{[st.name, st.city, st.distLabel].filter(Boolean).join(' · ')}</option>)}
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
          {lookup === 'busy' ? 'Finding ' + kind.label.toLowerCase() + ' within about an hour’s drive of your home…'
            : nearStores.length ? kind.label + ' within about an hour’s drive (' + SHOP_RADIUS + ' miles) of your home, closest first, then the big names.'
            : lookup === 'ok' ? 'The map shows no ' + kind.label.toLowerCase() + ' within ' + SHOP_RADIUS + ' miles, so these are the big names.'
            : lookup === 'down' ? 'Could not reach the map just now, so these are the big names. Open this again in a minute and the stores near you should be here.'
            : 'Add your address in Home Profile and this list will show the stores near you.'}
        </div>
        {(boughtAt.trim() !== '' || boughtAddr || boughtPhone) && (
          <div className="store-card">
            <label htmlFor="item-bought-addr">Store address</label>
            <input id="item-bought-addr" type="text" value={boughtAddr} placeholder="Not on the map — type it in if you want it saved"
              onChange={(e) => setBoughtAddr(e.target.value)} />
            <label htmlFor="item-bought-phone">Store phone</label>
            <input id="item-bought-phone" type="tel" inputMode="tel" value={boughtPhone} placeholder={phoneBusy ? 'Looking up the phone number…' : 'Not on the map — type it in if you want it saved'}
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
