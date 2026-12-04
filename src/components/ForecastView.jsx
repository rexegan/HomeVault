import { useMemo, useState } from 'react'
import Sheet from './Sheet.jsx'
import { Icon } from '../lib/icons.jsx'
import { buildForecast, bucketForecast, INFLATION } from '../lib/forecast.js'

// Replacement forecast: what will need replacing, when, and about what it costs.
const money = (n) => '$' + Math.round(n).toLocaleString()
const monthYear = (d) => d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })

// One forecast line. Tapping an item opens it; tapping a paint or flooring job
// opens everything that has been done in that room.
function FcRow({ r, onPick }) {
  return (
    <button type="button" className={'fin-entry fc-row' + (r.past ? ' past' : '')} onClick={() => onPick(r)}>
      <span className="fe-kind fc-kind">{r.source === 'finish' ? 'Finish' : 'Item'}</span>
      <span className="fe-body">
        <span className="fe-title">{r.name}</span>
        <span className="fe-sub">
          {[r.room, 'bought ' + monthYear(r.bought),
            Math.max(r.yearsAge, 0).toFixed(1) + ' of ~' + r.life + ' yrs'].filter(Boolean).join(' · ')}
        </span>
      </span>
      <span className="fe-meta">
        <span className="fe-date">{r.past ? 'due now' : '≈ ' + monthYear(r.replaceOn)}</span>
        {r.estCost > 0 && <span className="fe-cost">{money(r.estCost)}</span>}
      </span>
    </button>
  )
}

