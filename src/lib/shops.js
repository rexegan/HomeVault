// "Purchased at" for anything stored in a room: the stores near the home that
// sell that kind of thing (a couch → furniture stores, a TV → electronics…),
// with the street address and phone number when the map has them.
//
// Uses the same free OpenStreetMap services as Local Hardware. One lookup
// covers every kind of store within 25 miles and is kept for the browser
// session, so picking a different item does not ask again.

import { overpassPost, nominatimElements } from './overpass.js'
import { geocodeAddress } from './hardware.js'

export const SHOP_RADIUS = 25

// kind of thing → the map's shop types that sell it, the big names to always offer,
// and the words in an item's name that point to it. Checked in this order.
export const SHOP_KINDS = [
  { id: 'pool', label: 'Pool & spa stores', osm: /^swimming_pool$/, name: /\bpools?\b|\bspas?\b|hot tub/i, ask: ['pool supply store'],
    match: /pool|\bspa\b|hot tub|chlor|salt cell|skimmer|algaecide|muriatic|stabilizer|diving board/i,
    chains: ["Leslie's Pool Supplies", 'Pinch A Penny', 'Home Depot', "Lowe's", 'Walmart', 'Costco', 'Amazon'] },
  { id: 'electronics', label: 'Electronics stores', osm: /^(electronics|computer|hifi|video_games|wholesale)$/, ask: ['electronics store'],
    match: /\btvs?\b|television|speaker|sound ?bar|receiver|streaming|game console|gaming|computer|laptop|monitor|printer|router|modem|wi-?fi|camera|tablet|\bphone|smart (home|speaker|display|lock|thermostat)|doorbell|electronics|projector|stereo|turntable|headphone/i,
    chains: ['Best Buy', 'Walmart', 'Target', 'Costco', "Sam's Club", 'Apple Store', 'Micro Center', 'Amazon'] },
  { id: 'appliance', label: 'Appliance stores', osm: /^(appliance|electronics|doityourself|wholesale)$/, ask: ['appliance store'],
    match: /refrigerator|fridge|\brange\b|stove|\boven|cooktop|microwave|vent hood|dishwasher|washer|dryer|freezer|ice maker|wine fridge|appliance|vacuum|coffee maker|espresso|toaster|blender|mixer|food processor|air fryer|instant pot|pressure cooker|slow cooker|humidifier|dehumidifier|air purifier|space heater|sewing machine/i,
    chains: ['Home Depot', "Lowe's", 'Best Buy', 'Costco', "Sam's Club", 'Walmart', "Conn's HomePlus", 'Target', 'Amazon'] },
  { id: 'hardware', label: 'Hardware & home improvement stores', osm: /^(doityourself|hardware|country_store|agrarian|trade|paint)$/, ask: ['hardware store', 'home improvement store'],
    match: /tool|drill|\bsaw|ladder|compressor|generator|mower|trimmer|edger|blower|chainsaw|pressure washer|\bhose|paint|lumber|faucet|\bsink|toilet|shower|\btub\b|disposal|\bdoors?\b|window(?! cover)|\block|garage door|opener|water heater|water softener|water filter|furnace|air condition|hvac|thermostat|flooring|countertop|cabinets|backsplash|smoke|detector|extinguisher|workbench|shop vac|wheelbarrow|shovel|\brake\b|sprinkler|insulation|ceiling fan|light fixture|shelving|storage rack|gas can|battery charger|jack\b/i,
    chains: ['Home Depot', "Lowe's", 'Ace Hardware', 'Tractor Supply', 'Harbor Freight', 'True Value', 'Northern Tool', 'Atwoods', 'Amazon'] },
  { id: 'outdoor', label: 'Garden & outdoor stores', osm: /^(garden_centre|doityourself|hardware|outdoor|garden_furniture|country_store|agrarian)$/, ask: ['garden center', 'home improvement store'],
    match: /grill|smoker|patio|fire pit|umbrella|planter|outdoor|trampoline|play ?set|swing|hammock|pergola|gazebo|\bshed\b|fence|garden|bird|deck box/i,
    chains: ['Home Depot', "Lowe's", 'Walmart', 'Costco', 'Tractor Supply', 'Ace Hardware', 'Target', 'Amazon'] },
  { id: 'sports', label: 'Sporting goods stores', osm: /^(sports|outdoor|bicycle|fishing|hunting|golf)$/, ask: ['sporting goods store'],
    match: /\bbikes?\b|bicycle|treadmill|exercise|elliptical|weights|\bgym\b|golf|fishing|hunting|kayak|camping|\btent\b|sports|firearm|gun safe|\bsafe\b|cooler/i,
    chains: ['Academy Sports + Outdoors', "Dick's Sporting Goods", 'Bass Pro Shops', "Cabela's", 'Walmart', 'Target', 'Amazon'] },
  { id: 'music', label: 'Music stores', osm: /^musical_instrument$/, ask: ['music store'],
    match: /piano|guitar|instrument|drum|violin|keyboard \(music\)/i,
    chains: ['Guitar Center', 'Sam Ash', 'Sweetwater (online)', 'Amazon'] },
  { id: 'bedding', label: 'Mattress & bedding stores', osm: /^(bed|furniture|houseware|wholesale)$/, ask: ['mattress store'],
    match: /mattress|box spring|bedding|pillow|linen|sheets|comforter|towel/i,
    chains: ['Mattress Firm', 'Ashley', 'Costco', "Sam's Club", 'Walmart', 'Target', 'IKEA', 'Amazon'] },
  { id: 'furniture', label: 'Furniture stores', osm: /^(furniture|bed|antiques|interior_decoration|garden_furniture)$/, ask: ['furniture store'],
    match: /sofa|couch|sectional|chair|recliner|table|\bdesk|dresser|nightstand|\bbeds?\b|bed frame|headboard|bookcase|bookshel|cabinet|hutch|buffet|ottoman|bench|stool|armoire|\bchest\b|furniture|futon|loveseat|console|crib|vanity|entertainment center|tv stand/i,
    chains: ['Ashley', 'Rooms To Go', 'IKEA', 'La-Z-Boy', 'Havertys', 'Living Spaces', 'Nebraska Furniture Mart', 'Pottery Barn', 'Crate & Barrel', 'West Elm',
      'Costco', "Sam's Club", 'Target', 'Walmart', 'Wayfair (online)', 'Amazon'] },
  { id: 'decor', label: 'Home goods & décor stores', osm: /^(houseware|interior_decoration|lighting|kitchen|curtain|carpet|frame|craft|variety_store|department_store)$/, ask: ['home goods store'],
    match: /\brugs?\b|curtain|drape|blind|shade|window cover|lamp|chandelier|mirror|\bart|decor|frame|clock|vase|plant|candle|cookware|dish|glass|silverware|flatware|knife|knives|\bpots?\b|\bpans?\b|bakeware|china|crystal|collectible|photo/i,
    chains: ['HomeGoods', 'At Home', 'Hobby Lobby', 'Target', 'Walmart', 'Kirkland’s', 'Pottery Barn', 'Crate & Barrel', 'IKEA', 'Costco', 'Wayfair (online)', 'Amazon'] },
  { id: 'general', label: 'Stores', osm: /^(department_store|wholesale|variety_store|general|supermarket)$/, ask: ['department store'],
    match: /./,
    chains: ['Walmart', 'Target', 'Costco', "Sam's Club", 'Home Depot', "Lowe's", 'Best Buy', 'Amazon'] },
]
const KIND = Object.fromEntries(SHOP_KINDS.map((x) => [x.id, x]))

