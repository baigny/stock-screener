type StockDetailPageProps = {
  params: { symbol: string };
};

export default function StockDetailPage({ params }: StockDetailPageProps) {
  return (
    <main className="mx-auto max-w-screen-2xl px-6 py-8">
      <h1 className="text-2xl font-semibold">{params.symbol}</h1>
    </main>
  );
}
