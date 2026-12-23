// One isolated, bounded guest job per process. Discard vendor logs, including
// any private redirect URLs. No request arguments in the process list.
import { search } from './providers.mjs'
const send = process.stdout.write.bind(process.stdout)
process.stdout.write = process.stderr.write = () => true
let input = ''
for await (const block of process.stdin) {
  input += block
  if (input.length > 2048) process.exit(1)
}
try {
  const {provider, query} = JSON.parse(input)
  const response = await search(provider, query)
  send(JSON.stringify(response), () => process.exit(0))
} catch {
  send(JSON.stringify({tracks:[], count:0, reason:'unavailable'}), () => process.exit(0))
}
