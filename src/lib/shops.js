// "Store / brand" and "Purchased at" for anything stored in a room. The item's
// name decides the kind of thing it is (a dresser → furniture, a stereo →
// electronics…), and that picks:
//   - the brands that make that kind of thing, and
//   - the stores that sell it within about an hour's drive of the home, with
//     the street address and phone number when the map has them.
//
// Two free OpenStreetMap services answer, because neither is enough alone:
//   - Photon (a search service) answers in under a second with the stores of one
//     kind, closest first, with street addresses but no phone numbers. It fills
//     the list straight away.
//   - Overpass (the full map data, the same service Local Hardware uses) also has
//     the phone numbers, but is often busy and can take a minute. It is asked
//     once for every kind of store, quietly, starting when the app opens; it
//     keeps trying in the background and its answer is kept on this device for a
//     month. Once it is in, the list uses it.

import { overpassPost } from './overpass.js'
import { geocodeAddress } from './hardware.js'

export const SHOP_RADIUS = 50   // miles: roughly an hour's drive
export const SHOP_CLOSE = 15    // miles: the "close to home" part of the list

// kind of thing → the words in an item's name that point to it, the map's shop
// types that sell it, the big store names to always offer, and the brands that
// make it. Checked in this order; the last one catches everything else.
export const SHOP_KINDS = [
  { id: 'pool', label: 'Pool & spa stores', thing: 'Pool & spa equipment', types: ['swimming_pool'], ask: ['pool supply store'],
    match: /pool|\bspa\b|hot tub|chlor|salt cell|skimmer|algaecide|muriatic|stabilizer|diving board/i,
    chains: ["Leslie's Pool Supplies", 'Pinch A Penny', 'Home Depot', "Lowe's", 'Walmart', 'Costco', 'Amazon'],
    brands: ['Pentair', 'Hayward', 'Jandy', 'Polaris', 'Dolphin (Maytronics)', 'Zodiac', 'Kreepy Krauly', 'Aqua Products', 'Raypak', 'AquaCal', 'Sta-Rite', 'S.R. Smith',
      'Intex', 'Bestway', 'Clorox Pool & Spa', 'HTH', "Leslie's", 'In The Swim', 'BioGuard', 'Taylor (test kits)', 'Hot Spring', 'Jacuzzi', 'Sundance Spas', 'Bullfrog Spas'] },
  { id: 'electronics', label: 'Electronics stores', thing: 'Electronics', types: ['electronics', 'computer', 'hifi', 'video_games', 'wholesale'], ask: ['electronics store'],
    match: /\btvs?\b|television|speaker|sound ?bar|receiver|streaming|game console|gaming|computer|laptop|monitor|printer|router|modem|wi-?fi|camera|tablet|\bphone|smart (home|speaker|display|lock|thermostat)|doorbell|electronics|projector|stereo|turntable|headphone/i,
    chains: ['Best Buy', 'Walmart', 'Target', 'Costco', "Sam's Club", 'Apple Store', 'Micro Center', 'Amazon'],
    brands: ['Samsung', 'LG', 'Sony', 'TCL', 'Vizio', 'Hisense', 'Insignia', 'Panasonic', 'Apple', 'Bose', 'Sonos', 'JBL', 'Yamaha', 'Denon', 'Marantz', 'Onkyo', 'Pioneer',
      'Klipsch', 'Polk Audio', 'Harman Kardon', 'Audio-Technica', 'Roku', 'Amazon (Fire TV / Echo)', 'Google Nest', 'Dell', 'HP', 'Lenovo', 'Asus', 'Acer', 'Microsoft', 'Nintendo',
      'PlayStation', 'Xbox', 'Canon', 'Nikon', 'GoPro', 'Ring', 'Arlo', 'Netgear', 'TP-Link', 'Eero', 'Linksys', 'Epson', 'Brother', 'Logitech'] },
  { id: 'appliance', label: 'Appliance stores', thing: 'Appliances', types: ['appliance', 'electronics', 'doityourself', 'wholesale'], ask: ['appliance store'],
    match: /refrigerator|fridge|\brange\b|stove|\boven|cooktop|microwave|vent hood|dishwasher|washer|dryer|freezer|ice maker|wine fridge|appliance|vacuum|coffee maker|espresso|toaster|blender|mixer|food processor|air fryer|instant pot|pressure cooker|slow cooker|humidifier|dehumidifier|air purifier|space heater|sewing machine/i,
    chains: ['Home Depot', "Lowe's", 'Best Buy', 'Costco', "Sam's Club", 'Walmart', "Conn's HomePlus", 'Target', 'Amazon'],
    brands: ['Whirlpool', 'GE', 'GE Profile', 'Café', 'LG', 'Samsung', 'Maytag', 'KitchenAid', 'Frigidaire', 'Bosch', 'Kenmore', 'Amana', 'Electrolux', 'Sub-Zero', 'Wolf', 'Viking',
      'Thermador', 'Miele', 'JennAir', 'Hotpoint', 'Haier', 'Speed Queen', 'Fisher & Paykel', 'Monogram', 'Dacor', 'ZLINE', 'Sharp', 'Panasonic', 'Breville', 'Cuisinart', 'Ninja',
      'Keurig', 'Instant Pot', 'Vitamix', 'Dyson', 'Shark', 'Bissell', 'Hoover', 'iRobot', 'Hamilton Beach', 'Oster', 'Black+Decker', 'Mr. Coffee', "De'Longhi", 'Nespresso',
      'Crock-Pot', 'Singer', 'Honeywell', 'Lasko'] },
  { id: 'hardware', label: 'Hardware & home improvement stores', thing: 'Tools, plumbing & home systems', types: ['doityourself', 'hardware', 'country_store', 'agrarian', 'trade', 'paint'],
    ask: ['hardware store', 'home improvement store'],
    match: /tool|drill|\bsaw|ladder|compressor|generator|mower|trimmer|edger|blower|chainsaw|pressure washer|\bhose|paint|lumber|faucet|\bsink|toilet|shower|\btub\b|disposal|\bdoors?\b|window(?! cover)|\block|garage door|opener|water heater|water softener|water filter|furnace|air condition|hvac|thermostat|flooring|countertop|cabinets|backsplash|smoke|detector|extinguisher|workbench|shop vac|wheelbarrow|shovel|\brake\b|sprinkler|insulation|ceiling fan|light fixture|shelving|storage rack|gas can|battery charger|jack\b/i,
    chains: ['Home Depot', "Lowe's", 'Ace Hardware', 'Tractor Supply', 'Harbor Freight', 'True Value', 'Northern Tool', 'Atwoods', 'Amazon'],
    brands: ['DeWalt', 'Milwaukee', 'Makita', 'Ryobi', 'Ridgid', 'Craftsman', 'Kobalt', 'Bosch', 'Husky', 'Stanley', 'Black+Decker', 'Porter-Cable', 'Hart', 'Bauer', 'Hercules', 'Skil',
      'Metabo HPT', 'Klein Tools', 'Werner', 'Little Giant', 'Honda', 'Stihl', 'Husqvarna', 'Echo', 'Toro', 'John Deere', 'Cub Cadet', 'Troy-Bilt', 'EGO', 'Greenworks', 'Generac',
      'Champion', 'Briggs & Stratton', 'Moen', 'Delta', 'Kohler', 'American Standard', 'Pfister', 'InSinkErator', 'Rheem', 'A.O. Smith', 'Bradford White', 'Rinnai', 'Kwikset',
      'Schlage', 'Chamberlain', 'LiftMaster', 'Genie', 'Trane', 'Carrier', 'Lennox', 'Goodman', 'Honeywell', 'Google Nest', 'ecobee', 'Hunter', 'Hampton Bay', 'Kichler', 'Gladiator',
      'Shop-Vac', 'First Alert', 'Kidde'] },
  { id: 'outdoor', label: 'Garden & outdoor stores', thing: 'Outdoor & patio', types: ['garden_centre', 'doityourself', 'hardware', 'outdoor', 'garden_furniture', 'country_store', 'agrarian'],
    ask: ['garden center', 'home improvement store'],
    match: /grill|smoker|patio|fire pit|umbrella|planter|outdoor|trampoline|play ?set|swing|hammock|pergola|gazebo|\bshed\b|fence|garden|bird|deck box/i,
    chains: ['Home Depot', "Lowe's", 'Walmart', 'Costco', 'Tractor Supply', 'Ace Hardware', 'Target', 'Amazon'],
    brands: ['Weber', 'Traeger', 'Big Green Egg', 'Char-Broil', 'Blackstone', 'Pit Boss', 'Napoleon', 'Kamado Joe', 'Camp Chef', 'Oklahoma Joe’s', 'Yeti', 'Hampton Bay', 'Polywood',
      'Sunbrella', 'Solo Stove', 'Lifetime', 'Suncast', 'Rubbermaid', 'Keter', 'Tuff Shed', 'Springfree', 'Skywalker', 'Backyard Discovery', 'Gorilla Playsets',
      'Better Homes & Gardens', 'allen + roth', 'Home Decorators Collection'] },
  { id: 'sports', label: 'Sporting goods stores', thing: 'Sports, fitness & safes', types: ['sports', 'outdoor', 'bicycle', 'fishing', 'hunting', 'golf'], ask: ['sporting goods store'],
    match: /\bbikes?\b|bicycle|treadmill|exercise|elliptical|weights|\bgym\b|golf|fishing|hunting|kayak|camping|\btent\b|sports|firearm|gun safe|\bsafe\b|cooler/i,
    chains: ['Academy Sports + Outdoors', "Dick's Sporting Goods", 'Bass Pro Shops', "Cabela's", 'Walmart', 'Target', 'Amazon'],
    brands: ['Peloton', 'NordicTrack', 'Bowflex', 'ProForm', 'Sole', 'Schwinn', 'Trek', 'Specialized', 'Giant', 'Huffy', 'Yeti', 'RTIC', 'Igloo', 'Coleman', 'Titleist', 'Callaway',
      'TaylorMade', 'Ping', 'Shimano', 'Liberty Safe', 'Cannon Safe', 'SentrySafe', 'Browning', 'Winchester Safes', 'Rogue Fitness', 'CAP Barbell', 'Concept2'] },
  { id: 'music', label: 'Music stores', thing: 'Musical instruments', types: ['musical_instrument'], ask: ['music store'],
    match: /piano|guitar|instrument|drum|violin|keyboard \(music\)/i,
    chains: ['Guitar Center', 'Sam Ash', 'Sweetwater (online)', 'Amazon'],
    brands: ['Yamaha', 'Fender', 'Gibson', 'Epiphone', 'Martin', 'Taylor', 'Roland', 'Casio', 'Kawai', 'Steinway & Sons', 'Baldwin', 'Pearl', 'Ludwig', 'Ibanez', 'Korg', 'Selmer'] },
  { id: 'bedding', label: 'Mattress & bedding stores', thing: 'Mattresses & bedding', types: ['bed', 'furniture', 'houseware', 'wholesale'], ask: ['mattress store'],
    match: /mattress|box spring|bedding|pillow|linen|sheets|comforter|towel/i,
    chains: ['Mattress Firm', 'Ashley', 'Costco', "Sam's Club", 'Walmart', 'Target', 'IKEA', 'Amazon'],
    brands: ['Tempur-Pedic', 'Sealy', 'Serta', 'Beautyrest', 'Stearns & Foster', 'Purple', 'Casper', 'Tuft & Needle', 'Sleep Number', 'Nectar', 'Saatva', 'Helix', 'Leesa', 'Zinus',
      'Linenspa', 'MyPillow', 'Brooklinen', 'Parachute', 'Pottery Barn', 'Threshold (Target)', 'Mainstays (Walmart)', 'Kirkland Signature (Costco)', 'Ralph Lauren', 'Wamsutta'] },
  { id: 'furniture', label: 'Furniture stores', thing: 'Furniture', types: ['furniture', 'bed', 'antiques', 'interior_decoration', 'garden_furniture'], ask: ['furniture store'],
    match: /sofa|couch|sectional|chair|recliner|table|\bdesk|dresser|nightstand|\bbeds?\b|bed frame|headboard|bookcase|bookshel|cabinet|hutch|buffet|ottoman|bench|stool|armoire|\bchest\b|furniture|futon|loveseat|console|crib|vanity|entertainment center|tv stand/i,
    chains: ['Ashley', 'Rooms To Go', 'IKEA', 'La-Z-Boy', 'Havertys', 'Living Spaces', 'Nebraska Furniture Mart', 'Pottery Barn', 'Crate & Barrel', 'West Elm',
      'Costco', "Sam's Club", 'Target', 'Walmart', 'Wayfair (online)', 'Amazon'],
    brands: ['Ashley', 'Signature Design by Ashley', 'La-Z-Boy', 'Bassett', 'Broyhill', 'Ethan Allen', 'Flexsteel', 'Hooker', 'Lane', 'Thomasville', 'Bernhardt', 'Stickley', 'Drexel',
      'Kincaid', 'Vaughan-Bassett', 'Liberty Furniture', 'Homelegance', 'Coaster', 'Southern Motion', 'Catnapper', 'England', 'Rowe', 'Lexington', 'Universal', 'Pulaski', 'Riverside',
      'Magnolia Home', 'Pottery Barn', 'Crate & Barrel', 'West Elm', 'RH (Restoration Hardware)', 'Arhaus', 'Room & Board', 'Article', 'IKEA', 'Sauder', 'Bush Furniture', 'South Shore',
      'Threshold (Target)', 'Mainstays (Walmart)', 'Better Homes & Gardens', 'Amish / handmade', 'Custom built', 'Antique / family piece'] },
  { id: 'decor', label: 'Home goods & décor stores', thing: 'Home goods & décor', ask: ['home goods store'],
    types: ['houseware', 'interior_decoration', 'lighting', 'kitchen', 'curtain', 'carpet', 'frame', 'craft', 'variety_store', 'department_store'],
    match: /\brugs?\b|curtain|drape|blind|shade|window cover|lamp|chandelier|mirror|\bart|decor|frame|clock|vase|plant|candle|cookware|dish|glass|silverware|flatware|knife|knives|\bpots?\b|\bpans?\b|bakeware|china|crystal|collectible|photo/i,
    chains: ['HomeGoods', 'At Home', 'Hobby Lobby', 'Target', 'Walmart', 'Kirkland’s', 'Pottery Barn', 'Crate & Barrel', 'IKEA', 'Costco', 'Wayfair (online)', 'Amazon'],
    brands: ['Pottery Barn', 'Crate & Barrel', 'West Elm', 'Threshold (Target)', 'Hearth & Hand with Magnolia', 'Magnolia Home', 'Kirkland’s', 'Safavieh', 'nuLOOM', 'Loloi', 'Ruggable',
      'Mohawk Home', 'Hunter Douglas', 'Levolor', 'Bali', 'Lenox', 'Corelle', 'Pyrex', 'Le Creuset', 'Lodge', 'All-Clad', 'Calphalon', 'Cuisinart', 'KitchenAid', 'OXO', 'Yankee Candle',
      'Uttermost', 'Howard Miller', 'Kichler', 'Waterford', 'Wedgwood', 'Fiesta', 'Pioneer Woman', 'Better Homes & Gardens', 'Handmade / local artist', 'Antique / family piece'] },
  { id: 'general', label: 'Stores', thing: 'Everything else', types: ['department_store', 'wholesale', 'variety_store', 'general'], bigBox: true, ask: ['department store'],
    match: /./,
    chains: ['Walmart', 'Target', 'Costco', "Sam's Club", 'Home Depot', "Lowe's", 'Best Buy', 'Amazon'],
    brands: ['Amazon Basics', 'Mainstays (Walmart)', 'Threshold (Target)', 'Kirkland Signature (Costco)', "Member's Mark (Sam's Club)", 'Better Homes & Gardens', 'Handmade',
      'Antique / family piece', 'No brand'] },
]
const KIND = Object.fromEntries(SHOP_KINDS.map((x) => [x.id, x]))

