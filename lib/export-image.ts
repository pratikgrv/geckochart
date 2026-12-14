import type { VisualizationData } from "@/lib/visualization-types";

type ExportTheme = "light" | "dark";

interface ExportPalette {
  bg: string;
  card: string;
  border: string;
  divider: string;
  text: string;
  subtext: string;
  muted: string;
  legendText: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  pos: string;
  neg: string;
  track: string;
  grid: string;
}

const PALETTES: Record<ExportTheme, ExportPalette> = {
  dark: {
    bg: "#09090b",
    card: "#111113",
    border: "#27272a",
    divider: "#18181b",
    text: "#ffffff",
    subtext: "#a1a1aa",
    muted: "#71717a",
    legendText: "#d4d4d8",
    badgeBg: "#052e16",
    badgeBorder: "#14532d",
    badgeText: "#4ade80",
    pos: "#34d399",
    neg: "#f87171",
    track: "#18181b",
    grid: "#1f1f23",
  },
  light: {
    bg: "#ffffff",
    card: "#f4f4f5",
    border: "#e4e4e7",
    divider: "#e4e4e7",
    text: "#09090b",
    subtext: "#52525b",
    muted: "#71717a",
    legendText: "#27272a",
    badgeBg: "#ecfdf5",
    badgeBorder: "#a7f3d0",
    badgeText: "#059669",
    pos: "#059669",
    neg: "#dc2626",
    track: "#e4e4e7",
    grid: "#e4e4e7",
  },
};

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

