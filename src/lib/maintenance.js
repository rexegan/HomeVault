// Home Care: a maintenance schedule generated from what the house actually has.
// Core tasks apply to every home; conditional tasks switch on when the Home
// Profile (or the floor plan) says the equipment exists. "Last done" dates live
// in localStorage; each task's next due date = last done + interval.

const has = (profile, id) => !!(profile && profile[id] && String(profile[id]).trim())
const contains = (profile, id, word) =>
  has(profile, id) && String(profile[id]).toLowerCase().includes(word)
const hasArea = (state, name) =>
  state.areas.some((a) => a.name.toLowerCase() === name)

// months = interval between doings. why = one homeowner-friendly sentence.
const TASKS = [
  // Always-on core
  { id: 'hvac-filter', months: 3, room: '2-Car Garage', title: 'Replace HVAC air filter',
    why: 'A clogged filter strains the system and raises your power bill. Check the size in your Home Profile.' },
  { id: 'hvac-service', months: 12, room: '2-Car Garage', title: 'HVAC professional tune-up',
    why: 'An annual service before summer keeps the warranty valid and catches failures early.' },
  { id: 'wh-flush', months: 12, room: '2-Car Garage', title: 'Flush the water heater',
    why: 'Draining the sediment adds years to the tank and keeps water heating fast.' },
  { id: 'smoke-co', months: 6, title: 'Test smoke & CO detectors',
    why: 'Press the test button on each one and swap batteries as needed.' },
  { id: 'gutters', months: 6, room: 'Backyard', title: 'Clean gutters & downspouts',
    why: 'Clogged gutters back water up under the roof and against the foundation.' },
  { id: 'roof-check', months: 12, room: 'Backyard', title: 'Roof visual check',
    why: 'From the ground: look for lifted or missing shingles, especially after storm season.' },
  { id: 'dryer-vent', months: 12, room: 'Laundry Room', title: 'Deep-clean the dryer vent',
    why: 'Lint in the duct is a leading cause of house fires — and slow drying.' },
  { id: 'washer-clean', months: 6, room: 'Laundry Room', title: 'Clean the washing machine',
    why: 'Run a cleaning cycle and wipe the door seal to stop mildew and odors.' },
  { id: 'hood-filter', months: 3, room: 'Kitchen', title: 'Degrease the range-hood filter',
    why: 'A greasy filter stops venting and is a fire risk. Most go in the dishwasher.' },
  { id: 'fridge-coils', months: 12, room: 'Kitchen', title: 'Vacuum refrigerator coils',
    why: 'Dusty coils make the compressor work harder — the #1 cause of early failure.' },
  { id: 'garage-door', months: 12, room: '2-Car Garage', title: 'Lubricate garage door hardware',
    why: 'Silicone spray on springs, rollers and hinges keeps it quiet and extends spring life.' },
  { id: 'garage-reverse', months: 6, room: '2-Car Garage', title: 'Test garage door auto-reverse',
    why: 'Put a board under the door; it must reverse on contact. This is a child-safety check.' },
  { id: 'caulk', months: 12, room: 'Primary Bath', title: 'Check tub & shower caulk',
    why: 'Cracked caulk lets water into the walls. Re-seal any gaps you find.' },
  { id: 'exterior-faucets', months: 12, room: 'Backyard', title: 'Winterize outdoor faucets',
    why: 'Disconnect hoses and cover spigots before the first freeze.' },
  { id: 'extinguisher', months: 12, room: 'Kitchen', title: 'Check fire extinguisher',
    why: 'Confirm the gauge is in the green and everyone knows where it is.' },
  { id: 'pest', months: 12, title: 'Termite / pest inspection',
    why: 'An annual look — professional or your own walk-around — catches problems while they are small.' },
  { id: 'ac-drain', months: 6, title: 'Clear the A/C condensate drain line',
    why: 'Pour a cup of vinegar down the drain line so it does not clog and overflow into the ceiling.' },
  { id: 'ac-coils', months: 12, room: 'Backyard', title: 'Rinse the outdoor A/C unit',
    why: 'Hose the dirt and cottonwood off the condenser fins and keep plants two feet away.' },
  { id: 'wh-relief', months: 12, room: '2-Car Garage', title: 'Test the water heater relief valve',
    why: 'Lift the lever briefly; water should flow and stop. A stuck valve is a safety problem.' },
  { id: 'wh-anode', months: 36, room: '2-Car Garage', title: 'Check the water heater anode rod',
    why: 'The rod sacrifices itself so the tank does not rust. Replace it when it is mostly eaten away.' },
  { id: 'sink-leaks', months: 6, title: 'Look under every sink for leaks',
    why: 'A slow drip under a sink ruins the cabinet long before anyone notices.' },
  { id: 'main-shutoff', months: 12, title: 'Turn the main water shutoff off and on',
    why: 'A valve that is never moved seizes up. You want it to work the day a pipe bursts.' },
  { id: 'toilet-leaks', months: 12, title: 'Check toilets for silent leaks',
    why: 'Food coloring in the tank: if color shows in the bowl without flushing, replace the flapper.' },
  { id: 'drains', months: 6, title: 'Clean sink, tub & shower drains',
    why: 'Pull the hair and soap buildup before it becomes a clog.' },
  { id: 'dishwasher-filter', months: 3, room: 'Kitchen', title: 'Clean the dishwasher filter',
    why: 'A dirty filter leaves grit on dishes and makes the pump work harder.' },
  { id: 'fridge-filter', months: 6, room: 'Kitchen', title: 'Replace the refrigerator water filter',
    why: 'Most filters are rated for six months of water and ice.' },
  { id: 'disposal', months: 3, room: 'Kitchen', title: 'Clean the garbage disposal',
    why: 'Ice and citrus peels scour the chamber and cut odors.' },
  { id: 'gfci', months: 6, title: 'Test GFCI outlets',
    why: 'Press TEST then RESET on each kitchen, bath, garage and outdoor outlet. Replace any that do not trip.' },
  { id: 'smoke-batteries', months: 12, title: 'Replace smoke & CO detector batteries',
    why: 'Once a year, all at once, so none of them start chirping at 2 a.m.' },
  { id: 'smoke-replace', months: 120, title: 'Replace smoke detectors',
    why: 'Detectors wear out after about 10 years. The date is printed on the back.' },
  { id: 'weatherstrip', months: 12, title: 'Check door & window weatherstripping',
    why: 'Worn seals leak conditioned air all year. Replace anything cracked or flattened.' },
  { id: 'exterior-walk', months: 12, room: 'Backyard', title: 'Walk the outside: paint, siding & caulk',
    why: 'Touch up peeling paint and re-caulk gaps around windows and trim before water gets in.' },
  { id: 'foundation', months: 6, room: 'Backyard', title: 'Walk the foundation & check drainage',
    why: 'Look for new cracks and make sure soil slopes away. In dry spells, water the foundation evenly.' },
  { id: 'attic', months: 12, title: 'Look in the attic',
    why: 'Check for roof leaks, damp insulation, daylight and signs of pests.' },
  { id: 'trees-roof', months: 12, room: 'Backyard', title: 'Trim trees away from the roof',
    why: 'Branches that touch the roof scrape shingles and give squirrels and ants a bridge.' },
  { id: 'fence-gates', months: 12, room: 'Backyard', title: 'Inspect fence & gates',
    why: 'Tighten hinges and latches, replace loose pickets, and plan to stain or seal every few years.' },
  { id: 'pressure-wash', months: 12, room: 'Backyard', title: 'Pressure-wash driveway, walks & patio',
    why: 'Removes slick algae and keeps concrete from staining.' },
  { id: 'bath-fans', months: 12, title: 'Clean bathroom exhaust fans',
    why: 'Vacuum the dust off the cover and blades so the fan actually moves moisture out.' },
  { id: 'ceiling-fans', months: 6, title: 'Dust ceiling fans & switch direction',
    why: 'Counter-clockwise for summer, clockwise for winter.' },
  { id: 'grout', months: 24, title: 'Seal tile grout',
    why: 'Sealer keeps showers and kitchen floors from soaking up water and stains.' },
  { id: 'carpet', months: 12, title: 'Deep-clean carpets & rugs',
    why: 'A yearly deep clean pulls out the grit that wears carpet out.' },
  { id: 'windows-wash', months: 12, title: 'Wash windows & screens',
    why: 'A good time to spot cracked panes, torn screens and failed seals.' },
  { id: 'locks-hinges', months: 12, title: 'Lubricate door locks & hinges',
    why: 'A shot of dry lubricant keeps locks from sticking and doors from squeaking.' },
  { id: 'mower-service', months: 12, title: 'Service the lawn mower',
    why: 'Change the oil, air filter and spark plug, and sharpen the blade before spring.' },
  { id: 'emergency-kit', months: 12, title: 'Check the emergency kit & flashlights',
    why: 'Fresh batteries, water, first-aid supplies, and everyone knows where it is kept.' },

  // Conditional on the Home Profile / floor plan
  { id: 'pool-filter', months: 6, room: 'Swimming Pool', title: 'Clean pool filter',
    why: 'A dirty filter makes the pump fight for flow.',
    when: (p, s) => hasArea(s, 'swimming pool') },
  { id: 'pool-equipment', months: 12, room: 'Swimming Pool', title: 'Pool equipment check-up',
    why: 'Inspect the pump, seals and heater before swim season.',
    when: (p, s) => hasArea(s, 'swimming pool') },
  { id: 'septic', months: 36, title: 'Pump the septic tank',
    why: 'Every 3–5 years keeps the drain field alive — the repair you never want to buy.',
    when: (p) => contains(p, 'systems:1:6', 'septic') },
  { id: 'softener-salt', months: 3, room: '2-Car Garage', title: 'Top up water-softener salt',
    why: 'Keep the brine tank at least half full.',
    when: (p) => has(p, 'systems:1:5') },
  { id: 'well-test', months: 12, title: 'Test well water',
    why: 'An annual bacteria and nitrate test is cheap peace of mind for well households.',
    when: (p) => contains(p, 'systems:1:2', 'well') },
  { id: 'generator-run', months: 3, room: '2-Car Garage', title: 'Exercise the generator',
    why: 'Run it under load for 20 minutes so it starts when you actually need it.',
    when: (p) => has(p, 'systems:2:2') },
  { id: 'solar-check', months: 12, room: 'Backyard', title: 'Solar panel check & clean',
    why: 'Dust and leaves cost real output; check the inverter for error lights.',
    when: (p) => has(p, 'systems:2:3') },
  { id: 'irrigation', months: 6, room: 'Backyard', title: 'Walk the sprinkler zones',
    why: 'Run each zone and fix tilted or clogged heads before the summer bills arrive.',
    when: (p) => has(p, 'systems:3:5') },
  { id: 'chimney', months: 12, room: 'Great Room', title: 'Chimney sweep & inspection',
    why: 'Creosote buildup is a fire hazard; sweep before the first cold snap.',
    when: (p) => has(p, 'exterior:0:4') || has(p, 'interior:2:1') },
]

