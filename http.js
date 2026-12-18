import { createServer } from 'node:http'
import { catalog, check, ToolError } from './catalog.js'
import { createService } from './service.js'

async function bodyOf(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    check(size <= 65536, 'invalid_request', 'Request exceeds 64 KiB.')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new ToolError('invalid_request', 'Expected JSON.')
  }
}

export function server(logPath) {
  const service = createService(logPath)
  return createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    const send = value => res.end(JSON.stringify(value))
    const path = req.url.split('?')[0]
    try {
      if (req.method === 'GET' && path === '/tools') return send(catalog)
      check(req.method === 'POST', 'not_found', 'Unknown endpoint.')
      if (path === '/reset') return send({ ok: true, data: service.reset() })
      check(/^\/tools\/[^/]+$/.test(path), 'not_found', 'Unknown endpoint.')
      const data = service.call(path.slice(7), await bodyOf(req))
      send({ ok: true, data })
    } catch (error) {
      if (error instanceof ToolError) {
        send({ ok: false, error: { code: error.code, message: error.message } })
      } else {
        console.error('Service failure', error.code ?? error.name)
        res.statusCode = 500
        send({ ok: false, error: { code: 'invalid_request', message: 'Service unavailable.' } })
      }
    }
  })
}