// Which kind of thing this is. The item's name decides; the room only breaks
// the tie when the name says nothing.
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

// Map results → one line per store name (the closest branch), closest first.
function shape(elements, lat, lon) {
  const best = new Map()
  for (const el of elements || []) {
    const t = el.tags || {}
    const name = t.name || t.brand
    const slat = el.lat ?? el.center?.lat, slon = el.lon ?? el.center?.lon
    if (!name || slat == null || slon == null) continue
    const dist = miles(lat, lon, slat, slon)
    if (dist > SHOP_RADIUS + 1) continue
    const key = name.toLowerCase().replace(/[^a-z0-9]/g, '') + '|' + (t.shop || '')
    if (best.has(key) && best.get(key).dist <= dist) continue
    const street = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ')
    best.set(key, {
      name, dist, t: t.shop || '', osm: el.osm || '', city: t['addr:city'] || '',
      addr: [street, t['addr:city'], [t['addr:state'], t['addr:postcode']].filter(Boolean).join(' ')].filter(Boolean).join(', '),
      phone: t.phone || t['contact:phone'] || '',
      distLabel: dist < 10 ? dist.toFixed(1) + ' mi' : Math.round(dist) + ' mi',
    })
  }
  return [...best.values()].sort((a, b) => a.dist - b.dist)
}

