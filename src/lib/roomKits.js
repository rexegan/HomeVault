// Special lists that live inside certain rooms: the medicine cabinet (Rx), the
// chemicals shelf, and the safe. Each one is a "kit": which rooms show it, what
// is recorded for each thing in it, and a quick-pick list that fills in the
// obvious details. Everything stays on this device like the rest of the vault.

const az = (list) => [...list].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true }))
const YESNO = ['Yes', 'No']
const iso = (s) => { const m = String(s || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return m ? new Date(+m[3], +m[1] - 1, +m[2]) : null }
const daysTo = (s, today) => { const d = iso(s); return d ? Math.round((d - today) / 86400000) : null }
const money = (v) => { const n = parseFloat(String(v || '').replace(/[^0-9.]/g, '')); return isNaN(n) ? 0 : n }

// ---------- Medicines: generic name, a common brand, what it is commonly for ----------
const MEDS = [
  ['Acetaminophen', 'Tylenol', 'Pain, fever', 'otc'], ['Albuterol inhaler', 'ProAir / Ventolin', 'Asthma (rescue inhaler)'], ['Alendronate', 'Fosamax', 'Bone density'],
  ['Allopurinol', 'Zyloprim', 'Gout'], ['Alprazolam', 'Xanax', 'Anxiety'], ['Amlodipine', 'Norvasc', 'Blood pressure'], ['Amoxicillin', 'Amoxil', 'Infection (antibiotic)'],
  ['Amoxicillin-clavulanate', 'Augmentin', 'Infection (antibiotic)'], ['Amphetamine-dextroamphetamine', 'Adderall', 'ADHD'], ['Apixaban', 'Eliquis', 'Blood thinner'],
  ['Aripiprazole', 'Abilify', 'Mood'], ['Aspirin (low dose)', 'Bayer', 'Heart', 'otc'], ['Atenolol', 'Tenormin', 'Blood pressure'], ['Atorvastatin', 'Lipitor', 'Cholesterol'],
  ['Azithromycin', 'Zithromax (Z-Pak)', 'Infection (antibiotic)'], ['Benzonatate', 'Tessalon', 'Cough'], ['Bupropion', 'Wellbutrin', 'Depression'], ['Buspirone', 'Buspar', 'Anxiety'],
  ['Carvedilol', 'Coreg', 'Blood pressure, heart'], ['Celecoxib', 'Celebrex', 'Arthritis, pain'], ['Cephalexin', 'Keflex', 'Infection (antibiotic)'], ['Cetirizine', 'Zyrtec', 'Allergies', 'otc'],
  ['Ciprofloxacin', 'Cipro', 'Infection (antibiotic)'], ['Citalopram', 'Celexa', 'Depression'], ['Clindamycin', 'Cleocin', 'Infection (antibiotic)'], ['Clonazepam', 'Klonopin', 'Anxiety, seizures'],
  ['Clopidogrel', 'Plavix', 'Blood thinner'], ['Cyclobenzaprine', 'Flexeril', 'Muscle spasm'], ['Diphenhydramine', 'Benadryl', 'Allergies, sleep', 'otc'], ['Doxycycline', 'Vibramycin', 'Infection (antibiotic)'],
  ['Dulaglutide', 'Trulicity', 'Diabetes'], ['Duloxetine', 'Cymbalta', 'Depression, nerve pain'], ['Empagliflozin', 'Jardiance', 'Diabetes'], ['Epinephrine auto-injector', 'EpiPen', 'Severe allergic reaction'],
  ['Escitalopram', 'Lexapro', 'Depression, anxiety'], ['Esomeprazole', 'Nexium', 'Acid reflux'], ['Estradiol', 'Estrace', 'Hormone therapy'], ['Ezetimibe', 'Zetia', 'Cholesterol'],
  ['Famotidine', 'Pepcid', 'Heartburn, acid reflux', 'otc'], ['Fexofenadine', 'Allegra', 'Allergies', 'otc'], ['Finasteride', 'Proscar', 'Prostate'], ['Fluconazole', 'Diflucan', 'Yeast infection'],
  ['Fluoxetine', 'Prozac', 'Depression, anxiety'], ['Fluticasone nasal spray', 'Flonase', 'Allergies', 'otc'], ['Fluticasone-salmeterol', 'Advair', 'Asthma, COPD'], ['Furosemide', 'Lasix', 'Fluid (water pill)'],
  ['Gabapentin', 'Neurontin', 'Nerve pain'], ['Glipizide', 'Glucotrol', 'Diabetes'], ['Guaifenesin', 'Mucinex', 'Chest congestion', 'otc'], ['Hydrochlorothiazide', 'Microzide', 'Blood pressure (water pill)'],
  ['Hydrocodone-acetaminophen', 'Norco', 'Pain'], ['Hydrocortisone cream', 'Cortizone-10', 'Itching, rash', 'otc'], ['Hydroxyzine', 'Vistaril', 'Anxiety, itching'], ['Ibuprofen', 'Advil / Motrin', 'Pain, fever', 'otc'],
  ['Insulin glargine', 'Lantus', 'Diabetes'], ['Lamotrigine', 'Lamictal', 'Seizures, mood'], ['Latanoprost eye drops', 'Xalatan', 'Glaucoma'], ['Levothyroxine', 'Synthroid', 'Thyroid'],
  ['Lisdexamfetamine', 'Vyvanse', 'ADHD'], ['Lisinopril', 'Zestril', 'Blood pressure'], ['Loperamide', 'Imodium', 'Diarrhea', 'otc'], ['Loratadine', 'Claritin', 'Allergies', 'otc'],
  ['Lorazepam', 'Ativan', 'Anxiety'], ['Losartan', 'Cozaar', 'Blood pressure'], ['Meclizine', 'Antivert', 'Dizziness'], ['Melatonin', '', 'Sleep', 'sup'], ['Meloxicam', 'Mobic', 'Arthritis, pain'],
  ['Metformin', 'Glucophage', 'Diabetes'], ['Methocarbamol', 'Robaxin', 'Muscle spasm'], ['Methylphenidate', 'Ritalin / Concerta', 'ADHD'], ['Methylprednisolone', 'Medrol', 'Inflammation'],
  ['Metoprolol', 'Lopressor / Toprol XL', 'Blood pressure, heart'], ['Montelukast', 'Singulair', 'Asthma, allergies'], ['Mupirocin ointment', 'Bactroban', 'Skin infection'],
  ['Naproxen', 'Aleve', 'Pain', 'otc'], ['Nitrofurantoin', 'Macrobid', 'Urinary infection'], ['Nitroglycerin', 'Nitrostat', 'Chest pain'], ['Omeprazole', 'Prilosec', 'Acid reflux'],
  ['Ondansetron', 'Zofran', 'Nausea'], ['Oxybutynin', 'Ditropan', 'Bladder'], ['Oxycodone-acetaminophen', 'Percocet', 'Pain'], ['Pantoprazole', 'Protonix', 'Acid reflux'],
  ['Polyethylene glycol', 'MiraLAX', 'Constipation', 'otc'], ['Potassium chloride', 'Klor-Con', 'Low potassium'], ['Pravastatin', 'Pravachol', 'Cholesterol'], ['Prednisone', 'Deltasone', 'Inflammation'],
  ['Pregabalin', 'Lyrica', 'Nerve pain'], ['Pseudoephedrine', 'Sudafed', 'Congestion', 'otc'], ['Quetiapine', 'Seroquel', 'Mood'], ['Rivaroxaban', 'Xarelto', 'Blood thinner'],
  ['Rosuvastatin', 'Crestor', 'Cholesterol'], ['Semaglutide', 'Ozempic', 'Diabetes'], ['Sertraline', 'Zoloft', 'Depression, anxiety'], ['Sildenafil', 'Viagra', 'Erectile dysfunction'],
  ['Simvastatin', 'Zocor', 'Cholesterol'], ['Sitagliptin', 'Januvia', 'Diabetes'], ['Spironolactone', 'Aldactone', 'Blood pressure, fluid'], ['Sulfamethoxazole-trimethoprim', 'Bactrim', 'Infection (antibiotic)'],
  ['Sumatriptan', 'Imitrex', 'Migraine'], ['Tadalafil', 'Cialis', 'Erectile dysfunction'], ['Tamsulosin', 'Flomax', 'Prostate'], ['Tiotropium', 'Spiriva', 'COPD'], ['Tirzepatide', 'Mounjaro', 'Diabetes'],
  ['Topiramate', 'Topamax', 'Migraine, seizures'], ['Tramadol', 'Ultram', 'Pain'], ['Trazodone', 'Desyrel', 'Sleep, depression'], ['Triamcinolone cream', 'Kenalog', 'Skin rash'],
  ['Valacyclovir', 'Valtrex', 'Antiviral'], ['Valsartan', 'Diovan', 'Blood pressure'], ['Venlafaxine', 'Effexor XR', 'Depression, anxiety'], ['Warfarin', 'Coumadin', 'Blood thinner'],
  ['Zolpidem', 'Ambien', 'Sleep'], ['Antibiotic ointment', 'Neosporin', 'Cuts and scrapes', 'otc'], ['Bismuth subsalicylate', 'Pepto-Bismol', 'Upset stomach', 'otc'],
  ['Calcium carbonate', 'Tums', 'Heartburn', 'otc'], ['Docusate', 'Colace', 'Constipation', 'otc'], ['Dextromethorphan', 'Delsym', 'Cough', 'otc'],
  ['Multivitamin', '', 'Daily vitamin', 'sup'], ['Vitamin D', '', 'Supplement', 'sup'], ['Fish oil (omega-3)', '', 'Supplement', 'sup'], ['Calcium', '', 'Supplement', 'sup'],
  ['Magnesium', '', 'Supplement', 'sup'], ['Vitamin B12', '', 'Supplement', 'sup'],
]
const TYPE = { otc: 'Over-the-counter', sup: 'Vitamin / supplement' }
// Each medicine is listed twice, once under its generic name and once under its brand, so either can be found.
const medPicks = (() => {
  const out = []
  for (const [generic, brand, use, t] of MEDS) {
    const type = TYPE[t] || 'Prescription'
    out.push({ label: brand ? `${generic} (${brand})` : generic, fill: { name: generic, generic, use, type } })
    for (const b of brand.split(' / ').filter(Boolean)) out.push({ label: `${b} (${generic.toLowerCase()})`, fill: { name: b, generic, use, type } })
  }
  return out.sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }))
})()

