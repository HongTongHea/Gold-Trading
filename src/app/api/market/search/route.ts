import { NextRequest, NextResponse } from "next/server";
import { SearchCategoryTab, SearchSymbolResult } from "@/types/trading";
import { tvLogoUrl, tvSourceLogoUrl } from "@/lib/symbolLogos";

export const dynamic = "force-dynamic";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

// Gold & multi-broker real feeds (each resolves to its own real live feed!)
const CURATED_GOLD_FEEDS: SearchSymbolResult[] = [
  {
    id: "XAUUSD",
    symbol: "XAUUSD",
    dataSymbol: "XAUUSD",
    name: "Gold / U.S. Dollar (Spot)",
    exchange: "Commodities",
    assetType: "COMMODITY SPOT",
    tabCategory: "Futures",
    marketCategory: "Commodities",
    decimals: 2,
    source: "TradingView",
    isGold: true,
  },
  {
    id: "VANTAGE:XAUUSD",
    symbol: "XAUUSD",
    dataSymbol: "VANTAGE:XAUUSD",
    name: "Gold US Dollar",
    exchange: "Vantage",
    assetType: "COMMODITY CFD",
    tabCategory: "Futures",
    marketCategory: "Commodities",
    decimals: 2,
    source: "TradingView",
    isGold: true,
  },
  {
    id: "OANDA:XAUUSD",
    symbol: "XAUUSD",
    dataSymbol: "OANDA:XAUUSD",
    name: "Gold",
    exchange: "OANDA",
    assetType: "COMMODITY CFD",
    tabCategory: "Futures",
    marketCategory: "Commodities",
    decimals: 3,
    source: "TradingView",
    isGold: true,
  },
  {
    id: "FOREXCOM:XAUUSD",
    symbol: "XAUUSD",
    dataSymbol: "FOREXCOM:XAUUSD",
    name: "Gold / U.S. Dollar",
    exchange: "FOREXCOM",
    assetType: "COMMODITY CFD",
    tabCategory: "Futures",
    marketCategory: "Commodities",
    decimals: 3,
    source: "TradingView",
    isGold: true,
  },
  {
    id: "TVC:GOLD",
    symbol: "GOLD",
    dataSymbol: "TVC:GOLD",
    name: "Gold Spot",
    exchange: "TVC",
    assetType: "COMMODITY CFD",
    tabCategory: "Futures",
    marketCategory: "Commodities",
    decimals: 2,
    source: "TradingView",
    isGold: true,
  },
  {
    id: "SWISSQUOTE:XAUUSD",
    symbol: "XAUUSD",
    dataSymbol: "SWISSQUOTE:XAUUSD",
    name: "Gold / U.S. Dollar",
    exchange: "Swissquote",
    assetType: "COMMODITY CFD",
    tabCategory: "Futures",
    marketCategory: "Commodities",
    decimals: 3,
    source: "Swissquote",
    isGold: true,
  },
  {
    id: "CAPITALCOM:XAUUSD",
    symbol: "XAUUSD",
    dataSymbol: "CAPITALCOM:XAUUSD",
    name: "Gold",
    exchange: "Capital.com",
    assetType: "COMMODITY CFD",
    tabCategory: "Futures",
    marketCategory: "Commodities",
    decimals: 2,
    source: "TradingView",
    isGold: true,
  },
  {
    id: "FX:XAUUSD",
    symbol: "XAUUSD",
    dataSymbol: "FX:XAUUSD",
    name: "XAU/USD Spot - Gold",
    exchange: "FXCM",
    assetType: "COMMODITY CFD",
    tabCategory: "Futures",
    marketCategory: "Commodities",
    decimals: 2,
    source: "TradingView",
    isGold: true,
  },
  {
    id: "PEPPERSTONE:XAUUSD",
    symbol: "XAUUSD",
    dataSymbol: "PEPPERSTONE:XAUUSD",
    name: "Gold vs US Dollar",
    exchange: "Pepperstone",
    assetType: "COMMODITY CFD",
    tabCategory: "Futures",
    marketCategory: "Commodities",
    decimals: 2,
    source: "TradingView",
    isGold: true,
  },
  {
    id: "PYTH:XAUUSD",
    symbol: "XAUUSD",
    dataSymbol: "PYTH:XAUUSD",
    name: "GOLD / US DOLLAR",
    exchange: "Pyth",
    assetType: "COMMODITY CRYPTO ORACLE",
    tabCategory: "Crypto",
    marketCategory: "Commodities",
    decimals: 3,
    source: "Pyth",
    isGold: true,
  },
];

