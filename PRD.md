# Student Assistant API

[Technical decisions](TECHSTACK.md) · [Contract examples](data/sample_calls.json)

The logged-in app supplies the identity. The assistant can supply arbitrary arguments. Every tool must enforce the same access boundary even if called directly.

## Delivery and acceptance plan

1. Resolve the caller and list only accessible students. A teen sees self, a parent sees linked children and a coach sees assigned students. Preserve multiple name matches so the assistant can ask which student. Never infer a target for a write.
2. Provide roadmap, session and progress reads with explicit public fields. Compare instants using the fixture clock, normalize progress dates and return ordered lists. Identify missing or inconsistent information without inventing a status.
3. Answer program questions from current, audience-appropriate FAQs. Unsupported queries must yield no answer.
4. Validate changes before recording them. Check notice, breaks, monthly allowance and both calendars. Route escalations to the student's coach and record feedback verbatim. Send nothing externally.
5. Publish the eight argument schemas and guidance at GET /tools. Support POST /tools/{name} and POST /reset. Verify all examples over HTTP, challenge access across roles and test sequences including failed writes, restart and reset.

The host app handles authentication, the user interface and notifications. The API can run independently of a language model.
