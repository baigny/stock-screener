import type { OHLCV } from "../types/chart";

export const LAST_SESSION = Date.UTC(2026, 10, 27) / 1000;

export function seededRandom(seed: number) {
  const modulus = 4294967296;
  let state = ((seed % modulus) + modulus) % modulus;
  return () => {
    state = (1664525 * state + 1013904223) % modulus;
    return state / modulus;
  };
}

export function round2(value: number) {
  return Math.round(value * 100) / 100;
}

function sessionVolume(average: number, noise: number, change: number) {
  const magnitude = Math.abs(change);
  return Math.round(
    average * (0.65 + noise * 0.65 + magnitude * 18 + magnitude ** 3 * 8500),
  );
}

export function generateOHLCV(
  seed: number,
  startPrice: number,
  volatility: number,
  averageVolume: number,
  sessions = 252,
): OHLCV[] {
  const dates: number[] = [];
  for (let time = LAST_SESSION; dates.length < sessions; time -= 86400) {
    const day = new Date(time * 1000).getUTCDay();
    if (day !== 0 && day !== 6) dates.push(time);
  }
  const anchorCount = Math.min(252, sessions);
  const random = seededRandom(seed);
  const earlierRandom = seededRandom(seed + 901);
  let close = startPrice;
  const candles = dates
    .slice(0, anchorCount)
    .reverse()
    .map((time) => {
      const open = close;
      const change = (random() + random() - 1) * volatility;
      close = Math.max(0.01, round2(open * (1 + change)));
      return {
        time,
        open,
        close,
        high: round2(Math.max(open, close) * (1 + (random() * volatility) / 2)),
        low: Math.max(
          0.01,
          round2(Math.min(open, close) * (1 - (random() * volatility) / 2)),
        ),
        volume: sessionVolume(averageVolume, random(), change),
      };
    });
  let earlierClose = startPrice;
  const earlier = dates.slice(anchorCount).map((time) => {
    const end = earlierClose;
    const change = (earlierRandom() + earlierRandom() - 1) * volatility;
    const open = Math.max(0.01, round2(end / (1 + change)));
    earlierClose = open;
    return {
      time,
      open,
      close: end,
      high: round2(
        Math.max(open, end) * (1 + (earlierRandom() * volatility) / 2),
      ),
      low: Math.max(
        0.01,
        round2(Math.min(open, end) * (1 - (earlierRandom() * volatility) / 2)),
      ),
      volume: sessionVolume(averageVolume, earlierRandom(), change),
    };
  });
  return [...earlier.reverse(), ...candles];
}
