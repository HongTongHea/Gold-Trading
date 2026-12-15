import { NextRequest, NextResponse } from "next/server";
import { getRealCandles } from "@/lib/realMarketServer";
import { Timeframe } from "@/types/trading";

export const dynamic = "force-dynamic";

const VALID_TIMEFRAMES = new Set<Timeframe>(["1m", "5m", "15m", "1H", "4H", "1D", "1W"]);

export async function GET(req: NextRequest) {
  try {
    const symbol = req.nextUrl.searchParams.get("symbol") ?? "XAUUSD";
    const tfParam = (req.nextUrl.searchParams.get("timeframe") ?? "15m") as Timeframe;
    const timeframe: Timeframe = VALID_TIMEFRAMES.has(tfParam) ? tfParam : "15m";

    const data = await getRealCandles(symbol, timeframe);
    if (!data || data.candles.length === 0) {
      return NextResponse.json(
        { error: `No real candle data available for ${symbol} (${timeframe})` },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        symbol,
        timeframe,
        source: data.source,
        candles: data.candles,
        updatedAt: Date.now(),
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (err) {
    console.error("Candles API error:", err);
    return NextResponse.json({ error: "Failed to fetch candles" }, { status: 500 });
  }
}
