import { appendFileSync, readFileSync, writeFileSync } from './memory.js'
import { catalog, check, isObject, validate } from './catalog.js'
import { now, progress, roadmaps, roster, sessions, publicSession, publicStudent } from './data.js'
import { search } from './faq.js'

const hour = 3600000
const start = s => Date.parse(s.start)
const end = s => start(s) + s.duration_min * 60000
const upcoming = s => s.status === 'scheduled' && start(s) > now
// Kolkata uses UTC+05:30 throughout the year.
const localDay = ms => new Date(ms + 5.5 * hour).toISOString().slice(0, 10)
const month = localDay(now).slice(0, 7)

function winterBreak(ms) {
  const day = localDay(ms).slice(5)
  return day >= '12-30' || day <= '01-03'
}

function validateMove(student, booking, newTime, calendar, moves) {
  const target = Date.parse(newTime)
  const finish = target + booking.duration_min * 60000
  check(student.status === 'active', 'forbidden', 'Scheduling is paused.')
  check(upcoming(booking), 'invalid_request', 'Only upcoming scheduled sessions can move.')
  check(start(booking) - now >= 12 * hour, 'forbidden', 'Less than 12 hours remain. Contact the coach.')
  check(target - now >= 12 * hour, 'invalid_request', 'Choose a time at least 12 hours from now.')
  check(target !== start(booking), 'invalid_request', 'That is already the scheduled time.')
  check(!winterBreak(target) && !winterBreak(finish - 1), 'invalid_request', 'Choose a time outside the winter break.')
  check(moves < 3, 'forbidden', 'Monthly reschedule limit reached.')
  const conflict = calendar.some(s => s !== booking && s.status === 'scheduled' &&
    (s.student_id === student.student_id || s.mentor_id === booking.mentor_id) &&
    target < end(s) && finish > start(s))
  check(!conflict, 'invalid_request', 'That slot is unavailable. Choose another time.')
}

function roadmapFor(id) {
  const roadmap = roadmaps.find(r => r.student_id === id)
  check(roadmap, 'not_found', 'No roadmap is on file.')
  // Only flag explicit contradictions. Free text cannot update a milestone.
  const done = roadmap.goals.flatMap(g => g.milestones).filter(m => m.status === 'done')
  const conflict = progress.some(p => p.student_id === id && p.date > roadmap.updated_at &&
    done.some(m => p.text.startsWith("'" + m.title + "' is still pending")))
  check(!conflict, 'needs_clarification', 'A later progress note contradicts a completed milestone. Verify with the coach.')
  return roadmap
}

export function createService(logPath) {
  let calendar
  const moves = new Map()
  const counts = new Map()

  function restore() {
    calendar = structuredClone(sessions)
    moves.clear()
    counts.clear()
  }

  function apply({ tool, args, student_id, timestamp }) {
    counts.set(tool, (counts.get(tool) ?? 0) + 1)
    if (tool === 'reschedule_session') {
      calendar.find(s => s.session_id === args.session_id).start = args.new_datetime
      if (localDay(Date.parse(timestamp)).startsWith(month)) {
        moves.set(student_id, (moves.get(student_id) ?? 0) + 1)
      }
    }
  }

  restore()
  appendFileSync(logPath, '')
  for (const line of readFileSync(logPath, 'utf8').split('\n')) {
    if (line.trim()) apply(JSON.parse(line))
  }

  function reset() {
    writeFileSync(logPath, '')
    restore()
    return {}
  }

  function call(tool, body) {
    const definition = catalog.find(t => t.name === tool)
    check(definition, 'not_found', 'Unknown tool. See GET /tools.')
    check(isObject(body) && Object.keys(body).every(k => ['role', 'caller_id', 'args'].includes(k)),
      'invalid_request', 'Expected caller_id, role and args.')
    const { caller_id, role, args } = body
    check(['parent', 'coach', 'teen'].includes(role) && typeof caller_id === 'string' && caller_id.trim(),
      'invalid_request', 'Provide an authenticated caller and valid role.')
    const allowed = roster(role, caller_id)
    check(allowed.length, 'forbidden', 'Cannot verify this identity.')
    validate(definition.parameters, args)

    if (tool === 'search_faqs') return search(args.query, role)
    if (tool === 'list_students') {
      const normalize = name => name.trim().toLowerCase().replace(/\s+/g, ' ')
      return { students: allowed.filter(s => normalize(s.name).includes(normalize(args.name ?? ''))).map(publicStudent) }
    }

    const booking = tool === 'reschedule_session' && calendar.find(s => s.session_id === args.session_id)
    const id = tool === 'reschedule_session' ? booking?.student_id : args.student_id
    const student = allowed.find(s => s.student_id === id)
    check(student, 'forbidden', 'Target unavailable to this caller. Check the IDs in your lists.')

    if (tool === 'get_roadmap') return roadmapFor(id)
    if (tool === 'get_progress') {
      const { from, to } = args
      check(!from || !to || from <= to, 'invalid_request', 'from must be on or before to.')
      return { entries: progress.filter(p => p.student_id === id && (!from || p.date >= from) && (!to || p.date <= to)) }
    }
    if (tool === 'list_sessions') {
      const matches = calendar.filter(s => s.student_id === id &&
        (!args.status || (args.status === 'upcoming' ? upcoming(s) : start(s) <= now && s.status !== 'cancelled')))
      return { sessions: matches.sort((a, b) => start(a) - start(b)).map(publicSession) }
    }

    const next = String((counts.get(tool) ?? 0) + 1).padStart(4, '0')
    let data
    if (tool === 'reschedule_session') {
      validateMove(student, booking, args.new_datetime, calendar, moves.get(id) ?? 0)
      data = { session: publicSession({ ...booking, start: args.new_datetime }) }
    } else if (tool === 'escalate_to_coach') {
      data = { task: { task_id: 'T-' + next, student_id: id, coach_id: student.coach_id, reason: args.reason } }
    } else if (tool === 'log_feedback') {
      data = { feedback: { feedback_id: 'FB-' + next, student_id: id } }
    } else {
      throw new Error('Missing tool handler')
    }
    const action = { timestamp: new Date(now).toISOString(), tool, caller_id, role, student_id: id, args, data }
    appendFileSync(logPath, JSON.stringify(action) + '\n', { flush: true })
    apply(action)
    return data
  }
  return { call, reset }
}
