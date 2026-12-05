// A complete sample home: items in every room, a filled Home Profile, Home Care
// history, and service pros with work logs. Dates are computed relative to
// "today" so warranty statuses (active / expiring soon / expired) always look alive.

export function buildSample(today) {
  const d = (days) => {
    const t = new Date(today); t.setDate(t.getDate() + days)
    return t.toISOString().slice(0, 10)
  }

  // areaName → items. category defaults to 'appliance'.
  const items = [
    // Kitchen
    ['Kitchen', 'Refrigerator', 'Best Buy', d(-820), '$2,399', d(275), 'Samsung RF28 French door, serial 0347X'],
    ['Kitchen', 'Range / stove', 'Home Depot', d(-820), '$1,149', d(-90), 'GE gas range, model JGB735'],
    ['Kitchen', 'Dishwasher', 'Lowe\'s', d(-410), '$749', d(320), 'Bosch 300 series, quiet 44 dBA'],
    ['Kitchen', 'Microwave', 'Costco', d(-3400), '$289', null, 'Over-the-range, Whirlpool'],
    ['Kitchen', 'Garbage disposal', 'Home Depot', d(-4100), '$179', null, 'InSinkErator Evolution, from the 2016 kitchen refresh'],
    ['Kitchen', 'Coffee maker', 'Amazon', d(-150), '$199', d(215), 'Breville grind & brew'],
    // Laundry
    ['Laundry Room', 'Washer', 'Lowe\'s', d(-1100), '$998', d(30), 'LG front load WM4000, 10-yr motor warranty'],
    ['Laundry Room', 'Dryer', 'Lowe\'s', d(-1100), '$948', d(30), 'LG electric DLEX4000, matches washer'],
    // Great Room
    ['Hall Closet', 'Thermostat', 'Home Depot', d(-4000), '$129', null, 'Honeywell programmable, original'],
    ['Study', 'Printer', 'Staples', d(-2600), '$229', null, 'HP LaserJet, toner in the shed'],
    ['Great Room', 'TV', 'Costco', d(-390), '$1,299', d(340), 'LG 77" OLED C4'],
    ['Great Room', 'Soundbar / speakers', 'Best Buy', d(-380), '$499', d(350), 'Sonos Arc'],
    ['Great Room', 'Sofa / sectional', 'Living Spaces', d(-700), '$2,150', null, 'Fabric sectional, pet-friendly weave'],
    ['Great Room', 'Router / modem', 'Amazon', d(-260), '$329', d(470), 'Eero mesh 3-pack'],
    // Dining
    ['Dining Room', 'Dining table', 'Restoration Hardware', d(-1500), '$3,200', null, 'Oak trestle, seats 8'],
    ['Dining Room', 'Chandelier / light fixture', 'Wayfair', d(-1450), '$449', null, ''],
    // Master Bedroom
    ['Master Bedroom', 'Mattress', 'Mattress Firm', d(-560), '$1,899', d(3090), 'King Purple hybrid, 10-yr warranty'],
    ['Master Bedroom', 'TV', 'Walmart', d(-900), '$478', d(-535), 'TCL 55" — warranty lapsed'],
    ['Master Bedroom', 'Ceiling fan', 'Home Depot', d(-2000), '$249', null, 'Hunter 60"'],
    // Bedroom 2
    ['Bedroom 2', 'Mattress', 'Amazon', d(-800), '$649', d(2850), 'Full, memory foam'],
    ['Bedroom 2', 'Desk', 'IKEA', d(-400), '$229', null, 'Kids homework desk'],
    // Bedroom 3
    ['Bedroom 3', 'Mattress', 'Costco', d(-750), '$599', d(2900), 'Queen, guest room'],
    ['Bedroom 3', 'Exercise equipment', 'Peloton', d(-1050), '$1,445', d(-320), 'Bike, warranty ended'],
    // Baths
    ['Master Bath', 'Bidet seat', 'Amazon', d(-320), '$399', d(410), 'Toto washlet'],
    ['Master Bath', 'Exhaust fan', 'Home Depot', d(-90), '$139', d(640), 'Panasonic WhisperQuiet'],
    ['Bath 2', 'Faucet', 'Lowe\'s', d(-200), '$168', d(1625), 'Moen, lifetime finish warranty'],
    // Study
    ['Study', 'Computer / laptop', 'Apple', d(-430), '$1,999', d(665), 'MacBook Pro 14", AppleCare+'],
    ['Study', 'Printer / scanner', 'Office Depot', d(-680), '$329', d(-315), 'Brother laser'],
    ['Study', 'Office chair', 'Amazon', d(-500), '$389', d(3880), 'Ergonomic, 12-yr warranty'],
    // Foyer
    ['Foyer', 'Video doorbell', 'Best Buy', d(-540), '$179', d(-175), 'Ring Pro 2'],
    ['Foyer', 'Smart lock', 'Amazon', d(-540), '$229', d(190), 'Schlage Encode'],
    // Mudroom / closets
    ['Mudroom', 'Bench & cubbies', 'Local carpenter', d(-980), '$1,400', null, 'Custom built-in'],
    ['Hall Closet', 'Vacuum cleaner', 'Costco', d(-310), '$449', d(420), 'Dyson V15'],
    ['Master Closet', 'Safe', 'Academy', d(-1200), '$549', null, 'Fireproof document safe'],
    // Garage
    ['2-Car Garage', 'Water heater', 'Home Depot', d(-1650), '$1,249', d(540), 'Rheem 50-gal gas, 6-yr tank warranty'],
    ['2-Car Garage', 'Garage door opener', 'Lowe\'s', d(-1250), '$329', d(210), 'LiftMaster belt drive'],
    ['2-Car Garage', 'EV charger', 'Tesla', d(-420), '$475', d(310), 'Wall connector, 48A'],
    ['2-Car Garage', 'Air compressor', 'Harbor Freight', d(-880), '$189', d(-515), 'Fortress 27-gal'],
    ['2-Car Garage', 'Generator', 'Atwoods', d(-610), '$1,099', d(120), 'Westinghouse 9500 portable'],
    // Backyard
    ['Backyard', 'A/C condenser', 'Cool Breeze HVAC', d(-1050), '$5,800', d(2600), 'Trane XR16, 4-ton, 10-yr parts'],
    ['Backyard', 'Grill / smoker', 'Costco', d(-460), '$899', d(270), 'Traeger pellet grill'],
    ['Backyard', 'Patio furniture', 'At Home', d(-450), '$1,150', null, '6-piece set with cover'],
    ['Backyard', 'Irrigation controller', 'Home Depot', d(-380), '$199', d(350), 'Rachio 8-zone smart'],
    // Pool
    ['Swimming Pool', 'Pool pump', 'Leslie\'s Pool Supplies', d(-700), '$1,099', d(35), 'Pentair variable speed — warranty ends soon'],
    ['Swimming Pool', 'Robotic pool cleaner', 'Amazon', d(-340), '$899', d(390), 'Dolphin Nautilus CC'],
    ['Swimming Pool', 'Chlorine tablets', 'Leslie\'s Pool Supplies', d(-40), '$139', null, '35-lb bucket, 3" tabs', 'other'],
    ['Swimming Pool', 'Pool cover', 'In The Swim', d(-1400), '$389', d(-670), 'Winter safety cover'],
    // Shed
    ['Storage Shed', 'Riding mower', 'Tractor Supply', d(-510), '$2,499', d(585), 'John Deere S130, 42"'],
    ['Storage Shed', 'Chainsaw', 'Atwoods', d(-230), '$329', d(135), 'Stihl MS 251'],
    ['Storage Shed', 'Leaf blower', 'Home Depot', d(-820), '$179', d(-455), 'Ryobi 40V'],
    ['Storage Shed', 'Wheelbarrow', 'Tractor Supply', d(-1300), '$119', null, ''],
  ].map(([areaName, name, vendor, purchaseDate, price, warrantyExpires, notes, category]) => ({
    areaName, name, vendor, purchaseDate, price,
    warrantyExpires: warrantyExpires || '',
    notes: notes || '', category: category || 'appliance',
  }))

  const intake = {
    // 01 · Property
    'property:0:0': '1284 Wildflower Lane, Cleburne, TX 76031',
    'property:0:1': '2003', 'property:0:2': 'Bluebonnet Custom Homes',
    'property:0:3': 'Ranch', 'property:0:4': '1',
    'property:0:5': '3,010', 'property:0:6': '1.5 acres', 'property:0:7': 'Slab',
    'property:0:8': 'Own', 'property:0:9': 'May 20, 2016',
    'property:0:10': 'No', 'property:0:11': 'APN 126-0440-0021',
    // 02 · Exterior
    'exterior:0:0': 'Architectural shingle — weathered wood', 'exterior:0:1': 'Replaced 2021 by TopLine Roofing',
    'exterior:0:2': '30-yr material / 5-yr workmanship', 'exterior:0:3': 'Aluminum with leaf guards',
    'exterior:0:5': 'Vinyl soffits, ridge vents',
    'exterior:1:0': 'Brick', 'exterior:1:1': 'SW 7029 Agreeable Gray (trim SW 7006)',
    'exterior:1:2': 'Andersen 100, installed 2019, 10-yr warranty', 'exterior:1:3': 'Steel front, fiberglass back',
    'exterior:1:5': 'LiftMaster 87504, 2 remotes + keypad',
    'exterior:2:0': 'Concrete, good condition',
    // 03 · Systems
    'systems:0:0': 'Gas furnace', 'systems:0:1': 'Installed 2022, 10-yr parts',
    'systems:0:2': 'Trane XR16, 4-ton, serial 22181KL', 'systems:0:3': 'Installed 2022 with furnace',
    'systems:0:4': 'Ecobee smart, 2 zones', 'systems:0:5': '16x25x1, every 3 months',
    'systems:0:7': 'Cool Breeze HVAC — annual plan',
    'systems:1:0': 'Tank, 50-gal, gas', 'systems:1:1': 'Rheem, 2022, 6-yr tank',
    'systems:1:2': 'City water', 'systems:1:3': 'Front bed by hose bib, blue lid',
    'systems:1:4': 'PEX', 'systems:1:6': 'Septic', 'systems:1:7': 'None',
    'systems:2:0': 'Garage wall, 200A', 'systems:2:2': 'Westinghouse 9500 portable, gas',
    'systems:2:4': 'Propane, 250-gal owned tank',
    'systems:3:0': '6 smoke + 2 CO, hardwired', 'systems:3:1': 'Ring Alarm, self-monitored',
    'systems:3:2': 'Ring doorbell + 3 cams', 'systems:3:3': 'Rise Broadband, Eero mesh',
    'systems:3:5': 'Rachio 8-zone + backflow at meter',
    // 04 · Interior
    'interior:0:1': 'LVP main, carpet bedrooms', 'interior:0:2': 'SW 7015 Repose Gray throughout',
    'interior:1:0': 'Samsung RF28 — filed in Kitchen', 'interior:1:1': 'GE gas range JGB735',
    'interior:1:3': 'Bosch 300 + InSinkErator', 'interior:1:4': 'Maple cabinets, granite, subway tile',
    'interior:2:0': 'LG 77" OLED + Sonos', 'interior:2:1': 'Gas fireplace, serviced 2025',
    'interior:3:0': 'King primary, full + queen kids rooms',
    'interior:4:0': 'LG front-load set, 2023',
    'interior:5:0': 'Blown-in R-38, radiant barrier, decked storage',
    // 05 · Garage
    'garage:0:0': '2 cars, attached', 'garage:0:1': 'Workbench + Husky tool chest',
    'garage:0:4': 'Tesla wall connector, 48A', 'garage:0:5': 'F-150 & Highlander — records in glovebox',
    // 06 · Outdoors
    'outdoors:0:0': 'Covered patio 14x20, built 2018', 'outdoors:0:1': 'Traeger pellet grill',
    'outdoors:1:0': 'Gunite pool, 2018, resurfaced never', 'outdoors:1:1': 'Pentair pump/filter, heater none',
    'outdoors:1:2': 'Dolphin robot, chlorine, winter cover', 'outdoors:1:3': 'Self-maintained',
    'outdoors:2:0': 'Pipe fence perimeter, wood privacy near pool', 'outdoors:2:2': 'Shed 12x16 with loft',
    'outdoors:2:3': 'John Deere S130, Stihl trimmer & saw',
    // 08 · People
    'people:0:0': 'Farm Bureau — policy TX-8842107', 'people:0:2': 'Mike\'s Plumbing (512) 555-0100',
    'people:0:4': 'Cool Breeze HVAC — Danny', 'people:0:6': 'Clear Blue Pool Service',
    'people:0:8': 'Johnson County Pest — quarterly', 'people:0:12': 'United Coop electric, Atmos propane, Rise internet',
    // 09 · Documents
    'documents:0:0': 'Deed + survey in fire safe', 'documents:0:2': 'Farm Bureau HO-3, renews May',
    'documents:0:3': 'Inspection 2016 PDF in safe', 'documents:0:10': 'Master paint list in this profile',
  }

  const care = {
    'hvac-filter': d(-15), 'hvac-service': d(-120), 'wh-flush': d(-200),
    'smoke-co': d(-70), 'gutters': d(-210), 'dryer-vent': d(-400),
    'garage-reverse': d(-100), 'pool-filter': d(-95), 'extinguisher': d(-300),
    'generator-run': d(-100), 'septic': d(-700),
  }

  const pros = (mkId) => [
    {
      id: mkId(), trade: 'A/C & Heating (HVAC)', name: 'Cool Breeze HVAC', owner: 'Danny Tran',
      officePhone: '(817) 555-0200', cellPhone: '(817) 555-0201', email: 'danny@coolbreezehvac.com',
      website: 'coolbreezehvac.com', street: '2214 Industrial Blvd', city: 'Cleburne', state: 'TX', zip: '76033',
      license: 'TACLA-45112', referredBy: 'Neighbor (the Wilsons)', notes: 'Annual service plan, $149/visit',
      jobs: [
        { id: mkId(), date: d(-480), work: 'Installed Trane XR16 condenser and coil', notes: '$5,800 — 10-yr parts warranty registered', files: [] },
        { id: mkId(), date: d(-120), work: 'Spring tune-up, capacitor within spec', notes: 'Service plan visit', files: [] },
      ],
    },
    {
      id: mkId(), trade: 'Plumber', name: "Mike's Plumbing", owner: 'Mike Rivera',
      officePhone: '(817) 555-0100', cellPhone: '(817) 555-0101', email: 'mike@mikesplumbing.com',
      website: 'mikesplumbing.com', street: '410 W Henderson St', city: 'Cleburne', state: 'TX', zip: '76033',
      license: 'M-40233', referredBy: 'Angi', notes: 'Fast on weekends. Gate code 4417.',
      jobs: [
        { id: mkId(), date: d(-200), work: 'Flushed water heater, replaced anode rod', notes: '$240', files: [] },
        { id: mkId(), date: d(-30), work: 'Fixed slow drain in hall bath', notes: '$165', files: [] },
      ],
    },
    {
      id: mkId(), trade: 'Pool service', name: 'Clear Blue Pool Service', owner: 'Sarah Keller',
      officePhone: '(817) 555-0300', cellPhone: '', email: 'hello@clearbluepools.com',
      website: 'clearbluepools.com', street: '88 Marina Dr', city: 'Cleburne', state: 'TX', zip: '76033',
      license: '', referredBy: 'Nextdoor', notes: 'Opens/closes pool each season',
      jobs: [
        { id: mkId(), date: d(-95), work: 'Cleaned filter, balanced water, new o-rings', notes: '$180', files: [] },
      ],
    },
    {
      id: mkId(), trade: 'Landscaper / lawn care', name: 'Green Acres Lawn & Landscape', owner: 'Tom Boyd',
      officePhone: '(817) 555-0400', cellPhone: '(817) 555-0401', email: '',
      website: '', street: '', city: 'Joshua', state: 'TX', zip: '76058',
      license: '', referredBy: 'Christian home repair list at church', notes: 'Mows biweekly in season, $65',
      jobs: [
        { id: mkId(), date: d(-10), work: 'Fall cleanup, flower bed mulch', notes: '$425', files: [] },
      ],
    },
  ]

  const finishes = {
    'Kitchen': [
      { kind: 'Paint', where: 'Whole room', product: 'Sherwin-Williams', grade: 'Duration (Best)',
        colorName: 'SW 7029 Agreeable Gray', finish: 'Eggshell', store: 'Sherwin-Williams — Cleburne',
        doneBy: 'Fresh Coat Painting', date: '04/12/2024', qty: '3 gal', totalCost: '$780',
        notes: 'Trim: SW 7006 Extra White semi-gloss' },
      { kind: 'Flooring', where: 'Whole room', product: 'Shaw', colorName: 'Cut Pine',
        finish: 'Luxury vinyl plank (LVP)', store: 'Floor & Decor', doneBy: 'Metro Flooring',
        date: '06/20/2022', qty: '364 sq ft', totalCost: '$1,765.40', notes: 'Paragon Plus · $4.85/sq ft' },
      { kind: 'Tile / backsplash', where: 'Backsplash', product: 'Daltile 3x6 subway',
        colorName: 'Arctic White', finish: 'Gray grout', date: '06/25/2022', totalCost: '$410' },
      { kind: 'Countertops', product: 'Granite — Santa Cecilia', date: '05/10/2016' },
    ],
    'Great Room': [
      { kind: 'Paint', where: 'Walls', product: 'Sherwin-Williams', grade: 'Duration (Best)',
        colorName: 'SW 7015 Repose Gray', finish: 'Eggshell', doneBy: 'Fresh Coat Painting',
        date: '04/12/2024', qty: '5 gal', totalCost: '$1,150' },
      { kind: 'Paint', where: 'Ceiling', product: 'Sherwin-Williams', grade: 'ProMar 200 Zero VOC (Good)', colorName: 'SW 7757 High Reflective White',
        finish: 'Flat', doneBy: 'Fresh Coat Painting', date: '04/13/2024', qty: '2 gal', totalCost: '$260' },
      { kind: 'Flooring', where: 'Whole room', product: 'Shaw', colorName: 'Cut Pine',
        finish: 'Luxury vinyl plank (LVP)', qty: '546 sq ft', totalCost: '$2,648.10', notes: 'Paragon Plus · $4.85/sq ft' },
    ],
    'Master Bedroom': [
      { kind: 'Paint', where: 'Whole room', product: 'Behr', grade: 'Premium Plus (Good)',
        colorName: 'Behr N510-2 Silver Screen', finish: 'Matte', store: 'Home Depot — Burleson',
        doneBy: 'Us', date: '09/03/2023', qty: '2 gal', totalCost: '$142.50' },
      { kind: 'Wallpaper', where: 'Accent wall behind bed', product: 'Brewster grasscloth',
        colorName: 'Natural jute', doneBy: 'Us', date: '10/14/2023', qty: '4 rolls', totalCost: '$318' },
      { kind: 'Flooring', where: 'Whole room', product: 'Mohawk', colorName: 'Tahoe Taupe',
        finish: 'Carpet — Triexta', doneBy: "Lowe's install", date: '05/15/2021', qty: '374 sq ft',
        totalCost: '$1,215.50', notes: 'SmartStrand · $3.25/sq ft' },
    ],
  }
  const pool = {
    builder: 'Bluebonnet Pool & Spa', gallons: '18,000', type: 'Freeform', surface: 'Pebble (PebbleTec)',
    sanitizer: 'Saltwater', heated: 'Yes', hotTub: 'Yes', yearBuilt: '2015', maxDepth: '8 ft',
    features: 'Waterfall, tanning ledge, color LED lights', notes: 'Salt cell replaced 2023; pump serviced each spring.',
  }
  const ymd = (days) => {
    const x = new Date(today); x.setDate(x.getDate() + days)
    return String(x.getMonth() + 1).padStart(2, '0') + '/' + String(x.getDate()).padStart(2, '0') + '/' + x.getFullYear()
  }
  const lawn = {
    profile: { grass: 'St. Augustine', sqft: '11,500', soil: 'Black clay (blackland)', sun: 'Part sun',
      irrigation: 'Yes', controller: 'Rachio 3, 8 zones', mowHeight: '3.5 inches',
      who: 'Lawn service mows it', service: 'Green Acres Lawn & Landscape', water: 'City water' },
    entries: [
      { kind: 'Grass — sod / seed', where: 'Front yard', product: 'St. Augustine', brand: 'Local sod farm', size: 'Sod pallet',
        status: 'Thriving', store: 'Landscape supply yard', doneBy: 'Green Acres Lawn & Landscape', date: '05/28/2016',
        qty: '14 pallets', totalCost: '$2,380', notes: 'Palmetto variety; laid over tilled black clay' },
      { kind: 'Fertilizer', where: 'Whole property', product: '15-5-10 slow-release', brand: 'Scotts', store: 'Home Depot',
        doneBy: 'Us / family', date: ymd(-45), qty: '3 bags · 15,000 sq ft', totalCost: '$118', nextDue: ymd(40),
        notes: 'Spring feeding after second mow' },
      { kind: 'Weed control', where: 'Front yard', product: 'Pre-emergent', brand: 'Barricade', store: 'Tractor Supply',
        doneBy: 'Us / family', date: ymd(-120), qty: '1 bag', totalCost: '$64', nextDue: ymd(150), notes: 'Apply again before first frost' },
      { kind: 'Trees', where: 'Back yard', product: 'Shumard oak', brand: "Calloway's", size: '30 gallon', status: 'Thriving',
        store: "Calloway's Nursery", doneBy: 'Us / family', date: '10/22/2022', qty: '2', totalCost: '$540',
        notes: 'Planted 25 ft from the pool equipment pad' },
      { kind: 'Shrubs & hedges', where: 'Front yard', product: 'Indian hawthorn', brand: 'Local nursery', size: '5 gallon',
        status: 'Doing OK', store: 'Local nursery / garden center', doneBy: 'Us / family', date: '04/09/2021', qty: '9',
        totalCost: '$288' },
      { kind: 'Flowers & annuals', where: 'Flower beds', product: 'Pentas & vinca', brand: 'Proven Winners', size: '1 gallon',
        status: 'Thriving', store: 'Home Depot', doneBy: 'Us / family', date: ymd(-30), qty: '24', totalCost: '$96' },
      { kind: 'Trees', where: 'Left side yard', product: 'Crape myrtle — Natchez', size: '15 gallon', status: 'Died',
        store: 'Lowe\'s', doneBy: 'Us / family', date: '03/14/2020', qty: '3', totalCost: '$267',
        notes: 'Lost to the 2021 freeze — replaced with Tuscarora' },
      { kind: 'Mulch / soil / compost', where: 'Flower beds', product: 'Hardwood mulch, dark brown', brand: 'Vigoro',
        store: 'Home Depot', doneBy: 'Us / family', date: ymd(-60), qty: '20 bags', totalCost: '$98', nextDue: ymd(300) },
      { kind: 'Irrigation / sprinklers', where: 'Whole property', product: 'Smart controller + 4 new heads', brand: 'Rachio',
        store: 'Amazon', doneBy: 'Cool Breeze HVAC — Danny', date: '06/02/2023', qty: '1 controller', totalCost: '$389' },
      { kind: 'Outdoor lighting', where: 'Back yard', product: 'Low-voltage path & uplights', brand: 'Kichler',
        store: 'Lowe\'s', doneBy: 'Us / family', date: '11/18/2022', qty: '12 fixtures', totalCost: '$612' },
      { kind: 'Tree trimming / removal', where: 'Right side yard', product: 'Trimmed live oak limbs off the roof',
        doneBy: 'Hill Country Tree Service', date: '02/08/2024', totalCost: '$850' },
    ],
  }
  const nextJan31 = (() => { const y = today.getMonth() === 0 && today.getDate() <= 31 ? today.getFullYear() : today.getFullYear() + 1; return '01/31/' + y })()
  const finance = {
    'ins.company': 'Farm Bureau', 'ins.premium': '$2,640', 'ins.renewal': ymd(75),
    'tax.dueDate': nextJan31, 'tax.annualTax': '$6,180',
  }
  const vehicles = [
    { nickname: 'The Blue Truck', year: '2022', make: 'Toyota', model: 'Tacoma', trim: 'TRD Off-Road', color: 'Blueprint (paint code 8X8)',
      vin: '3TMCZ5AN0NM000123', body: 'Pickup', engine: '3.5L 6-cyl', transmission: 'Automatic', fuel: 'Gasoline', drive: 'Four-wheel drive',
      plate: 'FAKE-123', plateState: 'TX', regExpires: ymd(96), inspectionDue: ymd(96), tireSize: '265/70R16', oilType: '0W-20',
      oilCapacity: '6.4 quarts', batteryGroup: 'Group 24F', purchaseDate: '03/12/2022', purchasePrice: '$41,800',
      purchasedFrom: 'Fictional Toyota of Cleburne', mileageAtPurchase: '12', currentMileage: '38,420', insurer: 'Farm Bureau',
      policy: 'AUTO-0000000', lender: 'Paid off', warranty: '5 yr / 60,000 mi powertrain', keys: 'Spare fob in the kitchen junk drawer',
      notes: 'Fictional sample vehicle.',
      log: [
        { kind: 'Oil change', what: '0W-20 full synthetic + filter', date: '02/10/2026', mileage: '33,150', shop: 'Dealer service department', totalCost: '$89.95', nextDueMileage: '38,150', nextDueDate: '08/10/2026' },
        { kind: 'Oil change', what: '0W-20 full synthetic + filter', date: ymd(-120), mileage: '37,600', shop: 'Valvoline Instant Oil Change', totalCost: '$74.99', nextDueMileage: '42,600', nextDueDate: ymd(60) },
        { kind: 'Tire rotation & balance', what: 'Rotated and balanced all four', date: ymd(-120), mileage: '37,600', shop: 'Discount Tire', totalCost: '$0', nextDueMileage: '45,100' },
        { kind: 'New tires', what: 'Michelin Defender LTX 265/70R16 (set of 4)', date: '04/20/2025', mileage: '27,900', shop: 'Discount Tire', totalCost: '$862.40', notes: '50,000-mile road-hazard plan included' },
        { kind: 'Battery', what: 'Interstate Group 24F', date: '12/05/2025', mileage: '31,400', shop: 'Costco Tire Center', totalCost: '$139.99', nextDueDate: '12/05/2029' },
        { kind: 'Paint & body work', what: 'Fixed door ding and touched up hood chips', date: '07/18/2024', mileage: '22,300', shop: 'Local mechanic', totalCost: '$385' },
        { kind: 'Detail / wash', what: 'Full interior + exterior detail, ceramic wax', date: ymd(-40), mileage: '38,050', shop: 'Local mechanic', totalCost: '$220' },
        { kind: 'Manufacturer recall', what: 'Fictional sample recall — software update', date: '08/02/2023', mileage: '15,800', shop: 'Dealer service department', totalCost: '$0', recallNo: '23V-000', recallStatus: 'Fixed' },
      ] },
    { nickname: 'Family SUV', year: '2019', make: 'Honda', model: 'CR-V', trim: 'EX-L', color: 'Modern Steel Metallic',
      vin: '2HKRW2H81KH000456', body: 'SUV', engine: '1.5L 4-cyl turbo', transmission: 'CVT', fuel: 'Gasoline', drive: 'All-wheel drive',
      plate: 'SAMPLE-9', plateState: 'TX', tireSize: '235/60R18', oilType: '0W-20', purchaseDate: '09/01/2019', purchasePrice: '$31,200',
      currentMileage: '61,900', insurer: 'Farm Bureau', notes: 'Fictional sample vehicle.',
      log: [
        { kind: 'Oil change', what: '0W-20 synthetic', date: ymd(-200), mileage: '57,300', shop: 'Dealer service department', totalCost: '$68', nextDueMileage: '62,300', nextDueDate: ymd(-20) },
        { kind: 'Brakes', what: 'Front pads and rotors', date: '11/09/2025', mileage: '55,000', shop: 'Local mechanic', totalCost: '$540' },
      ] },
  ]
  const emergency = {
    waterMain: 'Garage, left wall behind the water heater — quarter-turn lever', waterHeater: 'Cold valve on top of the tank; gas knob at its base',
    gas: 'Propane tank at the back fence; shutoff on top of the tank', panel: 'Garage, right wall; main breaker is the big one at the top',
    subpanel: 'Pool equipment pad has its own sub-panel (labeled)', irrigation: 'Backflow valve by the front flower bed; controller in the garage',
    hvac: 'Outdoor disconnect on the north wall; switch in the hall closet', garageRelease: 'Red cord hangs from the opener rail',
    extinguishers: 'Kitchen, garage by the door, upstairs hall', detectors: '9 detectors — every bedroom, hall, kitchen, garage',
    firstAid: 'Hall closet top shelf; flashlights in the kitchen drawer', generator: 'Storage shed — pull-start, extension cord on the wall hook',
    safe: 'Master closet floor safe', alarm: 'SimpliSafe — phone is in the Pros list', attic: 'Hatch in the garage ceiling',
    meet: 'The mailbox at the road', outOfTown: 'Aunt Carol — fictional (555) 010-0100', neighbor: 'The Hendersons next door — spare key',
    pets: 'Biscuit the beagle — vet is Cleburne Animal Clinic (fictional)',
  }
  const moneySample = {
    'util.electricProv': 'United Cooperative Services', 'util.electricAmt': '$214', 'util.gasProv': 'Atmos Energy', 'util.gasAmt': '$58',
    'util.waterProv': 'City of Cleburne — Water & Wastewater', 'util.waterAmt': '$96', 'util.trashProv': 'City of Cleburne Solid Waste',
    'util.trashAmt': '$24', 'util.internetProv': 'AT&T Fiber', 'util.internetAmt': '$65', 'util.securityProv': 'SimpliSafe', 'util.securityAmt': '$30',
    'basis.how': 'Bought', 'basis.price': '$289,000', 'basis.date': '06/14/2019', 'basis.extra': '$6,850',
    'basis.improvements': [
      { id: 'imp-s1', kind: 'Fencing', what: '6-ft cedar privacy fence, 240 ft', where: 'Outside / yard', date: '04/02/2020', cost: '$8,400', doneBy: 'Us' },
      { id: 'imp-s2', kind: 'Swimming pool / spa', what: 'In-ground gunite pool with spa', where: 'Outside / yard', date: '05/20/2021', cost: '$46,500' },
      { id: 'imp-s3', kind: 'New cabinets', what: 'Shaker kitchen cabinets, soft-close', where: 'Kitchen', date: '09/10/2023', cost: '$12,800' },
    ],
  }
  // "Where'd I put this?": the small things every house loses track of. All made up.
  const stash = [
    ['Spare truck key', '2-Car Garage', 'Pegboard', 'Second hook from the left, behind the tape measure', 'Black fob on a red tag'],
    ['Passports', 'Master Closet', 'Fire safe', 'Blue folder on the top shelf of the safe', 'All four. Check the renewal dates before any trip'],
    ['Christmas lights', 'Storage Shed', 'Bin / tote', 'Red-lid tote on the back wall, top rack', 'Outdoor strands and the two timers'],
    ['Flashlights', 'Kitchen', 'Kitchen drawer', 'Drawer left of the stove', 'Two flashlights and a pack of AA batteries'],
    ['Extra batteries (AA, AAA, 9-volt)', 'Laundry Room', 'Cabinet', 'Upper cabinet above the dryer, clear box', '9-volts are for the smoke detectors'],
    ['Birth certificates', 'Study', 'File cabinet', 'Top drawer, folder marked Vital Records', 'Certified copies, one per person'],
    ['Spare house key', 'Mudroom', 'Cabinet', 'Hook inside the left cabinet door', 'Green key cover'],
    ['Wrapping paper and gift bags', 'Hall Closet', 'Closet floor', 'Tall tub standing in the right corner', 'Ribbon and tape are in the lid'],
    ['Candles and matches', 'Dining Room', 'Cabinet', 'Buffet, left door, bottom shelf', 'For when the power goes out'],
    ['Phone chargers and spare cables', 'Study', 'Desk drawer', 'Bottom right drawer, in the zip bag', ''],
    ['Spare reading glasses', 'Master Bedroom', 'Nightstand', 'Top drawer, window side', ''],
    ['First-aid kit', 'Hall Closet', 'Closet shelf', 'Top shelf, red bag', 'Restocked in the spring'],
    ['Sewing kit', 'Master Closet', 'Closet shelf', 'Small tin on the second shelf', 'Extra shirt buttons are in the envelope'],
    ['Pool test strips', '2-Car Garage', 'Garage shelf', 'Middle shelf by the side door', 'Keep them dry. Check the date on the bottle'],
    ['Tape measure and picture-hanging kit', 'Kitchen', 'Junk drawer', 'Drawer under the coffee maker', ''],
  ].map(([what, room, holder, spot, notes], i) => ({ id: 'st-s' + (i + 1), what, room, holder, spot, notes, files: [], pin: null, added: d(-(i * 9 + 3)) }))

  return { items, intake, care, pros, finishes, pool, lawn, finance, vehicles, emergency, money: moneySample, stash }
}
