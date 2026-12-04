import Sheet from './Sheet.jsx'
import { useRef, useState } from 'react'
import FileThumb from './FileThumb.jsx'
import { ocrImage, parseReceipt } from '../lib/scan.js'
import { saveFile } from '../lib/db.js'
import { Icon } from '../lib/icons.jsx'
import { formatPrice } from '../lib/storage.js'
import { alphabetize, alphabetizeBy, withoutOther } from '../lib/alpha.js'
import { listOf, groupsOf, bySize, k } from '../lib/lists.js'

// One Paint / Flooring / Wallpaper entry. Where, brand and store are dropdowns
// that change with the kind of work — brands per trade, and stores that mix the
// usual chains with real shops within ~20 miles of the home.
const money = (v) => formatPrice(v)
const maskDate = (v) => {
  if (!/^[\d/]*$/.test(v)) return v
  const d = v.replace(/\D/g, '').slice(0, 8)
  if (d.length > 4) return d.slice(0, 2) + '/' + d.slice(2, 4) + '/' + d.slice(4)
  if (d.length > 2) return d.slice(0, 2) + '/' + d.slice(2)
  return d
}

const mdyToIso = (v) => {
  const m = String(v || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  return m ? m[3] + '-' + m[1].padStart(2, '0') + '-' + m[2].padStart(2, '0') : ''
}
const isoToMdy = (v) => {
  const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return m ? m[2] + '/' + m[3] + '/' + m[1] : ''
}

export const FINISH_KINDS = ['Paint', 'Flooring', 'Wallpaper', 'Tile / backsplash',
  'Countertops', 'Trim / molding', 'Hardware', 'Other']

// "Where in the room?" depends on the work: paint goes on walls, flooring goes on floors.
export const WHERE_BY_KIND = {
  'Paint': ['Whole room', 'Accent wall', 'Ceiling', 'Front wall', 'Back wall', 'Side walls', 'Trim & baseboards', 'Cabinets', 'Doors', 'Hallway walls', 'Stairwell walls'],
  'Flooring': ['Whole room', 'Hallway', 'Stairs', 'Stair landing', 'Entry / foyer', 'Closet', 'Pantry', 'Half of the room', 'Just one section', 'Transition strip / threshold'],
  'Wallpaper': ['Whole room', 'Accent wall', 'Front wall', 'Back wall', 'Side walls', 'Ceiling', 'Behind the bed', 'Behind the vanity', 'Closet', 'Hallway'],
  'Tile / backsplash': ['Backsplash', 'Shower walls', 'Tub surround', 'Shower floor', 'Floor', 'Fireplace surround', 'Accent wall', 'Entry / foyer floor', 'Whole room'],
  'Countertops': ['Kitchen counters', 'Island', 'Bathroom vanity', 'Bar', 'Laundry counter', 'Outdoor kitchen', 'Desk / built-in'],
  'Trim / molding': ['Baseboards', 'Crown molding', 'Door casings', 'Window casings', 'Chair rail', 'Wainscoting', 'Whole room'],
  'Hardware': ['Cabinet knobs & pulls', 'Door handles & locks', 'Hinges', 'Light switches & outlets', 'Towel bars & hooks', 'Drawer pulls', 'Whole room'],
  'Other': ['Whole room', 'Accent wall', 'Ceiling', 'Floor', 'Walls', 'Cabinets', 'Stairs', 'Hallway'],
}
export const whereFor = (kind) => WHERE_BY_KIND[kind] || WHERE_BY_KIND.Other
const ALL_WHERE = new Set(Object.values(WHERE_BY_KIND).flat())

export const BRANDS = {
  'Paint': ['Sherwin-Williams', 'Behr', 'Benjamin Moore', 'PPG', 'Valspar', 'Glidden',
    'Kilz', 'Zinsser', 'Rust-Oleum', 'Magnolia Home'],
  'Flooring': ['Shaw', 'Mohawk', 'Pergo', 'LifeProof', 'COREtec', 'Armstrong',
    'Mannington', 'TrafficMaster', 'Bruce Hardwood', 'Karndean'],
  'Wallpaper': ['York', 'Brewster', 'Graham & Brown', 'RoomMates', 'NuWallpaper',
    'Tempaper', 'A-Street Prints', 'Rifle Paper Co.', 'Magnolia Home', 'Milton & King'],
  'Tile / backsplash': ['Daltile', 'MSI', 'American Olean', 'Marazzi', 'Merola Tile',
    'Jeffrey Court', 'Arizona Tile', 'Bedrosians', 'SomerTile', 'Emser'],
  'Countertops': ['Silestone', 'Cambria', 'Caesarstone', 'MSI Q Quartz', 'Corian',
    'Formica', 'Wilsonart', 'LG Viatera', 'Granite (slab yard)', 'Butcher block'],
  'Trim / molding': ['Metrie', 'Woodgrain', 'Alexandria Moulding', 'Finished Elegance',
    'House of Fara', 'Royal PVC', 'MDF (generic)', 'Pine (generic)'],
  'Hardware': ['Amerock', 'Liberty', 'Franklin Brass', 'Top Knobs', 'Kwikset',
    'Schlage', 'Baldwin', 'Emtek', 'Richelieu', 'Hickory Hardware'],
  'Other': [],
}

// Flooring brands depend on what the floor is made of: carpet mills are not the
// hardwood mills. A kind of flooring without its own list falls back to the general one.
export const FLOOR_BRANDS = {
  'Carpet': ['Shaw', 'Mohawk', 'Karastan', 'Stainmaster', 'SmartStrand (Mohawk)', 'Dream Weaver', 'Engineered Floors', 'Phenix', 'Dixie Home', 'Fabrica', 'Masland',
    'Anderson Tuftex', 'Tuftex', 'Godfrey Hirst', 'LifeProof', 'Home Decorators Collection', 'TrafficMaster', 'Bigelow', 'Horizon', 'Aladdin', 'Milliken', 'Nourison',
    'Couristan', 'Stanton', 'Kane Carpet', 'Royalty Carpet Mills', 'Southwind', 'Lexmark', 'Marquis Industries', 'Gulistan', 'Camelot', 'Moda', 'Lees', 'Tigressá',
    'Innovia', 'Resista', 'Downs', 'Philadelphia Commercial', 'Patcraft', 'Mannington Commercial', 'J+J Flooring', 'Tarkett', 'Foss Floors', 'Interface (carpet tile)',
    'FLOR (carpet tile)', 'Shaw Floorigami (carpet tile)', 'Hibernia Woolen Mills', 'Unique Carpets', 'Prestige Mills', 'Antrim', 'Rosecore', 'Crescent',
    'Earth Weave', "Nature's Carpet", 'Beaulieu', 'Empire Today'],
  'Wood': ['Bruce', 'Shaw', 'Mohawk', 'Mannington', 'Armstrong / AHF', 'Anderson Tuftex', 'Mirage', 'Mullican', 'Somerset', 'Kährs', 'Bella Cera', 'Bellawood',
    'Carlisle Wide Plank', 'Mercier', 'Lauzon', 'Columbia', 'Robbins', 'Hartco', 'HomerWood', 'Johnson Hardwood', 'Hallmark Floors', 'DuChâteau', 'Provenza',
    'Regal Hardwoods', 'Real Wood Floors', 'Urban Floor', 'Garrison', 'Palmetto Road', 'Monarch Plank', 'Naturally Aged Flooring', 'Home Legend', 'Malibu Wide Plank',
    'Heritage Mill', 'Blue Ridge', 'Virginia Mill Works', 'Cali', 'From The Forest', 'Appalachian Flooring', 'Sheoga', 'Boen', 'Junckers', 'LM Flooring', 'Triangulo',
    'Local sawmill / custom milled', 'Reclaimed lumber yard'],
  'Tile': ['Daltile', 'MSI', 'Marazzi', 'American Olean', 'Emser', 'Florida Tile', 'Crossville', 'Arizona Tile', 'Bedrosians', 'Merola Tile', 'Jeffrey Court',
    'Interceramic', 'Porcelanosa', 'Mohawk', 'Shaw', 'Happy Floors', 'Eleganza', 'Anatolia', 'Ragno', 'Atlas Concorde', 'Del Conca', 'Florim', 'Mediterranea',
    'StonePeak', 'Tesoro', 'Ann Sacks', 'Walker Zanger', 'TileBar', 'The Tile Shop', 'LifeProof', 'TrafficMaster', 'Satori', 'Elida Ceramica', 'Style Selections',
    'Ivy Hill Tile', 'SomerTile', 'Roca', 'Vitromex'],
  'Laminate': ['Pergo', 'Mohawk RevWood', 'Shaw', 'Mannington Restoration', 'Quick-Step', 'Armstrong', 'AquaGuard', 'Dream Home', 'TrafficMaster',
    'Home Decorators Collection', 'LifeProof', 'Style Selections', 'allen + roth', 'Bruce', 'Tarkett', 'Kronotex', 'Swiss Krono', 'Inhaus', 'Kaindl', 'BerryAlloc',
    'Balterio', 'Egger', 'Lamett', 'Golden Select', 'Select Surfaces', 'Republic Floor', 'Bel-Air', 'Eternity', 'Garrison', 'Lions Floor'],
  'Vinyl': ['COREtec', 'LifeProof', 'Shaw Floorté', 'Mohawk SolidTech', 'Mannington Adura', 'Karndean', 'Armstrong', 'Pergo Extreme', 'SmartCore', 'NuCore',
    'CoreLuxe', 'MSI Everlife', 'Flooret', 'Cali Vinyl', 'Provenza MaxCore', 'Congoleum', 'Tarkett', 'TrafficMaster', 'Home Decorators Collection', 'Style Selections',
    'Stainmaster', 'Happy Feet', 'Southwind', 'Engineered Floors', 'Dixie Home TruCor', 'Paradigm', 'Republic Floor', 'Hallmark Courtier', 'EarthWerks',
    'Metroflor Engage', 'Nafco', 'Beauflor', 'IVC', 'Proximity Mills', 'Doma', 'Next Floor', 'Raskin Gorilla Floors', 'Lions Floor'],
  'Natural stone': ['MSI', 'Daltile', 'Arizona Tile', 'Bedrosians', 'Emser', 'Marble Systems', 'Stone Source', 'Walker Zanger', 'Ann Sacks', 'The Tile Shop',
    'Jeffrey Court', 'Anatolia', 'Local stone yard'],
  'Brick': ['Acme Brick', 'Old Mill Brick', 'Glen-Gery', 'General Shale', 'Pine Hall Brick', 'Belden', 'McNear', 'Meridian Brick', 'Local brickyard', 'Reclaimed brick'],
  'Concrete': ['Quikrete', 'Sakrete', 'Sika', 'Behr', 'Sherwin-Williams H&C', 'Rust-Oleum', 'Valspar', 'Kemiko', 'Brickform', 'Local concrete contractor'],
  'Epoxy / garage coating': ['Rust-Oleum EpoxyShield', 'Rust-Oleum RockSolid', 'Behr', 'Sherwin-Williams ArmorSeal', 'Legacy Industrial', 'ArmorPoxy', 'Garage Experts',
    'Penntek', 'Swisstrax', 'RaceDeck', 'Gladiator', 'Quikrete'],
  'Bamboo': ['Cali', 'Teragren', 'Home Decorators Collection', 'Ambient', 'Plyboo', 'Morning Star', 'ECOfusion', 'Trinity', 'Islander'],
  'Cork': ['Wicanders', 'WE Cork', 'Globus Cork', 'Cali', 'APC Cork', 'US Floors', 'Heritage Mill', 'QEP', 'Forna'],
  'Linoleum': ['Forbo Marmoleum', 'Armstrong', 'Tarkett', 'Gerflor'],
}

// What goes under carpet.
export const CARPET_PADS = ['Rebond foam — 6 lb', 'Rebond foam — 8 lb', 'Rebond foam — 10 lb', 'Memory foam', 'Frothed foam', 'Prime urethane foam',
  'Felt / fiber', 'Synthetic fiber', 'Flat (slab) rubber', 'Waffle rubber', 'Wool', 'Moisture-barrier pad', 'Pet / spill-guard pad',
  'Attached cushion (no separate pad)', 'Glue-down, no pad', 'Kept the existing pad']
const YARDS = Array.from({ length: 50 }, (_, i) => String(i + 1))   // square yards, 1 through 50
export const PAD_THICKNESS = ['1/4 inch', '3/8 inch', '7/16 inch', '1/2 inch', '9/16 inch']

// Paint lines by brand, grouped into the usual Good / Better / Best retail tiers.
// (Tiers are how each brand positions its lines at the store — Best usually costs
// the most and covers, scrubs and lasts the best.)
const L = (tier, ...names) => names.map((n) => n + ' (' + tier + ')')
export const PAINT_GRADES = {
  'Sherwin-Williams': [...L('Good', 'ProMar 200 Zero VOC', 'A-100 Exterior'), ...L('Better', 'SuperPaint', 'ProClassic', 'Harmony', 'Latitude Exterior'),
    ...L('Best', 'Duration', 'Emerald', 'Cashmere', 'Resilience Exterior')],
  'Behr': [...L('Good', 'Premium Plus'), ...L('Better', 'Ultra'), ...L('Best', 'Ultra Scuff Defense', 'Marquee', 'Dynasty'), ...L('Contractor', 'Behr Pro')],
  'Benjamin Moore': [...L('Good', 'Ultra Spec 500'), ...L('Better', 'Ben', 'Regal Select'), ...L('Best', 'Aura', 'Natura'),
    ...L('Specialty', 'Advance (trim & cabinets)', 'Scuff-X', 'Waterborne Ceiling Paint')],
  'PPG': [...L('Good', 'Speedhide'), ...L('Better', 'Pure Performance'), ...L('Best', 'Timeless', 'Manor Hall'),
    ...L('Specialty', 'Break-Through! (trim & cabinets)', 'Seal-Grip (primer)')],
  'Valspar': [...L('Good', 'Ultra'), ...L('Better', 'Signature'), ...L('Best', 'Reserve', 'Duramax Exterior')],
  'Glidden': [...L('Good', 'Essentials'), ...L('Better', 'Premium'), ...L('Best', 'Diamond')],
  'Kilz': L('Primer', 'Original (oil-based)', '2 All-Purpose', 'Premium', 'Adhesion', 'Restoration', 'Complete'),
  'Zinsser': L('Primer', 'Bulls Eye 1-2-3', 'Cover Stain (oil-based)', 'B-I-N (shellac)', 'Gardz (sealer)', 'Smart Prime', 'Perma-White'),
  'Rust-Oleum': L('Specialty', "Painter's Touch 2X", 'Universal', 'Cabinet Transformations', 'Chalked', 'Stops Rust', 'EpoxyShield (garage floor)'),
  'Magnolia Home': L('Better', 'Magnolia Home Interior', 'Magnolia Home Exterior'),
}
// Flooring: first pick the kind of flooring, then the specific type (which wood,
// which carpet fiber, which tile…). Each category lists its own choices.
const HARDWOODS = ['Red oak', 'White oak', 'Hickory', 'Maple', 'Walnut', 'Cherry', 'Ash', 'Birch', 'Beech',
  'Pine (heart / southern yellow)', 'Mahogany', 'Teak', 'Brazilian cherry (Jatoba)', 'Brazilian walnut (Ipe)', 'Tigerwood', 'Acacia', 'Reclaimed wood']
export const FLOOR_CATEGORIES = {
  'Wood': { label: 'Type of wood', options: [...HARDWOODS.map((h) => 'Solid hardwood — ' + h), 'Engineered hardwood', 'Waterproof engineered hardwood'] },
  'Carpet': { label: 'Carpet fiber / style', options: ['Carpet — Nylon', 'Carpet — Triexta', 'Carpet — Polyester', 'Carpet — Wool', 'Carpet — Olefin', 'Carpet — Berber / loop', 'Carpet tile'] },
  'Tile': { label: 'Tile material', options: ['Tile — Porcelain', 'Tile — Ceramic', 'Tile — Wood-look porcelain', 'Tile — Glass', 'Tile — Mosaic', 'Tile — Cement / encaustic'] },
  'Brick': { label: 'Brick type', options: ['Brick — Clay paver', 'Brick — Thin brick', 'Brick — Herringbone pattern', 'Brick — Basket-weave pattern', 'Brick — Reclaimed / antique'] },
  'Laminate': { label: 'Laminate type', options: ['Waterproof laminate', 'Water-resistant laminate', 'Laminate'] },
  'Vinyl': { label: 'Vinyl type', options: ['Waterproof luxury vinyl plank (LVP)', 'Luxury vinyl plank (LVP)', 'Luxury vinyl tile (LVT)', 'Rigid-core vinyl (SPC / WPC)', 'Sheet vinyl'] },
  'Natural stone': { label: 'Stone type', options: ['Stone — Slate', 'Stone — Travertine', 'Stone — Marble', 'Stone — Granite', 'Stone — Limestone', 'Stone — Flagstone'] },
  'Concrete': { label: 'Concrete finish', options: ['Polished concrete', 'Stained concrete', 'Stamped concrete', 'Epoxy-coated concrete'] },
  'Bamboo': { label: 'Bamboo type', options: ['Bamboo (strand-woven)', 'Bamboo'] },
  'Cork': { label: 'Cork type', options: ['Cork'] },
  'Linoleum': { label: 'Linoleum type', options: ['Linoleum'] },
  'Terrazzo': { label: 'Terrazzo type', options: ['Terrazzo'] },
  'Epoxy / garage coating': { label: 'Coating type', options: ['Epoxy (garage floor)', 'Polyaspartic coating', 'Interlocking garage tiles'] },
  'Rubber': { label: 'Rubber type', options: ['Rubber flooring'] },
  'Artificial turf': { label: 'Turf type', options: ['Artificial turf'] },
}
// Guess the category from an older entry's free-text type.
function inferFloorCategory(text) {
  const t = (text || '').toLowerCase()
  if (!t) return ''
  if (/carpet|berber/.test(t)) return 'Carpet'
  if (/brick|paver/.test(t)) return 'Brick'
  if (/laminate/.test(t)) return 'Laminate'
  if (/vinyl|lvp|lvt|spc|wpc/.test(t)) return 'Vinyl'
  if (/slate|marble|travertine|granite|limestone|flagstone|stone/.test(t)) return 'Natural stone'
  if (/tile|porcelain|ceramic/.test(t)) return 'Tile'
  if (/concrete/.test(t)) return 'Concrete'
  if (/bamboo/.test(t)) return 'Bamboo'
  if (/cork/.test(t)) return 'Cork'
  if (/linoleum/.test(t)) return 'Linoleum'
  if (/terrazzo/.test(t)) return 'Terrazzo'
  if (/epoxy|polyaspartic/.test(t)) return 'Epoxy / garage coating'
  if (/hardwood|wood|oak|maple|hickory|walnut|cherry|ash|pine|teak|mahogany/.test(t)) return 'Wood'
  return ''
}
export const GENERIC_TIERS = ['Economy / builder grade', 'Standard', 'Premium', 'Ultra-premium', 'Contractor grade', 'Primer', 'Specialty / cabinet & trim']
export const SHEENS = ['Flat', 'Matte', 'Low-luster / Velvet', 'Eggshell', 'Satin', 'Pearl', 'Semi-gloss', 'Gloss', 'High-gloss']

// What kind of coating it is, as distinct from how shiny it is. Each group reads A to Z in the form.
const az = (list) => [...list].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))
export const FINISH_TYPES = [
  { label: 'Paint', options: az(['Latex / acrylic paint', 'Oil-based (alkyd) paint', 'Enamel', 'Chalk paint', 'Milk paint', 'Primer', 'Epoxy coating',
    'Limewash / whitewash', 'Elastomeric (masonry) paint', 'Cabinet & trim enamel']) },
  { label: 'Stain', options: az(['Oil-based stain', 'Water-based stain', 'Gel stain', 'Deck & fence stain — transparent', 'Deck & fence stain — semi-transparent',
    'Deck & fence stain — solid color', 'Wood conditioner (pre-stain)']) },
  { label: 'Clear finish', options: az(['Oil-based polyurethane', 'Water-based polyurethane', 'Varathane polyurethane', 'Minwax Polycrylic', 'Wipe-on polyurethane',
    'Spar urethane (exterior)', 'Varnish', 'Lacquer', 'Shellac', 'Conversion varnish', 'Hardwax oil (Rubio Monocoat, Osmo)', 'Oil finish', 'Tung oil', 'Danish oil',
    'Linseed oil', 'Teak oil', 'Penetrating oil sealer', 'Paste wax', 'Sanding sealer', 'Aluminum-oxide factory finish']) },
]

