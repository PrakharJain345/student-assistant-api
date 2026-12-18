import { readFileSync } from './memory.js'

export function read(name) {
  return JSON.parse(readFileSync(new URL('./data/' + name + '.json', import.meta.url), 'utf8'))
}

export const now = Date.parse(read('meta').now)
export const students = read('students')
const parents = read('parents')
const coaches = read('coaches')
export const roadmaps = read('roadmaps')
export const sessions = [...new Map(read('sessions').map(s => [s.session_id, s])).values()]

export const progress = read('progress_logs').map(({ log_id, student_id, date, text }) => ({
  log_id, student_id: student_id.toUpperCase(),
  date: date.replace(/^(\d\d)\/(\d\d)\/(\d{4})$/, '$3-$2-$1'), text
})).sort((a, b) => a.date.localeCompare(b.date))

export function roster(role, id) {
  if (role === 'teen') return students.filter(s => s.student_id === id)
  if (role === 'parent') {
    const parent = parents.find(p => p.parent_id === id)
    return students.filter(s => parent?.student_ids.includes(s.student_id) && s.parent_ids.includes(id))
  }
  const coach = coaches.find(c => c.coach_id === id)
  return students.filter(s => coach?.student_ids.includes(s.student_id) && s.coach_id === id)
}

export function publicStudent({ student_id, name, grade, coach_id, status }) {
  return { student_id, name: name.trim(), grade, coach_id, status }
}

export function publicSession({ session_id, student_id, type, mentor_name, start, duration_min, status, summary_for_family }) {
  return { session_id, student_id, type, mentor_name, start, duration_min, status, summary: summary_for_family || null }
}
