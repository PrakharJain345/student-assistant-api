// The same service module runs with a private, in-memory log per page.
const response = await fetch('./fixtures.json')
if (!response.ok) throw new Error('Cannot load sample data')
const files = await response.json()
export const examples = files['sample_calls.json']
let log = ''
export function readFileSync(path) {
  if (path === 'log') return log
  return JSON.stringify(files[path.pathname.split('/').pop()])
}
export function writeFileSync(path, value) {
  if (path !== 'log') throw new Error('Read-only fixture')
  log = value
}
export function appendFileSync(path, value) {
  writeFileSync(path, log + value)
}
