"use client";

import { useState } from "react";
import { Check, Code2, Copy, ExternalLink, X } from "lucide-react";

export function EmbedDialog({
  open,
  onClose,
  slug,
  assets,
  metric,
  timeRange,
  chartType,
}: {
  open: boolean;
  onClose: () => void;
  slug: string;
  assets: string[];
  metric: string;
  timeRange: string;
  chartType: string;
}) {
  const [width, setWidth] = useState("100%");
  const [height, setHeight] = useState("520");
  const [appearance, setAppearance] = useState<"dark" | "light" | "transparent">(
    "dark"
  );
  const [showBranding, setShowBranding] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!open) return null;

  const params = new URLSearchParams({
    assets: assets.join(","),
    metric,
    range: timeRange,
    chart: chartType,
    theme: appearance,
    branding: showBranding ? "1" : "0",
  });

  const relativePath = `/embed/${slug}?${params.toString()}`;
  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  const fullUrl = `${origin}${relativePath}`;
  const iframeCode = `<iframe src="${fullUrl}" width="${width}" height="${height}" frameborder="0" style="border:0;border-radius:12px;overflow:hidden;" loading="lazy"></iframe>`;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(iframeCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="embed-dialog-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-border bg-card p-5 text-foreground shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-border pb-3.5">
          <div>
            <h3
              id="embed-dialog-title"
              className="flex items-center gap-2 text-base font-semibold"
            >
              <Code2 className="h-4 w-4 text-primary" />
              Embed visualization
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Share this live chart on any website, Notion page, or blog.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close embed dialog"
            className="rounded-full p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* Dimensions */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground">
                Width
              </label>
              <input
                type="text"
                value={width}
                onChange={(e) => setWidth(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-1.5 font-mono text-xs text-foreground focus:border-ring focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground">
                Height (px)
              </label>
              <input
                type="text"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-1.5 font-mono text-xs text-foreground focus:border-ring focus:outline-none"
              />
            </div>
          </div>

          {/* Appearance */}
          <div>
            <span className="block text-xs font-medium text-muted-foreground">
              Appearance
            </span>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {(["dark", "light", "transparent"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setAppearance(mode)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors ${
                    appearance === mode
                      ? "border-ring bg-secondary text-secondary-foreground"
                      : "border-border bg-background text-muted-foreground hover:border-ring hover:text-foreground"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* Branding toggle */}
          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-background/60 px-3 py-2 text-xs">
            <span className="text-foreground">Show GeckoChart &amp; CoinGecko attribution</span>
            <input
              type="checkbox"
              checked={showBranding}
              onChange={(e) => setShowBranding(e.target.checked)}
              className="accent-primary"
            />
          </label>

          {/* Code preview */}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Embed code
              </span>
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-primary hover:underline"
              >
                {copiedLink ? "Embed URL copied" : "Copy direct embed URL"}
              </button>
            </div>
            <pre className="mt-1.5 overflow-x-auto rounded-lg border border-border bg-background p-3 font-mono text-[11px] leading-relaxed text-muted-foreground">
              <code>{iframeCode}</code>
            </pre>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <a
              href={relativePath}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-4 py-2 text-xs font-medium text-foreground transition-colors hover:bg-accent"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Preview embed
            </a>
            <button
              type="button"
              onClick={() => void handleCopyCode()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              {copiedCode ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied code
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy embed code
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
