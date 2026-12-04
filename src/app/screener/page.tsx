import AppProviders from "../../components/Layout/AppProviders";
import StockResults from "../../components/DataGrid/StockResults";
import { LAST_SESSION } from "../../lib/ohlcvGenerator";

const snapshot = new Date(LAST_SESSION * 1000).toISOString().slice(0, 10);

export default function ScreenerPage() {
  return (
    <main className="mx-auto flex h-dvh max-w-[1800px] flex-col overflow-hidden px-3 pb-3 pt-4 sm:px-6 sm:pb-5 sm:pt-5">
      <header className="mb-3 shrink-0 sm:mb-4">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
          Stock Screener
        </h1>
        <p className="text-xs text-slate-600">
          Simulated data snapshot <time dateTime={snapshot}>{snapshot}</time>
        </p>
      </header>
      <AppProviders>
        <StockResults />
      </AppProviders>
    </main>
  );
}
