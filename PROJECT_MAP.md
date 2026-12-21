# Project map: Express roster application and optional model integration

## Where you are

[Entrypoint](server/index.js) wires the player repository and model client into [the Express app](server/app.js). `public/` is the UI; [PostgreSQL schema](valor_db) defines `players`.

## What you can change

Work on one route, its UI, or its tests. For local checks use the in-memory repository and optional deterministic model response rather than real provider calls.

## What stays out of scope

No production data, secrets, live roster collection, external LLM spending or deployment by default. Java experiments are not part of this Node workflow.

## Interactions, units and invariants

UI → API → player repository; `/ask` separately invokes the configured model client. A `/health` response is server availability, not evidence that PostgreSQL or the model works. For a count or ratio, document the selected players, exclusions and zero-denominator behavior.

## Resources and verification

Prefer `npm test` and the in-memory setup. An external model may consume tokens or money; use local fixtures first and get explicit permission before testing a real provider.

## Mission brief: go, hold or return

- **Go:** the task, permitted paths, test environment and safe return point are clear. Record the branch or starting commit.
- **Hold:** a dependency, credential, unverified measurement or unclear permission blocks the next step. Do not spend or consume a shared quota to see what happens.
- **Return:** stop on an unexpected write, use the project's documented recovery route, and preserve the error and the last known state. A reversible local edit is not the same as a live deployment.

Report the observation, unit and window; for an actual budget, use `remaining = approved limit − measured usage`. If either value is unknown, the remainder is unknown. A game resource follows its documented rules, not the compute or money budget.

## Before handing back a change

State the affected paths, one useful outcome, the command or manual check actually run, and the remaining uncertainty. Choose the smallest repeatable check before running a full stack. For any resource you touch, define its unit, what can change it, its bounds, and the zero or error case. Do not silently turn a quota, game balance or activity count into money.
