<p align="center">
  <img src="icon.svg" alt="Jam Logo" width="21%">
</p>

# Jam V2 on StartOS

> Everything not listed in this document should behave the same as upstream
> Jam. If a feature, setting, or behavior is not mentioned here, the upstream
> documentation is accurate and fully applicable — see the Documentation
> section of `instructions.md` for links.

[Jam](https://github.com/joinmarket-webui/jam) is a web interface for JoinMarket, the CoinJoin implementation. This package runs the standalone image — Jam, JoinMarket, and their own Tor daemon in one container — generates the login credential, and requires an archival Bitcoin node.

- **Upstream repo:** <https://github.com/joinmarket-webui/jam>
- **Wrapper repo:** <https://github.com/Start9Labs/jam-v2-startos>

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

The package uses the upstream standalone image and runs its entrypoint as the container's init process.

| Property      | Value                                                    |
| ------------- | -------------------------------------------------------- |
| Image         | `ghcr.io/joinmarket-webui/jam-standalone-ng`             |
| Architectures | x86_64, aarch64                                          |
| Entrypoint    | Upstream default, run as init                            |
| Subcontainer  | `jam-sub` — the `jam` daemon, and the one to `attach` to |

Inside that one container the image runs nginx serving the web UI, the JoinMarket wallet daemon behind it, and **its own Tor daemon** — Jam speaks to the JoinMarket peer network over Tor, and does not use the StartOS Tor service.

On shutdown, s6 gives the orderbook watcher five seconds after SIGTERM before killing it. The watcher can wait on Tor connections and holds no wallet state. The package does not shorten the shutdown grace period for the wallet daemon or other processes.

## Volume and Data Layout

Two volumes, and the split inside `main` is deliberate.

| Volume | Mount Point                       | Purpose                        |
| ------ | --------------------------------- | ------------------------------ |
| `main` | `./data` → `/root/.joinmarket-ng` | JoinMarket's wallets and state |
| `tor`  | `/var/lib/tor`                    | The bundled Tor daemon's state |

**Only the `data` subdirectory of `main` is mounted.** `store.json` sits at the volume root, outside that subpath, so the generated password is never visible to Jam itself.

Only Bitcoin's `public` volume is mounted, **read-only** at `/mnt/bitcoind`, which is how Jam reads the RPC cookie; Bitcoin's data directory and wallets are not visible to it.

## File Models

| File                            | Package use                       | Written by              |
| ------------------------------- | --------------------------------- | ----------------------- |
| `store.json`                    | Stores the web interface password | The Set Password action |
| `data/cmtdata/commitments.json` | Watches for presence only         | JoinMarket              |

`appPassword` is the credential for Jam's basic auth. The username is fixed at `jam`; only the password is generated, and nothing but the action writes it.

**No configuration file reaches the application.** Jam is configured by environment, composed on each start:

| Variable                   | Value                                                |
| -------------------------- | ---------------------------------------------------- |
| `APP_USER`, `APP_PASSWORD` | The fixed username and the generated password        |
| `BITCOIN__RPC_URL`         | Bitcoin's RPC address, resolved from its own binding |
| `BITCOIN__RPC_COOKIE_FILE` | The cookie path inside the read-only mount           |
| `WAIT_FOR_BITCOIND`        | `false` — an override, see below                     |

The package sets `WAIT_FOR_BITCOIND` to `false`. At the image default, the entrypoint blocks until Bitcoin is reachable and synced, leaving the web UI unreachable. The override lets the UI come up and report the wait through the dependency health check.

The address is omitted rather than faked while Bitcoin is absent, and the package restarts when Bitcoin writes a **replacement** RPC cookie — but not when the cookie merely disappears, since that means Bitcoin is down. JoinMarket reads the cookie once, when it builds its settings, so a rotation has to restart it.

## Dependencies

One, required, and with a configuration requirement of its own.

| Dependency | Kind      | Health checks               | Mount                                  | Why                                     |
| ---------- | --------- | --------------------------- | -------------------------------------- | --------------------------------------- |
| Bitcoin    | `running` | `bitcoind`, `sync-progress` | `public` at `/mnt/bitcoind`, read-only | Chain data over RPC, and the RPC cookie |

**Bitcoin must be archival with its wallet enabled, and the package raises a `critical` task on Bitcoin to enforce both settings** — see [Tasks](#tasks). JoinMarket uses Bitcoin's descriptor-wallet RPCs and rescans from genesis when it imports a wallet descriptor, which a pruned node refuses.

Both health checks are required, not just "running": a node still syncing cannot answer the queries JoinMarket makes of it.

## Network Access and Interfaces

One interface. The JoinMarket daemon's own API is loopback-only inside the container and is never published.

| Interface | Id   | Type | Port | Description           |
| --------- | ---- | ---- | ---- | --------------------- |
| Web UI    | `ui` | ui   | 80   | The Jam web interface |

The port is bound on the `ui-multi` MultiHost and is not masked.

## Installation and First-Run Flow

Install generates nothing and starts nothing usable: **the service will not start until a password exists**, because `main` refuses to run without one. A `critical` task asks for it.

Once that is done, two waits remain, neither of which is a fault:

- **Bitcoin's sync**, reported through the dependency check rather than by a stalled service.
- **JoinMarket's own startup**, which the second health check reports separately from the web UI's.

Create or recover a wallet inside Jam after logging in with the username `jam` and the generated password. Missing commitment history does not block startup or wallet recovery.

## Actions

Three actions. The first renames itself to match what running it will do.

### Create / Reset Password

Generates the password for Jam's basic auth. It is "Create Password" until one exists and "Reset Password" afterwards.

- **What it changes:** `appPassword` in `store.json`.
- **Cost:** seconds, then a restart — the credential is passed as environment.
- **Confirmation:** none on first creation. Once a password exists, StartOS asks for confirmation first, warning that the current password stops working and that Jam restarts if it is running.
- **Repeat safety:** safe to re-run; each run generates a fresh password and invalidates the previous one.
- **Outputs:** the fixed username and the new password, masked and copyable. It is not recoverable afterwards.

This is the login for the Jam interface, not for a JoinMarket wallet — wallet passwords are set inside Jam and are not managed here.

### Initialize Commitment History

Creates `cmtdata/commitments.json`, JoinMarket's record of the commitments its CoinJoin attempts have used. JoinMarket refuses to send a CoinJoin or run a scheduled sweep if the history is missing or damaged. It only creates the file automatically when generating the first wallet in a data directory without earlier wallet, transaction, or commitment data.

Initialize an empty file only if none of the wallets that will use it has ever tried to send a CoinJoin. Even a failed attempt can have used a commitment. For a previously used wallet, use [Restore Commitment History](#restore-commitment-history) instead. Recovery from seed alone cannot reconstruct it. See [JoinMarket's commitment-history recovery guidance](https://github.com/joinmarket-ng/joinmarket-ng/blob/0.45.0/taker/README.md#commitment-history-and-recovery).

- **Precondition:** at least one wallet already exists in Jam and the history file is missing.
- **What it changes:** runs `jm-taker init-commitment-history` against the data directory, in a temporary container. Jam does not restart.
- **Cost:** seconds.
- **Confirmation:** required by the action's input validation. Starting empty after previous use can link CoinJoin attempts.
- **Repeat safety:** the action is disabled when the file exists, even if it is empty. The command never replaces an existing file.
- **Outputs:** a confirmation message.

Earning, receiving and direct sends do not read the history and work without it.

### Restore Commitment History

Installs an uploaded `commitments.json` as the history, for a wallet that sent CoinJoins from the old Jam or another JoinMarket. The old JoinMarket and JoinMarket NG share the file format.

- **Input:** up to 16 MiB, with acknowledgement that the file is the latest trusted history for the wallets being restored and was copied while the old service was stopped. The format does not identify those wallets.
- **Precondition:** no history file exists. Restore before generating a wallet in Jam; the action cannot replace the history JoinMarket creates for it.
- **What it changes:** each upload is staged separately in `restore/` on the `main` volume. The action validates and installs the same bytes, then removes its own upload. A later form open removes abandoned uploads older than a day. Jam does not restart.
- **Rejects:** invalid history, including a zero-byte file or a history marked `generated_wallets_only`. Use a complete backup with its wallet authorization records for a generated-only history.
- **Repeat safety:** disabled when the file exists, and it never replaces one.

## Tasks

Two tasks, and one of them appears on another service's page.

| Task            | Raised on | Severity   | Raised when                                        | Cleared when                                                                      |
| --------------- | --------- | ---------- | -------------------------------------------------- | --------------------------------------------------------------------------------- |
| Create Password | this      | `critical` | At init, while no password is set                  | The action runs                                                                   |
| Auto-Configure  | Bitcoin   | `critical` | Bitcoin has pruning enabled or its wallet disabled | Bitcoin is archival with its wallet enabled; it returns if either setting changes |

The Bitcoin task is `critical` there, not here, and nothing on Bitcoin's page explains which service asked for it. It carries the setting itself, so accepting it applies the change — but note what that change costs: turning pruning off on a node that was pruned means re-downloading the chain.

## Health Checks

Two checks, and the second exists because the first cannot be trusted alone.

| Check                           | Method                                              |
| ------------------------------- | --------------------------------------------------- |
| `jam` "Web Interface"           | Port 80 is listening                                |
| `jmwalletd` "JoinMarket Daemon" | An authenticated request to the wallet daemon's API |

**nginx accepts connections before the JoinMarket daemon is up**, so the web-interface check reports healthy while the API behind it is still starting — which is exactly the window where the interface loads but nothing in it works. The second check probes the daemon directly and is the one to read when Jam is reachable but unresponsive.

## Backups and Restore

The package backs up `main` except for pending history uploads. No dump step.

- **Included:** JoinMarket's wallets and state, including `cmtdata/commitments.json` and `cmtdata/generated-wallets/` when present, and `store.json` with the login password.
- **Excluded:** the `restore/` staging directory and the `tor` volume, which holds only the bundled Tor daemon's consensus cache.
- **Restore:** the password and any commitment history come back from the backup. A backup with no history does not block startup. Bitcoin must be present, archival, and synced with its wallet enabled before Jam is usable again.

## Limitations and Differences

1. **Bitcoin must be archival with its wallet enabled.** JoinMarket needs Bitcoin's descriptor-wallet RPCs and rescans from genesis on wallet import, which a pruned node refuses — hence the task on Bitcoin.
2. **The service will not start without a password**, by design rather than defaulting to one.
3. **Jam runs its own Tor daemon** rather than using the StartOS Tor service, and its state is not backed up.
4. **The login username is fixed at `jam`.** Only the password is configurable, and only by regenerating it.
5. **The web UI can be up before JoinMarket is.** Read the second health check, not the first.
6. **No riscv64 build.** x86_64 and aarch64 only.
7. **A wallet without valid commitment history cannot send a CoinJoin.** This includes wallets from earlier releases and seed recoveries with no history. See [Initialize Commitment History](#initialize-commitment-history).
8. **Automatically created history admits only wallets generated in that data directory.** A different recovered seed cannot use that history. Neither action can replace it, so a used wallet's history has to be restored before a wallet is generated here.

---

## Quick Reference for AI Consumers

```yaml
package_id: jam-v2
image: ghcr.io/joinmarket-webui/jam-standalone-ng
architectures:
  - x86_64
  - aarch64
subcontainers:
  - jam-sub
volumes:
  main: ./data → /root/.joinmarket-ng (store.json sits at the volume root, unmounted)
  tor: /var/lib/tor
file_models:
  - store.json
  - data/cmtdata/commitments.json # presence only
startos_managed_env_vars:
  - APP_USER
  - APP_PASSWORD
  - WAIT_FOR_BITCOIND
  - BITCOIN__RPC_URL
  - BITCOIN__RPC_COOKIE_FILE
dependencies:
  - bitcoind # required, archival; its public volume mounted read-only at /mnt/bitcoind
interfaces:
  ui: { type: ui, port: 80 }
actions:
  - set-password # renames itself to "Create Password" when unset
  - init-commitment-history # disabled once cmtdata/commitments.json exists
  - restore-commitment-history # file upload; disabled once cmtdata/commitments.json exists
tasks:
  - { action: set-password, severity: critical }
  - { action: autoconfig, severity: critical } # on bitcoind: pruning off, wallet enabled
health_checks:
  - jam # displayed "Web Interface"
  - jmwalletd # displayed "JoinMarket Daemon"
```