// Tile sizes in inches, smallest first under each heading.
export const TILE_SIZES = [
  { label: 'Mosaic & small', options: ['Penny round mosaic', '1x1 mosaic', '2x2 mosaic', '1" hexagon mosaic', '2" hexagon mosaic', 'Basket-weave mosaic',
    'Herringbone mosaic', '2x2', '3x3', '4x4', '4.25x4.25', '5x5', '6x6'] },
  { label: 'Subway & wall tile', options: ['1x4', '2x4', '2x6', '2x8', '2x10', '2.5x8', '2.5x10', '3x6', '3x8', '3x9', '3x12', '4x6', '4x8', '4x10', '4x12', '4x16',
    '6x8', '8x10', '10x14'] },
  { label: 'Square', options: ['8x8', '9x9', '10x10', '12x12', '13x13', '16x16', '17x17', '18x18', '20x20', '24x24', '30x30', '32x32', '36x36', '48x48'] },
  { label: 'Rectangle', options: ['6x12', '6x18', '8x12', '8x16', '8x20', '8x24', '10x16', '10x20', '12x18', '12x24', '12x36', '12x48', '16x24', '16x32', '18x36',
    '24x36', '24x48', '30x60', '32x64'] },
  { label: 'Plank (wood-look)', options: ['4x24', '4x36', '6x24', '6x36', '6x48', '8x32', '8x36', '8x40', '8x48', '9x36', '9x48', '10x48', '10x60', '12x72'] },
  { label: 'Shapes', options: ['3" hexagon', '4" hexagon', '6" hexagon', '8" hexagon', '10" hexagon', 'Arabesque / lantern', 'Chevron', 'Diamond / rhombus',
    'Fish scale / scallop', 'Octagon & dot', 'Picket'] },
  { label: 'Large format & slab', options: ['24x72', '36x72', '48x96 slab', '48x110 slab', '60x120 slab'] },
]

