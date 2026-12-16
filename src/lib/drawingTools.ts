import { DrawingTool } from "@/types/trading";

export interface DrawingToolDef {
  id: Exclude<DrawingTool, "cursor">;
  label: string;
  description?: string;
  section: string;
  groupId: DrawingToolGroupId;
  shortcutKeys?: string[];
  color?: string;
  /** Number of clicks required to place on chart (1 = instant click, 2 = start+end, 0 = freehand drag) */
  clicks: 0 | 1 | 2;
}

export type DrawingToolGroupId =
  | "lines"
  | "fibonacci"
  | "measurements"
  | "shapes"
  | "text"
  | "markers";

export interface DrawingToolSection {
  title: string;
  tools: DrawingToolDef[];
}

export interface DrawingToolGroup {
  id: DrawingToolGroupId;
  label: string;
  defaultTool: Exclude<DrawingTool, "cursor">;
  sections: DrawingToolSection[];
}

export const DRAWING_TOOL_GROUPS: DrawingToolGroup[] = [
  {
    id: "lines",
    label: "Lines, Channels & Pitchforks",
    defaultTool: "trendline",
    sections: [
      {
        title: "LINES",
        tools: [
          { id: "trendline", label: "Trend Line", section: "LINES", groupId: "lines", shortcutKeys: ["Alt", "T"], color: "#5b8def", clicks: 2 },
          { id: "hline", label: "Horizontal Line", section: "LINES", groupId: "lines", shortcutKeys: ["Alt", "H"], color: "#5b8def", clicks: 1 },
          { id: "ray", label: "Ray", section: "LINES", groupId: "lines", color: "#5b8def", clicks: 2 },
          { id: "extended_line", label: "Extended Line", section: "LINES", groupId: "lines", color: "#5b8def", clicks: 2 },
          { id: "vline", label: "Vertical Line", section: "LINES", groupId: "lines", shortcutKeys: ["Alt", "V"], color: "#a1a1aa", clicks: 1 },
          { id: "hray", label: "Horizontal Ray", section: "LINES", groupId: "lines", color: "#5b8def", clicks: 1 },
          { id: "cross_line", label: "Cross Line", section: "LINES", groupId: "lines", color: "#a1a1aa", clicks: 1 },
          { id: "info_line", label: "Info Line", section: "LINES", groupId: "lines", color: "#38bdf8", clicks: 2 },
          { id: "trend_angle", label: "Trend Angle", section: "LINES", groupId: "lines", color: "#38bdf8", clicks: 2 },
        ],
      },
      {
        title: "CHANNELS",
        tools: [
          { id: "parallel_channel", label: "Parallel Channel", section: "CHANNELS", groupId: "lines", color: "#5b8def", clicks: 2 },
          { id: "disjoint_channel", label: "Disjoint Channel", section: "CHANNELS", groupId: "lines", color: "#818cf8", clicks: 2 },
          { id: "flat_channel", label: "Flat Top/Bottom", section: "CHANNELS", groupId: "lines", color: "#26a69a", clicks: 2 },
          { id: "linear_regression", label: "Linear Regression", section: "CHANNELS", groupId: "lines", color: "#a855f7", clicks: 2 },
        ],
      },
      {
        title: "PITCHFORKS",
        tools: [
          { id: "pitchfork", label: "Pitchfork", section: "PITCHFORKS", groupId: "lines", color: "#5b8def", clicks: 2 },
          { id: "schiff_pitchfork", label: "Schiff Pitchfork", section: "PITCHFORKS", groupId: "lines", color: "#38bdf8", clicks: 2 },
          { id: "mod_schiff_pitchfork", label: "Modified Schiff Pitchfork", section: "PITCHFORKS", groupId: "lines", color: "#818cf8", clicks: 2 },
          { id: "inside_pitchfork", label: "Inside Pitchfork", section: "PITCHFORKS", groupId: "lines", color: "#26a69a", clicks: 2 },
        ],
      },
    ],
  },
  {
    id: "fibonacci",
    label: "Fibonacci & Price Action",
    defaultTool: "fib",
    sections: [
      {
        title: "FIBONACCI",
        tools: [
          { id: "fib", label: "Fib Retracement", section: "FIBONACCI", groupId: "fibonacci", shortcutKeys: ["Alt", "F"], color: "#5b8def", clicks: 2 },
          { id: "fib_extension", label: "Fib Extension", section: "FIBONACCI", groupId: "fibonacci", color: "#26a69a", clicks: 2 },
          { id: "trend_fib_ext", label: "Trend-Based Fib Extension", section: "FIBONACCI", groupId: "fibonacci", color: "#38bdf8", clicks: 2 },
          { id: "fib_fan", label: "Fib Fan", section: "FIBONACCI", groupId: "fibonacci", color: "#f59e0b", clicks: 2 },
          { id: "fib_time_zones", label: "Fib Time Zones", section: "FIBONACCI", groupId: "fibonacci", color: "#a1a1aa", clicks: 2 },
          { id: "fib_channel", label: "Fib Channel", section: "FIBONACCI", groupId: "fibonacci", color: "#5b8def", clicks: 2 },
          { id: "fib_speed_fan", label: "Fib Speed Resistance Fan", section: "FIBONACCI", groupId: "fibonacci", color: "#818cf8", clicks: 2 },
          { id: "trend_fib_time", label: "Trend-Based Fib Time", section: "FIBONACCI", groupId: "fibonacci", color: "#a1a1aa", clicks: 2 },
          { id: "fib_circles", label: "Fib Circles", section: "FIBONACCI", groupId: "fibonacci", color: "#38bdf8", clicks: 2 },
          { id: "fib_speed_arcs", label: "Fib Speed Resistance Arcs", section: "FIBONACCI", groupId: "fibonacci", color: "#f59e0b", clicks: 2 },
          { id: "fib_wedge", label: "Fib Wedge", section: "FIBONACCI", groupId: "fibonacci", color: "#26a69a", clicks: 2 },
          { id: "fib_spiral", label: "Fib Spiral", section: "FIBONACCI", groupId: "fibonacci", color: "#a855f7", clicks: 2 },
        ],
      },
      {
        title: "PRICE ACTION",
        tools: [
          { id: "fvg", label: "Fair Value Gap", section: "PRICE ACTION", groupId: "fibonacci", color: "#26a69a", clicks: 2 },
          { id: "order_block", label: "Order Block", section: "PRICE ACTION", groupId: "fibonacci", color: "#5b8def", clicks: 2 },
          { id: "liquidity", label: "Liquidity", section: "PRICE ACTION", groupId: "fibonacci", color: "#f59e0b", clicks: 2 },
        ],
      },
    ],
  },
  {
    id: "measurements",
    label: "Measurements & Volume",
    defaultTool: "long_short",
    sections: [
      {
        title: "MEASUREMENTS",
        tools: [
          { id: "long_short", label: "Long/Short Position", section: "MEASUREMENTS", groupId: "measurements", color: "#089981", clicks: 2 },
          { id: "measure", label: "Date & Price Range", section: "MEASUREMENTS", groupId: "measurements", color: "#5b8def", clicks: 2 },
          { id: "magnifier", label: "Magnifier", section: "MEASUREMENTS", groupId: "measurements", color: "#a1a1aa", clicks: 2 },
        ],
      },
      {
        title: "VOLUME",
        tools: [
          { id: "anchored_vwap", label: "Anchored VWAP", section: "VOLUME", groupId: "measurements", color: "#38bdf8", clicks: 1 },
          { id: "fixed_range_vp", label: "Fixed Range Volume Profile", section: "VOLUME", groupId: "measurements", color: "#5b8def", clicks: 2 },
        ],
      },
    ],
  },
  {
    id: "shapes",
    label: "Brushes & Shapes",
    defaultTool: "rect",
    sections: [
      {
        title: "BRUSHES & SHAPES",
        tools: [
          { id: "brush", label: "Brush", section: "BRUSHES & SHAPES", groupId: "shapes", color: "#38bdf8", clicks: 0 },
          { id: "highlighter", label: "Highlighter", section: "BRUSHES & SHAPES", groupId: "shapes", color: "#facc15", clicks: 0 },
          { id: "rect", label: "Rectangle", section: "BRUSHES & SHAPES", groupId: "shapes", color: "#5b8def", clicks: 2 },
          { id: "circle", label: "Circle", section: "BRUSHES & SHAPES", groupId: "shapes", color: "#818cf8", clicks: 2 },
          { id: "triangle", label: "Triangle", section: "BRUSHES & SHAPES", groupId: "shapes", color: "#26a69a", clicks: 2 },
          { id: "arrow_marker", label: "Arrow", section: "BRUSHES & SHAPES", groupId: "shapes", color: "#ececef", clicks: 2 },
        ],
      },
    ],
  },
  {
    id: "text",
    label: "Text & Annotations",
    defaultTool: "text",
    sections: [
      {
        title: "TEXT",
        tools: [
          { id: "text", label: "Text", section: "TEXT", groupId: "text", color: "#ececef", clicks: 1 },
          { id: "callout", label: "Callout", section: "TEXT", groupId: "text", color: "#5b8def", clicks: 2 },
          { id: "note", label: "Note", section: "TEXT", groupId: "text", color: "#f59e0b", clicks: 1 },
          { id: "price_note", label: "Price Note", section: "TEXT", groupId: "text", color: "#38bdf8", clicks: 2 },
          { id: "comment", label: "Comment", section: "TEXT", groupId: "text", color: "#a1a1aa", clicks: 1 },
          { id: "price_label", label: "Price Label", section: "TEXT", groupId: "text", color: "#089981", clicks: 1 },
          { id: "signpost", label: "Signpost", section: "TEXT", groupId: "text", color: "#818cf8", clicks: 1 },
          { id: "journal_trade", label: "Journal Trade", section: "TEXT", groupId: "text", color: "#26a69a", clicks: 1 },
          { id: "journal_note", label: "Journal Note", section: "TEXT", groupId: "text", color: "#ececef", clicks: 1 },
        ],
      },
    ],
  },
  {
    id: "markers",
    label: "Markers",
    defaultTool: "flag",
    sections: [
      {
        title: "MARKERS",
        tools: [
          { id: "flag", label: "Flag Mark", section: "MARKERS", groupId: "markers", color: "#f23645", clicks: 1 },
          { id: "arrow_up", label: "Arrow Mark Up", section: "MARKERS", groupId: "markers", color: "#089981", clicks: 1 },
          { id: "arrow_down", label: "Arrow Mark Down", section: "MARKERS", groupId: "markers", color: "#f23645", clicks: 1 },
          { id: "star_marker", label: "Key Level Star", section: "MARKERS", groupId: "markers", color: "#f59e0b", clicks: 1 },
        ],
      },
    ],
  },
];

