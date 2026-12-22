# Claude Code Instructions: audiobook-organizer

@AGENTS.md

The line above loads `AGENTS.md`, which holds the rules for every agent. This file adds only what applies to Claude Code.

## Model tiering

FD-30 (model-tiering execution policy) governs agent assignment on this project: the highest-capability model does top-level planning, synthesis, gate reviews, and final verification. Safety-critical implementation (the executor, journal and rollback, validation) and complex authorship get a strong reasoning subagent. Mechanical work (boilerplate, formatting, table-driven tests, doc conversions) goes to a lighter subagent. See `EXECUTION.md` for the concrete assignment.