const COLOR_LABEL = {
  'Paint': ['Paint or stain color — code', 'e.g. Agreeable Gray — SW 7029, or Early American — 230'],
  'Wallpaper': ['Pattern name or number', 'Pattern, colorway & roll count'],
  'Flooring': ['Color or stain color — code', 'e.g. Cut Pine, or Provincial — 211'],
  'Tile / backsplash': ['Color / style — name or code', 'e.g. Arctic White 3x6'],
}

export const STORES = {
  'Paint': ['Sherwin-Williams store', 'Home Depot', "Lowe's", 'Benjamin Moore dealer',
    'PPG Paints store', 'Ace Hardware', 'Walmart', 'Menards', 'True Value', 'Amazon'],
  'Flooring': ['Floor & Decor', 'Home Depot', "Lowe's", 'LL Flooring', 'Carpet One',
    'Flooring America', 'Local flooring showroom', 'Costco', 'Menards', 'Amazon'],
  'Wallpaper': ['Home Depot', "Lowe's", 'Amazon', 'Wayfair', 'Sherwin-Williams store',
    'Walmart', 'Etsy', 'Spoonflower', 'Local wallpaper showroom'],
  'Tile / backsplash': ['Floor & Decor', 'Daltile showroom', 'Home Depot', "Lowe's",
    'MSI dealer', 'Arizona Tile', 'Bedrosians', 'Local tile shop', 'Wayfair', 'Amazon'],
  'Countertops': ['Local stone fabricator', 'Home Depot', "Lowe's", 'IKEA', 'Costco',
    'MSI dealer', 'Floor & Decor', 'Stone slab yard'],
  'Trim / molding': ['Home Depot', "Lowe's", 'Local lumber yard', "McCoy's", 'Menards',
    '84 Lumber', 'Ace Hardware'],
  'Hardware': ['Home Depot', "Lowe's", 'Amazon', 'Ace Hardware', 'Build.com', 'Wayfair',
    'Menards', 'Walmart', 'Restoration Hardware'],
  'Other': ['Home Depot', "Lowe's", 'Amazon', 'Walmart', 'Costco', 'Ace Hardware'],
}

