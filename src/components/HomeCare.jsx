import { Icon } from '../lib/icons.jsx'
import { careTasks, careCounts, intervalLabel } from '../lib/maintenance.js'

// Home Maintenance: every routine job this home needs and how often. Tasks come
// from lib/maintenance.js filtered by what the home has. The homeowner records
// when each one was last done ("Done today", or pick the date) and the next due
// date is worked out from that.
export default function HomeCare({ profile, state, lastDone, today, onMarkDone, onSetDate, onUndo }) {
  const tasks = careTasks(profile, state, lastDone, today)
  const { due, soon, unrecorded } = careCounts(tasks)
  const groups = [
    { key: 'due', label: 'Overdue', tasks: tasks.filter((t) => t.status === 'due' && !t.neverDone) },
    { key: 'soon', label: 'Coming up in the next 30 days', tasks: tasks.filter((t) => t.status === 'soon') },
    { key: 'new', label: 'Not recorded yet', hint: 'HomeVault does not know when these were last done. Tap "Done today" if you just did one, or pick the date it was last done. If you are not sure, a best guess is fine.',
      tasks: tasks.filter((t) => t.neverDone).sort((a, b) => a.months - b.months) },
    { key: 'ok', label: 'Up to date', tasks: tasks.filter((t) => t.status === 'ok') },
  ]
  const todayISO = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10)

  return (
    <div className="care">
      <div className="intake-lede">
        <h2>Home Maintenance</h2>
        <p>Every routine job your home needs, and how often each one should be done. {tasks.length} jobs apply to your home.{' '}
          {due > 0 ? `${due} ${due === 1 ? 'is' : 'are'} overdue.` : soon > 0 ? 'Nothing is overdue, and a few are coming up.' : unrecorded === tasks.length ? '' : 'Nothing is overdue.'}</p>
      </div>

      <div className="care-how">
        <strong>How this works</strong>
        <ol>
          <li>Find a job in the list below.</li>
          <li>Tell HomeVault when it was last done: tap <b>Done today</b>, or pick the date in the box under it.</li>
          <li>HomeVault works out when it is due again, moves it to the right list, and can put a reminder on your calendar.</li>
        </ol>
      </div>

      {groups.map((g) => g.tasks.length > 0 && (
        <section className="care-group" key={g.key}>
          <h3 className={'care-group-label ' + g.key}>{g.label} <span className="care-group-n">{g.tasks.length}</span></h3>
          {g.hint && <div className="hint" style={{ margin: '-4px 2px 10px' }}>{g.hint}</div>}
          <div className="care-list">
            {g.tasks.map((t) => (
              <TaskCard key={t.id} task={t} todayISO={todayISO} onMarkDone={onMarkDone} onSetDate={onSetDate} onUndo={onUndo} />
            ))}
          </div>
        </section>
      ))}

      <div className="intake-foot">
        <Icon.clock size={18} />
        <span>How often each job comes around is a sensible default for a typical home. Jobs for a pool, septic tank,
          well, generator, water softener, sprinklers, solar panels or fireplace appear when the Home Profile says the home has one.</span>
      </div>
    </div>
  )
}

function TaskCard({ task, todayISO, onMarkDone, onSetDate, onUndo }) {
  const overdue = task.status === 'due' && !task.neverDone
  const badge = task.neverDone ? 'Not recorded yet'
    : overdue ? `${Math.abs(task.days)} days overdue`
    : `Due in ${task.days} days`
  const tone = task.neverDone ? 'muted' : overdue ? 'danger' : task.status === 'soon' ? 'warn' : 'ok'

  return (
    <div className={'care-card ' + (task.neverDone ? 'new' : task.status)}>
      <div className="care-main">
        <div className="care-title-row">
          <span className="care-title">{task.title}</span>
          <span className={'tag ' + tone}>{badge}</span>
        </div>
        <div className="care-why">{task.why}</div>
        <div className="care-meta">
          <span><b>How often:</b> {intervalLabel(task.months)}{task.room ? ' · ' + task.room : ''}</span>
          <span><b>Last done:</b> {task.lastDone ? fmt(task.lastDone) : 'not recorded yet'}
            {task.nextDue ? <> · <b>Next due:</b> {task.nextDue.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</> : null}</span>
        </div>
      </div>
      <div className="care-actions">
        <button className="btn small" onClick={() => onMarkDone(task.id)}>Done today</button>
        <label className="care-date">
          <span>{task.lastDone ? 'Change the date it was done' : 'or pick the date it was last done'}</span>
          <input type="date" max={todayISO} value={task.lastDone || ''} onChange={(e) => onSetDate(task.id, e.target.value)} />
        </label>
        {task.lastDone && (
          <button className="care-undo" onClick={() => onUndo(task.id)}>Clear this date</button>
        )}
      </div>
    </div>
  )
}

function fmt(d) {
  const dt = new Date(d + 'T00:00:00')
  if (isNaN(dt)) return d
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}