const CURATED_OTHER_MARKETS: SearchSymbolResult[] = [
  {
    id: "COMEX:GC1!",
    symbol: "GC1!",
    dataSymbol: "GC1!",
    name: "Gold Futures",
    exchange: "COMEX",
    assetType: "FUTURES",
    tabCategory: "Futures",
    marketCategory: "Commodities",
    decimals: 2,
    source: "Yahoo",
    isGold: true,
  },
  {
    id: "BINANCE:PAXGUSDT",
    symbol: "PAXGUSDT",
    dataSymbol: "PAXGUSDT",
    name: "PAX Gold / TetherUS",
    exchange: "Binance",
    assetType: "CRYPTO",
    tabCategory: "Crypto",
    marketCategory: "Commodities",
    decimals: 2,
    source: "Binance",
    isGold: true,
  },
  {
    id: "COINBASE:BTC-USD",
    symbol: "BTC-USD",
    dataSymbol: "BTC-USD",
    name: "Bitcoin / U.S. Dollar",
    exchange: "Coinbase",
    assetType: "CRYPTO",
    tabCategory: "Crypto",
    marketCategory: "Crypto",
    decimals: 2,
    source: "Coinbase",
  },
  {
    id: "COINBASE:ETH-USD",
    symbol: "ETH-USD",
    dataSymbol: "ETH-USD",
    name: "Ethereum / U.S. Dollar",
    exchange: "Coinbase",
    assetType: "CRYPTO",
    tabCategory: "Crypto",
    marketCategory: "Crypto",
    decimals: 2,
    source: "Coinbase",
  },
  {
    id: "COINBASE:SOL-USD",
    symbol: "SOL-USD",
    dataSymbol: "SOL-USD",
    name: "Solana / U.S. Dollar",
    exchange: "Coinbase",
    assetType: "CRYPTO",
    tabCategory: "Crypto",
    marketCategory: "Crypto",
    decimals: 2,
    source: "Coinbase",
  },
  {
    id: "NASDAQ:NVDA",
    symbol: "NVDA",
    dataSymbol: "NVDA",
    name: "NVIDIA Corporation",
    exchange: "NASDAQ",
    assetType: "STOCK",
    tabCategory: "Stocks",
    marketCategory: "Stocks",
    decimals: 2,
    source: "TradingView",
  },
  {
    id: "NASDAQ:AAPL",
    symbol: "AAPL",
    dataSymbol: "AAPL",
    name: "Apple Inc.",
    exchange: "NASDAQ",
    assetType: "STOCK",
    tabCategory: "Stocks",
    marketCategory: "Stocks",
    decimals: 2,
    source: "TradingView",
  },
  {
    id: "NASDAQ:TSLA",
    symbol: "TSLA",
    dataSymbol: "TSLA",
    name: "Tesla, Inc.",
    exchange: "NASDAQ",
    assetType: "STOCK",
    tabCategory: "Stocks",
    marketCategory: "Stocks",
    decimals: 2,
    source: "TradingView",
  },
  {
    id: "AMEX:SPY",
    symbol: "SPY",
    dataSymbol: "SPY",
    name: "SPDR S&P 500 ETF Trust",
    exchange: "NYSE ARCA",
    assetType: "FUND",
    tabCategory: "Funds",
    marketCategory: "ETFs",
    decimals: 2,
    source: "TradingView",
  },
  {
    id: "AMEX:IWM",
    symbol: "IWM",
    dataSymbol: "IWM",
    name: "iShares Russell 2000 ETF",
    exchange: "NYSE ARCA",
    assetType: "FUND",
    tabCategory: "Funds",
    marketCategory: "ETFs",
    decimals: 2,
    source: "TradingView",
  },
  {
    id: "AMEX:GLD",
    symbol: "GLD",
    dataSymbol: "GLD",
    name: "SPDR Gold Shares",
    exchange: "NYSE ARCA",
    assetType: "FUND",
    tabCategory: "Funds",
    marketCategory: "ETFs",
    decimals: 2,
    source: "TradingView",
  },
  {
    id: "OANDA:EURUSD",
    symbol: "EURUSD",
    dataSymbol: "EURUSD",
    name: "Euro / U.S. Dollar",
    exchange: "OANDA",
    assetType: "FOREX",
    tabCategory: "Forex",
    marketCategory: "Macro",
    decimals: 5,
    source: "TradingView",
  },
  {
    id: "OANDA:GBPUSD",
    symbol: "GBPUSD",
    dataSymbol: "GBPUSD",
    name: "British Pound / U.S. Dollar",
    exchange: "OANDA",
    assetType: "FOREX",
    tabCategory: "Forex",
    marketCategory: "Macro",
    decimals: 5,
    source: "TradingView",
  },
  {
    id: "TVC:DXY",
    symbol: "DXY",
    dataSymbol: "DXY",
    name: "U.S. Dollar Currency Index",
    exchange: "TVC",
    assetType: "INDEX",
    tabCategory: "Indices",
    marketCategory: "Macro",
    decimals: 3,
    source: "TradingView",
  },
  {
    id: "TVC:US10Y",
    symbol: "US10Y",
    dataSymbol: "^TNX",
    name: "U.S. 10-Year Treasury Yield",
    exchange: "TVC",
    assetType: "BOND",
    tabCategory: "Bonds",
    marketCategory: "Macro",
    decimals: 3,
    source: "Yahoo",
  },
];