// Where the home is: asked once per address.
let geoMemo = null   // { address, promise }
function geoFor(addr) {
  if (geoMemo?.address === addr) return geoMemo.promise
  const promise = geocodeAddress(addr).catch(() => null)
  geoMemo = { address: addr, promise }
  promise.then((g) => { if (!g && geoMemo?.promise === promise) geoMemo = null })
  return promise
}

// The stores of one kind, closest first, one line per store name.
export function shopsOfKind(shops, kind) {
  const seen = new Set()
  return (shops || []).filter((s) => {
    if (!(kind.types.includes(s.t) || (kind.bigBox && s.t === 'supermarket'))) return false
    const key = s.name.toLowerCase().replace(/[^a-z0-9]/g, '')
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

// Split for the list: close to home, then the rest of the hour's drive.
export function shopsSplit(shops, { close = 30, far = 45 } = {}) {
  return {
    near: shops.filter((s) => s.dist <= SHOP_CLOSE).slice(0, close),
    far: shops.filter((s) => s.dist > SHOP_CLOSE).slice(0, far),
  }
}

// Every kind of store within SHOP_RADIUS of the home, in one question to the map.
// Resolves to { shops, ok, lat, lon }: ok is false when the map could not be reached.
const CACHE = 'hv:shops:v3'             // not a homevault: key, so it stays out of backups
const KEEP_DAYS = 30
const ALL_TYPES = [...new Set(SHOP_KINDS.flatMap((x) => x.types))]
let memo = null   // { address, promise }

export function shopsNear(address) {
  const addr = String(address || '').trim()
  if (!addr) return Promise.resolve({ shops: [], ok: false })
  if (memo?.address === addr) return memo.promise
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE) || 'null')
    if (saved?.address === addr && Array.isArray(saved.shops) && Date.now() - saved.at < KEEP_DAYS * 86400000) {
      memo = { address: addr, promise: Promise.resolve({ shops: saved.shops, ok: true, lat: saved.lat, lon: saved.lon }) }
      return memo.promise
    }
  } catch { /* no saved copy */ }
  const promise = (async () => {
    const geo = await geoFor(addr)
    if (!geo) return { shops: [], ok: false }
    const at = `(around:${Math.round(SHOP_RADIUS * 1609)},${geo.lat},${geo.lon})`
    const q = `[out:json][timeout:90];(nwr["shop"~"^(${ALL_TYPES.join('|')})$"]["name"]${at};` +
      `nwr["shop"="supermarket"]["name"~"Walmart|Target|Costco|Sam's",i]${at};);out center 9000;`
    try {
      const js = await overpassPost(q, { timeoutMs: 120000, waits: [2000, 4000, 8000, 15000, 20000] })
      const all = shape(js.elements, geo.lat, geo.lon)
      // Keep only what a list can show: the closest of each kind of store.
      const keep = new Set()
      for (const kind of SHOP_KINDS) { const sp = shopsSplit(shopsOfKind(all, kind)); for (const x of [...sp.near, ...sp.far]) keep.add(x) }
      const shops = all.filter((x) => keep.has(x))
      try { localStorage.setItem(CACHE, JSON.stringify({ address: addr, at: Date.now(), lat: geo.lat, lon: geo.lon, shops })) } catch { /* storage full: fine */ }
      return { shops, ok: true, lat: geo.lat, lon: geo.lon }
    } catch (err) {
      console.warn('Store lookup: the map service did not answer', err)
      return { shops: [], ok: false, lat: geo.lat, lon: geo.lon }
    }
  })()
  memo = { address: addr, promise }
  // A failed lookup is not remembered, so the next screen that asks tries again.
  promise.then((res) => { if (!res.ok && memo?.promise === promise) memo = null }, () => { if (memo?.promise === promise) memo = null })
  return promise
}

