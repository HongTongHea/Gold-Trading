const TV_LOGO_BASE = "https://s3-symbol-logo.tradingview.com";

export function tvLogoUrl(logoid?: string | null): string | undefined {
  if (!logoid) return undefined;
  if (logoid.startsWith("http")) return logoid;
  return `${TV_LOGO_BASE}/${logoid}--big.svg`;
}

export function tvSourceLogoUrl(sourceLogoid?: string | null): string | undefined {
  if (!sourceLogoid) return undefined;
  if (sourceLogoid.startsWith("http")) return sourceLogoid;
  return `${TV_LOGO_BASE}/${sourceLogoid}.svg`;
}

export interface AssetLogoPair {
  primary: string | null;
  secondary?: string | null;
}

const KNOWN_ASSET_LOGOS: Record<string, { primary: string; secondary?: string }> = {
  // Crypto
  "BTC-USD": { primary: "crypto/XTVCBTC" },
  BTCUSD: { primary: "crypto/XTVCBTC" },
  BTCUSDT: { primary: "crypto/XTVCBTC" },
  "ETH-USD": { primary: "crypto/XTVCETH" },
  ETHUSD: { primary: "crypto/XTVCETH" },
  ETHUSDT: { primary: "crypto/XTVCETH" },
  "SOL-USD": { primary: "crypto/XTVCSOL" },
  SOLUSD: { primary: "crypto/XTVCSOL" },
  SOLUSDT: { primary: "crypto/XTVCSOL" },
  "XRP-USD": { primary: "crypto/XTVCXRP" },
  XRPUSD: { primary: "crypto/XTVCXRP" },
  XRPUSDT: { primary: "crypto/XTVCXRP" },
  BNBUSDT: { primary: "crypto/XTVCBNB" },
  DOGEUSDT: { primary: "crypto/XTVCDOGE" },
  ADAUSDT: { primary: "crypto/XTVCADA" },
  PAXGUSDT: { primary: "crypto/XTVCPAXG" },

  // Stocks
  NVDA: { primary: "nvidia" },
  AAPL: { primary: "apple" },
  TSLA: { primary: "tesla" },
  MSFT: { primary: "microsoft" },
  AMZN: { primary: "amazon" },
  GOOGL: { primary: "alphabet" },
  GOOG: { primary: "alphabet" },
  META: { primary: "meta-platforms" },
  AMD: { primary: "advanced-micro-devices" },
  NFLX: { primary: "netflix" },

  // ETFs
  SPY: { primary: "spdr-sandp500-etf-tr" },
  QQQ: { primary: "invesco" },
  IWM: { primary: "ishares" },
  GLD: { primary: "spdr-gold-trust" },
  SLV: { primary: "ishares" },
  IAU: { primary: "ishares" },

  // Precious Metals & Commodities
  XAUUSD: { primary: "metal/gold" },
  GOLD: { primary: "metal/gold" },
  "GC1!": { primary: "metal/gold" },
  "GC=F": { primary: "metal/gold" },
  XAGUSD: { primary: "metal/silver" },
  SILVER: { primary: "metal/silver" },
  XPTUSD: { primary: "metal/platinum" },
  PLATINUM: { primary: "metal/platinum" },
  XAUEUR: { primary: "metal/gold", secondary: "country/EU" },
  XAUGBP: { primary: "metal/gold", secondary: "country/GB" },
  XAUJPY: { primary: "metal/gold", secondary: "country/JP" },

  // Forex & Macro
  EURUSD: { primary: "country/EU", secondary: "country/US" },
  "EURUSD=X": { primary: "country/EU", secondary: "country/US" },
  GBPUSD: { primary: "country/GB", secondary: "country/US" },
  "GBPUSD=X": { primary: "country/GB", secondary: "country/US" },
  USDJPY: { primary: "country/US", secondary: "country/JP" },
  "USDJPY=X": { primary: "country/US", secondary: "country/JP" },
  DXY: { primary: "indices/u-s-dollar-index" },
  "^TNX": { primary: "country/US" },
  US10Y: { primary: "country/US" },
};

const KNOWN_PROVIDER_LOGOS: Record<string, string> = {
  VANTAGE: "source/VANTAGE",
  OANDA: "source/OANDA",
  FOREXCOM: "source/FOREXCOM",
  "FOREX.COM": "source/FOREXCOM",
  CAPITALCOM: "source/CAPITALCOM",
  "CAPITAL.COM": "source/CAPITALCOM",
  FXCM: "source/FXCM",
  FX: "source/FXCM",
  PEPPERSTONE: "source/PEPPERSTONE",
  IC: "source/IC",
  ICMARKETS: "source/IC",
  SWISSQUOTE: "source/SWISSQUOTE",
  PYTH: "source/PYTH",
  SAXO: "source/SAXO",
  BINANCE: "source/BINANCE",
  COINBASE: "source/COINBASE",
  NASDAQ: "source/NASDAQ",
  NYSE: "source/NYSE",
  "NYSE ARCA": "source/AMEX",
  AMEX: "source/AMEX",
  COMEX: "source/COMEX",
  NYMEX: "source/COMEX",
  TVC: "provider/tvc",
  ICE: "provider/ice",
  COMMODITIES: "metal/gold--big",
};

export function resolveAssetLogo(
  symbol: string,
  customLogoUrl?: string,
  customSecondaryUrl?: string
): AssetLogoPair {
  if (customLogoUrl) {
    return { primary: customLogoUrl, secondary: customSecondaryUrl ?? null };
  }

  const upper = symbol.trim().toUpperCase();
  const base = upper.includes(":") ? upper.split(":")[1] : upper;

  const exact = KNOWN_ASSET_LOGOS[upper] ?? KNOWN_ASSET_LOGOS[base];
  if (exact) {
    return {
      primary: tvLogoUrl(exact.primary) ?? null,
      secondary: exact.secondary ? tvLogoUrl(exact.secondary) ?? null : null,
    };
  }

  // Dynamic *USDT crypto pairs e.g. LINKUSDT -> crypto/XTVCLINK
  if (/^[A-Z0-9]{2,10}USDT$/.test(base)) {
    const coin = base.slice(0, -4);
    return { primary: tvLogoUrl(`crypto/XTVC${coin}`) ?? null };
  }

  // Dynamic XAU* gold crosses
  if (base.startsWith("XAU")) {
    return { primary: tvLogoUrl("metal/gold") ?? null };
  }

  return { primary: null, secondary: null };
}

export function resolveProviderLogo(
  exchange: string,
  customProviderLogoUrl?: string
): string | null {
  if (customProviderLogoUrl) return customProviderLogoUrl;
  const upper = exchange.trim().toUpperCase();
  const hit = KNOWN_PROVIDER_LOGOS[upper];
  if (hit) {
    return `${TV_LOGO_BASE}/${hit}.svg`;
  }
  for (const [key, val] of Object.entries(KNOWN_PROVIDER_LOGOS)) {
    if (upper.includes(key)) {
      return `${TV_LOGO_BASE}/${val}.svg`;
    }
  }
  return null;
}
