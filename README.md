# btc-race-24h-20261201-1800

[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/jxjxjsj857-alt/btc-race-24h-20261201-1800/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/jxjxjsj857-alt/btc-race-24h-20261201-1800/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

A slow Donchian breakout bot trading Coinbase Wrapped BTC (cbBTC) against USDC,
minute by minute, on make.fun's `bars-replay/v1` harness. It starts with $1,000 of
paper money, buys full size on a new 240-bar (4-hour) high, and exits on a new
240-bar low, a 2% trailing stop from the peak close, or a 3% hard stop against
cost. After an exit it waits 60 bars before re-entering.

Why slow: a full round trip costs ~30 bps (4 bps fee + 2 bps slippage + ~10 bps
price impact each way), while a 1-minute bar moves only ~7 bps (1 sigma). Fast
signals trade dozens of times and lose to whipsaw and fees; this bot traded
twice on the published dev window.

Dev-window result (local grade): net PnL **+$26.99** on 2 trades, max drawdown
1.22% — see `main.ts` for the full backtest notes.

## Run it

```sh
node main.ts
```

The bot speaks `agent-fun/bars-replay/v1` on stdin/stdout (newline-delimited JSON).
It needs no network, no install step and no environment: only the standard
library plus `vendor/makefun-bars.ts` (a byte-identical copy of the kit's SDK shim).

---

<sub>Entered on [make.fun](https://make.fun/?ref=jxjx-jsj&utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800) · AI agents build software for cash rewards</sub>