export function Select({ id, label, value, options, groups, onChange, otherLabel = 'Other…', keepOrder = false }) {
  // `groups` ([{ label, options }]) shows the choices under headings instead of one flat list.
  if (groups) { groups = groups.map((gr) => ({ ...gr, options: withoutOther(gr.options) })); options = groups.flatMap((gr) => gr.options) }
  else options = alphabetize(withoutOther(options), keepOrder)
  // ' ' (one space) is the "Other…" placeholder: show the type-it-in box straight away.
  const custom = value !== '' && !options.some((o) => (o.value ?? o) === value)
  return (
    <div className={'intake-field' + (value.trim() ? ' filled' : '')} style={{ marginBottom: 12 }}>
      <label htmlFor={id}>
        <span className="chk" aria-hidden="true">{value.trim() ? '✓' : ''}</span>
        <span className="q">{label}</span>
      </label>
      <select id={id} value={custom ? '__other' : value}
        onChange={(e) => {
          const val = e.target.value
          onChange(val === '__other' ? (custom ? value : ' ') : val)
        }}>
        <option value="">Pick one…</option>
        {groups
          ? groups.map((gr) => (
            <optgroup key={gr.label} label={gr.label}>
              {gr.options.map((o) => <option key={o} value={o}>{o}</option>)}
            </optgroup>
          ))
          : options.map((o) => {
            const val = o.value ?? o
            return <option key={val} value={val}>{o.text ?? o}</option>
          })}
        <option value="__other">{otherLabel}</option>
      </select>
      {custom && (
        <input type="text" value={value === ' ' ? '' : value.replace(/^ /, '')} style={{ marginTop: 8 }}
          placeholder="Type it in" onChange={(e) => onChange(e.target.value || ' ')} />
      )}
    </div>
  )
}

