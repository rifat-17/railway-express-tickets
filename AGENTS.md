# AGENTS.md

Guidelines for agents working in this repository.

## Before you start

- Read the relevant docs (README, architecture notes, specs, and existing code) before each task.
- Follow the approved architecture and business rules. Do not invent or replace them.

## Decision making

- Never make major decisions without approval: architecture changes, data model changes, new dependencies, public API changes, or scope expansion.
- If requirements are ambiguous or conflict with the docs, stop and ask.
- Avoid unrelated changes. Do not refactor, reformat, or rename things outside the task.
- Stop after the assigned task. Do not continue into follow-up work without approval.

## Code

- Write clean, maintainable TypeScript. Prefer explicit types at boundaries and clear, small functions.
- Validate all external inputs (HTTP requests, query params, bodies, env config).
- Enforce authorization on the backend for every protected action. Never rely on client-side checks.
- Avoid unnecessary dependencies and abstractions. Solve the problem with what is already there.
- Never expose secrets. No credentials, tokens, keys, or connection strings in code, logs, tests, or commits. Use environment variables.

## Testing

- Write tests for critical business logic: booking rules, seat availability, pricing, cancellation, and authorization.
- Run the relevant test suite before reporting completion.

## Reporting

When done, report:

- Files changed
- Decisions made (and any assumptions)
- Test results (command run and outcome)
