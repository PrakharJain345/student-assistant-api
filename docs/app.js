import { catalog, ToolError } from './catalog.js'
import { createService } from './service.js'
import { examples } from './memory.js'

const $ = id => document.getElementById(id)
const service = createService('log')
const json = value => JSON.stringify(value, null, 2)
const icons = [
  'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M8.5 3a4 4 0 1 0 .01 0M16 4q6 3 0 7M18 14q4 1 4 7',
  'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16',
  'M3 5h18v16H3zM7 3v5M17 3v5M3 11h18M7 15h3M14 15h3',
  'M3 3v18h18M7 16v-3M12 16V9M17 16V5',
  'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  'M4 10a8 8 0 1 1 1 7M4 4v6h6M12 7v5l3 2',
  'M4 20L20 4M7 4h13v13',
  'M3 4h18v13H9l-6 4zM7 9h10M7 13h6'
]
const labels = ['List students','Get roadmap','List sessions','Get progress','Search FAQs','Reschedule session','Escalate to coach','Log feedback']
let current, total = 0, lastMove

function render(payload, status) {
  $('status').textContent = status
  $('status').className = payload?.ok === false ? 'error' : ''
  $('count').textContent = total + (total === 1 ? ' action' : ' actions')
  $('result').replaceChildren()
  $('copy').disabled = !payload
  if (!payload) {
    $('result').textContent = 'Run the tool to see its response.'
    return
  }
  // Insert untrusted strings as text, including any feedback supplied by a visitor.
  const parts = json(payload).split(/("(?:\\.|[^"\\])*"|\b(?:true|false|null|\d+)\b)/g)
  parts.forEach((part, i) => {
    const span = document.createElement('span')
    if (i % 2) span.className = parts[i+1]?.startsWith(':') ? 'key' : part.startsWith('"') ? 'value' : 'literal'
    span.textContent = part
    $('result').append(span)
  })
  $('result').scrollTop = 0
}

function run() {
  $('hint').replaceChildren()
  try {
    const body = JSON.parse($('input').value)
    const data = service.call(current.name, body)
    if (data.feedback || data.task || data.session) total++
    render({ ok:true, data }, 'Success')
    if (data.session) {
      lastMove = { ...body, args: { student_id: data.session.student_id, status:'upcoming' } }
      const inspect = document.createElement('button')
      inspect.textContent = 'View updated sessions →'
      inspect.onclick = () => { select('list_sessions', lastMove); run() }
      $('hint').append(inspect)
    }
  } catch (e) {
    if (!(e instanceof ToolError || e instanceof SyntaxError)) throw e
    const code = e.code ?? 'invalid_request'
    render({ ok:false, error:{ code, message:e instanceof SyntaxError ? 'Expected valid JSON.' : e.message } }, 'Refused')
  }
}

function select(name, body = examples.find(e => e.tool === name).request) {
  current = catalog.find(tool => tool.name === name)
  $('path').textContent = name
  $('description').textContent = current.description
  $('input').value = json(body)
  $('hint').replaceChildren()
  for (const button of document.querySelectorAll('nav button')) {
    button.setAttribute('aria-pressed', button.dataset.name === name)
  }
  render(null, 'Ready')
}

catalog.forEach(({name}, i) => {
  const button = document.createElement('button')
  button.dataset.name = name
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icons[i] + '"/></svg>'
  button.append(labels[i])
  button.onclick = () => select(name)
  $(i < 5 ? 'queries' : 'actions').append(button)
})
$('run').disabled = false
$('run').onclick = run
$('sample').onclick = () => select(current.name)
$('input').oninput = () => { render(null, 'Ready'); $('hint').replaceChildren() }
$('input').onkeydown = e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') run()
}
$('reset').onclick = () => {
  service.reset()
  total = 0
  select(current.name)
  $('hint').textContent = 'Sample records restored. All actions cleared.'
}
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('result').textContent)
    $('copy').textContent = 'Copied'
    setTimeout(() => { $('copy').textContent = 'Copy JSON' }, 1500)
  } catch {
    $('hint').textContent = 'Select the response text to copy it manually.'
  }
}
select('list_students')
run()
