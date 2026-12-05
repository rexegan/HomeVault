import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from './lib/icons.jsx'
import * as store from './lib/storage.js'
import { warrantyStatus } from './lib/storage.js'
import { exportBackup, importBackup, lastBackupDate } from './lib/backup.js'
import { installFormNav } from './lib/formNav.js'
import FloorPlan from './components/FloorPlan.jsx'
import AreaView from './components/AreaView.jsx'
import AreaForm from './components/AreaForm.jsx'
import ItemForm from './components/ItemForm.jsx'
import ItemDetail from './components/ItemDetail.jsx'
import SearchView from './components/SearchView.jsx'
import ExpiringView from './components/ExpiringView.jsx'
import ReportView from './components/ReportView.jsx'
import HomeProfile from './components/HomeProfile.jsx'
import SnapCapture from './components/SnapCapture.jsx'
import HomeCare from './components/HomeCare.jsx'
import ProsView from './components/ProsView.jsx'
import HardwareView from './components/HardwareView.jsx'
import ReferralsView from './components/ReferralsView.jsx'
import AllItemsView from './components/AllItemsView.jsx'
import RoomsView from './components/RoomsView.jsx'
import ScansView from './components/ScansView.jsx'
import WeatherView from './components/WeatherView.jsx'
import PoolForm from './components/PoolForm.jsx'
import CivicView from './components/CivicView.jsx'
import FinanceView from './components/FinanceView.jsx'
import MoneyView from './components/MoneyView.jsx'
import FinishesForm from './components/FinishesForm.jsx'
import LawnView from './components/LawnView.jsx'
import ForecastView from './components/ForecastView.jsx'
import RemindersView from './components/RemindersView.jsx'
import VehicleView, { VehicleForm } from './components/VehicleView.jsx'
import EmergencyView from './components/EmergencyView.jsx'
import ClaimKitView from './components/ClaimKitView.jsx'
import BinderView from './components/BinderView.jsx'
import StashView from './components/StashView.jsx'
import RoomKit from './components/RoomKit.jsx'
import SettingsView from './components/SettingsView.jsx'
import { KITS } from './lib/roomKits.js'
import { careTasks, careCounts } from './lib/maintenance.js'
import { buildSample } from './lib/sample.js'
import { INTAKE_QUESTIONS, INTAKE_TOTAL, KEY_FIELDS } from './lib/intake.js'
import { geocodeAddress, findHardwareStores } from './lib/hardware.js'
import { shopsNear } from './lib/shops.js'

