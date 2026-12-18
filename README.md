# Student Assistant API

Eight HTTP tools for students, parents and coaches to check progress, manage sessions and request support. The service runs locally with synthetic student records.

Run **`npm start`** with Node.js 22 or newer. No install step or credentials required. Defaults to `http://127.0.0.1:3000` (override with `HOST` and `PORT`). Run **`npm test`** for isolated HTTP tests.

**GET /tools** lists descriptions and JSON Schema `parameters`. Send a [sample request](data/sample_calls.json) to **POST /tools/{name}**. Check `ok` in the JSON body even on HTTP 200. **POST /reset** restores fixtures and clears the log.

## Decisions from the data

- **Access.** The app authenticates the role and caller ID. The service verifies their pairing and checks both sides of parent and coach links. Unknown and inaccessible targets give the same refusal. P004 has siblings, ST008 has two parents and C02 has two Aaravs. Name filtering trims whitespace, ignores case and returns every scoped match. Writes require explicit IDs.
- **Privacy.** Only family summaries are exposed, even to coaches. S010 contains a prompt injection and S012 contains sensitive material. Neither internal notes nor contacts enter responses. Missing summaries stay null. Only coaches see internal FAQs.
- **Evidence.** Progress uses inclusive ISO dates after converting DD/MM/YYYY and normalizing source ID casing. ST015 has no roadmap (`not_found`) or progress (empty list). For ST002, L057 explicitly disputes a completed milestone. The roadmap returns `needs_clarification` until a coach resolves it. This check recognizes the supplied wording, not arbitrary prose.
- **Time.** Use only [meta.json](data/meta.json). Compare UTC and IST as instants. Count S057 once. S006 is past despite its stale scheduled label. Preserve recorded statuses and show cancellations only in unfiltered lists. Paused students retain reads and support access.
- **Policy.** Keep the newest visible FAQ per question. Topic matching is conservative and can miss paraphrases. F017 supersedes F002 and F018 supersedes F003. Require 12 hours before both old and proposed starts, with three successful moves per student per IST request month. Require a timestamp with an offset. Reject overlaps for either mentor or student, allowing adjacent slots. Block new bookings during Dec 30–Jan 3 inclusive, while preserving the existing S068.
- **Storage.** One local process appends successful actions to `actions_log.jsonl` and replays it on restart. No messages leave the service. IDs are unique between resets. Keep this test service local because identity is supplied by the client and reset is unrestricted.

[Requirements](PRD.md) · [Architecture](TECHSTACK.md)