// ---------- Chemicals: product, kind, hazards ----------
const CHEMS = [
  ['Acetone', 'Solvent / thinner', 'Flammable'], ['Ammonia', 'Cleaner / degreaser', 'Corrosive; Irritant'], ['Ant bait / ant killer', 'Pesticide / insecticide', 'Poison / toxic'],
  ['Antifreeze / coolant', 'Automotive fluid', 'Poison / toxic'], ['Bleach', 'Bleach / disinfectant', 'Corrosive; Irritant'], ['Brake fluid', 'Automotive fluid', 'Poison / toxic; Irritant'],
  ['Car battery', 'Battery', 'Corrosive'], ['Charcoal lighter fluid', 'Fuel', 'Flammable'], ['Contact cement', 'Adhesive / sealant', 'Flammable'], ['Denatured alcohol', 'Solvent / thinner', 'Flammable; Poison / toxic'],
  ['Diesel fuel', 'Fuel', 'Flammable'], ['Drain cleaner', 'Drain cleaner', 'Corrosive'], ['Epoxy', 'Adhesive / sealant', 'Irritant'], ['Fertilizer', 'Fertilizer', 'Irritant'],
  ['Fire ant bait', 'Pesticide / insecticide', 'Poison / toxic'], ['Fungicide', 'Fungicide', 'Poison / toxic'], ['Gasoline', 'Fuel', 'Flammable'], ['Insecticide concentrate', 'Pesticide / insecticide', 'Poison / toxic'],
  ['Kerosene', 'Fuel', 'Flammable'], ['Lacquer thinner', 'Solvent / thinner', 'Flammable'], ['Mineral spirits / paint thinner', 'Solvent / thinner', 'Flammable'], ['Mothballs', 'Pesticide / insecticide', 'Poison / toxic'],
  ['Motor oil', 'Automotive fluid', 'Environmental hazard'], ['Muriatic acid', 'Acid', 'Corrosive'], ['Oven cleaner', 'Cleaner / degreaser', 'Corrosive'], ['Paint (oil-based)', 'Paint / stain', 'Flammable'],
  ['Paint (latex)', 'Paint / stain', 'Low hazard'], ['Polyurethane', 'Paint / stain', 'Flammable'], ['Pool chlorine tablets', 'Pool chemical', 'Oxidizer; Corrosive'], ['Pool shock', 'Pool chemical', 'Oxidizer; Corrosive'],
  ['Pool pH increaser / decreaser', 'Pool chemical', 'Corrosive; Irritant'], ['Pool algaecide', 'Pool chemical', 'Poison / toxic; Irritant'], ['Propane cylinder', 'Compressed gas', 'Flammable; Pressurized'],
  ['Rat / mouse bait', 'Rodent bait', 'Poison / toxic'], ['Spray paint', 'Paint / stain', 'Flammable; Pressurized'], ['Turpentine', 'Solvent / thinner', 'Flammable; Poison / toxic'],
  ['Used motor oil', 'Automotive fluid', 'Environmental hazard'], ['Wasp & hornet spray', 'Pesticide / insecticide', 'Poison / toxic; Pressurized'], ['WD-40 / spray lubricant', 'Cleaner / degreaser', 'Flammable; Pressurized'],
  ['Weed killer', 'Herbicide / weed killer', 'Poison / toxic'], ['Weed killer concentrate', 'Herbicide / weed killer', 'Poison / toxic'], ['Windshield washer fluid', 'Automotive fluid', 'Poison / toxic; Flammable'],
  ['Wood stain', 'Paint / stain', 'Flammable'], ['Two-cycle oil', 'Automotive fluid', 'Flammable'], ['Transmission fluid', 'Automotive fluid', 'Environmental hazard'], ['Deck cleaner', 'Cleaner / degreaser', 'Corrosive; Irritant'],
  ['Concrete / masonry sealer', 'Paint / stain', 'Flammable; Irritant'], ['Glass cleaner', 'Cleaner / degreaser', 'Low hazard'], ['Carburetor / brake cleaner', 'Cleaner / degreaser', 'Flammable; Poison / toxic'],
]
const chemPicks = CHEMS.map(([name, kind, hazards]) => ({ label: name, fill: { name, kind, hazards } })).sort((a, b) => a.label.localeCompare(b.label))

