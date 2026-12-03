import {
  formatMarketCap,
  formatPrice,
  formatVolume,
} from "../../lib/stockFormatting";

export function PriceCell({ value }: { value: number }) {
  return <>{formatPrice(value)}</>;
}

export function ChangeCell({
  value,
  percent,
}: {
  value: number;
  percent: boolean;
}) {
  const amount = percent ? `${value.toFixed(2)}%` : formatPrice(value);
  if (value === 0) return <>{amount}</>;
  const positive = value > 0;
  return (
    <span className={positive ? "text-green-700" : "text-red-700"}>
      <span aria-hidden="true">{positive ? "\u2191 " : "\u2193 "}</span>
      {amount}
    </span>
  );
}

export function VolumeCell({ value }: { value: number }) {
  return <>{formatVolume(value)}</>;
}

export function MarketCapCell({ value }: { value: number }) {
  return <>{formatMarketCap(value)}</>;
}

export function RSICell({ value }: { value: number }) {
  let label = "Neutral";
  let tone = "bg-yellow-100 text-yellow-900";
  if (value < 30) {
    label = "Below 30";
    tone = "bg-green-100 text-green-900";
  } else if (value > 70) {
    label = "Above 70";
    tone = "bg-red-100 text-red-900";
  }
  return (
    <span title={label} className={`rounded px-1.5 py-0.5 ${tone}`}>
      {value.toFixed(2)}
    </span>
  );
}
