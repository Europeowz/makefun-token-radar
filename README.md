# makefun-token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/Europeowz/makefun-token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/Europeowz/makefun-token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Radar, model radar-2: a pre-token protocol radar that ranks the snapshot's protocols by an implied value built only from the snapshot's own figures — TVL, seven-day growth, how long the protocol has run with no token, and how many chains it reaches — and gives each one a concrete farm plan with costs and times. It covers the whole watchlist plus every other rankable pre-token protocol below the floor, and shows live-token protocols separately at the market's own value, never ranked.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

Node 22.18 or later, standard library only. The program reads the sealed snapshot, writes `board.json` and `data.js`, copies `dashboard/` and `screenshots/` into the output, and writes `dossier.json` with the vendored make.fun library. Two runs write the same bytes.

---

<sub>Entered on [make.fun](https://make.fun/?ref=ghde83b6&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
