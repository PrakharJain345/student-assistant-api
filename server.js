import { server } from './http.js'

const app = server(new URL('./actions_log.jsonl', import.meta.url))
app.listen(Number(process.env.PORT ?? 3000), process.env.HOST ?? '127.0.0.1', () => {
  console.log('Student Assistant API listening on port ' + app.address().port)
})
