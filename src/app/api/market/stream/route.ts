import { NextRequest } from "next/server";
import { resolveTradingViewSymbol, tvQuoteHub } from "@/lib/tvRealtimeFeed";
import { inferSymbolDecimals } from "@/lib/realMarketServer";
import { roundTo } from "@/lib/marketData";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const symbolsParam = req.nextUrl.searchParams.get("symbols") ?? "XAUUSD";
  const requestedSymbols = symbolsParam
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .slice(0, 30);

  // Map tvSymbol -> list of client app symbols subscribing to it
  const tvToClient = new Map<string, string[]>();
  const tvSymbols: string[] = [];

  for (const sym of requestedSymbols) {
    const tvSym = resolveTradingViewSymbol(sym);
    const list = tvToClient.get(tvSym) ?? [];
    if (!list.includes(sym)) list.push(sym);
    tvToClient.set(tvSym, list);
    if (!tvSymbols.includes(tvSym)) tvSymbols.push(tvSym);
  }

  tvQuoteHub.subscribe(tvSymbols);

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      let closed = false;

      const sendEvent = (payload: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        } catch {
          closed = true;
        }
      };

      const emitQuote = (tvSym: string, q: ReturnType<typeof tvQuoteHub.getQuote>) => {
        if (!q || q.lp == null) return;
        const targets = tvToClient.get(tvSym);
        if (!targets?.length) return;
        for (const sym of targets) {
          const dec = inferSymbolDecimals(sym, q.lp);
          sendEvent({
            symbol: sym,
            price: roundTo(q.lp, dec),
            bid: q.bid != null ? roundTo(q.bid, dec) : undefined,
            ask: q.ask != null ? roundTo(q.ask, dec) : undefined,
            open: q.open != null ? roundTo(q.open, dec) : undefined,
            high: q.high != null ? roundTo(q.high, dec) : undefined,
            low: q.low != null ? roundTo(q.low, dec) : undefined,
            change: q.change != null ? roundTo(q.change, dec) : undefined,
            changePercent: q.changePercent != null ? roundTo(q.changePercent, 2) : undefined,
            volume: q.volume != null ? Math.round(q.volume) : undefined,
            ts: q.updatedAt,
          });
        }
      };

      // Immediately push any cached live quotes so client syncs with zero delay
      for (const tvSym of tvSymbols) {
        const existing = tvQuoteHub.getQuote(tvSym);
        if (existing) emitQuote(tvSym, existing);
      }

      const unsubscribe = tvQuoteHub.onTick((q) => {
        if (tvToClient.has(q.tvSymbol)) {
          emitQuote(q.tvSymbol, q);
        }
      });

      const heartbeat = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(": keep-alive\n\n"));
        } catch {
          closed = true;
        }
      }, 15000);

      req.signal.addEventListener("abort", () => {
        closed = true;
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
