// Run on gh-pages after merging changes from main. Only docs/ is published.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
for (const file of ['catalog.js', 'faq.js', 'service.js', 'data.js']) {
  const code = readFileSync(file, 'utf8').replace("'node:fs'", "'./memory.js'")
  writeFileSync('docs/' + file, code)
}

const fixtures = {}
for (const file of readdirSync('data').filter(f => f.endsWith('.json'))) {
  fixtures[file] = JSON.parse(readFileSync('data/' + file, 'utf8'))
}
const omit = new Set(['phone','email','internal_note','logged_by'])
writeFileSync('docs/fixtures.json', JSON.stringify(fixtures, (key,value) => omit.has(key) ? undefined : value))