function stripEm(s: string): string {
  return s.replace(/<\/?em>/gi, "").trim();
}

const TV_SEARCH_TYPE_MAP: Record<SearchCategoryTab, string> = {
  All: "",
  Stocks: "stocks",
  Funds: "funds",
  Futures: "futures",
  Forex: "forex",
  Crypto: "crypto",
  Indices: "index",
  Bonds: "bond",
  Economy: "economic",
  Options: "options",
};

interface TvSymbolItem {
  symbol?: string;
  description?: string;
  type?: string;
  exchange?: string;
  prefix?: string;
  provider_id?: string;
  typespecs?: string[];
  currency_code?: string;
  logoid?: string;
  "base-currency-logoid"?: string;
  "currency-logoid"?: string;
  source_logoid?: string;
  source2?: { name?: string; description?: string };
}

interface TvSearchResponse {
  symbols?: TvSymbolItem[];
}

function resolveDataSymbolFromTv(
  cleanSym: string,
  tvPrefix: string,
  exchange: string,
  tvType: string,
  typespecs: string[]
): { dataSymbol: string; source: SearchSymbolResult["source"]; decimals: number; isGold: boolean } {
  const symU = cleanSym.toUpperCase();
  const prefixU = (tvPrefix || exchange).toUpperCase().replace(/\s+/g, "");
  const isGold =
    symU === "XAUUSD" ||
    symU === "GOLD" ||
    symU === "XAU/USD" ||
    symU.startsWith("XAU") ||
    symU === "GC1!" ||
    symU === "GC=F" ||
    symU === "PAXGUSDT";

  // Map watchlist canonical Coinbase pairs
  if (prefixU === "COINBASE") {
    if (symU === "BTCUSD") return { dataSymbol: "BTC-USD", source: "Coinbase", decimals: 2, isGold: false };
    if (symU === "ETHUSD") return { dataSymbol: "ETH-USD", source: "Coinbase", decimals: 2, isGold: false };
    if (symU === "SOLUSD") return { dataSymbol: "SOL-USD", source: "Coinbase", decimals: 2, isGold: false };
    if (symU === "XRPUSD") return { dataSymbol: "XRP-USD", source: "Coinbase", decimals: 4, isGold: false };
  }

  // Keep each Gold broker's exact real TradingView ticker (OANDA:XAUUSD, VANTAGE:XAUUSD, TVC:GOLD, FOREXCOM:XAUUSD, etc.)
  if (symU === "XAUUSD" || (symU === "GOLD" && (tvType === "cfd" || tvType === "commodity"))) {
    const qualified = prefixU ? `${prefixU}:${symU}` : "XAUUSD";
    const dec = /^(OANDA|FOREXCOM|SWISSQUOTE|SAXO|PYTH)$/i.test(prefixU) ? 3 : 2;
    return {
      dataSymbol: qualified,
      source: prefixU === "PYTH" ? "Pyth" : "TradingView",
      decimals: dec,
      isGold: true,
    };
  }

  if (symU === "PAXGUSDT" && prefixU === "BINANCE") {
    return { dataSymbol: "PAXGUSDT", source: "Binance", decimals: 2, isGold: true };
  }
  if (symU === "GC1!" && prefixU === "COMEX") {
    return { dataSymbol: "GC1!", source: "TradingView", decimals: 2, isGold: true };
  }
  if (symU === "DXY") return { dataSymbol: "DXY", source: "TradingView", decimals: 3, isGold: false };

  // Crypto pairs on Binance
  if ((tvType === "crypto" || typespecs.includes("crypto")) && prefixU === "BINANCE" && symU.endsWith("USDT")) {
    return {
      dataSymbol: symU,
      source: "Binance",
      decimals: /XRP|DOGE|ADA|TRX|SHIB|PEPE/i.test(symU) ? 4 : 2,
      isGold,
    };
  }

  // Preserve exact TradingView EXCHANGE:SYMBOL so ANY global stock, ETF, FX, futures, bond, index, or crypto feed loads 100% real data!
  const qualified = prefixU ? `${prefixU}:${symU}` : symU;
  let decimals = 2;
  if (tvType === "forex") decimals = symU.includes("JPY") ? 3 : 5;
  else if (tvType === "bond") decimals = 3;
  else if (symU === "XAGUSD") decimals = 3;
  else if (symU === "XAUJPY") decimals = 0;

  return { dataSymbol: qualified, source: "TradingView", decimals, isGold };
}

