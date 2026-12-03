const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const decimals = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

export const formatPrice = (value: number) => inr.format(value);

export function formatVolume(value: number) {
  const absolute = Math.abs(value);
  if (absolute >= 10000000) return `${decimals.format(value / 10000000)}Cr`;
  if (absolute >= 100000) return `${decimals.format(value / 100000)}L`;
  if (absolute >= 1000) return `${decimals.format(value / 1000)}K`;
  return decimals.format(value);
}

export const formatMarketCap = (crores: number) =>
  `${decimals.format(crores)} Cr`;
