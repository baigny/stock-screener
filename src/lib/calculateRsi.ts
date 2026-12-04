export default function calculateRsi(closes: readonly number[], period = 14) {
  let gain = 0;
  let loss = 0;
  return closes.map((close, index) => {
    if (index === 0) return undefined;
    const change = close - closes[index - 1];
    const up = Math.max(change, 0);
    const down = Math.max(-change, 0);
    if (index <= period) {
      gain += up / period;
      loss += down / period;
    } else {
      gain = (gain * (period - 1) + up) / period;
      loss = (loss * (period - 1) + down) / period;
    }
    if (index < period) return undefined;
    if (gain + loss === 0) return 50;
    return (100 * gain) / (gain + loss);
  });
}
