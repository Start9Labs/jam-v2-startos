# AGENTS.md

This is a StartOS service-package repository — it builds a `.s9pk` for StartOS.

Develop it inside a StartOS packaging workspace created by `start-cli s9pk init-workspace`,
which provides the packaging guide and agent context one level up. If you're reading this in a
bare clone with no workspace, the full guide is at <https://docs.start9.com/packaging>.

## This repo

- **Keep the `jmwalletd` health check beside the port check** — nginx accepts connections before the wallet daemon listens.
- **Keep `once: false` on the Bitcoin archival task** — it is what re-raises the task if pruning is turned back on.
- **Keep the validated acknowledgement on `init-commitment-history`** — a metadata warning only prompts in the web UI.
