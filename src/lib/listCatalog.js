// The map of every drop-down list in the app, for the Settings screen: which
// screen it belongs to, what it is called there, and the choices it ships with.
// The screens themselves read their choices with listOf(key, …) using the same
// keys, so a change made in Settings shows up where the list is used.
//
// A list that hangs off another choice (brands for each kind of work, product
// lines for each paint brand…) is listed once per choice of its parent, and the
// parent is read as it stands now, so a kind added in Settings gets its own
// lists underneath straight away.
//
// Adding a drop-down to the app? Give it a key, read it with listOf, list it here.

import { listOf, k, editable, bySize } from './lists.js'
import { isOrdered } from './alpha.js'
import { INTAKE } from './intake.js'
import { CATEGORIES } from './defaults.js'
import { ROOM_LISTS } from './suggestions.js'
import { MAKES, TRANSMISSIONS, FUELS, DRIVES, OILS, SHOPS, RECALL_STATUS, LOG_KINDS } from './vehicles.js'
import { POOL_TYPES, POOL_SURFACES, POOL_SANITIZERS } from './pool.js'
import { LAWN_PRODUCTS } from './lawnProducts.js'
import { KITS, KIT_ORDER } from './roomKits.js'
import { CATEGORIES as UTILITIES, providerOptions, parseLocation } from './utilities.js'
import { FINISH_KINDS, whereFor, BRANDS, STORES, FLOOR_CATEGORIES, PAINT_GRADES, GENERIC_TIERS, SHEENS, FINISH_TYPES, TILE_SIZES, FLOOR_BRANDS, CARPET_PADS, PAD_THICKNESS } from '../components/FinishesForm.jsx'
import { LAWN_AREAS, STATUSES, SIZES, KINDS as LAWN_KINDS, STORES as LAWN_STORES, PROFILE as LAWN_PROFILE } from '../components/LawnView.jsx'
import { IMPROVEMENT_KINDS } from '../components/CostBasis.jsx'
import { HOLDERS } from '../components/StashView.jsx'
import { TRADES } from '../components/ProsView.jsx'
import { SHOP_KINDS } from './shops.js'
import { FINANCE_SECTIONS } from '../components/FinanceView.jsx'
import { MONEY_SECTIONS } from '../components/MoneyView.jsx'

// One list. `addOnly`: the built-in choices run parts of the app, so they stay as
// they are and new ones can be added. `noRename`: can be taken off, not reworded.
const L = (key, label, base, extra = {}) => ({ key, label, base, ordered: extra.keepOrder || isOrdered(base), ...extra })

const fromFields = (prefix, sections) => sections.flatMap((sec) => sec.fields
  .filter(([, , opt]) => editable(opt?.options) || editable(opt?.multi))
  .map(([key, label, opt]) => L(k(prefix, sec.id, key), label, opt.options || opt.multi, { sub: sec.title, keepOrder: !!opt.keepOrder, multi: !!opt.multi })))

