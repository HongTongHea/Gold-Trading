# Gold Trading — Next-Gen Gold & Precious Metals Terminal

A high-performance Next.js (App Router + TypeScript + Tailwind CSS) trading and technical analysis terminal tailored specifically for **Gold (`XAUUSD`)**, **COMEX Gold Futures (`GC1!`)**, **Gold ETFs (`GLD`)**, **Silver (`XAGUSD`)**, **Platinum (`XPTUSD`)**, and **US Dollar Index (`DXY`)**.

## Features

- **Real-Time Live Market Data Feeds** (zero API keys required):
  - **Swissquote Live Institutional BBO**: Real-time Bid/Ask/Spread for `XAUUSD`, `XAUEUR`, `XAUGBP`, and `XAGUSD`.
  - **COMEX & Global Exchange OHLCV (Yahoo Finance)**: Real historical & intraday candlesticks (`1m`–`1W`) for `GC1!` (`GC=F`), `GLD`, `XAGUSD` (`SI=F`), `XPTUSD` (`PL=F`), and `DXY` (`DX-Y.NYB`).
  - **Binance Spot REST + Browser WebSocket (`PAXGUSDT`)**: Millisecond-level live physical Gold token ticks, real OHLCV taker buy/sell orderflow, and live **L2 Order Book Depth**.
- **Pro-Terminal Design System & Themes**: Obsidian Dark, Midnight Violet, and Daylight Crisp tokenized CSS themes (`--tv-*`) with hairline borders, tabular numerals, and compact pro-terminal chrome.
- **Interactive Multi-Chart Canvas Engine**: High-DPI HTML5 canvas supporting pan, mouse-wheel zoom, crosshair OHLCV readouts, live ticking candles, and synchronized **1×1**, **2-Way Vertical**, **2-Way Horizontal**, and **2×2 Grid** layouts.
- **Gold Technical Indicators**:
  - Smart Money Buy/Sell Signals (`BUY`, `BUY+`, `SELL`, `SELL+`)
  - **Order Blocks · OB + CHoCH Confirmation**: real supply/demand zones validated by touch → rejection wick → engulfing candle → CHoCH. Shows a live checklist, confirmed BUY/SELL with Entry, SL beyond the OB and prior-swing TP; a close through the OB invalidates the zone (touch-only = WAIT). Suggested XAUUSD workflow: H1 bias, M15 OB, M5 confirmation.
  - EMA 20 / 50 Gold Trend Ribbon
  - Bollinger Bands (20, 2)
  - Volume Histogram & RSI (14) sub-pane oscillator
  - **Real-Data Model (`Model · Real-Data Entry / TP / SL`)**: causal multi-factor score on every real candle (EMA trend, slope, RSI momentum and prior-bar breakout), **next-candle-open execution**, ATR stop, 3-way TP1/TP2/TP3 scale-out, breakeven/TP1 stop progression, modeled round-trip cost, and conservative same-candle stop/target handling. Works on every supported market and timeframe without requiring order-flow volume.
  - **Candle Settings** (`Chart Style → Candle settings…`): choose **Color bars based on previous close**, toggle **Body / Borders / Wick**, pick separate up/down colors for each part (default gold/cyan as in TradingView), and set **Data Modification → Precision / Timezone**. Saved with the workspace; timezone applies to time-axis labels and precision applies across chart price labels.
- **Full Drawing Toolbar**: Trendline, Horizontal Level, Fibonacci Retracement, Supply/Demand Box, Long & Short Risk/Reward Tool, Price/Bar Ruler, Text Annotations, Magnet Snap (OHLC), Hide/Show, and Clear.
- **Right Utility Rail & Sliding Panels**:
  - **Gold & Metals Watchlist** with live sparklines and London / NY session badges
  - **Paper Trading Order Ticket & Live L2 Orderflow Depth (DOM)** with buy/sell imbalance meter
  - **Quant AI Gold Strategist** analyzing live chart state with one-click indicator & strategy overlays
  - **Live Price Alerts** with automatic toast triggers
  - **Object Tree & Live Candle Data Window** (including Orderflow Delta)
- **Collapsible Bottom Trading Terminal**: Live Open Positions (with on-chart Entry/TP/SL lines & real-time P&L), Pending Limit/Stop Orders, Closed Trade History, and an interactive **Strategy Backtester / Model** with an SVG Equity Curve.

## Getting Started

```bash
cd Gold-Trading
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.