export const DRAWING_TOOL_DESCRIPTIONS: Record<Exclude<DrawingTool, "cursor">, string> = {
  trendline: "Connect two swing points to highlight trend direction and breakouts.",
  hline: "Mark a key horizontal support, resistance, or alert price level.",
  ray: "Project a directional trend line forward from an anchor point.",
  extended_line: "Draw a trend line extending infinitely across both sides of the chart.",
  vline: "Mark a specific timestamp, session open, or news catalyst.",
  hray: "Extend a horizontal price level forward from an exact candle.",
  cross_line: "Pin intersecting horizontal price and vertical time reference lines.",
  info_line: "Measure price change, angle, bars, and distance along a trend line.",
  trend_angle: "Track trend slope angle in degrees between two swing points.",
  parallel_channel: "Frame trending price action inside two parallel trend boundaries.",
  disjoint_channel: "Draw expanding or contracting channel boundaries around price swings.",
  flat_channel: "Outline a horizontal top or bottom consolidation with a sloped edge.",
  linear_regression: "Plot a best-fit trend midline with upper and lower deviation bands.",
  pitchfork: "Project median and parallel support/resistance reaction lines.",
  schiff_pitchfork: "Modified pitchfork anchored at the midpoint for steeper trends.",
  mod_schiff_pitchfork: "Shifted median pitchfork tailored for sharp momentum legs.",
  inside_pitchfork: "Inner-channel pitchfork highlighting tight trend structure.",
  fib: "Plot key Fibonacci retracement levels (0.236 to 0.786) across a swing.",
  fib_extension: "Project trend continuation targets beyond the prior swing.",
  trend_fib_ext: "Project Fibonacci targets using a three-point impulse structure.",
  fib_fan: "Draw angled Fibonacci support and resistance speed lines.",
  fib_time_zones: "Mark vertical Fibonacci time intervals to anticipate turn dates.",
  fib_channel: "Overlay parallel Fibonacci ratio bands along a price channel.",
  fib_speed_fan: "Combine Fibonacci price and time ratios into a reaction fan.",
  trend_fib_time: "Project Fibonacci time cycles relative to a measured swing.",
  fib_circles: "Concentric Fibonacci rings mapping radial price-time confluence.",
  fib_speed_arcs: "Curved Fibonacci arcs indicating dynamic support and resistance.",
  fib_wedge: "Angular Fibonacci wedge radiating from a major swing origin.",
  fib_spiral: "Golden-ratio logarithmic spiral radiating from a pivotal turn.",
  fvg: "Highlight institutional Fair Value Gap imbalances left by rapid moves.",
  order_block: "Mark institutional supply or demand Order Block zones.",
  liquidity: "Identify resting buy-side or sell-side liquidity sweep levels.",
  long_short: "Map an entry, stop, and target to compare risk and reward.",
  measure: "Measure price change, percentage, ticks, bars, and elapsed duration.",
  magnifier: "Drag over a region on the chart to zoom directly into it.",
  anchored_vwap: "Plot volume-weighted average price anchored to any chosen bar.",
  fixed_range_vp: "Analyze volume distribution across a custom bar range.",
  brush: "Sketch freehand notes, paths, and wave projections on the chart.",
  highlighter: "Emphasize chart regions with a translucent marker stroke.",
  rect: "Shade rectangular supply, demand, or consolidation ranges.",
  circle: "Circle pivotal highs, lows, or liquidity sweeps.",
  triangle: "Outline triangle consolidations and breakout patterns.",
  arrow_marker: "Point directly to entries, sweeps, or structural breaks.",
  text: "Place a clean text annotation anywhere on the chart.",
  callout: "Attach a pointer callout box to a specific price and candle.",
  note: "Drop a compact note marker on the chart.",
  price_note: "Pin a callout displaying an exact price level.",
  comment: "Add a brief chart commentary bubble.",
  price_label: "Stamp a directional price tag pointing at a key level.",
  signpost: "Mark a session milestone or macro event on a candle.",
  journal_trade: "Log a trade setup marker with entry price directly on the chart.",
  journal_note: "Attach a structured journal note to your chart review.",
  flag: "Flag an important candle or inflection point.",
  arrow_up: "Mark a bullish signal or entry candle.",
  arrow_down: "Mark a bearish signal or exit candle.",
  star_marker: "Star a high-priority price level or reaction.",
};

export const ALL_DRAWING_TOOLS: DrawingToolDef[] = DRAWING_TOOL_GROUPS.flatMap((g) =>
  g.sections.flatMap((s) =>
    s.tools.map((t) => ({
      ...t,
      description: t.description ?? DRAWING_TOOL_DESCRIPTIONS[t.id],
    }))
  )
);

export const DRAWING_TOOL_MAP: Record<string, DrawingToolDef> = Object.fromEntries(
  ALL_DRAWING_TOOLS.map((t) => [t.id, t])
);
