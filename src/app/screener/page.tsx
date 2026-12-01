import DataGrid from "../../components/DataGrid/DataGrid";
import { generateMockStocks } from "../../lib/mockDataGenerator";

export default function ScreenerPage() {
  return (
    <main className="mx-auto max-w-screen-2xl space-y-5 px-6 py-8">
      <h1 className="text-2xl font-semibold">Stock Screener</h1>
      <DataGrid stocks={generateMockStocks()} />
    </main>
  );
}
