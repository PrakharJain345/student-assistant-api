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

// A standalone copy works on file:// and on hosts that cannot serve ES modules.
const asset = name => readFileSync('docs/' + name, 'utf8')
const modules = ['memory', 'catalog', 'data', 'faq', 'service', 'app']
const script = modules.map(name => asset(name + '.js')
  .replace(/^import .*$/gm, '')
  .replace(/^export /gm, '')
  .replace(/const response = await fetch[^]*?const files = await response.json\(\)/,
    () => 'const files = ' + asset('fixtures.json').replaceAll('<', '\\u003c'))
  .replace('import.meta.url', 'location.href')
).join('\n;\n')
const page = asset('index.html')
  .replace('<link rel="stylesheet" href="./style.css">', () => '<style>' + asset('style.css') + '</style>')
  .replace(/<script type="module">.*<\/script>/, () => '<script>;(function(){\n' + script + '\n})()</script>')
writeFileSync('docs/demo.html', page)
