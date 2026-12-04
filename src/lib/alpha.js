// House rule for drop-downs: choices read A → Z. Two exceptions:
//   1. Lists whose order means something stay as written: yes / no, sizes,
//      years, amounts, distances, and quality or condition scales. The check
//      below catches most of them; pass keepOrder for any it cannot see.
//   2. Catch-all choices ("Other", "Not sure", "None", "Mixed"…) always sit
//      at the bottom, whatever letter they start with.
// New lists get this for free by going through alphabetize().

const text = (o) => String(o?.text ?? o?.value ?? o)
const CATCH_ALL = /^(other|none|n\/a|unknown|not sure|don'?t know|mixed|a mix|something else|somewhere else|someone else|no brand|not applicable)\b|\bnot sure$|\bother$/i
const SCALE = /^(excellent|very good|good|fair|poor|better|best|new|like new|low|medium|high|small|large|thriving|doing ok|struggling|daily|weekly|monthly|quarterly|yearly|annually|never|rarely|sometimes|often|always|spring|summer|fall|winter|january|february|monday|tuesday|open|closed|done|pending|flat|matte|eggshell|satin|semi-gloss|gloss|high-gloss|full sun|part sun|part shade|mostly shade)\b/i

export function isOrdered(options) {
  const t = options.map(text)
  if (t.length <= 2) return true
  if (t.some((x) => /^(yes|no)\b/i.test(x))) return true
  const startsWithNumber = t.filter((x) => /^[~$<>≈#]?\s*\d/.test(x) || /^(under|over|less than|more than|up to|one|two|three|four|five)\b/i.test(x)).length
  if (startsWithNumber >= t.length / 2) return true
  if (t.filter((x) => SCALE.test(x)).length >= Math.min(3, Math.ceil(t.length / 2))) return true
  if (t.filter((x) => /\b(good|better|best)\b/i.test(x)).length >= 2) return true   // quality tiers
  return false
}

// A drop-down that ends in its own "Other…" (which opens a type-it-in box) must
// not also list a plain "Other" above it.
export const withoutOther = (options) => options.filter((o) => !/^other\s*(…|\.\.\.)?$/i.test(text(o).trim()))

// Same rule for lists of objects: say which field holds the wording.
export function alphabetizeBy(list, pick, keepOrder = false) {
  const order = alphabetize(list.map(pick), keepOrder)
  if (order.every((v, i) => v === pick(list[i]))) return list
  const pool = [...list]
  return order.map((v) => pool.splice(pool.findIndex((x) => pick(x) === v), 1)[0])
}

export function alphabetize(options, keepOrder = false) {
  if (!Array.isArray(options) || keepOrder || isOrdered(options)) return options
  const main = [], last = []
  for (const o of options) (CATCH_ALL.test(text(o)) ? last : main).push(o)
  main.sort((a, b) => text(a).localeCompare(text(b), undefined, { sensitivity: 'base', numeric: true }))
  return [...main, ...last]
}
