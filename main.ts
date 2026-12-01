// btc-race-24h-20261201-1800: a slow Donchian breakout bot for cbBTC (CBBTC/USDC).
//
// Why this shape (validated on the published dev window, 1,440 one-minute bars):
//   - A full round trip costs ~30 bps (4 bps fee + 2 bps slippage + ~10 bps price
//     impact each way at this pool's depth), while a 1-minute bar moves only ~7 bps
//     (1 sigma). Fast signals (EMA 8/21 cross, 1-minute momentum) trade ~70 times on
//     the dev window and lose ~$100 to whipsaw and fees. Only slow, rare trades win.
//   - Buy-and-hold makes +$25.25 on the dev window but keeps the whole -1.3% early
//     dip and would lose ~$32 on a falling window of the same shape.
//   - This bot waits for a new 240-bar (4-hour) high, buys full size, and exits on a
//     new 240-bar low, a 2% trailing stop from the peak close, or a 3% hard stop
//     against cost. After an exit it waits 60 bars before it may re-enter, so a
//     falling market cannot churn it through repeated false breakouts.
//   - Dev-window result (own backtest, same fill model as the rules): net PnL
//     +$26.99 on 2 trades (1 buy, 1 sell), max drawdown 1.22%. On the dev window
//     time-reversed (a falling market of the same shape) it loses only $11.37 on 2
//     trades, against buy-and-hold's -$32.55. On the flat last 12 hours it loses
//     $10.69 on 1 round trip; the margin-free breakout is kept on purpose, because
//     an entry that never trades fails the race guardrail (min 1 trade) and ranks
//     below every entry that meets it, whatever its PnL.
//
// Determinism: the bot is a pure function of the closes it has seen. No wall clock,
// no environment, no randomness. All comparisons on raw integer price units are
// exact in float64 (prices < 2^53, products < 2^53), so two executions on the same
// bars produce the same orders byte for byte.

import { runBars, type BarsState, type BuyInput, type SellInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
/** Donchian lookback in bars (240 minutes = 4 hours). */
const LOOKBACK = 240;
/** Bars to wait after an exit before a re-entry is allowed. */
const COOLDOWN_BARS = 60;
/** Trailing stop: exit when the close falls this far below the peak close (bps). */
const TRAIL_BPS = 200;
/** Hard stop: exit when the position is worth this far below its cost (bps). */
const STOP_BPS = 300;
/** Max slippage vs the latest close, in bps (fills sit ~12-20 bps above it). */
const MAX_SLIPPAGE_BPS = 100;

/** Closes seen so far, raw price units, oldest first. */
const closes: number[] = [];
/** 0-based index of the CBBTC bar being answered. */
let barIndex = 0;
/** Bar index of the last exit decision (-1e9 = never). */
let lastExit = -1e9;
/** Highest close seen while holding the current position (raw units). */
let peakClose = 0;

function windowExtremes(): { hi: number; lo: number } {
  let hi = -Infinity;
  let lo = Infinity;
  const start = closes.length - LOOKBACK;
  for (let i = start; i < closes.length; i++) {
    const c = closes[i]!;
    if (c > hi) hi = c;
    if (c < lo) lo = c;
  }
  return { hi, lo };
}

await runBars({
  onBatch(state: BarsState, batch) {
    // Only a batch that carries a fresh CBBTC bar is a decision point. A minute
    // the recorder missed has no CBBTC bar; acting on the stale latest bar
    // would duplicate a close into the lookback window.
    const bar = batch.bars.find((b) => b.symbol === SYMBOL);
    if (bar === undefined) return [];

    const c = Number(bar.c);
    const held = state.positions.get(SYMBOL);
    const orders: (BuyInput | SellInput)[] = [];

    if (!state.warmingUp && closes.length >= LOOKBACK) {
      const { hi, lo } = windowExtremes();
      if (held !== undefined) {
        if (c > peakClose) peakClose = c;
        const value = state.value(SYMBOL, held.qty);
        const trailHit = c * 10000 <= peakClose * (10000 - TRAIL_BPS);
        const stopHit = value * 10000n <= held.cost * BigInt(10000 - STOP_BPS);
        if (c <= lo || trailHit || stopHit) {
          orders.push({ side: 'sell', symbol: SYMBOL, qty: held.qty, max_slippage_bps: MAX_SLIPPAGE_BPS });
          lastExit = barIndex;
          peakClose = 0;
        }
      } else if (barIndex - lastExit >= COOLDOWN_BARS && c >= hi) {
        if (state.cash > 0n) {
          orders.push({ side: 'buy', symbol: SYMBOL, notional_quote_units: state.cash, max_slippage_bps: MAX_SLIPPAGE_BPS });
          peakClose = c;
        }
      }
    }

    closes.push(c);
    barIndex++;
    return orders;
  },
});