export const POISON_CONTROL = '1-800-222-1222'

export const KITS = {
  rx: {
    key: 'rx', badge: 'Rx', icon: '💊', name: 'Medicine cabinet', add: 'Add a medicine', one: 'medicine',
    intro: 'Every prescription and over-the-counter medicine kept in this room, with the details you need at the pharmacy or the doctor.',
    foot: 'HomeVault keeps the record. It does not give medical advice: follow your doctor and pharmacist. This list stays on this device.',
    always: (a) => /master bath|primary bath/i.test(a.name) || /^kitchen/i.test(a.name.trim()),
    maybe: (a) => /bath|kitchen|pantry|closet|bedroom/i.test(a.name),
    pick: { label: 'Find it in the list', hint: 'Picking one fills in the name, the generic name and what it is commonly for.', options: medPicks },
    fields: [
      ['type', 'What kind is it?', { options: ['Prescription', 'Over-the-counter', 'Vitamin / supplement'], keepOrder: true }],
      ['name', 'Name on the bottle', { hint: 'e.g. Lipitor' }],
      ['generic', 'Generic name', { hint: 'e.g. atorvastatin' }],
      ['strength', 'Strength (milligrams)', { hint: 'e.g. 20 mg' }],
      ['form', 'Form', { options: ['Tablet', 'Capsule', 'Liquid', 'Chewable', 'Inhaler', 'Nasal spray', 'Eye drops', 'Ear drops', 'Cream / ointment', 'Patch', 'Injection / pen', 'Powder', 'Lozenge', 'Suppository'] }],
      ['use', 'What it is for', { hint: 'Change this to what yours is for' }],
      ['who', 'Who takes it', { hint: 'Name' }],
      ['dose', 'How much each time', { hint: 'e.g. 1 tablet' }],
      ['freq', 'How often', { options: ['Once a day', 'Twice a day', 'Three times a day', 'Four times a day', 'Every 4 hours', 'Every 6 hours', 'Every 8 hours', 'Every 12 hours', 'In the morning', 'At bedtime', 'With meals', 'Once a week', 'As needed'], keepOrder: true }],
      ['pharmacy', 'Pharmacy', { options: ['Albertsons / Tom Thumb Pharmacy', 'Amazon Pharmacy', "Brookshire's Pharmacy", 'Costco Pharmacy', 'CVS Pharmacy', 'CVS Caremark (mail order)', 'Express Scripts (mail order)', 'H-E-B Pharmacy', 'Kroger Pharmacy', 'Local / independent pharmacy', 'Optum Rx (mail order)', "Sam's Club Pharmacy", 'VA pharmacy', 'Walgreens', 'Walmart Pharmacy'] }],
      ['pharmacyPhone', 'Pharmacy phone', { hint: 'For refills' }],
      ['doctor', 'Prescribed by', { hint: 'Doctor and phone' }],
      ['rxNumber', 'Rx number', { hint: 'On the label' }],
      ['qty', 'Quantity in the bottle', { hint: 'e.g. 90' }],
      ['refills', 'Refills left', { options: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'], keepOrder: true }],
      ['filled', 'Date filled', { date: true }],
      ['refillDue', 'Next refill due', { date: true }],
      ['expires', 'Expires / discard after', { date: true }],
      ['notes', 'Notes', { hint: 'Side effects to watch, take with food…' }],
    ],
    title: (e) => [e.name, e.strength].filter(Boolean).join(' ') || 'Medicine',
    sub: (e) => [e.generic && e.generic.toLowerCase() !== (e.name || '').toLowerCase() && e.generic, e.use, e.who && 'for ' + e.who, [e.dose, e.freq].filter(Boolean).join(', '), e.pharmacy].filter(Boolean).join(' · '),
    tags: (e, today) => {
      const out = []; const x = daysTo(e.expires, today), r = daysTo(e.refillDue, today)
      if (x !== null && x < 0) out.push(['danger', 'Expired'])
      else if (x !== null && x <= 45) out.push(['warn', 'Expires in ' + x + 'd'])
      if (r !== null && r <= 7) out.push(['warn', r < 0 ? 'Refill overdue' : 'Refill in ' + r + 'd'])
      if (e.refills === '0') out.push(['muted', 'No refills left'])
      return out
    },
  },
  chem: {
    key: 'chem', badge: '☠', icon: '☠️', name: 'Chemicals', add: 'Add a chemical', one: 'chemical',
    intro: 'Every chemical kept here: fuel, pesticides, pool chemicals, paint, cleaners. Record what it is, the hazard and where it sits.',
    foot: 'In an emergency call 911. For a swallowed, splashed or breathed-in chemical, call Poison Control at ' + POISON_CONTROL + ' (free, 24 hours, anywhere in the U.S.).',
    poison: true,
    always: (a) => /garage|shed|barn|storage|workshop/i.test(a.name) || a.variant === 'shed' || a.variant === 'garage',
    maybe: (a) => /pool|laundry|backyard|utility|mud/i.test(a.name),
    pick: { label: 'Find it in the list', hint: 'Picking one fills in the name, the kind and the usual hazards. Check them against the label.', options: chemPicks },
    fields: [
      ['name', 'Product name', { hint: 'As printed on the container' }],
      ['kind', 'What kind of chemical?', { options: ['Acid', 'Adhesive / sealant', 'Automotive fluid', 'Battery', 'Bleach / disinfectant', 'Cleaner / degreaser', 'Compressed gas', 'Drain cleaner', 'Fertilizer', 'Fuel', 'Fungicide', 'Herbicide / weed killer', 'Paint / stain', 'Pesticide / insecticide', 'Pool chemical', 'Rodent bait', 'Solvent / thinner'] }],
      ['hazards', 'Hazards', { multi: ['Corrosive', 'Environmental hazard', 'Flammable', 'Irritant', 'Low hazard', 'Oxidizer', 'Poison / toxic', 'Pressurized'] }],
      ['signal', 'Signal word on the label', { options: ['Caution', 'Warning', 'Danger', 'Danger — Poison'], keepOrder: true }],
      ['active', 'Active ingredient', { hint: 'e.g. glyphosate 41%' }],
      ['epa', 'EPA registration number', { hint: 'On pesticide labels' }],
      ['size', 'Container size', { hint: 'e.g. 1 gallon, 40 lb bag' }],
      ['left', 'How much is left', { options: ['Unopened', 'Full', 'About three quarters', 'About half', 'About a quarter', 'Nearly empty', 'Empty — needs disposal'], keepOrder: true }],
      ['spot', 'Exactly where it is kept', { hint: 'e.g. Locked cabinet, top shelf' }],
      ['locked', 'Locked up, out of reach of children?', { options: YESNO, keepOrder: true }],
      ['store', 'Bought at', { options: ['Ace Hardware', 'Atwoods', 'AutoZone', 'Home Depot', "Leslie's Pool Supplies", "Lowe's", "O'Reilly Auto Parts", 'Tractor Supply', 'Walmart', 'Feed store / co-op'] }],
      ['bought', 'Date bought', { date: true }],
      ['expires', 'Expires / use by', { date: true }],
      ['firstAid', 'First aid from the label', { hint: 'What the label says to do' }],
      ['notes', 'Disposal and notes', { hint: 'Mix ratio, where to take it, do not store near…' }],
    ],
    title: (e) => e.name || 'Chemical',
    sub: (e) => [e.kind, e.hazards, e.left, e.spot].filter(Boolean).join(' · '),
    tags: (e, today) => {
      const out = []; const x = daysTo(e.expires, today)
      if (/Danger/.test(e.signal || '')) out.push(['danger', e.signal])
      if (x !== null && x < 0) out.push(['warn', 'Past its date'])
      if (/Empty/.test(e.left || '')) out.push(['muted', 'Dispose'])
      if (e.locked === 'No') out.push(['warn', 'Not locked up'])
      return out
    },
  },
  safe: {
    key: 'safe', badge: 'safe', icon: '🔐', name: 'Safe', add: 'Add something in the safe', one: 'item',
    intro: 'What is in the safe: jewelry, watches and other valuables, with the details an appraiser or an insurance adjuster asks for.',
    foot: 'Never write the combination here. This list stays on this device and is included in your backup file.',
    always: (a) => /master bedroom|primary bedroom/i.test(a.name),
    maybe: (a) => /living|great room|garage|office|study|closet|den/i.test(a.name),
    total: (list) => list.reduce((t, e) => t + money(e.appraised || e.paid), 0),
    fields: [
      ['kind', 'What is it?', { options: ['Bracelet', 'Brooch / pin', 'Cash', 'Chain', 'Coins / bullion', 'Cufflinks', 'Documents', 'Earrings', 'Engagement ring', 'Firearm', 'Heirloom', 'Loose stone', 'Necklace', 'Pendant', 'Ring', 'Watch', 'Wedding band'] }],
      ['name', 'Describe it', { hint: 'e.g. Round solitaire engagement ring' }],
      ['brand', 'Maker / brand', { options: ['Apple', 'Breitling', 'Bulova', 'Cartier', 'Citizen', 'David Yurman', 'Garmin', 'James Avery', 'Jared', 'Kay Jewelers', 'Movado', 'Omega', 'Pandora', 'Rolex', 'Seiko', 'TAG Heuer', 'Tiffany & Co.', 'Tissot', 'Zales', 'Family piece / unknown'] }],
      ['model', 'Model / collection', { hint: 'e.g. Submariner, Speedmaster' }],
      ['serial', 'Serial or reference number', { hint: 'Watches and certified stones' }],
      ['metal', 'Metal', { options: ['Yellow gold', 'White gold', 'Rose gold', 'Platinum', 'Sterling silver', 'Stainless steel', 'Titanium', 'Tungsten', 'Two-tone', 'Gold-plated / gold-filled'] }],
      ['purity', 'Purity', { options: ['10K', '14K', '18K', '22K', '24K', '925 sterling', '950 platinum'], keepOrder: true }],
      ['stone', 'Main stone', { options: ['Amethyst', 'Aquamarine', 'Cubic zirconia', 'Diamond', 'Emerald', 'Garnet', 'Lab-grown diamond', 'Moissanite', 'Opal', 'Pearl', 'Ruby', 'Sapphire', 'Tanzanite', 'Topaz', 'Turquoise', 'No stone'] }],
      ['carat', 'Carat weight', { hint: 'e.g. 1.25 ct' }],
      ['cut', 'Stone shape', { options: ['Asscher', 'Cushion', 'Emerald', 'Heart', 'Marquise', 'Oval', 'Pear', 'Princess', 'Radiant', 'Round'] }],
      ['grade', 'Color and clarity', { hint: 'e.g. G color, VS1' }],
      ['cert', 'Certificate number', { hint: 'e.g. GIA 2141234567' }],
      ['size', 'Size or length', { hint: 'Ring size, chain length, case size' }],
      ['owner', 'Whose is it?', { hint: 'Name' }],
      ['from', 'Bought at / who it came from', { hint: 'Store, or the family member' }],
      ['bought', 'Date bought or received', { date: true }],
      ['paid', 'What was paid', { money: true }],
      ['appraised', 'Appraised value', { money: true }],
      ['appraisedOn', 'Date of the appraisal', { date: true }],
      ['appraiser', 'Appraised by', { hint: 'Jeweler or appraiser' }],
      ['insured', 'Listed on your insurance policy?', { options: YESNO, keepOrder: true }],
      ['notes', 'Notes', { hint: 'Engraving, box and papers, who it goes to…' }],
    ],
    title: (e) => e.name || e.kind || 'Item',
    sub: (e) => [e.name ? e.kind : '', e.brand, e.model, [e.purity, e.metal].filter(Boolean).join(' '), [e.carat, e.stone].filter(Boolean).join(' '), e.owner && e.owner + "'s"].filter(Boolean).join(' · '),
    meta: (e) => e.appraised || e.paid || '',
    tags: (e) => (e.insured === 'No' ? [['warn', 'Not on the policy']] : []),
  },
}

export const KIT_ORDER = ['rx', 'chem', 'safe']
// Which kits a room shows: the ones it always has, plus any that already hold something.
export const kitsForArea = (area, kits) => KIT_ORDER.filter((k) => KITS[k].always(area) || (kits?.[k]?.[area.id] || []).length > 0)
// Kits a room could have but does not show yet (offered as a quiet "add" link).
export const kitsOffered = (area, kits) => KIT_ORDER.filter((k) => !kitsForArea(area, kits).includes(k) && KITS[k].maybe(area))
