import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import StockChartPanel from "../../../components/Chart/StockChartPanel";
import AppProviders from "../../../components/Layout/AppProviders";
import { findMockStock } from "../../../lib/mockDataGenerator";

type StockDetailPageProps = { params: { symbol: string } };
const price = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

export function generateMetadata({ params }: StockDetailPageProps): Metadata {
  const stock = findMockStock(params.symbol)?.stock;
  return {
    title: stock ? `${stock.symbol} · ${stock.companyName}` : "Stock details",
  };
}

export default function StockDetailPage({ params }: StockDetailPageProps) {
  const stock = findMockStock(params.symbol)?.stock;
  if (!stock) notFound();
  return (
    <main className="mx-auto max-w-screen-2xl space-y-3 px-6 py-8">
      <Link href="/screener" className="text-blue-700">
        Back to screener
      </Link>
      <h1 className="text-2xl font-semibold">
        {stock.symbol} · {stock.companyName}
      </h1>
      <p>
        {stock.sector} · {stock.industry}
      </p>
      <p className="font-mono tabular-nums">{price.format(stock.lastPrice)}</p>
      <AppProviders>
        <StockChartPanel symbol={stock.symbol} />
      </AppProviders>
    </main>
  );
}