function loadSvgImage(
  svg: SVGSVGElement,
  theme: ExportTheme
): Promise<HTMLImageElement> {
  const palette = PALETTES[theme];
  return new Promise((resolve, reject) => {
    const serializer = new XMLSerializer();
    let svgStr = serializer.serializeToString(svg);
    if (!svgStr.includes('xmlns="http://www.w3.org/2000/svg"')) {
      svgStr = svgStr.replace(
        "<svg",
        '<svg xmlns="http://www.w3.org/2000/svg"'
      );
    }

    if (theme === "light") {
      svgStr = svgStr.replaceAll('stroke="#1f1f23"', `stroke="${palette.grid}"`);
    }

    const styleTag = `<style>
      text { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; fill: ${palette.muted}; }
      .recharts-cartesian-axis-tick-value, .fill-zinc-500, .fill-muted-foreground { fill: ${palette.muted}; }
      .recharts-cartesian-grid line { stroke: ${palette.grid}; }
      .fill-zinc-400 { fill: ${palette.subtext}; }
      .fill-white, .fill-foreground { fill: ${palette.text}; }
    </style>`;
    svgStr = svgStr.replace(/(<svg[^>]*>)/, `$1${styleTag}`);

    const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function drawHorizontalBars(
  ctx: CanvasRenderingContext2D,
  data: VisualizationData,
  palette: ExportPalette,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const categories = data.categories ?? [];
  if (categories.length === 0) return;

  const maxAbs = Math.max(...categories.map((c) => Math.abs(c.value)), 1);
  const rowCount = Math.min(categories.length, 8);
  const rowH = Math.min(54, h / rowCount);

  categories.slice(0, rowCount).forEach((cat, idx) => {
    const ry = y + idx * rowH;
    ctx.fillStyle = palette.legendText;
    ctx.font = "600 18px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(cat.label, x, ry + 18);

    ctx.fillStyle = palette.text;
    ctx.font = "600 18px ui-monospace, monospace";
    ctx.textAlign = "right";
    ctx.fillText(cat.formattedValue, x + w, ry + 18);

    ctx.fillStyle = palette.track;
    roundRect(ctx, x, ry + 26, w, 12, 6);
    ctx.fill();

    const fillW = Math.max(12, (Math.abs(cat.value) / maxAbs) * w);
    ctx.fillStyle = cat.color;
    roundRect(ctx, x, ry + 26, fillW, 12, 6);
    ctx.fill();
  });
}

function drawTreemap(
  ctx: CanvasRenderingContext2D,
  data: VisualizationData,
  palette: ExportPalette,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const categories = (data.categories ?? []).slice(0, 8);
  if (categories.length === 0) return;

  const cols = 4;
  const rows = Math.ceil(categories.length / cols);
  const gap = 12;
  const cellW = (w - gap * (cols - 1)) / cols;
  const cellH = (h - gap * (rows - 1)) / rows;

  categories.forEach((cat, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = x + col * (cellW + gap);
    const cy = y + row * (cellH + gap);

    ctx.fillStyle = `${cat.color}26`;
    ctx.strokeStyle = `${cat.color}66`;
    ctx.lineWidth = 1.5;
    roundRect(ctx, cx, cy, cellW, cellH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.text;
    ctx.font = "600 17px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(cat.label.slice(0, 20), cx + 16, cy + 32);

    ctx.fillStyle = palette.legendText;
    ctx.font = "600 20px ui-monospace, monospace";
    ctx.fillText(cat.formattedValue, cx + 16, cy + cellH - 22);
  });
}

function drawTable(
  ctx: CanvasRenderingContext2D,
  data: VisualizationData,
  palette: ExportPalette,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const table = data.table;
  if (!table) return;

  const rows = table.rows.slice(0, 8);
  const colCount = table.columns.length;
  const rowH = Math.min(48, h / (rows.length + 1));

  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, rowH * (rows.length + 1), 10);
  ctx.stroke();

  ctx.fillStyle = palette.card;
  roundRect(ctx, x, y, w, rowH, 10);
  ctx.fill();

  const colW = w / colCount;
  table.columns.forEach((col, cIdx) => {
    ctx.fillStyle = palette.subtext;
    ctx.font = "600 15px system-ui, sans-serif";
    ctx.textAlign = cIdx === 0 ? "left" : "right";
    const tx = cIdx === 0 ? x + 16 : x + (cIdx + 1) * colW - 16;
    ctx.fillText(col, tx, y + rowH / 2 + 5);
  });

  rows.forEach((row, rIdx) => {
    const ry = y + (rIdx + 1) * rowH;
    ctx.strokeStyle = palette.divider;
    ctx.beginPath();
    ctx.moveTo(x, ry);
    ctx.lineTo(x + w, ry);
    ctx.stroke();

    row.cells.forEach((cell, cIdx) => {
      const isLast = cIdx === row.cells.length - 1;
      ctx.fillStyle =
        isLast && typeof row.change === "number"
          ? row.change >= 0
            ? palette.pos
            : palette.neg
          : cIdx === 0
            ? palette.text
            : palette.legendText;
      ctx.font =
        cIdx === 0
          ? "500 16px system-ui, sans-serif"
          : "500 15px ui-monospace, monospace";
      ctx.textAlign = cIdx === 0 ? "left" : "right";
      const tx = cIdx === 0 ? x + 16 : x + (cIdx + 1) * colW - 16;
      ctx.fillText(cell.slice(0, 28), tx, ry + rowH / 2 + 5);
    });
  });
}

export async function renderVisualizationToPngBlob({
  data,
  chartType,
  svgElement,
  theme = "dark",
}: {
  data: VisualizationData;
  chartType: string;
  svgElement: SVGSVGElement | null;
  theme?: ExportTheme;
}): Promise<Blob> {
  const palette = PALETTES[theme];
  const width = 1440;
  const height = 860;
  const pad = 48;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize canvas 2D context.");
  }

  // Background
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  // Outer Card Border
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  roundRect(ctx, 20, 20, width - 40, height - 40, 20);
  ctx.stroke();

  // Title & Subtitle
  ctx.fillStyle = palette.text;
  ctx.font = "600 32px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(data.title, pad, 82);

  ctx.fillStyle = palette.subtext;
  ctx.font = "400 18px system-ui, -apple-system, sans-serif";
  ctx.fillText(`${data.subtitle} · ${chartType}`, pad, 114);

  // Brand pill on top right
  ctx.fillStyle = palette.badgeBg;
  ctx.strokeStyle = palette.badgeBorder;
  ctx.lineWidth = 1.5;
  roundRect(ctx, width - pad - 150, 56, 150, 34, 17);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = palette.badgeText;
  ctx.font = "600 15px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("GeckoChart", width - pad - 75, 79);

  let contentTop = 142;

  // KPI Strip
  if (data.kpis && data.kpis.length > 0) {
    const kpis = data.kpis.slice(0, 3);
    const gap = 16;
    const kpiW = (width - pad * 2 - gap * (kpis.length - 1)) / kpis.length;
    const kpiH = 82;

    kpis.forEach((kpi, idx) => {
      const kx = pad + idx * (kpiW + gap);
      ctx.fillStyle = palette.card;
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1;
      roundRect(ctx, kx, contentTop, kpiW, kpiH, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = palette.subtext;
      ctx.font = "500 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(kpi.label, kx + 18, contentTop + 30);

      ctx.fillStyle = palette.text;
      ctx.font = "600 24px ui-monospace, monospace";
      ctx.fillText(kpi.value, kx + 18, contentTop + 64);

      if (typeof kpi.change === "number") {
        const pos = kpi.change >= 0;
        ctx.fillStyle = pos ? palette.pos : palette.neg;
        ctx.font = "600 16px ui-monospace, monospace";
        ctx.textAlign = "right";
        ctx.fillText(
          `${pos ? "+" : ""}${kpi.change.toFixed(2)}%`,
          kx + kpiW - 18,
          contentTop + 62
        );
      }
    });

    contentTop += kpiH + 24;
  }

  // Series Legend
  if (data.kind === "timeseries" && data.series && data.series.length > 0) {
    let lx = pad;
    data.series.forEach((s) => {
      ctx.fillStyle = s.color;
      roundRect(ctx, lx, contentTop, 14, 14, 3);
      ctx.fill();

      ctx.fillStyle = palette.legendText;
      ctx.font = "500 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(s.label, lx + 22, contentTop + 13);
      lx += ctx.measureText(s.label).width + 52;
    });
    contentTop += 34;
  }

  const chartAreaH = height - contentTop - 88;
  const chartAreaW = width - pad * 2;
  const normalizedType = chartType.toLowerCase();
  const wantsTable =
    normalizedType.includes("table") ||
    normalizedType.includes("leaderboard") ||
    normalizedType.includes("timeline");

  if (svgElement && !wantsTable) {
    const img = await loadSvgImage(svgElement, theme);
    ctx.drawImage(img, pad, contentTop, chartAreaW, chartAreaH);
  } else if (wantsTable && data.table) {
    drawTable(ctx, data, palette, pad, contentTop, chartAreaW, chartAreaH);
  } else if (normalizedType.includes("treemap") && data.categories) {
    drawTreemap(ctx, data, palette, pad, contentTop, chartAreaW, chartAreaH);
  } else if (data.categories) {
    drawHorizontalBars(
      ctx,
      data,
      palette,
      pad,
      contentTop,
      chartAreaW,
      chartAreaH
    );
  } else if (data.table) {
    drawTable(ctx, data, palette, pad, contentTop, chartAreaW, chartAreaH);
  }

  // Footer
  ctx.strokeStyle = palette.divider;
  ctx.beginPath();
  ctx.moveTo(pad, height - 62);
  ctx.lineTo(width - pad, height - 62);
  ctx.stroke();

  ctx.fillStyle = palette.muted;
  ctx.font = "400 15px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`Data by ${data.sourceLabel}`, pad, height - 36);

  ctx.textAlign = "right";
  ctx.fillText(
    `Updated ${new Date(data.updatedAt).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })}`,
    width - pad,
    height - 36
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Failed to encode PNG image."));
    }, "image/png");
  });
}