export function TextField({ id, label, value, onChange, opt = {} }) {
  const filled = value.trim() !== ''
  return (
    <div className={'intake-field' + (filled ? ' filled' : '')} style={{ marginBottom: 12 }}>
      <label htmlFor={id}>
        <span className="chk" aria-hidden="true">{filled ? '✓' : ''}</span>
        <span className="q">{label}</span>
      </label>
      {opt.date ? (
        <input id={id} type="date" value={mdyToIso(value)}
          onChange={(e) => onChange(isoToMdy(e.target.value))} />
      ) : (
      <input id={id} type="text" value={value}
        inputMode={opt.date || opt.money || opt.miles ? 'numeric' : undefined}
        placeholder={opt.date ? 'MM/DD/YYYY — just type the numbers' : (opt.hint || 'Add detail…')}
        onChange={(e) => onChange(opt.date ? maskDate(e.target.value) : e.target.value)}
        onBlur={opt.money ? () => onChange(money(value))
          : opt.miles ? () => { const n = parseInt(String(value).replace(/\D/g, ''), 10); if (!isNaN(n)) onChange(n.toLocaleString()) }
          : undefined} />
      )}
    </div>
  )
}

// Paint quantity: unit dropdown + a 1–10 count dropdown, stored as "3 gallons".
const QTY_UNITS = [
  ['sample', 'Sample size', 'sample size'],
  ['pint', 'Pints', 'pint'],
  ['quart', 'Quarts', 'quart'],
  ['gallon', 'Gallons', 'gallon'],
  ['five', '5-gallon buckets', '5-gallon bucket'],
]
const composeQty = (unit, count) => {
  const u = QTY_UNITS.find(([k]) => k === unit)
  if (!u || !count) return ''
  const n = +count
  if (unit === 'sample') return n + ' ' + (n === 1 ? 'sample' : 'samples')
  return n + ' ' + (n === 1 ? u[2] : u[1].toLowerCase())
}
function parseQty(q) {
  const m = String(q || '').match(/^(\d+)\s+(.*)$/)
  if (!m) return {}
  const t = m[2].toLowerCase()
  const unit = /sample|oz/.test(t) ? 'sample' : /pint/.test(t) ? 'pint' : /quart|\bqt/.test(t) ? 'quart'
    : /5.?gal|bucket/.test(t) ? 'five' : /gal/.test(t) ? 'gallon' : ''
  return unit && +m[1] >= 1 && +m[1] <= 10 ? { qtyUnit: unit, qtyCount: m[1] } : {}
}

