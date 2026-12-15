import { NextRequest, NextResponse } from "next/server";
import {
  fetchBinanceOrderBook,
  fetchCoinbaseOrderBook,
  fetchSwissquoteBBO,
  inferSymbolDecimals,
} from "@/lib/realMarketServer";
import { resolveTradingViewSymbol, tvQuoteHub } from "@/lib/tvRealtimeFeed";
import { roundTo } from "@/lib/marketData";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const symbol = req.nextUrl.searchParams.get("symbol") ?? "XAUUSD";
    const decimals = inferSymbolDecimals(symbol);

    // 1. Native real Coinbase Exchange L2 Order Book for Coinbase crypto pairs
    const coinbasePairs = new Set(["BTC-USD", "ETH-USD", "SOL-USD", "XRP-USD"]);
    if (coinbasePairs.has(symbol)) {
      const ob = await fetchCoinbaseOrderBook(symbol, decimals);
      if (ob) {
        return NextResponse.json({
          symbol,
          source: "Coinbase L2 Order Book",
          updatedAt: Date.now(),
          ...ob,
        });
      }
    }

    // 2. Native real Binance Spot L2 Order Book for PAXGUSDT & *USDT pairs
    const cleanPair = symbol.startsWith("BINANCE:") ? symbol.slice(8) : symbol;
    if (cleanPair === "PAXGUSDT" || /^[A-Z0-9]{2,14}USDT$/i.test(cleanPair)) {
      const ob = await fetchBinanceOrderBook(cleanPair.toUpperCase(), 10, decimals);
      if (ob) {
        return NextResponse.json({
          symbol,
          source: "Binance L2 Order Book",
          updatedAt: Date.now(),
          ...ob,
        });
      }
    }

    // 3. Real Institutional Multi-Tier BBO for OTC Spot Metals & FX (never fake PRNG or futures perp depth!)
    const upper = symbol.toUpperCase();
    const sqPair: [string, string] | null = upper.includes("XAUUSD") || upper === "TVC:GOLD"
      ? ["XAU", "USD"]
      : upper.includes("XAUEUR")
        ? ["XAU", "EUR"]
        : upper.includes("XAUGBP")
          ? ["XAU", "GBP"]
          : upper.includes("XAGUSD")
            ? ["XAG", "USD"]
            : upper.includes("EURUSD")
              ? ["EUR", "USD"]
              : upper.includes("GBPUSD")
                ? ["GBP", "USD"]
                : upper.includes("USDJPY")
                  ? ["USD", "JPY"]
                  : null;

    const tvSym = resolveTradingViewSymbol(symbol);
    tvQuoteHub.subscribe([tvSym]);
    const [sq, tvQ] = await Promise.all([
      sqPair ? fetchSwissquoteBBO(sqPair[0], sqPair[1]) : Promise.resolve(null),
      Promise.resolve(tvQuoteHub.getQuote(tvSym)),
    ]);

    const tiers = [];
    if (tvQ?.bid != null && tvQ?.ask != null && tvQ.bid > 0 && tvQ.ask >= tvQ.bid) {
      tiers.push({
        venue: `${tvSym.split(":")[0]} · Live BBO`,
        bid: roundTo(tvQ.bid, decimals),
        ask: roundTo(tvQ.ask, decimals),
        mid: roundTo((tvQ.bid + tvQ.ask) / 2, decimals),
        spread: roundTo(tvQ.ask - tvQ.bid, Math.max(decimals, 2)),
      });
    }
    if (sq?.tiers?.length) {
      for (const t of sq.tiers) {
        tiers.push({
          venue: t.venue,
          bid: roundTo(t.bid, decimals),
          ask: roundTo(t.ask, decimals),
          mid: roundTo(t.mid, decimals),
          spread: roundTo(t.spread, Math.max(decimals, 2)),
        });
      }
    }

    if (tiers.length > 0) {
      return NextResponse.json({
        symbol,
        source: "Institutional Spot BBO",
        bbo: tiers[0],
        tiers,
        updatedAt: Date.now(),
      });
    }

    return NextResponse.json({
      symbol,
      source: "Live Quote Only",
      tiers: [],
      updatedAt: Date.now(),
    });
  } catch (err) {
    console.error("Orderbook API error:", err);
    return NextResponse.json({ error: "Failed to fetch orderbook" }, { status: 500 });
  }
}
