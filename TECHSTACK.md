# Technical decisions

- Node.js 22, native ES modules, node:http and node:test. A clean checkout runs offline without a package installation, build step or database setup.
- JSON files stay immutable. Build normalized views once. Linear scans are easy to audit at this size. Use the supplied instant and Kolkata calendar for all policy decisions.
- Define argument schemas next to model guidance. Validate the same limited set of schema keywords at runtime, then apply semantic checks in the service. Resolve the caller's scope before using target records.
- Use one process. Validation, synchronous JSONL append and in-memory updates run without yielding between them. Replay successful actions on startup. Reset truncates the file and rebuilds state. A malformed log should stop startup for investigation.
- Tests run a real HTTP server on a temporary port with isolated storage. Keep the source fixtures and developer log untouched.

For multiple workers, move booking checks, quotas and event inserts into one database transaction. Before deployment, bind identity to a verified login, restrict reset to test environments and protect stored feedback and summaries.