function mapTvItem(item: TvSymbolItem): SearchSymbolResult | null {
  if (!item.symbol) return null;
  const cleanSym = stripEm(item.symbol);
  const cleanDesc = stripEm(item.description || cleanSym);
  const rawExchange = item.source2?.name || item.exchange || "GLOBAL";
  const tvType = (item.type || "").toLowerCase();
  const specs = (item.typespecs ?? []).map((s) => s.toLowerCase());

  // Build exact uppercase asset type badge like "COMMODITY CFD" or "COMMODITY CRYPTO ORACLE"
  const badgeParts: string[] = [];
  if (specs.includes("commodity") || cleanSym.toUpperCase().startsWith("XAU")) {
    badgeParts.push("COMMODITY");
  }
  if (specs.includes("crypto") || tvType === "crypto") {
    badgeParts.push("CRYPTO");
  }
  if (specs.includes("oracle") || rawExchange.toLowerCase().includes("pyth")) {
    badgeParts.push("ORACLE");
  } else if (specs.includes("cfd") || tvType === "cfd") {
    badgeParts.push("CFD");
  } else if (badgeParts.length === 0) {
    badgeParts.push((tvType || "STOCK").toUpperCase());
  }
  const assetType = Array.from(new Set(badgeParts)).join(" ");

  let tabCategory: Exclude<SearchCategoryTab, "All"> = "Stocks";
  let marketCategory: SearchSymbolResult["marketCategory"] = "Stocks";
  if (tvType === "crypto" || specs.includes("crypto")) {
    tabCategory = "Crypto";
    marketCategory = cleanSym.toUpperCase().startsWith("XAU") ? "Commodities" : "Crypto";
  } else if (tvType === "forex") {
    tabCategory = "Forex";
    marketCategory = "Macro";
  } else if (tvType === "futures" || tvType === "cfd" || specs.includes("commodity")) {
    tabCategory = "Futures";
    marketCategory = "Commodities";
  } else if (tvType === "fund" || tvType === "etf") {
    tabCategory = "Funds";
    marketCategory = "ETFs";
  } else if (tvType === "index") {
    tabCategory = "Indices";
    marketCategory = "Macro";
  } else if (tvType === "bond") {
    tabCategory = "Bonds";
    marketCategory = "Macro";
  } else if (tvType === "economic") {
    tabCategory = "Economy";
    marketCategory = "Macro";
  } else if (tvType === "option") {
    tabCategory = "Options";
    marketCategory = "Stocks";
  }

  const tvPrefix = item.prefix || item.exchange || "";
  const resolved = resolveDataSymbolFromTv(cleanSym, tvPrefix, rawExchange, tvType, specs);

  const primaryLogoId = item.logoid || item["base-currency-logoid"];
  const secondaryLogoId =
    item["base-currency-logoid"] && item["currency-logoid"] && tvType === "forex"
      ? item["currency-logoid"]
      : undefined;

  return {
    id: `${rawExchange.toUpperCase()}:${cleanSym.toUpperCase()}`,
    symbol: cleanSym,
    dataSymbol: resolved.dataSymbol,
    name: cleanDesc,
    exchange: rawExchange,
    assetType,
    tabCategory,
    marketCategory,
    decimals: resolved.decimals,
    source: resolved.source,
    isGold: resolved.isGold,
    logoUrl: tvLogoUrl(primaryLogoId),
    secondaryLogoUrl: tvLogoUrl(secondaryLogoId),
    providerLogoUrl: tvSourceLogoUrl(item.source_logoid),
  };
}