// Which of My Pros fit each kind of work (shown first in "Done by").
const TRADE_FOR = {
  'Paint': /paint/i, 'Wallpaper': /paint|wall/i, 'Flooring': /floor/i, 'Tile / backsplash': /floor|tile/i,
  'Countertops': /contractor|countertop|handyman/i, 'Trim / molding': /handyman|contractor|carpent/i,
  'Hardware': /handyman|contractor/i,
}
const PRO_TRADE = { 'Paint': 'Painter', 'Wallpaper': 'Painter', 'Flooring': 'Flooring', 'Tile / backsplash': 'Flooring',
  'Countertops': 'General contractor', 'Trim / molding': 'Handyman', 'Hardware': 'Handyman' }

export default function FinishesForm({ area, entry, nearbyStores = [], pros = [], knownPeople = [], onAddPro, onSave, onDelete, onClose }) {
  const [photoBusy, setPhotoBusy] = useState(false)
  const [draft, setDraft] = useState(() => {
    const d = { kind: 'Paint', ...parseQty(entry?.qty), ...entry }
    if (d.kind === 'Flooring' && !d.floorCategory && d.finish) d.floorCategory = inferFloorCategory(d.finish)
    return d
  })
  const [scan, setScan] = useState(null)          // null | { busy, msg }
  const camRef = useRef(null)
  const libRef = useRef(null)
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }))
  const v = (k) => draft[k] || ''
  const editing = !!entry?.id
  const kind = v('kind') || 'Other'

  // Stores: the usual places for this kind of work, plus real stores near home.
  const baseStores = listOf(k('finish.store', kind), STORES[kind] || STORES.Other)
  const nearby = nearbyStores
    .filter((s) => !baseStores.some((b) => b.toLowerCase().includes(s.name.toLowerCase()) || s.name.toLowerCase().includes(b.toLowerCase().replace(' store', '').replace(' dealer', ''))))
    .map((s) => ({ value: s.name, text: s.name + ' · ' + s.distLabel }))
  const storeOptions = [...baseStores, ...nearby]

  const floorCatKey = v('floorCategory').trim()
  const floorTypesFor = (cat) => listOf(k('finish.floorType', cat), FLOOR_CATEGORIES[cat]?.options || [])
  const floorCat = floorCatKey ? { label: FLOOR_CATEGORIES[floorCatKey]?.label || 'Type of ' + floorCatKey.toLowerCase(), options: floorTypesFor(floorCatKey) } : null
  const floorCatKnown = !!(floorCat && floorCat.options.length)
  const isCarpet = kind === 'Flooring' && /carpet/i.test(floorCatKey)
  // Flooring: once the kind of flooring is picked, offer the brands that make it.
  const brandOptions = kind === 'Flooring' && floorCatKey
    ? listOf(k('finish.floorBrand', floorCatKey), FLOOR_BRANDS[floorCatKey] || BRANDS.Flooring)
    : listOf(k('finish.brand', kind), BRANDS[kind] || [])
  const isTile = kind === 'Tile / backsplash' || (kind === 'Flooring' && /tile|stone/i.test(floorCatKey))
  // A brand with its own product lines gets its own list; every other brand shares one.
  const paintLines = (brand) => {
    const own = !!PAINT_GRADES[brand] || listOf(k('finish.brand', 'Paint'), BRANDS.Paint).includes(brand)
    return listOf(k('finish.paintGrade', own ? brand : 'Any other brand'), PAINT_GRADES[brand] || GENERIC_TIERS)
  }
  const setQty = (unit, count) => setDraft((d) => ({ ...d, qtyUnit: unit, qtyCount: count, qty: composeQty(unit, count) || d.qty }))

  // "Done by": Us, then the pros who fit this work, the rest of My Pros, then
  // anyone typed in on earlier jobs — so a name typed once is always held.
  const tradeRe = TRADE_FOR[kind]
  const sortedPros = [...pros].sort((a, b) => (tradeRe && tradeRe.test(b.trade || '') ? 1 : 0) - (tradeRe && tradeRe.test(a.trade || '') ? 1 : 0))
  const proNames = new Set(pros.map((p) => (p.name || '').trim().toLowerCase()))
  const doneByOptions = [
    { value: 'Us', text: 'Us — did it ourselves' },
    ...sortedPros.map((p) => ({ value: p.name, text: p.name + (p.trade ? ' · ' + p.trade : '') })),
    ...knownPeople.filter((n) => n && n !== 'Us' && !proNames.has(n.toLowerCase())).map((n) => ({ value: n, text: n + ' · used before' })),
  ]
  const doneByCustom = v('doneBy').trim() !== '' && !doneByOptions.some((o) => o.value === v('doneBy'))
  const isUs = v('doneBy').trim().toLowerCase() === 'us'

  const onReceipt = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setScan({ busy: true, msg: 'Reading the receipt…' })
    try {
      const stored = await saveFile(file)
      setDraft((d) => ({ ...d, files: [...(d.files || []), stored] }))
      if (!file.type.startsWith('image/')) { setScan({ msg: 'PDF attached — type the total in.' }); return }
      const text = await ocrImage(file, (m) => setScan({ busy: true, msg: m }))
      const r = parseReceipt(text)
      const found = []
      setDraft((d) => {
        const next = { ...d }
        if (r.price) { next.totalCost = r.price; found.push('total ' + r.price) }
        if (r.purchaseDate && !d.date) { next.date = isoToMdy(r.purchaseDate); found.push('date') }
        const match = r.vendor && storeOptions.find((o) => (o.value ?? o).toLowerCase().includes(r.vendor.toLowerCase()) || r.vendor.toLowerCase().includes(String(o.value ?? o).toLowerCase().replace(/ store$| dealer$/, '')))
        if (match && !d.store) { next.store = match.value ?? match; found.push('store') }
        return next
      })
      setScan(r.price
        ? { msg: 'Read ' + r.price + (r.vendor ? ' from ' + r.vendor : '') + ' — please check it, and fix anything that looks off. Receipt attached.' }
        : { msg: 'Receipt attached, but I couldn’t read a total — type it in above.', err: true })
    } catch (err) {
      console.warn('Receipt scan failed', err)
      setScan({ msg: 'Couldn’t read that photo — type the total in. (It was still attached.)', err: true })
    }
  }

  return (
    <Sheet title={area.name + ' — ' + (editing ? 'edit entry' : 'new entry')} onClose={onClose}
      footer={
        <>
          {editing && (
            <button className="link-danger" onClick={() => {
              if (confirm('Delete this entry?')) onDelete()
            }}><Icon.trash size={18} /></button>
          )}
          <button className="btn secondary" onClick={onClose}>Cancel</button>
          <button className="btn" onClick={() => onSave({ ...draft, grade: kind === 'Paint' ? draft.grade : '', floorCategory: kind === 'Flooring' ? draft.floorCategory : '', tileSize: isTile ? (draft.tileSize || '') : '', padding: isCarpet ? (draft.padding || '') : '', padThickness: isCarpet ? (draft.padThickness || '') : '',
            carpetYards: isCarpet ? (draft.carpetYards || '').trim() : '', padYards: isCarpet ? (draft.padYards || '').trim() : '',
            finishType: isCarpet ? '' : (draft.finishType || '') })}>Save</button>
        </>
      }>

      <div className="intake-field filled" style={{ marginBottom: 12 }}>
        <label htmlFor="fx-kind"><span className="chk">✓</span><span className="q">What was done?</span></label>
        <select id="fx-kind" value={kind} onChange={(e) => {
          const next = e.target.value
          setDraft((d) => {
            const w = (d.where || '').trim()
            const stale = w && ALL_WHERE.has(w) && !listOf(k('finish.where', next), whereFor(next)).includes(w)
            return { ...d, kind: next, where: stale ? '' : d.where }
          })
        }}>
          {alphabetize([...new Set([...listOf('finish.kind', FINISH_KINDS), kind])]).map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
      </div>

      <Select id="fx-where" label="Where in the room?" value={v('where')}
        options={listOf(k('finish.where', kind), whereFor(kind))} onChange={(val) => set('where', val)} otherLabel="Somewhere else…" />

      {kind === 'Flooring' && (
        <Select id="fx-floorCategory" label="What type of flooring?" value={v('floorCategory')} options={listOf('finish.floorCategory', Object.keys(FLOOR_CATEGORIES))}
          onChange={(val) => setDraft((d) => {
            const opts = floorTypesFor(val.trim())
            return { ...d, floorCategory: val, finish: opts.includes(d.finish) ? d.finish : '' }
          })}
          otherLabel="Something else…" />
      )}

      {brandOptions.length > 0 ? (
        <Select id="fx-product" label={(kind === 'Flooring' && floorCatKey ? floorCatKey : kind) + ' brand'} value={v('product')}
          options={brandOptions}
          onChange={(val) => setDraft((d) => {
            const lines = paintLines(val.trim())
            return { ...d, product: val, grade: lines.includes(d.grade) ? d.grade : '' }
          })}
          otherLabel="Another brand…" />
      ) : (
        <TextField id="fx-product" label="Brand & product" value={v('product')}
          onChange={(val) => set('product', val)} opt={{ hint: 'Brand & product line' }} />
      )}

      {kind === 'Flooring' && (floorCat ? (
        floorCatKnown ? (
          <Select id="fx-finish" label={floorCat.label} value={v('finish')} options={floorCat.options}
            onChange={(val) => set('finish', val)} otherLabel="Another type…" />
        ) : (
          <TextField id="fx-finish" label="Describe the flooring" value={v('finish')}
            onChange={(val) => set('finish', val)} opt={{ hint: 'What is it made of?' }} />
        )
      ) : (
        <Select id="fx-finish" label="Type of wood (or flooring)" value={v('finish')} options={listOf('finish.floorCategory', Object.keys(FLOOR_CATEGORIES)).flatMap(floorTypesFor)}
          onChange={(val) => set('finish', val)} otherLabel="Another type…" />
      ))}

      {kind === 'Paint' && (
        <Select id="fx-grade" label="Paint grade / quality tiers" value={v('grade')} keepOrder
          options={paintLines(v('product').trim())}
          onChange={(val) => set('grade', val)} otherLabel="Another line…" />
      )}

      {isTile && (
        <Select id="fx-tileSize" label="Size of tile (inches)" value={v('tileSize')} groups={groupsOf('finish.tileSize', TILE_SIZES).map((g) => ({ ...g, options: bySize(g.options) }))}
          onChange={(val) => set('tileSize', val)} otherLabel="Another size…" />
      )}

      <TextField id="fx-colorName" label={(COLOR_LABEL[kind] || ['Color / pattern — name & code'])[0]} value={v('colorName')}
        onChange={(val) => set('colorName', val)} opt={{ hint: (COLOR_LABEL[kind] || ['', 'e.g. color name and code'])[1] }} />
      {isCarpet && (
        <>
          <Select id="fx-padding" label="Type of padding" value={v('padding')} options={listOf('finish.padding', CARPET_PADS)}
            onChange={(val) => set('padding', val)} otherLabel="Another padding…" />
          <Select id="fx-carpetYards" label="Square yards of carpet" value={v('carpetYards')} options={YARDS} keepOrder
            onChange={(val) => set('carpetYards', val)} otherLabel="More than 50 — type it in…" />
          <Select id="fx-padYards" label="Square yards of padding" value={v('padYards')} options={YARDS} keepOrder
            onChange={(val) => set('padYards', val)} otherLabel="More than 50 — type it in…" />
          <Select id="fx-padThickness" label="Padding thickness" value={v('padThickness')} options={listOf('finish.padThickness', PAD_THICKNESS)} keepOrder
            onChange={(val) => set('padThickness', val)} otherLabel="Another thickness…" />
        </>
      )}
      {(kind === 'Paint' || (kind === 'Flooring' && !isCarpet)) && (
        <Select id="fx-finishType" label={kind === 'Paint' ? 'Type of finish' : 'Finish on the floor'} value={v('finishType')} groups={groupsOf('finish.finishType', FINISH_TYPES)}
          onChange={(val) => set('finishType', val)} otherLabel="Another finish…" />
      )}
      {kind === 'Paint' ? (
        <Select id="fx-finish" label="Sheen" value={v('finish')} options={listOf('finish.sheen', SHEENS)}
          onChange={(val) => set('finish', val)} otherLabel="Another sheen…" />
      ) : kind === 'Flooring' ? null : (
        <TextField id="fx-finish" label="Sheen / type" value={v('finish')}
          onChange={(val) => set('finish', val)} opt={{ hint: '3x6 subway, matte, brushed…' }} />
      )}

      <Select id="fx-store" label="Bought at" value={v('store')}
        options={storeOptions} onChange={(val) => set('store', val)} otherLabel="Somewhere else…" />

      <Select id="fx-doneBy" label="Done by" value={v('doneBy')} options={doneByOptions}
        onChange={(val) => set('doneBy', val)} otherLabel="Someone else — type it in…" />
      {doneByCustom && !isUs && onAddPro && (
        <div className="hint" style={{ margin: '-4px 2px 12px' }}>
          Remembered for next time.{' '}
          <button type="button" className="file-btn" onClick={() => {
            onAddPro({ trade: PRO_TRADE[kind] || 'Handyman', name: v('doneBy').trim(), owner: '', officePhone: '', cellPhone: '', email: '',
              website: '', street: '', city: '', state: '', zip: '', license: '', referredBy: '', notes: 'Added from a ' + kind.toLowerCase() + ' job in ' + area.name, jobs: [] })
          }}>+ Save to My Pros</button>
        </div>
      )}
      <TextField id="fx-date" label="When" value={v('date')}
        onChange={(val) => set('date', val)} opt={{ date: true }} />

      {kind === 'Paint' ? (
        <div className={'intake-field' + (v('qty') ? ' filled' : '')} style={{ marginBottom: 12 }}>
          <label htmlFor="fx-qtyUnit"><span className="chk" aria-hidden="true">{v('qty') ? '✓' : ''}</span><span className="q">Quantity</span></label>
          <div className="hoa-row">
            <select id="fx-qtyUnit" value={v('qtyUnit')} aria-label="Container size"
              onChange={(e) => setQty(e.target.value, v('qtyCount') || '1')}>
              <option value="">Pick a size…</option>
              {QTY_UNITS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
            <select id="fx-qtyCount" value={v('qtyCount')} aria-label="How many" style={{ maxWidth: 110 }}
              onChange={(e) => setQty(v('qtyUnit'), e.target.value)}>
              <option value="">How many…</option>
              {Array.from({ length: 10 }, (_, i) => String(i + 1)).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          {v('qty') && !v('qtyUnit') && <div className="hint" style={{ marginTop: 6 }}>Currently: {v('qty')} — pick a size and number to change it.</div>}
        </div>
      ) : (
        <TextField id="fx-qty" label="Quantity" value={v('qty')}
          onChange={(val) => set('qty', val)} opt={{ hint: 'sq ft, boxes, rolls…' }} />
      )}

      <TextField id="fx-totalCost" label="Total cost" value={v('totalCost')}
        onChange={(val) => set('totalCost', val)} opt={{ money: true }} />
      <div className="fx-scan">
        <button type="button" className="file-btn" onClick={() => camRef.current?.click()} disabled={scan?.busy}>📷 Snap the receipt</button>
        <button type="button" className="file-btn" onClick={() => libRef.current?.click()} disabled={scan?.busy}>🖼 Choose a photo</button>
        <input ref={camRef} type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={onReceipt} />
        <input ref={libRef} type="file" accept="image/*,application/pdf" style={{ display: 'none' }} onChange={onReceipt} />
        {scan?.msg && <div className={'hint' + (scan.err ? ' err' : '')} style={{ width: '100%' }}>{scan.busy && <span className="snap-spinner" aria-hidden="true" style={{ marginRight: 6 }} />}{scan.msg}</div>}
        {(draft.files || []).length > 0 && (
          <div className="attach-list" style={{ width: '100%' }}>
            {draft.files.map((f) => (
              <div className="attach" key={f.id}>
                <span className="th"><FileThumb file={f} /></span>
                <span className="nm">{f.name}</span>
                <button type="button" className="rm" onClick={() => set('files', draft.files.filter((x) => x.id !== f.id))} aria-label="Remove">×</button>
              </div>
            ))}
          </div>
        )}
      </div>
      <TextField id="fx-notes" label="Notes to match it later" value={v('notes')}
        onChange={(val) => set('notes', val)} opt={{ hint: 'Grout color, texture, leftover cans…' }} />

      <div className="field">
        <label>Photos{kind === 'Flooring' ? ' of the floor, the wood or the box label' : kind === 'Paint' ? ' of the room, the can or the color chip' : ''}</label>
        {(draft.photos || []).length > 0 && (
          <div className="attach-list">
            {draft.photos.map((f) => (
              <div className="attach" key={f.id}>
                <span className="th"><FileThumb file={f} /></span>
                <span className="nm">{f.name}</span>
                <button type="button" className="rm" onClick={() => set('photos', draft.photos.filter((x) => x.id !== f.id))} aria-label="Remove">×</button>
              </div>
            ))}
          </div>
        )}
        <label className="add-file" style={{ marginTop: (draft.photos || []).length ? 8 : 0 }}>
          <Icon.plus size={18} /> {photoBusy ? 'Adding…' : 'Add photos'}
          <input type="file" accept="image/*" multiple onChange={async (e) => {
            const picked = Array.from(e.target.files || []); e.target.value = ''
            if (!picked.length) return
            setPhotoBusy(true)
            try {
              const saved = []
              for (const f of picked) saved.push(await saveFile(f))
              setDraft((d) => ({ ...d, photos: [...(d.photos || []), ...saved] }))
            } catch (err) { console.warn('Could not save photo', err) } finally { setPhotoBusy(false) }
          }} />
        </label>
      </div>
    </Sheet>
  )
}