// The quick answer for one kind of store: the closest ones, with addresses.
// Resolves to { shops, ok }.
const QUICK = 'https://photon.komoot.io/reverse'
const quickMemo = new Map()
export function shopsQuick(address, kind) {
  const addr = String(address || '').trim()
  if (!addr) return Promise.resolve({ shops: [], ok: false })
  const key = addr + '|' + kind.id
  if (quickMemo.has(key)) return quickMemo.get(key)
  const promise = (async () => {
    const geo = await geoFor(addr)
    if (!geo) return { shops: [], ok: false }
    // The service gives 50 places at most per question, so the main kinds of
    // store are asked for on their own and the rest in a second question.
    const ask = async (types) => {
      const url = `${QUICK}?lat=${geo.lat}&lon=${geo.lon}&radius=${Math.round(SHOP_RADIUS * 1.609)}&limit=50&lang=en` +
        types.map((t) => '&osm_tag=shop:' + t).join('')
      const ctl = new AbortController()
      const timer = setTimeout(() => ctl.abort(), 12000)
      try {
        const res = await fetch(url, { signal: ctl.signal, headers: { Accept: 'application/json' } })
        if (!res.ok) throw new Error('photon ' + res.status)
        return ((await res.json()).features || []).map((f) => {
          const x = f.properties || {}, c = f.geometry?.coordinates || []
          return { lat: c[1], lon: c[0], osm: x.osm_type && x.osm_id ? x.osm_type + x.osm_id : '',
            tags: { name: x.name || '', shop: x.osm_value || '', 'addr:housenumber': x.housenumber || '', 'addr:street': x.street || '',
              'addr:city': x.city || x.town || x.village || x.district || '', 'addr:state': x.state === 'Texas' ? 'TX' : x.state || '', 'addr:postcode': x.postcode || '' } }
        })
      } finally { clearTimeout(timer) }
    }
    const parts = [kind.types.slice(0, 2), kind.types.slice(2)].filter((x) => x.length)
    const got = await Promise.allSettled(parts.map(ask))
    const els = got.flatMap((g) => (g.status === 'fulfilled' ? g.value : []))
    if (!got.some((g) => g.status === 'fulfilled')) { console.warn('Store lookup: the quick search did not answer', got[0].reason); return { shops: [], ok: false } }
    return { shops: shopsOfKind(shape(els, geo.lat, geo.lon), kind), ok: true }
  })()
  quickMemo.set(key, promise)
  promise.then((res) => { if (!res.ok) quickMemo.delete(key) })
  return promise
}

// The quick search has no phone numbers, so the phone of the one store that was
// picked is asked for on its own. Resolves to the number, or '' when the map has none.
const phoneMemo = new Map()
export function shopPhone(osm) {
  if (!/^[NWR]\d+$/.test(osm || '')) return Promise.resolve('')
  if (!phoneMemo.has(osm)) {
    phoneMemo.set(osm, fetch('https://nominatim.openstreetmap.org/lookup?format=jsonv2&extratags=1&osm_ids=' + osm, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => { const x = list?.[0]?.extratags || {}; return x.phone || x['contact:phone'] || '' })
      .catch(() => { phoneMemo.delete(osm); return '' }))
  }
  return phoneMemo.get(osm)
}