export function buildCatalog({ address = '', civicInfo = null } = {}) {
  const loc = parseLocation(address, civicInfo)
  const finishKinds = listOf('finish.kind', FINISH_KINDS)
  const floorCats = listOf('finish.floorCategory', Object.keys(FLOOR_CATEGORIES))
  const paintBrands = listOf(k('finish.brand', 'Paint'), BRANDS.Paint)
  const lawnKinds = listOf('lawn.kind', LAWN_KINDS.map((x) => x.k))
  const lawnKind = Object.fromEntries(LAWN_KINDS.map((x) => [x.k, x]))

  const kit = (id) => {
    const kt = KITS[id]
    return [
      ...(kt.pick ? [L(k('kit', id, 'pick'), 'Find it in the list (the quick pick)', kt.pick.options.map((o) => o.label),
        { note: 'A choice you add here fills in the name only. The built-in ones also fill in the other details.' })] : []),
      ...kt.fields.filter(([, , opt]) => editable(opt.options) || editable(opt.multi))
        .map(([key, label, opt]) => L(k('kit', id, key), label, opt.options || opt.multi, { keepOrder: !!opt.keepOrder, multi: !!opt.multi })),
    ]
  }

  return [
    {
      id: 'profile', icon: '🏠', title: 'Home Profile',
      lists: INTAKE.filter((sec) => sec.type !== 'spec').flatMap((sec) => sec.groups.flatMap((g) => g.items
        .filter((it) => editable(it.options))
        .map((it) => L(k('intake', it.id), it.q, it.options, { sub: sec.title })))),
    },
    {
      id: 'rooms', icon: '🚪', title: 'Rooms & things stored',
      lists: [
        L('item.category', 'Type (Warranty, Receipt, Manual…)', CATEGORIES.map((c) => c.label), { addOnly: true, keepOrder: true }),
        ...ROOM_LISTS.map(([name, list]) => L(k('items', name), name, list, { sub: '“What is it?” choices, by kind of room' })),
        ...SHOP_KINDS.map((kd) => L(k('item.brand', kd.label), kd.thing, kd.brands,
          { sub: 'Store / brand: the brands, by kind of thing', note: 'The item’s name decides which of these lists it gets: a dresser gets Furniture, a stereo gets Electronics.' })),
        ...SHOP_KINDS.map((kd) => L(k('item.store', kd.label), kd.id === 'general' ? 'Everything else' : kd.label, kd.chains,
          { sub: 'Purchased at: the big names, by kind of store', note: 'Stores found within about an hour’s drive (50 miles) of your home are added to this list automatically.' })),
      ],
    },
    {
      id: 'finishes', icon: '🎨', title: 'Paint, flooring & finishes',
      lists: [
        L('finish.kind', 'What was done?', FINISH_KINDS, { addOnly: true }),
        ...finishKinds.map((kind) => L(k('finish.where', kind), kind, whereFor(kind), { sub: 'Where in the room? By kind of work' })),
        ...finishKinds.map((kind) => L(k('finish.brand', kind), kind, BRANDS[kind] || [], { sub: 'Brand, by kind of work' })),
        ...[...paintBrands, 'Any other brand'].map((b) => L(k('finish.paintGrade', b), b, PAINT_GRADES[b] || GENERIC_TIERS,
          { sub: 'Paint grade / product lines, by brand', keepOrder: true })),
        ...FINISH_TYPES.map((g) => L(k('finish.finishType', g.label), g.label, g.options, { sub: 'Type of finish' })),
        L('finish.sheen', 'Sheen', SHEENS, { keepOrder: true }),
        L('finish.floorCategory', 'What type of flooring?', Object.keys(FLOOR_CATEGORIES), { noRename: true }),
        ...floorCats.map((cat) => L(k('finish.floorType', cat), cat, FLOOR_CATEGORIES[cat]?.options || [], { sub: 'Flooring: the specific type, by kind of flooring' })),
        ...floorCats.map((cat) => L(k('finish.floorBrand', cat), cat, FLOOR_BRANDS[cat] || BRANDS.Flooring, { sub: 'Flooring brand, by kind of flooring' })),
        L('finish.padding', 'Carpet: type of padding', CARPET_PADS),
        L('finish.padThickness', 'Carpet: padding thickness', PAD_THICKNESS, { keepOrder: true }),
        ...TILE_SIZES.map((g) => L(k('finish.tileSize', g.label), g.label, g.options, { sub: 'Size of tile', keepOrder: true, arrange: bySize })),
        ...finishKinds.map((kind) => L(k('finish.store', kind), kind, STORES[kind] || STORES.Other,
          { sub: 'Bought at, by kind of work', note: 'Stores found near your home are added to this list automatically.' })),
      ],
    },
    {
      id: 'lawn', icon: '🌳', title: 'Lawn & Landscape',
      lists: [
        L('lawn.kind', 'What was done?', LAWN_KINDS.map((x) => x.k), { addOnly: true }),
        L('lawn.where', 'Where in the yard?', LAWN_AREAS),
        ...lawnKinds.flatMap((kind) => (LAWN_PRODUCTS[kind] || [{ label: 'Choices', options: [] }])
          .map((g) => L(k('lawn.product', kind, g.label), kind + ' › ' + g.label, g.options, { sub: 'What exactly? By kind of job' }))),
        ...lawnKinds.map((kind) => L(k('lawn.brand', kind), kind, lawnKind[kind]?.brands || [], { sub: 'Brand / where it came from, by kind of job' })),
        L('lawn.size', 'Size when bought', SIZES, { keepOrder: true }),
        L('lawn.status', 'How is it doing?', STATUSES, { keepOrder: true }),
        L('lawn.store', 'Bought at', LAWN_STORES, { note: 'Stores found near your home are added to this list automatically.' }),
        ...LAWN_PROFILE.filter(([, , type, opts]) => type === 'select' && editable(opts))
          .map(([key, label, , opts]) => L(k('lawn.profile', key), label, opts, { sub: 'Your lawn' })),
      ],
    },
    {
      id: 'vehicles', icon: '🚗', title: 'Vehicles',
      lists: [
        L('vehicle.make', 'Make', MAKES),
        L('vehicle.transmission', 'Transmission', TRANSMISSIONS),
        L('vehicle.fuel', 'Fuel', FUELS),
        L('vehicle.drive', 'Drive', DRIVES),
        L('vehicle.oil', 'Oil type', OILS, { keepOrder: true }),
        L('vehicle.logKind', 'Service log: what was done?', LOG_KINDS.map((x) => x.k), { addOnly: true }),
        L('vehicle.shop', 'Service log: who did it / where', SHOPS),
        L('vehicle.recallStatus', 'Recall status', RECALL_STATUS, { addOnly: true, keepOrder: true }),
      ],
    },
    {
      id: 'pool', icon: '🏊', title: 'Swimming pool',
      lists: [
        L('pool.type', 'Type of pool', POOL_TYPES),
        L('pool.surface', 'Surface / finish', POOL_SURFACES),
        L('pool.sanitizer', 'Saltwater or chlorine?', POOL_SANITIZERS),
      ],
    },
    {
      id: 'money', icon: '🏦', title: 'Financial',
      lists: [
        ...fromFields('money', MONEY_SECTIONS),
        L('basis.kind', 'What was added or improved?', IMPROVEMENT_KINDS, { sub: 'Cost basis: improvements' }),
        ...UTILITIES.map((c) => L(k('provider', c.key), c.label, providerOptions(c.key, loc).options.map((o) => o.name),
          { sub: 'Utilities', noRename: true, note: 'The built-in companies are picked for the home’s address. One you add has no web page on file.' })),
      ],
    },
    { id: 'finance', icon: '🛡️', title: 'Insurance / Taxes', lists: fromFields('finance', FINANCE_SECTIONS) },
    { id: 'pros', icon: '🧰', title: 'My Pros', lists: [L('pros.trade', 'What do they do?', TRADES)] },
    { id: 'stash', icon: '🔎', title: 'Where’d I put this?', lists: [L('stash.holder', 'What is it in or on?', HOLDERS)] },
    ...KIT_ORDER.map((id) => ({ id: 'kit-' + id, icon: KITS[id].icon, title: KITS[id].name + (id === 'safe' ? '' : ' (in rooms)'), lists: kit(id) })),
  ]
}
