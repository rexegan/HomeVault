import { Icon } from '../lib/icons.jsx'
import { useState } from 'react'
import { INTAKE, INTAKE_TOTAL, KEY_FIELDS } from '../lib/intake.js'
import { formatPrice } from '../lib/storage.js'
import { alphabetize, alphabetizeBy, withoutOther } from '../lib/alpha.js'
import { listOf, editable, k } from '../lib/lists.js'

// The Home Profile: the full intake questionnaire, inside the app — but now every
// question is an input you fill in. Questions with a defined set of choices show a
// dropdown you can pick from OR type your own (a <datalist>); the rest are free text.
// Answers are held by App and persisted. Section 07 is a reference spec.
export default function HomeProfile({ values, onChange, onReset, filed = {}, onFile, onAddPro }) {
  const done = countFilled(values)
  const pct = INTAKE_TOTAL ? Math.round((done / INTAKE_TOTAL) * 100) : 0

  return (
    <div className="intake">
      <div className="intake-lede">
        <h2>Everything about your home</h2>
        <p>One pass through the whole property — front to back, roof to foundation, every room
          and system. Fill in what you know; pick from the dropdown or type your own. It saves as
          you go, and feeds your floor plan and vault.</p>
      </div>

      <div className="intake-progress">
        <div className="count"><b>{done}</b> / {INTAKE_TOTAL} filled in</div>
        <div className="bar"><div className="fill" style={{ width: pct + '%' }} /></div>
        <button className="reset" onClick={onReset} disabled={done === 0}>Reset</button>
      </div>

      <div className="intake-legend">
        <span><i className="dot ink" /> Structure &amp; spaces</span>
        <span><i className="dot record" /> Records &amp; fields</span>
        <span><i className="dot wood" /> People &amp; paperwork</span>
      </div>

      {INTAKE.map((sec) => (
        <section className="intake-sec" data-accent={sec.accent} key={sec.id}>
          <div className="intake-sec-head">
            <div className="intake-num">{sec.num}</div>
            <div>
              <h3>{sec.title}</h3>
              <p>{sec.intent}</p>
            </div>
          </div>

          {sec.type === 'spec' ? (
            <div className="intake-spec">
              {sec.fields.map(([name, hint], i) => (
                <div className="spec-cell" key={i}>
                  <div className="n">{String(i + 1).padStart(2, '0')}</div>
                  <div className="t">{name}</div>
                  <div className="h">{hint}</div>
                </div>
              ))}
            </div>
          ) : (
            sec.groups.map((g, gi) => (
              <div className="intake-group" key={gi}>
                {g.label && <div className="intake-grp-label">{g.label}</div>}
                <div className="intake-qs">
                  {g.items.map((item) => (
                    <Field key={item.id} item={item}
                      value={values[item.id] || ''} onChange={(v) => onChange(item.id, v)}
                      isFiled={!!filed[item.id]} onFile={onFile} onAddPro={onAddPro} />
                  ))}
                </div>
              </div>
            ))
          )}
        </section>
      ))}

      <div className="intake-foot">
        <Icon.shield size={18} />
        <span>Your answers stay on this device. Sections 01–06 describe your home; 07–09 become
          the fields, contacts and documents in your vault.</span>
      </div>
    </div>
  )
}

// Date questions get an input mask: typing "05202000" becomes "05/20/2000" as
// you go. Typed text (like "May 20, 2016") passes through untouched.
function maskDate(v) {
  if (!/^[\d/]*$/.test(v)) return v
  const digits = v.replace(/\D/g, '').slice(0, 8)
  if (digits.length > 4) return digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' + digits.slice(4)
  if (digits.length > 2) return digits.slice(0, 2) + '/' + digits.slice(2)
  return digits
}