export default function App() {
  const [state, setState] = useState(store.load)
  // view: {name:'home'} | {name:'area', areaId} | {name:'search'} | {name:'expiring'}
  const [view, setView] = useState({ name: 'home' })
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState(null)
  const [query, setQuery] = useState('')
  const [intake, setIntake] = useState(() => {
    const m = store.loadIntake()
    // One-time migration: 'Home builder' moved up to slot 2 in section 01.
    try {
      if (!localStorage.getItem('homevault:intake:migr1')) {
        const remap = { 'property:0:9': 'property:0:2', 'property:0:2': 'property:0:3',
          'property:0:3': 'property:0:4', 'property:0:4': 'property:0:5', 'property:0:5': 'property:0:6',
          'property:0:6': 'property:0:7', 'property:0:7': 'property:0:8', 'property:0:8': 'property:0:9' }
        const out = { ...m }
        for (const from of Object.keys(remap)) delete out[from]
        for (const [from, to] of Object.entries(remap)) if (m[from] != null) out[to] = m[from]
        localStorage.setItem('homevault:intake:migr1', '1')
        store.saveIntake(out)
        return out
      }
    } catch { /* ignore */ }
    return m
  })
  const importRef = useRef(null)
  useEffect(() => installFormNav(), [])

  // Every screen opens at its top (not wherever the page was scrolled), and the
  // home page remembers where you were when you come back to it.
  const homeScroll = useRef(0)
  const viewKey = view.name + ':' + (view.areaId || '') + ':' + (view.vehicleId || '')
  useEffect(() => {
    const onScroll = () => { if (view.name === 'home') homeScroll.current = window.scrollY }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [view.name])
  useEffect(() => {
    window.scrollTo(0, view.name === 'home' ? homeScroll.current : 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewKey])

  // "Today" at midnight — stable for the session, used for warranty math.
  const today = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d }, [])

  // Persist on every change.
  useEffect(() => { store.save(state) }, [state])
  useEffect(() => { store.saveIntake(intake) }, [intake])

  const setIntakeValue = (id, value) => setIntake((m) => {
    const next = { ...m }
    if (!value || !value.trim()) delete next[id]
    else next[id] = value
    return next
  })

  // Which Home Profile answers have been filed into a room's vault: {questionId: itemId}
  const [filed, setFiled] = useState(() => {
    try { return JSON.parse(localStorage.getItem('homevault:filed') || '{}') } catch { return {} }
  })
  useEffect(() => {
    try { localStorage.setItem('homevault:filed', JSON.stringify(filed)) } catch { /* ignore */ }
  }, [filed])

  // Create a real vault item in the mapped room from a filled-in profile answer.
  const fileFromProfile = (questionId, mapping, value) => {
    const area = state.areas.find((a) => a.name.toLowerCase() === mapping.room.toLowerCase())
    if (!area) { flash(`Add a "${mapping.room}" room first`); return }
    const next = store.addItem(state, area.id, { name: mapping.item, category: mapping.category, notes: value })
    const created = next.items[next.items.length - 1]
    setState(next)
    setFiled((f) => ({ ...f, [questionId]: created.id }))
    flash(`Filed in ${area.name}`)
  }

  // Home Care: last-done dates per maintenance task.
  const [care, setCare] = useState(store.loadCare)
  useEffect(() => { store.saveCare(care) }, [care])
  const markCareDone = (taskId) => {
    const d = new Date(); d.setHours(0, 0, 0, 0)
    const iso = d.toISOString().slice(0, 10)
    setCare((m) => ({ ...m, [taskId]: iso }))
    flash('Logged as done today')
  }
  // Record the day a task was really done (not just "today"); an empty date clears it.
  const setCareDate = (taskId, iso) => {
    if (!iso) return undoCare(taskId)
    setCare((m) => ({ ...m, [taskId]: iso }))
    flash('Saved')
  }
  const undoCare = (taskId) => setCare((m) => {
    const next = { ...m }; delete next[taskId]; return next
  })
  const careDue = careCounts(careTasks(intake, state, care, today)).due

  // My Pros: the home's service contacts.
  const [pros, setPros] = useState(() => store.loadPros().map((p) => ({
    officePhone: '', cellPhone: p.phone || '', email: '', website: '', owner: '',
    street: '', city: '', state: '', zip: '', license: '', referredBy: '',
    jobs: [], ...p,
  })))
  useEffect(() => { store.savePros(pros) }, [pros])
  const addPro = (data) => { setPros((l) => [...l, { id: store.newProId(), ...data }]); flash('Added') }
  const updatePro = (proId, data) => { setPros((l) => l.map((p) => (p.id === proId ? { ...p, ...data } : p))); flash('Saved') }
  const deletePro = (proId) => { setPros((l) => l.filter((p) => p.id !== proId)); flash('Deleted') }

  // Local Hardware: cached nearby-store results.
  const [hardware, setHardware] = useState(() => {
    try { return JSON.parse(localStorage.getItem('homevault:hardware:v3') || 'null') } catch { return null }
  })
  const cacheHardware = (data) => {
    setHardware(data)
    try { localStorage.setItem('homevault:hardware:v3', JSON.stringify(data)) } catch { /* ignore */ }
  }
  // "Where'd I put this?": things and the place they were put.
  const [stash, setStash] = useState(() => {
    try { const v = JSON.parse(localStorage.getItem('homevault:stash:v1') || '[]'); return Array.isArray(v) ? v : [] } catch { return [] }
  })
  useEffect(() => { try { localStorage.setItem('homevault:stash:v1', JSON.stringify(stash)) } catch { /* ignore */ } }, [stash])
  const saveStash = (entryId, draft) => {
    setStash((l) => entryId ? l.map((e) => (e.id === entryId ? { ...e, ...draft } : e)) : [...l, { ...draft, id: store.id('s'), added: new Date().toISOString().slice(0, 10) }])
    flash('Saved')
  }
  const deleteStash = (entryId) => { setStash((l) => l.filter((e) => e.id !== entryId)); flash('Removed') }

  // Room lists: medicine cabinet (rx), chemicals (chem) and safe, as { kind: { areaId: [entries] } }.
  const [kits, setKits] = useState(() => {
    try { const v = JSON.parse(localStorage.getItem('homevault:kits:v1') || '{}'); return v && typeof v === 'object' ? v : {} } catch { return {} }
  })
  useEffect(() => { try { localStorage.setItem('homevault:kits:v1', JSON.stringify(kits)) } catch { /* ignore */ } }, [kits])
  const saveKitEntry = (kind, areaId, entryId, draft) => {
    setKits((all) => {
      const list = all[kind]?.[areaId] || []
      const next = entryId ? list.map((e) => (e.id === entryId ? { ...e, ...draft } : e)) : [...list, { ...draft, id: store.id('k') }]
      return { ...all, [kind]: { ...(all[kind] || {}), [areaId]: next } }
    })
    flash('Saved')
  }
  const deleteKitEntry = (kind, areaId, entryId) => {
    setKits((all) => ({ ...all, [kind]: { ...(all[kind] || {}), [areaId]: (all[kind]?.[areaId] || []).filter((e) => e.id !== entryId) } }))
    flash('Removed')
  }

  // Forms that list nearby stores can ask for the lookup before Local Hardware
  // has ever been opened. Uses the Home Profile address, same as that screen.
  const [storesBusy, setStoresBusy] = useState(false)
  const homeAddress = (intake?.[KEY_FIELDS.address] || '').trim()
  // Start finding the stores near the home quietly, a few seconds after the app
  // opens, so "Purchased at" has them ready (kept on the device for a month).
  useEffect(() => {
    if (!homeAddress) return
    const t = setTimeout(() => { shopsNear(homeAddress) }, 5000)
    return () => clearTimeout(t)
  }, [homeAddress])
  const loadNearbyStores = async () => {
    if (storesBusy || hardware?.stores?.length || !homeAddress) return
    setStoresBusy(true)
    try {
      const geo = await geocodeAddress(homeAddress)
      if (geo) {
        const found = await findHardwareStores(geo.lat, geo.lon)
        if (found.length) cacheHardware({ address: homeAddress, stores: found, radius: 15, when: new Date().toISOString().slice(0, 10) })
      }
    } catch (e) {
      console.warn('Nearby store lookup failed', e)
    } finally {
      setStoresBusy(false)
    }
  }

  // 3D scans index (model blobs live in IndexedDB; this is just the list).
  const [scans, setScans] = useState(() => {
    try { return JSON.parse(localStorage.getItem('homevault:scans:v1') || '[]') } catch { return [] }
  })
  useEffect(() => {
    try { localStorage.setItem('homevault:scans:v1', JSON.stringify(scans)) } catch { /* ignore */ }
  }, [scans])
  const addScan = (data) => {
    const d = new Date(); d.setHours(0, 0, 0, 0)
    setScans((l) => [...l, { id: store.newProId(), added: d.toISOString().slice(0, 10), ...data }])
    flash('3D scan saved')
  }
  const deleteScan = (scanId) => { setScans((l) => l.filter((s) => s.id !== scanId)); flash('Scan deleted') }

  // Weather cache (coords + last forecast).
  const [weather, setWeather] = useState(() => {
    try { return JSON.parse(localStorage.getItem('homevault:weather:v1') || 'null') } catch { return null }
  })
  const cacheWeather = (data) => {
    setWeather(data)
    try { localStorage.setItem('homevault:weather:v1', JSON.stringify(data)) } catch { /* ignore */ }
  }

  // County/City jurisdiction cache.
  const [civic, setCivic] = useState(() => {
    try { return JSON.parse(localStorage.getItem('homevault:civic:v2') || 'null') } catch { return null }
  })
  const cacheCivic = (data) => {
    setCivic(data)
    try { localStorage.setItem('homevault:civic:v2', JSON.stringify(data)) } catch { /* ignore */ }
  }

  // Insurance / taxes record.
  const [finance, setFinance] = useState(() => {
    try { return JSON.parse(localStorage.getItem('homevault:finance:v1') || '{}') } catch { return {} }
  })
  useEffect(() => {
    try { localStorage.setItem('homevault:finance:v1', JSON.stringify(finance)) } catch { /* ignore */ }
  }, [finance])
  const setFinanceValue = (id, val) => setFinance((m) => ({ ...m, [id]: val }))

  // Financial (mortgage, value, utilities).
  const [moneyRec, setMoneyRec] = useState(() => {
    try {
      const m = JSON.parse(localStorage.getItem('homevault:money:v1') || '{}')
      // Purchase price & lump-sum improvements moved into the Cost basis block.
      if (m['val.purchase'] && !m['basis.price']) { m['basis.price'] = m['val.purchase']; m['basis.how'] = m['basis.how'] || 'Bought' }
      if (m['val.improvements'] && !m['basis.improvements']) {
        m['basis.improvements'] = [{ id: 'imp-earlier', kind: 'Earlier improvements', what: 'Earlier improvements (lump sum)', cost: m['val.improvements'] }]
      }
      if (/ it$/.test(m['basis.how'] || '')) m['basis.how'] = m['basis.how'].replace(/ it$/, '')
      delete m['val.purchase']; delete m['val.improvements']
      return m
    } catch { return {} }
  })
  useEffect(() => {
    try { localStorage.setItem('homevault:money:v1', JSON.stringify(moneyRec)) } catch { /* ignore */ }
  }, [moneyRec])
  const setMoneyValue = (id, val) => setMoneyRec((m) => ({ ...m, [id]: val }))

  // Paint / flooring / wallpaper history per room: { [areaId]: [entries] }.
  const [finishes, setFinishes] = useState(() => {
    try {
      const v2 = JSON.parse(localStorage.getItem('homevault:finishes:v2') || 'null')
      if (v2) return v2
      // Migrate the old single-profile format into stacked entries.
      const v1 = JSON.parse(localStorage.getItem('homevault:finishes:v1') || '{}')
      const out = {}
      for (const [areaId, f] of Object.entries(v1)) {
        const list = []
        const mk = (kind, e) => list.push({ id: store.newProId(), kind, ...e })
        if (f.paintBrand || f.wallColor) mk('Paint', {
          where: 'Whole room', product: f.paintBrand || '', colorName: f.wallColor || '',
          finish: f.sheen || '', store: f.paintStore || '', doneBy: f.paintedBy || '',
          date: f.paintedDate || '', qty: f.gallons ? f.gallons + ' gal' : '', totalCost: f.paintCost || '',
          notes: [f.trimColor && 'Trim: ' + f.trimColor, f.ceilingColor && 'Ceiling: ' + f.ceilingColor].filter(Boolean).join(' · '),
        })
        if (f.floorType || f.floorBrand) mk('Flooring', {
          where: 'Whole room', product: f.floorBrand || '', colorName: f.floorColor || '',
          finish: f.floorType || '', store: f.floorStore || '', doneBy: f.floorInstaller || '',
          date: f.floorDate || '', qty: f.floorArea ? f.floorArea + ' sq ft' : '', totalCost: f.floorCost || '',
          notes: f.floorCostSqft ? f.floorCostSqft + '/sq ft' : '',
        })
        if (f.wallpaper) mk('Wallpaper', { product: f.wallpaper })
        if (f.tile) mk('Tile / backsplash', { product: f.tile })
        if (f.countertops) mk('Countertops', { product: f.countertops })
        if (f.molding) mk('Trim / molding', { product: f.molding })
        if (f.hardware) mk('Hardware', { product: f.hardware })
        if (list.length) out[areaId] = list
      }
      return out
    } catch { return {} }
  })
  useEffect(() => {
    try { localStorage.setItem('homevault:finishes:v2', JSON.stringify(finishes)) } catch { /* ignore */ }
  }, [finishes])
  const saveFinishEntry = (areaId, entryId, draft) => {
    setFinishes((m) => {
      const list = m[areaId] || []
      const next = entryId
        ? list.map((e) => (e.id === entryId ? { ...e, ...draft, id: entryId } : e))
        : [...list, { ...draft, id: store.newProId() }]
      return { ...m, [areaId]: next }
    })
    flash('Entry saved')
  }
  const deleteFinishEntry = (areaId, entryId) => {
    setFinishes((m) => ({ ...m, [areaId]: (m[areaId] || []).filter((e) => e.id !== entryId) }))
    flash('Entry deleted')
  }

  // Load the complete sample home (items, profile, care history, pros).
  const loadSample = () => {
    if (state.items.length > 0 || pros.length > 0) {
      if (!confirm('Load the sample home? This replaces the items, Home Profile, Home Maintenance history and Pros currently on this device.')) return
    }
    const sample = buildSample(today)
    let next = { ...state, items: [] }
    for (const it of sample.items) {
      const area = next.areas.find((a) => a.name.toLowerCase() === it.areaName.toLowerCase())
      if (!area) continue
      const { areaName, ...data } = it
      next = store.addItem(next, area.id, { files: [], ...data })
    }
    setState(next)
    setIntake(sample.intake)
    setCare(sample.care)
    setPros(sample.pros(store.newProId))
    if (sample.finishes) {
      const fm = {}
      for (const [areaName, vals] of Object.entries(sample.finishes)) {
        const area = next.areas.find((a) => a.name.toLowerCase() === areaName.toLowerCase())
        if (area) fm[area.id] = vals.map((e) => ({ id: store.newProId(), ...e }))
      }
      setFinishes(fm)
    }
    if (sample.pool) setPool(sample.pool)
    if (sample.emergency) setEmergency(sample.emergency)
    if (sample.money) setMoneyRec((m) => ({ ...m, ...sample.money }))
    if (sample.vehicles) setVehicles(sample.vehicles.map((v) => ({ id: store.newProId(), ...v, log: (v.log || []).map((e) => ({ id: store.newProId(), files: [], ...e })) })))
    if (sample.finance) setFinance((f) => ({ ...f, ...sample.finance }))
    if (sample.lawn) setLawn({ profile: sample.lawn.profile, entries: sample.lawn.entries.map((e) => ({ id: store.newProId(), ...e })) })
    loadSampleStash(sample)
    flash('Sample home loaded — explore away!')
  }
  // The made-up "Where'd I put this?" entries. Added alongside anything already written down, never in place of it.
  const loadSampleStash = (sample = buildSample(today)) =>
    setStash((l) => [...l.filter((e) => !String(e.id).startsWith('st-s')), ...(sample.stash || [])])

  // Lawn & Landscape: profile + stacked job log.
  const [lawn, setLawn] = useState(() => {
    try { return JSON.parse(localStorage.getItem('homevault:lawn:v1') || '{"profile":{},"entries":[]}') } catch { return { profile: {}, entries: [] } }
  })
  useEffect(() => {
    try { localStorage.setItem('homevault:lawn:v1', JSON.stringify(lawn)) } catch { /* ignore */ }
  }, [lawn])
  const setLawnProfile = (k, val) => setLawn((l) => ({ ...l, profile: { ...l.profile, [k]: val } }))
  const saveLawnEntry = (id, draft) => {
    setLawn((l) => ({
      ...l,
      entries: id
        ? l.entries.map((e) => (e.id === id ? { ...e, ...draft, id } : e))
        : [...l.entries, { ...draft, id: store.newProId() }],
    }))
    flash('Yard job saved')
  }
  const deleteLawnEntry = (id) => { setLawn((l) => ({ ...l, entries: l.entries.filter((e) => e.id !== id) })); flash('Deleted') }

  // Vehicles in the garage: [{id, year, make, model, vin, …, log:[entries]}]
  const [vehicles, setVehicles] = useState(() => {
    try { return JSON.parse(localStorage.getItem('homevault:vehicles:v1') || '[]') } catch { return [] }
  })
  useEffect(() => {
    try { localStorage.setItem('homevault:vehicles:v1', JSON.stringify(vehicles)) } catch { /* ignore */ }
  }, [vehicles])
  const saveVehicle = (id, data) => {
    if (id) { setVehicles((l) => l.map((x) => (x.id === id ? { ...x, ...data, id, log: x.log || [] } : x))); flash('Vehicle saved'); return id }
    const nid = store.newProId()
    setVehicles((l) => [...l, { ...data, id: nid, log: [] }]); flash('Vehicle added'); return nid
  }
  const deleteVehicle = (id) => { setVehicles((l) => l.filter((x) => x.id !== id)); flash('Vehicle deleted') }
  const saveVehicleLog = (vid, logId, draft) => {
    setVehicles((l) => l.map((x) => (x.id !== vid ? x : {
      ...x,
      log: logId ? (x.log || []).map((e) => (e.id === logId ? { ...e, ...draft, id: logId } : e))
        : [...(x.log || []), { ...draft, id: store.newProId() }],
    })))
    flash('Logged')
  }
  const deleteVehicleLog = (vid, logId) => {
    setVehicles((l) => l.map((x) => (x.id !== vid ? x : { ...x, log: (x.log || []).filter((e) => e.id !== logId) })))
    flash('Deleted')
  }

  // Emergency card answers.
  const [emergency, setEmergency] = useState(() => {
    try { return JSON.parse(localStorage.getItem('homevault:emergency:v1') || '{}') } catch { return {} }
  })
  useEffect(() => {
    try { localStorage.setItem('homevault:emergency:v1', JSON.stringify(emergency)) } catch { /* ignore */ }
  }, [emergency])
  const setEmergencyValue = (k, val) => setEmergency((m) => ({ ...m, [k]: val }))

  // The on-page sample button is gone, but the sample is still one link away:
  // open the app with ?sample on the end to fill it with the fictional home.
  useEffect(() => {
    try {
      const u = new URL(window.location.href)
      if (u.searchParams.has('sample')) {
        const only = u.searchParams.get('sample')
        u.searchParams.delete('sample')
        window.history.replaceState({}, '', u.pathname + (u.search || '') + u.hash)
        // ?sample=stash adds just the "Where'd I put this?" examples and leaves everything else alone.
        if (only === 'stash') { loadSampleStash(); flash('15 sample entries added') } else loadSample()
      }
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Swimming Pool profile.
  const [pool, setPool] = useState(() => {
    try { return JSON.parse(localStorage.getItem('homevault:pool:v1') || '{}') } catch { return {} }
  })
  useEffect(() => {
    try { localStorage.setItem('homevault:pool:v1', JSON.stringify(pool)) } catch { /* ignore */ }
  }, [pool])
  const setPoolValue = (k, val) => setPool((m) => ({ ...m, [k]: val }))

  // Snap & File: create the scanned item in its room and confirm.
  const saveSnap = (areaId, data) => {
    setState((s) => store.addItem(s, areaId, data))
    const area = store.areaById(state, areaId)
    flash(area ? `Filed in ${area.name}` : 'Filed')
    setModal(null)
  }

  // Filings whose vault item still exists (so a deleted item lets you re-file).
  const validFiled = {}
  for (const qid in filed) {
    if (state.items.some((it) => it.id === filed[qid])) validFiled[qid] = true
  }
  const resetIntake = () => {
    if (!confirm('Clear all Home Profile answers? This cannot be undone.')) return
    setIntake({})
    flash('Home Profile cleared')
  }
  const intakeDone = INTAKE_QUESTIONS.filter((id) => intake[id] && String(intake[id]).trim() !== '').length

  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(null), 1800) }

  const currentArea = view.name === 'area' ? store.areaById(state, view.areaId) : null
  // If the open area was deleted, fall back home.
  useEffect(() => {
    if (view.name === 'area' && !currentArea) setView({ name: 'home' })
  }, [view, currentArea])

  // Warranty counts for the dashboard strip and topbar badge.
  const dashTotals = useMemo(() => {
    let soon = 0, expired = 0
    for (const it of state.items) {
      const w = warrantyStatus(it, today)
      if (w?.state === 'soon') soon++
      else if (w?.state === 'expired') expired++
    }
    return { soon, expired }
  }, [state, today])

  // ---- Area actions ----
  const saveArea = (data) => {
    if (modal.area) {
      setState((s) => store.updateArea(s, modal.area.id, data))
      flash('Area updated')
    } else {
      setState((s) => store.addArea(s, data))
      flash('Area added')
    }
    setModal(null)
  }
  const removeArea = () => {
    const a = modal.area
    if (!confirm(`Delete "${a.name}" and everything stored in it? This can't be undone.`)) return
    setState((s) => store.deleteArea(s, a.id))
    setModal(null)
    setView({ name: 'home' })
    flash('Area deleted')
  }

  // ---- Item actions ----
  const saveItem = (data) => {
    if (modal.item) {
      setState((s) => store.updateItem(s, modal.item.id, data))
      flash('Saved')
    } else {
      setState((s) => store.addItem(s, modal.areaId, data))
      flash('Added')
    }
    setModal(null)
  }
  const removeItem = () => {
    if (!confirm('Delete this item?')) return
    setState((s) => store.deleteItem(s, modal.item.id))
    setModal(null)
    flash('Deleted')
  }

  // ---- Backup ----
  const [backedUp, setBackedUp] = useState(() => lastBackupDate())
  const doExport = async () => {
    try {
      const r = await exportBackup(state)
      setBackedUp(lastBackupDate())
      flash(`Everything saved — ${r.settings} sections, ${r.files} file${r.files === 1 ? '' : 's'}`)
    } catch (e) {
      console.warn(e); alert('Sorry, the backup could not be created.')
    }
  }
  const onImportPick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!confirm('Restoring a backup will replace everything currently in HomeVault. Continue?')) return
    try {
      const r = await importBackup(file)
      if (r.reload) { flash('Restored — reloading…'); setTimeout(() => window.location.reload(), 500); return }
      setState(r.state)
      setView({ name: 'home' })
      flash('Backup restored (items only — this was an older backup)')
    } catch (err) {
      console.warn(err)
      alert(err.message || 'That file could not be restored.')
    }
  }

  // Re-read a possibly-updated item for the detail modal.
  const liveItem = (id) => state.items.find((it) => it.id === id) || null
  const openItem = (id) => setModal({ type: 'itemDetail', itemId: id })

  const titles = { search: 'Search', stash: "Where'd I put this?", expiring: 'Warranties', report: 'Inventory report', intake: 'Home Profile', care: 'Home Maintenance', pros: 'My Pros', hardware: 'Local Hardware', referrals: 'Repair Referrals', allItems: 'Everything stored', rooms: 'Rooms & areas', scans: '3D Home Scans', lawn: 'Lawn & Landscape', forecast: 'Replacement forecast', vehicle: 'Vehicle', emergency: 'Emergency card', claim: 'Insurance claim kit', binder: 'Home binder', reminders: 'Calendar reminders', weather: 'Weather at home', civic: 'County / City', finance: 'Insurance / Taxes', money: 'Financial', settings: 'Settings' }

  return (
    <div className="app">
      <header className="topbar">
        {view.name === 'home' ? (
          <div className="brand"><Icon.house size={24} /> HomeVault</div>
        ) : (
          <button className="back-btn" onClick={() => setView(view.name === 'vehicle' && view.areaId ? { name: 'area', areaId: view.areaId } : { name: 'home' })}>
            <Icon.back size={22} /> {view.name === 'vehicle' && view.areaId ? 'Garage' : 'Home'}
          </button>
        )}
        {view.name === 'home'
          ? <div className="topbar-tag">Your entire home&hellip; finally, all in one place.</div>
          : <div className="spacer" />}

        {view.name === 'home' && (
          <>
            <button className="ghost" onClick={() => setModal({ type: 'snap' })} aria-label="Snap and file a receipt">
              <Icon.camera size={18} /> Snap
            </button>
            <button className="icon-btn" onClick={() => { setQuery(''); setView({ name: 'search' }) }} aria-label="Search">
              <Icon.search size={20} />
            </button>
            <button className="icon-btn" onClick={() => setView({ name: 'settings' })} aria-label="Settings" title="Settings">
              <Icon.gear size={20} />
            </button>
          </>
        )}
        {view.name === 'area' && currentArea && (
          <button className="ghost" onClick={() => setModal({ type: 'item', item: null, areaId: currentArea.id })}>
            <Icon.plus size={18} /> Add
          </button>
        )}
        {(view.name === 'search' || view.name === 'stash' || view.name === 'expiring' || view.name === 'report' || view.name === 'intake' || view.name === 'care' || view.name === 'pros' || view.name === 'hardware' || view.name === 'referrals' || view.name === 'allItems' || view.name === 'rooms' || view.name === 'scans' || view.name === 'lawn' || view.name === 'vehicle' || view.name === 'emergency' || view.name === 'claim' || view.name === 'binder' || view.name === 'forecast' || view.name === 'reminders' || view.name === 'weather' || view.name === 'civic' || view.name === 'finance' || view.name === 'money' || view.name === 'settings') && (
          <div className="brand" style={{ fontSize: 18 }}>{titles[view.name]}</div>
        )}
      </header>

      <main className={'content' + (view.name === 'home' ? ' wide' : '')}>
        {view.name === 'home' && (
          <>
            {/* Home Profile is where loading the house in begins, so it leads the page until it is finished. */}
            {intakeDone < INTAKE_TOTAL && (
              <button className={'start-here' + (intakeDone === 0 ? ' fresh' : '')} onClick={() => setView({ name: 'intake' })}>
                <span className="sh-badge">{intakeDone === 0 ? 'Start here' : 'Keep going'}</span>
                <span className="sh-body">
                  <strong>{intakeDone === 0 ? 'Start with your Home Profile' : 'Finish your Home Profile'}</strong>
                  <span className="sh-sub">
                    {intakeDone === 0
                      ? 'Tell HomeVault about your home first: the address, the systems, each room. Maintenance, the forecast, local stores and your county offices all fill in from it.'
                      : `${intakeDone} of ${INTAKE_TOTAL} answered. The more you fill in, the more HomeVault can do for you.`}
                  </span>
                  <span className="sh-meter">
                    <span className="sh-bar"><span className="sh-fill" style={{ width: (INTAKE_TOTAL ? (intakeDone / INTAKE_TOTAL * 100) : 0) + '%' }} /></span>
                    <span className="sh-n">{intakeDone} / {INTAKE_TOTAL}</span>
                  </span>
                </span>
                <span className="sh-go">{intakeDone === 0 ? 'Start' : 'Continue'} <Icon.chevron size={20} /></span>
              </button>
            )}
            <div className="dash">
              <button className="stat as-btn" onClick={() => setView({ name: 'allItems' })}>
                <div className="n">{state.items.length}</div>
                <div className="l">Things stored</div>
              </button>
              <button className="stat as-btn" onClick={() => setView({ name: 'rooms' })}>
                <div className="n">{state.areas.length}</div>
                <div className="l">Rooms &amp; areas</div>
              </button>
              <button className="stat as-btn stat-tool" onClick={() => setView({ name: 'stash' })}>
                <div className="n">🔎</div>
                <div className="l">Where'd I put this?</div>
              </button>
              <button className={'stat as-btn' + (dashTotals.soon ? ' alert' : '')} onClick={() => setView({ name: 'expiring' })}>
                <div className="n">{dashTotals.soon}</div>
                <div className="l">Warranties expiring soon</div>
              </button>
              <button className={'stat as-btn' + (dashTotals.expired ? ' danger' : '')} onClick={() => setView({ name: 'expiring' })}>
                <div className="n">{dashTotals.expired}</div>
                <div className="l">Warranties expired</div>
              </button>
              <button className="stat as-btn stat-tool" onClick={() => setView({ name: 'civic' })}>
                <div className="n">🏛️</div>
                <div className="l">County / City</div>
              </button>
              <button className="stat as-btn stat-tool" onClick={() => setView({ name: 'weather' })}>
                <div className="n">🌤️</div>
                <div className="l">Weather &amp; maintenance</div>
              </button>
              {/* Insurance / Taxes and Financial always sit side by side, in that order. */}
              <span className="dash-pair">
              <button className="stat as-btn stat-tool" onClick={() => setView({ name: 'finance' })}>
                <div className="n">🛡️</div>
                <div className="l">Insurance / Taxes</div>
              </button>
              <button className="stat as-btn stat-tool" onClick={() => setView({ name: 'money' })}>
                <div className="n">💵</div>
                <div className="l">Financial</div>
              </button>
              </span>
            </div>

            <div className="home-grid">
              <div className="home-center">
                <FloorPlan
                  state={state}
                  today={today}
                  profile={intake}
                  kits={kits}
                  onOpenKit={(kind, areaId) => setModal({ type: 'kit', kind, areaId })}
                  onOpenArea={(areaId) => setView({ name: 'area', areaId })}
                  onAddArea={(zone) => setModal({ type: 'area', area: null, zone })}
                  onOpenProfile={() => setView({ name: 'intake' })}
                />
              </div>

              <aside className="home-rail rail-left">
            <button className="profile-card compact oneline" onClick={() => setView({ name: 'care' })}>
              <span className="profile-icon care-icon icon-host">
                <Icon.clock size={22} />
                {careDue > 0 && <span className="icon-badge" title={careDue + ' due'}>{careDue}</span>}
              </span>
              <span className="profile-body">
                <strong>Home maintenance schedule</strong>
              </span>
              <span className="profile-chev"><Icon.chevron size={20} /></span>
            </button>

            <button className="profile-card" onClick={() => setView({ name: 'forecast' })}>
              <span className="profile-icon forecast-icon"><Icon.tag size={22} /></span>
              <span className="profile-body">
                <strong>Replacement Forecast</strong>
                <span className="profile-sub">What will wear out, when, and what to set aside each month.</span>
              </span>
              <span className="profile-chev"><Icon.chevron size={20} /></span>
            </button>

            <button className="profile-card" onClick={() => setView({ name: 'reminders' })}>
              <span className="profile-icon reminders-icon"><Icon.clock size={22} /></span>
              <span className="profile-body">
                <strong>Calendar Reminders</strong>
                <span className="profile-sub">Warranties, maintenance, taxes — straight into your calendar.</span>
              </span>
              <span className="profile-chev"><Icon.chevron size={20} /></span>
            </button>

            <button className="profile-card" onClick={() => setView({ name: 'pros' })}>
              <span className="profile-icon pros-icon"><Icon.tools size={22} /></span>
              <span className="profile-body">
                <strong>My Pros</strong>
                <span className="profile-sub">Plumber, electrician, A/C, etc. — your call list.</span>
              </span>
              {pros.length > 0 && <span className="pros-count-pill">{pros.length}</span>}
              <span className="profile-chev"><Icon.chevron size={20} /></span>
            </button>

            <button className="profile-card" onClick={() => setView({ name: 'hardware' })}>
              <span className="profile-icon hw-icon"><Icon.storefront size={22} /></span>
              <span className="profile-body">
                <strong>Local Hardware</strong>
                <span className="profile-sub">The closest hardware stores to your address, with directions.</span>
              </span>
              <span className="profile-chev"><Icon.chevron size={20} /></span>
            </button>

            <button className="profile-card compact" onClick={() => setView({ name: 'referrals' })}>
              <span className="profile-icon refs-icon"><Icon.referral size={22} /></span>
              <span className="profile-body">
                <strong>Repair Referrals</strong>
                <span className="profile-sub">Trusted ways to find help.</span>
              </span>
              <span className="profile-chev"><Icon.chevron size={20} /></span>
            </button>

            <button className="profile-card" onClick={() => setView({ name: 'lawn' })}>
              <span className="profile-icon lawn-icon"><Icon.yard size={22} /></span>
              <span className="profile-body">
                <strong>Lawn &amp; Landscape</strong>
                <span className="profile-sub">Fertilize plants and trees, front, back, and sides.</span>
              </span>
              {lawn.entries.length > 0 && <span className="pros-count-pill">{lawn.entries.length}</span>}
              <span className="profile-chev"><Icon.chevron size={20} /></span>
            </button>

            <button className="profile-card" onClick={() => setView({ name: 'scans' })}>
              <span className="profile-icon scans-icon"><Icon.house size={22} /></span>
              <span className="profile-body">
                <strong>3D Home Scans</strong>
                <span className="profile-sub">Scan rooms with your phone and spin them in 3D, right here.</span>
              </span>
              {scans.length > 0 && <span className="pros-count-pill">{scans.length}</span>}
              <span className="profile-chev"><Icon.chevron size={20} /></span>
            </button>
              </aside>

              <aside className="home-rail rail-right">
            {intakeDone >= INTAKE_TOTAL && <button className="profile-card" onClick={() => setView({ name: 'intake' })}>
              <span className="profile-icon"><Icon.book size={22} /></span>
              <span className="profile-body">
                <strong>Home Profile</strong>
                <span className="profile-sub">Capture everything about your home — exterior, systems, every room, and documents.</span>
                <span className="profile-meter">
                  <span className="pm-bar"><span className="pm-fill" style={{ width: (INTAKE_TOTAL ? (intakeDone / INTAKE_TOTAL * 100) : 0) + '%' }} /></span>
                  <span className="pm-n">{intakeDone} / {INTAKE_TOTAL}</span>
                </span>
              </span>
              <span className="profile-chev"><Icon.chevron size={20} /></span>
            </button>}

            <button className="profile-card" onClick={() => setView({ name: 'emergency' })}>
              <span className="profile-icon emerg-icon"><Icon.shield size={22} /></span>
              <span className="profile-body">
                <strong>Emergency Card</strong>
                <span className="profile-sub">Shutoffs, who to call, the family plan — printable for the fridge.</span>
              </span>
              <span className="profile-chev"><Icon.chevron size={20} /></span>
            </button>

            <button className="profile-card" onClick={() => setView({ name: 'claim' })}>
              <span className="profile-icon claim-icon"><Icon.receipt size={22} /></span>
              <span className="profile-body">
                <strong>Insurance Claim Kit</strong>
                <span className="profile-sub">Room-by-room, photo-backed — ready the day you need it.</span>
              </span>
              <span className="profile-chev"><Icon.chevron size={20} /></span>
            </button>

            <button className="profile-card" onClick={() => setView({ name: 'binder' })}>
              <span className="profile-icon binder-icon"><Icon.book size={22} /></span>
              <span className="profile-body">
                <strong>Home Binder</strong>
                <span className="profile-sub">Handoff packet for a buyer, colors, equipment, who fixed what.</span>
              </span>
              <span className="profile-chev"><Icon.chevron size={20} /></span>
            </button>

            <div className="backup-bar">
              <span className="profile-icon report-icon"><Icon.clipboard size={22} /></span>
              <div className="backup-text">
                <div className="bk-head"><strong>Home inventory report</strong><div className="backup-actions">
                <button className="btn secondary small" onClick={() => setView({ name: 'report' })}><Icon.file size={16} /> View report</button>
              </div></div>
                <span>A printable summary of everything, for insurance or your records.</span>
              </div>
            </div>
            <div className="backup-bar">
              <span className="profile-icon zillow-icon"><Icon.homeValue size={22} /></span>
              <div className="backup-text">
                <div className="bk-head"><strong>Zillow</strong><div className="backup-actions">
                <button className="btn secondary small" onClick={() => {
                  const addr = (intake[KEY_FIELDS.address] || '').trim()
                  if (!addr) { flash('Add your address in the Home Profile first'); setView({ name: 'intake' }); return }
                  // Zillow's canonical address deep-link: for an exact match it
                  // redirects server-side straight to the home's property page.
                  const slug = encodeURIComponent(addr.replace(/\s+/g, '-')).replace(/%2C/g, ',')
                  window.open('https://www.zillow.com/homes/' + slug + '_rb/', '_blank', 'noopener')
                }}>🏠 Open Zillow</button>
              </div></div>
                <span>Your home's page — value, history and details from your address.</span>
                <span className="zillow-hint">Signed into Zillow as the owner? Tap “Public view” there to see the photos.</span>
              </div>
            </div>
            <div className="backup-bar">
              <span className="profile-icon settings-icon"><Icon.gear size={22} /></span>
              <div className="backup-text">
                <div className="bk-head"><strong>Settings</strong><div className="backup-actions">
                <button className="btn secondary small" onClick={() => setView({ name: 'settings' })}><Icon.edit size={16} /> Edit the lists</button>
              </div></div>
                <span>Add, reword or remove the choices in any drop-down list in the app.</span>
              </div>
            </div>
            <div className="backup-bar">
              <span className="profile-icon backup-icon"><Icon.archive size={22} /></span>
              <div className="backup-text">
                <div className="bk-head"><strong>Backup &amp; restore</strong><div className="backup-actions">
                <button className="btn secondary small" onClick={doExport}><Icon.box size={16} /> Export</button>
                <button className="btn secondary small" onClick={() => importRef.current?.click()}><Icon.file size={16} /> Import</button>
              </div></div>
                <span>{backedUp
                  ? 'Everything saved to a file — last backup ' + backedUp + '. Do it again after big changes.'
                  : state.items.length > 0
                    ? 'Not backed up yet — save everything to a file so nothing can be lost.'
                    : 'Save everything to a file, or move it to another device.'}</span>
              </div>
              <input ref={importRef} type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={onImportPick} />
            </div>
              </aside>
            </div>
          </>
        )}

        {view.name === 'area' && currentArea && (
          <AreaView
            kits={kits}
            onOpenKit={(kind) => setModal({ type: 'kit', kind, areaId: currentArea.id })}
            state={state}
            area={currentArea}
            today={today}
            poolValues={pool}
            homeAddress={(intake[KEY_FIELDS.address] || '').trim()}
            weatherCoords={weather?.lat ? { lat: weather.lat, lon: weather.lon } : null}
            poolCare={careTasks(intake, state, care, today).filter((t) => /swimming pool/i.test(t.room || ''))}
            onAddPro={addPro}
            vehicles={vehicles}
            onAddVehicle={() => setModal({ type: 'vehicle', vehicleId: null, areaId: currentArea.id })}
            onOpenVehicle={(vid) => setView({ name: 'vehicle', vehicleId: vid, areaId: currentArea.id })}
            finishEntries={finishes[currentArea.id]}
            onAddFinish={() => setModal({ type: 'finishes', areaId: currentArea.id, entryId: null })}
            onEditFinish={(entryId) => setModal({ type: 'finishes', areaId: currentArea.id, entryId })}
            onEditArea={() => setModal({ type: 'area', area: currentArea, zone: currentArea.zone })}
            onQuickAdd={(nm) => setModal({ type: 'item', item: null, areaId: currentArea.id, presetName: nm })}
            onOpenItem={openItem}
          />
        )}

        {view.name === 'search' && (
          <SearchView state={state} today={today} query={query} setQuery={setQuery} onOpenItem={openItem} />
        )}

        {view.name === 'stash' && (
          <StashView state={state} stash={stash} today={today} onSave={saveStash} onDelete={deleteStash} onOpenItem={openItem} />
        )}

        {view.name === 'expiring' && (
          <ExpiringView state={state} today={today} onOpenItem={openItem} />
        )}

        {view.name === 'report' && (
          <ReportView state={state} today={today} profile={intake}
            onOpenAllItems={() => setView({ name: 'allItems' })}
            onOpenRooms={() => setView({ name: 'rooms' })}
            onOpenExpiring={() => setView({ name: 'expiring' })}
            onOpenArea={(areaId) => setView({ name: 'area', areaId })}
            onOpenItem={openItem}
          />
        )}

        {view.name === 'intake' && (
          <HomeProfile values={intake} onChange={setIntakeValue} onReset={resetIntake}
            filed={validFiled} onFile={fileFromProfile} onAddPro={(d) => addPro(d)} />
        )}

        {view.name === 'care' && (
          <HomeCare profile={intake} state={state} lastDone={care} today={today}
            onMarkDone={markCareDone} onSetDate={setCareDate} onUndo={undoCare} />
        )}

        {view.name === 'pros' && (
          <ProsView pros={pros} onAdd={addPro} onUpdate={updatePro} onDelete={deletePro} />
        )}

        {view.name === 'hardware' && (
          <HardwareView profile={intake} cached={hardware} onCache={cacheHardware}
            purchaseData={{ state, finishes, lawn, vehicles }} onOpenItem={openItem} />
        )}

        {view.name === 'referrals' && (
          <ReferralsView profile={intake} />
        )}

        {view.name === 'settings' && (
          <SettingsView address={(intake[KEY_FIELDS.address] || '').trim()} civicInfo={civic?.info} onFlash={flash} />
        )}

        {view.name === 'money' && (
          <MoneyView values={moneyRec} onChange={setMoneyValue}
            address={intake[KEY_FIELDS.address]} civicInfo={civic?.info}
            areas={state.areas} pros={pros} finishes={finishes} />
        )}

        {view.name === 'finance' && (
          <FinanceView values={finance} onChange={setFinanceValue} civicInfo={civic?.info} />
        )}

        {view.name === 'civic' && (
          <CivicView profile={intake} weatherCache={weather} cached={civic} onCache={cacheCivic} />
        )}

        {view.name === 'weather' && (
          <WeatherView profile={intake} cached={weather} onCache={cacheWeather} />
        )}

        {view.name === 'vehicle' && (() => {
          const veh = vehicles.find((x) => x.id === view.vehicleId)
          return veh ? (
            <VehicleView vehicle={veh} today={today}
              onEdit={() => setModal({ type: 'vehicle', vehicleId: veh.id, areaId: view.areaId })}
              onSaveLog={(logId, draft) => saveVehicleLog(veh.id, logId, draft)}
              onDeleteLog={(logId) => deleteVehicleLog(veh.id, logId)} />
          ) : <div className="hint" style={{ padding: 16 }}>That vehicle is gone — go back to the garage.</div>
        })()}

        {view.name === 'emergency' && (
          <EmergencyView values={emergency} onChange={setEmergencyValue} profile={intake} pros={pros}
            finance={finance} money={moneyRec} civicInfo={civic?.info} />
        )}

        {view.name === 'claim' && (
          <ClaimKitView state={state} profile={intake} finance={finance} finishes={finishes} lawn={lawn}
            today={today} onOpenItem={openItem} />
        )}

        {view.name === 'binder' && (
          <BinderView state={state} profile={intake} finishes={finishes} lawn={lawn} pool={pool}
            money={moneyRec} pros={pros} care={care} emergency={emergency} today={today} />
        )}

        {view.name === 'forecast' && (
          <ForecastView state={state} finishes={finishes} today={today} onOpenItem={openItem} />
        )}

        {view.name === 'reminders' && (
          <RemindersView state={state} intake={intake} care={care} lawn={lawn} finance={finance}
            finishes={finishes} vehicles={vehicles} today={today} />
        )}

        {view.name === 'lawn' && (
          <LawnView lawn={lawn} onProfile={setLawnProfile} onSaveEntry={saveLawnEntry}
            onDeleteEntry={deleteLawnEntry}
            nearbyStores={(hardware?.stores || []).filter((s) => s.dist <= 20).slice(0, 12)} />
        )}

        {view.name === 'scans' && (
          <ScansView scans={scans} onAdd={addScan} onDelete={deleteScan} />
        )}

        {view.name === 'allItems' && (
          <AllItemsView state={state} today={today} onOpenItem={openItem} />
        )}

        {view.name === 'rooms' && (
          <RoomsView state={state} today={today}
            onOpenArea={(areaId) => setView({ name: 'area', areaId })}
            onAddArea={() => setModal({ type: 'area', area: null, zone: 'inside' })} />
        )}
      </main>

      {modal?.type === 'area' && modal.area && (modal.area.variant === 'pool' || /swimming pool/i.test(modal.area.name)) ? (
        <PoolForm
          area={modal.area}
          values={pool}
          onChange={setPoolValue}
          coords={weather?.lat ? { lat: weather.lat, lon: weather.lon } : null}
          onAddPro={(data) => addPro(data)}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); flash('Pool profile saved') }}
        />
      ) : modal?.type === 'area' && (
        <AreaForm
          area={modal.area}
          defaultZone={modal.zone}
          onSave={saveArea}
          onDelete={removeArea}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'item' && (
        <ItemForm
          item={modal.item}
          presetName={modal.presetName}
          area={store.areaById(state, modal.areaId || modal.item?.areaId)}
          homeAddress={homeAddress}
          onSave={saveItem}
          onDelete={removeItem}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'kit' && KITS[modal.kind] && store.areaById(state, modal.areaId) && (
        <RoomKit kit={KITS[modal.kind]} area={store.areaById(state, modal.areaId)} today={today}
          entries={kits[modal.kind]?.[modal.areaId] || []}
          onSave={(entryId, draft) => saveKitEntry(modal.kind, modal.areaId, entryId, draft)}
          onDelete={(entryId) => deleteKitEntry(modal.kind, modal.areaId, entryId)}
          onClose={() => setModal(null)} />
      )}
      {modal?.type === 'itemDetail' && liveItem(modal.itemId) && (
        <ItemDetail
          item={liveItem(modal.itemId)}
          today={today}
          onEdit={() => setModal({ type: 'item', item: liveItem(modal.itemId) })}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'vehicle' && (
        <VehicleForm
          vehicle={modal.vehicleId ? vehicles.find((x) => x.id === modal.vehicleId) : {}}
          onClose={() => setModal(null)}
          onSave={(draft) => {
            const id = saveVehicle(modal.vehicleId, draft)
            const areaId = modal.areaId
            setModal(null)
            if (!modal.vehicleId) setView({ name: 'vehicle', vehicleId: id, areaId })
          }}
          onDelete={() => { deleteVehicle(modal.vehicleId); setModal(null); setView(modal.areaId ? { name: 'area', areaId: modal.areaId } : { name: 'home' }) }}
        />
      )}

      {modal?.type === 'finishes' && (() => {
        const fa = store.areaById(state, modal.areaId)
        if (!fa) return null
        const entry = modal.entryId ? (finishes[fa.id] || []).find((e) => e.id === modal.entryId) : null
        return (
          <FinishesForm
            area={fa}
            entry={entry}
            nearbyStores={(hardware?.stores || []).filter((s) => s.dist <= 20).slice(0, 12)}
            pros={pros} onAddPro={addPro}
            knownPeople={[...new Set(Object.values(finishes).flat().map((e) => (e.doneBy || '').trim()).filter(Boolean))]}
            onSave={(draft) => { saveFinishEntry(fa.id, modal.entryId, draft); setModal(null) }}
            onDelete={() => { deleteFinishEntry(fa.id, modal.entryId); setModal(null) }}
            onClose={() => setModal(null)}
          />
        )
      })()}

      {modal?.type === 'snap' && (
        <SnapCapture areas={state.areas} onSave={saveSnap} onClose={() => setModal(null)} />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