// Which kind of store sells this thing. The item's name decides; a room only
// breaks the tie when the name says nothing.
export function shopKindFor(itemName, area) {
  const n = String(itemName || '').trim()
  if (n) for (const kd of SHOP_KINDS) if (kd.id !== 'general' && kd.match.test(n)) return kd
  const room = String(area?.name || '').toLowerCase()
  if (area?.variant === 'pool' || /pool/.test(room)) return KIND.pool
  if (area?.variant === 'shed' || area?.variant === 'garage' || /shed|barn|workshop|garage/.test(room)) return KIND.hardware
  if (area?.variant === 'outdoor' || /yard|patio|outdoor/.test(room)) return KIND.outdoor
  return KIND.general
}

const toRad = (d) => (d * Math.PI) / 180
function miles(lat1, lon1, lat2, lon2) {
  const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 3958.8 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

const SHOP_TYPES = 'appliance|electronics|computer|hifi|video_games|furniture|bed|antiques|interior_decoration|houseware|lighting|kitchen|curtain|carpet|frame|craft|' +
  'department_store|variety_store|wholesale|general|doityourself|hardware|country_store|agrarian|trade|paint|garden_centre|outdoor|garden_furniture|' +
  'swimming_pool|sports|bicycle|fishing|hunting|golf|musical_instrument'

function shape(elements, lat, lon) {
  const out = []
  for (const el of elements || []) {
    const t = el.tags || {}
    const name = t.name || t.brand
    const slat = el.lat ?? el.center?.lat, slon = el.lon ?? el.center?.lon
    if (!name || slat == null || slon == null) continue
    const dist = miles(lat, lon, slat, slon)
    if (dist > SHOP_RADIUS + 1) continue
    const street = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ')
    out.push({
      name, shop: t.shop || '', dist, city: t['addr:city'] || '',
      addr: [street, t['addr:city'], [t['addr:state'], t['addr:postcode']].filter(Boolean).join(' ')].filter(Boolean).join(', '),
      phone: t.phone || t['contact:phone'] || '',
      distLabel: dist < 10 ? dist.toFixed(1) + ' mi' : Math.round(dist) + ' mi',
    })
  }
  return out.sort((a, b) => a.dist - b.dist)
}

// One lookup per home address per browser session.
const CACHE = 'hv:shops:v1'
let memo = null   // { address, promise }

export function shopsNear(address) {
  const addr = String(address || '').trim()
  if (!addr) return Promise.resolve({ shops: [], ok: false })
  if (memo?.address === addr) return memo.promise
  try {
    const saved = JSON.parse(sessionStorage.getItem(CACHE) || 'null')
    if (saved?.address === addr && saved.shops?.length) { memo = { address: addr, promise: Promise.resolve({ shops: saved.shops, ok: true, lat: saved.lat, lon: saved.lon }) }; return memo.promise }
  } catch { /* no saved copy */ }
  const promise = (async () => {
    const geo = await geocodeAddress(addr)
    if (!geo) return { shops: [], ok: false }
    const r = Math.round(SHOP_RADIUS * 1609)
    const at = `(around:${r},${geo.lat},${geo.lon})`
    const q = `[out:json][timeout:25];(nwr["shop"~"^(${SHOP_TYPES})$"]["name"]${at};nwr["shop"="supermarket"]["name"~"Walmart|Target|Costco|Sam's",i]${at};);out center 1500;`
    try {
      const js = await overpassPost(q, { timeoutMs: 20000 })
      const shops = shape(js.elements, geo.lat, geo.lon)
      try { sessionStorage.setItem(CACHE, JSON.stringify({ address: addr, lat: geo.lat, lon: geo.lon, shops })) } catch { /* too big to keep: fine */ }
      return { shops, ok: true, lat: geo.lat, lon: geo.lon }
    } catch (err) {
      console.warn('Store lookup: the main map service did not answer', err)
      return { shops: [], ok: false, lat: geo.lat, lon: geo.lon }
    }
  })()
  memo = { address: addr, promise }
  promise.then((res) => { if (!res.ok && memo?.promise === promise) memo = null }, () => { if (memo?.promise === promise) memo = null })
  return promise
}

// When the main map service is down: a slower search for just this kind of store.
const backup = new Map()
export function shopsBackup(kind, lat, lon) {
  const key = kind.id + '|' + lat.toFixed(2) + '|' + lon.toFixed(2)
  if (!backup.has(key)) backup.set(key, nominatimElements(lat, lon, SHOP_RADIUS, kind.ask, (x) => x.name && x.category === 'shop')
    .then((els) => shape(els, lat, lon).map((s) => ({ ...s, kindId: kind.id }))).catch(() => []))
  return backup.get(key)
}

// The stores of one kind, closest first, one line per store name.
export function shopsOfKind(shops, kind, limit = 30) {
  const seen = new Set(), out = []
  for (const s of shops) {
    if (!(s.kindId === kind.id || kind.osm.test(s.shop) || kind.name?.test(s.name))) continue
    const key = s.name.toLowerCase().replace(/[^a-z0-9]/g, '')
    if (seen.has(key)) continue
    seen.add(key); out.push(s)
    if (out.length >= limit) break
  }
  return out
}