// HOA: a Yes/No dropdown, and — only when Yes — a Monthly dues box on the same
// line. Saved as one answer: "No", "Yes", or "Yes · $250/mo".
function HoaField({ item, value, onChange }) {
  const trimmed = value.trim()
  const yes = /^yes/i.test(trimmed) || (trimmed !== '' && !/^no/i.test(trimmed))
  const no = /^no/i.test(trimmed)
  const legacy = trimmed !== '' && !/^(yes|no)\b/i.test(trimmed) ? trimmed : ''
  const savedDues = (trimmed.match(/\$[\d,]+(\.\d+)?/) || [''])[0]
  const [dues, setDues] = useState(savedDues)
  const compose = (isYes, d) => (isYes ? 'Yes' + (d.trim() ? ' · ' + d.trim() + '/mo' : '') : 'No')
  const filled = trimmed !== ''
  return (
    <div className={'intake-field' + (filled ? ' filled' : '')}>
      <label htmlFor={item.id}>
        <span className="chk" aria-hidden="true">{filled ? '✓' : ''}</span>
        <span className="q">{item.q}</span>
      </label>
      <div className="hoa-row">
        <select id={item.id} value={yes ? 'Yes' : (no ? 'No' : '')}
          onChange={(e) => {
            const v = e.target.value
            onChange(v === '' ? '' : compose(v === 'Yes', dues))
          }}>
          <option value="">Pick one…</option>
          <option value="Yes">Yes</option>
          <option value="No">No</option>
        </select>
        {yes && (
          <div className="hoa-dues">
            <span className="hoa-dues-label">Monthly dues</span>
            <input type="text" inputMode="decimal" value={dues} placeholder="$ per month"
              aria-label="HOA monthly dues"
              onChange={(e) => { setDues(e.target.value); onChange(compose(true, e.target.value)) }}
              onBlur={() => { const f = formatPrice(dues); setDues(f); onChange(compose(true, f)) }} />
          </div>
        )}
      </div>
      {legacy && <div className="hint" style={{ marginTop: 6 }}>Earlier note: {legacy}</div>}
    </div>
  )
}

function Field({ item, value, onChange, isFiled, onFile, onAddPro }) {
  if (item.id === KEY_FIELDS.hoa) return <HoaField item={item} value={value} onChange={onChange} />
  if (editable(item.options)) item = { ...item, options: withoutOther(listOf(k('intake', item.id), item.options)) }
  const filled = value.trim() !== ''
  const isDate = /\bdate\b/i.test(item.q)
  const handleChange = (v) => onChange(isDate ? maskDate(v) : v)
  const isBuilder = item.id === KEY_FIELDS.builder
  const custom = item.options ? (filled && !item.options.includes(value)) : false
  return (
    <div className={'intake-field' + (filled ? ' filled' : '')}>
      <label htmlFor={item.id}>
        <span className="chk" aria-hidden="true">{filled ? '✓' : ''}</span>
        <span className="q">{item.q}</span>
      </label>
      {item.options ? (
        <>
          <select id={item.id} value={custom ? '__other' : value}
            onChange={(e) => {
              const v = e.target.value
              onChange(v === '__other' ? (custom ? value : ' ') : v)
            }}>
            <option value="">Pick one…</option>
            {alphabetize(item.options).map((o) => <option key={o} value={o}>{o}</option>)}
            <option value="__other">Other…</option>
          </select>
          {custom && (
            <input type="text" value={value === ' ' ? '' : value.replace(/^ /, '')} style={{ marginTop: 8 }}
              placeholder="Type it in" onChange={(e) => onChange(e.target.value || ' ')} />
          )}
        </>
      ) : (
        <input
          id={item.id}
          type="text"
          value={value}
          placeholder={isDate ? 'MM/DD/YYYY — just type the numbers' : (item.hint || 'Add detail…')}
          onChange={(e) => handleChange(e.target.value)}
          inputMode={isDate ? 'numeric' : undefined}
        />
      )}
      {isBuilder && filled && (
        <div className="builder-card">
          <div className="bc-name">{value.trim()}</div>
          <div className="bc-line">🌐 <a href={'https://duckduckgo.com/?q=' + encodeURIComponent('\\' + value.trim() + ' home builder')}
            target="_blank" rel="noopener noreferrer">Their website</a></div>
          {onAddPro && (
            <button className="file-btn" onClick={() => onAddPro({
              trade: 'General contractor', name: value.trim(), owner: '', officePhone: '', cellPhone: '',
              email: '', website: '', street: '', city: '', state: '', zip: '', license: '',
              referredBy: 'Built the house', notes: 'Home builder', jobs: [],
            })}>+ Save to My Pros</button>
          )}
        </div>
      )}
      {item.file && filled && (
        isFiled ? (
          <span className="file-done"><Icon.shield size={13} /> Filed in {item.file.room}</span>
        ) : (
          <button className="file-btn" onClick={() => onFile(item.id, item.file, value)}>
            <Icon.plus size={13} /> File “{item.file.item}” in {item.file.room}
          </button>
        )
      )}
    </div>
  )
}

function countFilled(values) {
  let n = 0
  for (const k in values) {
    // spec-section ids never appear here; only real question ids get stored
    if (String(values[k]).trim() !== '') n++
  }
  return n
}