// Tasks that apply to this home, with status computed from the lastDone map.
// Status: 'due' (never done or past due), 'soon' (within 30 days), 'ok'.
export function careTasks(profile, state, lastDone, today) {
  return TASKS
    .filter((t) => !t.when || t.when(profile, state))
    .map((t) => {
      const doneISO = lastDone[t.id]
      let status = 'due', nextDue = null, days = null
      if (doneISO) {
        const d = new Date(doneISO + 'T00:00:00')
        nextDue = new Date(d)
        nextDue.setMonth(nextDue.getMonth() + t.months)
        days = Math.round((nextDue - today) / 86400000)
        status = days < 0 ? 'due' : days <= 30 ? 'soon' : 'ok'
      }
      return { ...t, lastDone: doneISO || null, nextDue, days, status, neverDone: !doneISO }
    })
    .sort((a, b) => (a.days ?? -9999) - (b.days ?? -9999))
}

export function careCounts(tasks) {
  let due = 0, soon = 0
  for (const t of tasks) {
    // A task with no date recorded yet is not "overdue": nobody has told us when it was last done.
    if (t.status === 'due' && !t.neverDone) due++
    else if (t.status === 'soon') soon++
  }
  return { due, soon, unrecorded: tasks.filter((t) => t.neverDone).length }
}

export function intervalLabel(months) {
  if (months < 12) return `every ${months} months`
  if (months === 12) return 'once a year'
  return `every ${Math.round(months / 12)} years`
}