async function searchTradingViewReal(
  query: string,
  category: SearchCategoryTab
): Promise<SearchSymbolResult[]> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), 5500);
  try {
    const searchType = TV_SEARCH_TYPE_MAP[category] ?? "";
    const url = `https://symbol-search.tradingview.com/symbol_search/v3/?text=${encodeURIComponent(
      query
    )}&hl=1&exchange=&lang=en&search_type=${encodeURIComponent(
      searchType
    )}&domain=production&sort_by_country=US`;

    const res = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
        Origin: "https://www.tradingview.com",
        Referer: "https://www.tradingview.com/",
      },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const data = (await res.json()) as TvSearchResponse;
    return (data.symbols ?? [])
      .map(mapTvItem)
      .filter((x): x is SearchSymbolResult => x !== null)
      .slice(0, 36);
  } catch {
    return [];
  } finally {
    clearTimeout(id);
  }
}

interface YahooSearchQuote {
  symbol?: string;
  shortname?: string;
  longname?: string;
  exchDisp?: string;
  exchange?: string;
  quoteType?: string;
  typeDisp?: string;
}

async function searchYahooFallback(query: string): Promise<SearchSymbolResult[]> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), 4500);
  try {
    const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(
      query
    )}&quotesCount=16&newsCount=0`;
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { quotes?: YahooSearchQuote[] };
    const out: SearchSymbolResult[] = [];
    for (const q of data.quotes ?? []) {
      if (!q.symbol) continue;
      const sym = q.symbol.trim();
      const exch = (q.exchDisp || q.exchange || "GLOBAL").toUpperCase();
      const qt = (q.quoteType || "STOCK").toUpperCase();
      let tabCategory: Exclude<SearchCategoryTab, "All"> = "Stocks";
      let marketCategory: SearchSymbolResult["marketCategory"] = "Stocks";
      if (qt === "CRYPTOCURRENCY") {
        tabCategory = "Crypto";
        marketCategory = "Crypto";
      } else if (qt === "FUTURE") {
        tabCategory = "Futures";
        marketCategory = "Commodities";
      } else if (qt === "CURRENCY") {
        tabCategory = "Forex";
        marketCategory = "Macro";
      } else if (qt === "ETF" || qt === "MUTUALFUND") {
        tabCategory = "Funds";
        marketCategory = "ETFs";
      } else if (qt === "INDEX") {
        tabCategory = "Indices";
        marketCategory = "Macro";
      }
      out.push({
        id: `${exch}:${sym}`,
        symbol: sym,
        dataSymbol: sym,
        name: q.longname || q.shortname || sym,
        exchange: exch,
        assetType: q.typeDisp?.toUpperCase() || qt,
        tabCategory,
        marketCategory,
        decimals: qt === "CURRENCY" ? 4 : 2,
        source: "Yahoo",
      });
    }
    return out;
  } catch {
    return [];
  } finally {
    clearTimeout(id);
  }
}

export async function GET(req: NextRequest) {
  const qRaw = (req.nextUrl.searchParams.get("q") ?? "").trim();
  const category = (req.nextUrl.searchParams.get("category") ?? "All") as SearchCategoryTab;
  const qLower = qRaw.toLowerCase();

  // When search input is empty, show curated multi-broker Gold + major markets immediately
  if (!qRaw) {
    const base = [...CURATED_GOLD_FEEDS, ...CURATED_OTHER_MARKETS].filter(
      (item) => category === "All" || item.tabCategory === category
    );
    return NextResponse.json(
      { query: qRaw, category, results: base, live: true },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }

  // 1. Query REAL live TradingView Symbol Search v3 first!
  const tvResults = await searchTradingViewReal(qRaw, category);

  if (tvResults.length > 0) {
    return NextResponse.json(
      { query: qRaw, category, results: tvResults, live: true, engine: "TradingView Live" },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }

  // 2. Fallback to curated multi-broker feeds + Yahoo Finance live search
  const curatedMatches = [...CURATED_GOLD_FEEDS, ...CURATED_OTHER_MARKETS].filter((item) => {
    if (category !== "All" && item.tabCategory !== category) return false;
    return (
      item.symbol.toLowerCase().includes(qLower) ||
      item.name.toLowerCase().includes(qLower) ||
      item.exchange.toLowerCase().includes(qLower)
    );
  });
  const yahooMatches = (await searchYahooFallback(qRaw)).filter(
    (item) => category === "All" || item.tabCategory === category
  );

  const seen = new Set<string>();
  const merged: SearchSymbolResult[] = [];
  for (const item of [...curatedMatches, ...yahooMatches]) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    merged.push(item);
  }

  return NextResponse.json(
    { query: qRaw, category, results: merged.slice(0, 32), live: true, engine: "Yahoo Live" },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
