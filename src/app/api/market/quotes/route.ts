import { NextRequest, NextResponse } from "next/server";
import { getAllRealQuotes, getDynamicRealQuote } from "@/lib/realMarketServer";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const extraParam = req.nextUrl.searchParams.get("extra") ?? "";
    const extraSymbols = extraParam
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .slice(0, 12);

    const [base, extraResults] = await Promise.all([
      getAllRealQuotes(),
      Promise.all(
        extraSymbols.map(async (sym) => ({
          sym,
          quote: await getDynamicRealQuote(sym),
        }))
      ),
    ]);

    const mergedTickers = { ...base.tickers };
    for (const item of extraResults) {
      if (item.quote && !mergedTickers[item.sym]) {
        mergedTickers[item.sym] = item.quote;
      }
    }

    const count = Object.keys(mergedTickers).length;
    if (count === 0) {
      return NextResponse.json(
        { error: "Upstream market feeds temporarily unreachable", tickers: {}, sources: [] },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        ...base,
        tickers: mergedTickers,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (err) {
    console.error("Quotes API error:", err);
    return NextResponse.json({ error: "Failed to fetch live quotes" }, { status: 500 });
  }
}
