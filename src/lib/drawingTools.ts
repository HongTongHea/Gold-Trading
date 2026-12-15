import { DrawingTool } from "@/types/trading";

export interface DrawingToolDef {
  id: Exclude<DrawingTool, "cursor">;
  label: string;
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

export const ALL_DRAWING_TOOLS: DrawingToolDef[] = DRAWING_TOOL_GROUPS.flatMap((g) =>
  g.sections.flatMap((s) => s.tools)
);

export const DRAWING_TOOL_MAP: Record<string, DrawingToolDef> = Object.fromEntries(
  ALL_DRAWING_TOOLS.map((t) => [t.id, t])
);
