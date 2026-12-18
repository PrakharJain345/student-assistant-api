import { read } from './data.js'

const normalize = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const faqs = read('faqs').sort((a, b) => b.updated_at.localeCompare(a.updated_at))

// Curated topic phrases for this small corpus. Match the question as well
// as the query, so a new revision can replace an answer without an ID change.
const topics = [
  /\b(what is alcovia|about alcovia|programme overview|age group|age range|ages|eligible|eligibility|how old)\b/,
  /\b(postpone|move|shift|change)\b.*\b(sessions?|appointments?|bookings?)\b|\b(reschedul\w*|notice|session time change)\b/,
  /\b(miss|missed|missing|misses|no show)\b/,
  /\bcoach\w*\b.*\b(reply|respond|contact|reach|message)|\b(contact|reach|message|talk to|speak to)\b.*coach/,
  /\b(reports?|reporting|parent\w* .*progress|progress .*parent\w*)\b/,
  /\b(download|install|app link)\b/,
  /\bworkshops?\b/,
  /\b(change|switch|replace|new|different)\b.*mentor|mentor.*\b(change|switch|replacement)\b/,
  /\b(paus\w*|put on hold|take a break|freeze)\b/,
  /\b(roadmaps?|milestones?)\b/,
  /\bprogress\b/,
  /\b(pay|payments?|upi|instal+ments?|banking|cards?)\b/,
  /\b(siblings?|second child|family discount)\b/,
  /\b(winter|christmas|new year|holidays?|december break)\b/,
  /\b(how long|length|duration|minutes)\b.*\b(mentor|session|check in)|\b(mentor|session|check in)\w* .*\b(long|length|duration|minutes)\b/,
  /\brefund\w*\b/,
  /\b(privacy|student data|data protection|personal data|data privacy|student information|student records)\b/,
  /\b(retention|renewal)\b/,
  /\b(escalat\w*|sla)\b/,
  /\b(whatsapp|support hours|support timings)\b/,
  /\b(certificat\w*|portfolio)\b/,
  /\b(universit\w*|college|admissions?|applications?)\b/
]

function topic(text) {
  return topics.find(pattern => pattern.test(text))
}

export function search(query, role) {
  const current = new Map()
  for (const entry of faqs) {
    if (entry.audience !== 'all' && !(entry.audience === 'internal' && role === 'coach')) continue
    const key = normalize(entry.question)
    if (!current.has(key)) current.set(key, entry)
  }

  const q = normalize(query)
  const intent = topic(q)
  const results = []
  for (const [question, { faq_id, answer, updated_at, question: original }] of current) {
    if (question === q || (intent && topic(question) === intent)) {
      results.push({ faq_id, question: original, answer, updated_at })
    }
  }
  return { results }
}