const mdyDate = (s) => { const m = String(s || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return m ? new Date(+m[3], +m[1] - 1, +m[2]) : null }

export default function ForecastView({ state, finishes, today, onOpenItem }) {
  const [list, setList] = useState(null)       // { title, note, rows } shown in a sheet
  const [history, setHistory] = useState(null) // a finish row whose room history is open
  const pick = (r) => {
    if (r.source === 'item') { setList(null); onOpenItem?.(r.itemId) }
    else { setList(null); setHistory(r) }
  }

  const { rows, skipped } = useMemo(() => buildForecast({ state, finishes, today }), [state, finishes, today])
  const buckets = useMemo(() => bucketForecast(rows), [rows])

  const y0 = today.getFullYear()
  const fiveYears = rows.filter((r) => r.past || r.yearsLeft <= 5)
  const fiveTotal = fiveYears.reduce((t, r) => t + r.estCost, 0)
  const perMonth = fiveTotal / 60
  const pastCount = rows.filter((r) => r.past).length

  // Year-by-year budget: past-due things land in the current year.
  const years = useMemo(() => {
    const m = new Map()
    for (let y = y0; y < y0 + 8; y++) m.set(y, { n: 0, cost: 0 })
    for (const r of rows) {
      const y = Math.max(r.replaceOn.getFullYear(), y0)
      if (m.has(y)) { const c = m.get(y); c.n += 1; c.cost += r.estCost }
    }
    return [...m.entries()]
  }, [rows, y0])
  const maxYear = Math.max(1, ...years.map(([, v]) => v.cost))

  return (
    <div className="forecast">
      <div className="intake-lede">
        <h2>Replacement forecast</h2>
        <p>What in your house will wear out, roughly when, and about what it will cost to replace —
          built from the purchase dates and prices you've already entered. Lifespans are typical for
          normal use, not predictions: a well-kept water heater can outlast them.</p>
      </div>

      {rows.length === 0 ? (
        <div className="pool-summary finishes-summary">
          <div className="pool-summary-empty">
            Nothing to forecast yet. Add purchase dates and prices to your appliances and equipment
            (or load the sample home) and this fills in.
          </div>
        </div>
      ) : (
        <>
          <div className="fin-quick">
            <button type="button" className="stat as-btn" onClick={() => setList({ title: 'Everything tracked', note: 'Soonest to wear out first.', rows })}>
              <div className="n" style={{ fontSize: 18 }}>{rows.length}</div><div className="l">Things tracked</div></button>
            <button type="button" className="stat as-btn" onClick={() => setList({ title: 'Past typical life', note: 'Not necessarily broken, just worth watching and budgeting for.', empty: 'Nothing is past its typical life right now.', rows: rows.filter((r) => r.past) })}>
              <div className="n" style={{ fontSize: 18 }}>{pastCount}</div><div className="l">Past typical life</div></button>
            <button type="button" className="stat as-btn" onClick={() => setList({ title: 'Next 5 years', note: fiveYears.length + (fiveYears.length === 1 ? ' thing' : ' things') + ', about ' + money(fiveTotal) + ' in all.', empty: 'Nothing is expected to need replacing in the next 5 years.', rows: fiveYears })}>
              <div className="n" style={{ fontSize: 18 }}>{money(fiveTotal)}</div><div className="l">Next 5 years</div></button>
            <button type="button" className="stat as-btn" onClick={() => setList({ title: 'Set aside ' + money(perMonth) + ' a month', note: 'That is the next 5 years (' + money(fiveTotal) + ') spread over 60 months. These are the things it covers.', empty: 'Nothing is expected to need replacing in the next 5 years.', rows: fiveYears })}>
              <div className="n" style={{ fontSize: 18 }}>{money(perMonth)}</div><div className="l">Set aside / month</div></button>
          </div>
          <div className="hint" style={{ margin: '-8px 2px 0' }}>Tap any number, year or line to see what is behind it.</div>

          <div className="section-row" style={{ marginTop: 18 }}><h3>Year by year</h3></div>
          <div className="fc-years">
            {years.map(([y, v]) => (
              <button type="button" className="fc-year fc-year-btn" key={y}
                onClick={() => setList({ title: 'Expected in ' + y, note: v.n ? v.n + (v.n === 1 ? ' thing' : ' things') + ', about ' + money(v.cost) + '.' : '', empty: 'Nothing is expected to need replacing in ' + y + '.',
                  rows: rows.filter((r) => Math.max(r.replaceOn.getFullYear(), y0) === y) })}>
                <span className="fc-y">{y}</span>
                <span className="fc-bar"><span style={{ width: Math.max(v.cost / maxYear * 100, v.n ? 2 : 0) + '%' }} /></span>
                <span className="fc-amt">{v.n ? money(v.cost) : '—'}<em>{v.n ? ' · ' + v.n + (v.n === 1 ? ' item' : ' items') : ''}</em></span>
              </button>
            ))}
          </div>

          {buckets.map((b) => (
            <div key={b.key}>
              <div className="section-row" style={{ marginTop: 20 }}>
                <h3>{b.title} <span className="fc-count">{b.rows.length}</span></h3>
              </div>
              {b.hint && <div className="hint" style={{ margin: '0 2px 8px' }}>{b.hint}</div>}
              <div className="fin-entries">
                {b.rows.map((r) => <FcRow key={r.id} r={r} onPick={pick} />)}
              </div>
            </div>
          ))}

          <div className="intake-foot" style={{ marginTop: 16 }}>
            <Icon.clock size={18} />
            <span>Cost estimates take what you paid and add about {Math.round(INFLATION * 100)}% a year for price
              creep. {skipped > 0 ? skipped + ' item' + (skipped === 1 ? '' : 's') + ' without a purchase date or a known lifespan ' + (skipped === 1 ? 'is' : 'are') + ' left out. ' : ''}
              Add a purchase date to any item and it joins the forecast.</span>
          </div>
        </>
      )}

      {list && (
        <Sheet title={list.title} onClose={() => setList(null)}
          footer={<button className="btn" onClick={() => setList(null)}>Done</button>}>
          {list.note && <div className="hint" style={{ margin: '0 2px 10px' }}>{list.note}</div>}
          {list.rows.length === 0
            ? <div className="pool-summary-empty">{list.empty || 'Nothing here yet.'}</div>
            : <div className="fin-entries">{list.rows.map((r) => <FcRow key={r.id} r={r} onPick={pick} />)}</div>}
        </Sheet>
      )}

      {history && (() => {
        const jobs = [...(finishes?.[history.areaId] || [])]
          .sort((a, b) => (mdyDate(b.date)?.getTime() || 0) - (mdyDate(a.date)?.getTime() || 0))
        return (
          <Sheet title={(history.room || 'This room') + ': work done'} onClose={() => setHistory(null)}
            footer={<button className="btn" onClick={() => setHistory(null)}>Done</button>}>
            <div className="hint" style={{ margin: '0 2px 10px' }}>
              <b>{history.name}</b>: done {monthYear(history.bought)}, typically lasts about {history.life} years,
              so {history.past ? 'it is due now' : 'expect to redo it around ' + monthYear(history.replaceOn)}
              {history.estCost > 0 ? ' (about ' + money(history.estCost) + ')' : ''}.
            </div>
            <div className="section-row"><h3>Everything done in {history.room || 'this room'} <span className="fc-count">{jobs.length}</span></h3></div>
            <div className="fin-entries">
              {jobs.map((e) => (
                <div className={'fin-entry fc-row fc-job' + (e.id === history.entryId ? ' on' : '')} key={e.id}>
                  <span className="fe-kind fc-kind">{e.kind || 'Job'}</span>
                  <span className="fe-body">
                    <span className="fe-title">{[e.kind, e.where && '— ' + e.where].filter(Boolean).join(' ')}</span>
                    <span className="fe-sub">
                      {[e.product, e.grade, e.colorName, e.finish, e.tileSize, e.qty, e.store && 'from ' + e.store, e.doneBy && 'by ' + e.doneBy].filter(Boolean).join(' · ') || 'No details recorded'}
                    </span>
                    {e.notes && <span className="fe-sub">{e.notes}</span>}
                  </span>
                  <span className="fe-meta">
                    <span className="fe-date">{e.date || 'no date'}</span>
                    {e.totalCost && <span className="fe-cost">{money(parseFloat(String(e.totalCost).replace(/[^0-9.]/g, '')) || 0)}</span>}
                  </span>
                </div>
              ))}
            </div>
          </Sheet>
        )
      })()}
    </div>
  )
}
