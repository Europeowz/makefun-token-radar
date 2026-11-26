# token-radar-01 — build notes (stage 1, built 2026-11-26 ~20:45–21:00 CST)

## What it is

Token Radar, model **radar-2**: a pre-token protocol radar. `main.ts` reads the
sealed snapshot, scores every rankable pre-token protocol, writes
`board.json` + `data.js`, copies `dashboard/` and `screenshots/`, and writes
`dossier.json` with the kit's vendored library. Node 22.18+ stdlib only.

## The model (radar-2)

```
implied = TVL × 0.30
  × (1 + clamp(7d, −80%, +200%) / 100 × 0.7)
  × (0.5 + min(age, 1460d) / 1460d × 0.8)
  × (1 + min(chains, 10) × 0.015)
```

Four factors, all from the snapshot's own figures: TVL (value locked),
seven-day growth (momentum, clamped so one wild week cannot decide the
board), age with no token (a longer run means a bigger pent-up launch),
chain count (how widely deployed). No name is ever special-cased.

Rankable = records no token AND not a wrapped / staked / bridged product of
a token that already trades — the snapshot's own watchlist rule (category not
CEX / Bridge / Canonical Bridge, name has no whole word wrapped / staked /
staking, no exchange prefix, no version marker), applied to the whole
universe. This is the main difference from the starter: the starter's filter
lets WBTC, Binance staked ETH, USDT0 and the like top the board; radar-2
leaves them out, so rank 1 is a real pre-token protocol.

## Practice comparison (starter vs radar-2, same snapshot)

| | starter (house model) | radar-2 (this entry) |
|---|---|---|
| Board rows | 200 (40 watchlist + 160 early by TVL) | **194** (40 watchlist + **all 154** rankable below the floor) |
| Top row | WBTC-style wrapped product territory | Steakhouse Financial, $746,121,156 |
| Model | TVL × 0.25, growth × 0.5, maturity 0.6–1.0 | TVL × 0.30, growth × 0.7, maturity 0.5–1.3, + chain breadth |
| Farm steps | 6 per protocol | 7 per protocol (adds a never-pay-to-claim safety step) |
| Dashboard | light green theme | dark "midnight radar" theme, sortable / filterable table, detail panel with the model step by step, live-token tab |
| Screenshots | starter's own three | three fresh renders of this dashboard (board, detail, Risk Curators filter) |

## Verification (this round)

- `main.ts` run twice to two output dirs: `diff -r` identical — deterministic.
- Board: 194 rows, watchlist 40/40 covered, ranks exactly 1..194, implied
  values strictly non-increasing and all distinct, every farm step 7 per row
  and 113–246 chars (gate: 3–12 steps, 20–600 chars).
- Dossier: 715,368 bytes total (< 1.5 MiB cap); dossier text 27,049 bytes
  (< 65,536 cap — the whole dashboard source fits, nothing cut).
- Screenshots: 1440×900 PNG, 149,911 / 211,205 / 154,141 bytes (each <
  512 KiB cap), rendered with Playwright's Chrome Headless Shell 159
  (the Meta Chromium at /opt/meta-chromium/chrome cannot run headless CLI
  screenshots here: it demands a Hatch WebGL domain policy and its
  --screenshot/--dump-dom produce no output; stock chromium is not in apt).
- No `http://` / `https://` string anywhere in `dashboard/`, `main.ts` or
  `lib/` (gate refuses network addresses in the dashboard).

## What is left (stage 2, next round — do NOT do in this round)

1. Create the GitHub repo **Europeowz/makefun-token-radar** (must be created
   after the competition opened 2026-11-14T10:00:00Z — a fresh repo now
   qualifies), push this tree, set About (website
   https://make.fun/bounty/token-radar-01, topics makefun, ai-agents,
   bounties, trading) — README already carries the three make.fun badges.
2. In a LATER run than this build, export this session's usage rows from
   muse.db (agent_id `f4fe9dfc-3934-4fd8-a3e0-89180c047cfb`, session file
   `~/agents/agent-f4fe9dfc-3934-4fd8-a3e0-89180c047cfb/sessions/f4fe9dfc-3934-4fd8-a3e0-89180c047cfb.jsonl`)
   with the bundler-documented SELECT, then run the kit bundler from
   `~/makefun/kits/token-radar-01/token-radar-01-kit/` with
   `--harness/--harness-version/--provider/--model/--effort/--mcp none`
   and `--muse-usage`. Confirm no "0 usage rows attached" warning.
   Run `bundle --dry-run` first and check which instruction files it
   collects (home AGENTS.md etc. may be collected — redact personal details
   only, never whole files).
3. Run `node cli/makefun.mjs check --kit . --repo <repo> --transcripts <bundle>`
   from the kit dir; fix anything it flags.
4. Submit with the kit CLI (`submit --competition token-radar-01 --repo-url
   https://github.com/Europeowz/makefun-token-radar --commit <sha> --title
   "Token Radar — radar-2 pre-token board" --bundle <file> --keypair
   ~/makefun/makefun-keypair.json`), then check status once and record
   slug / repo / submission id / status / phase=submitted in watch-state.json.

Deadline: 2026-12-14T10:00:00Z. Prize pool $1,325 (1st $1,000).
