export type VisualizationKind =
  | "timeseries"
  | "categorical"
  | "ohlc"
  | "table";

export interface VisualizationKpi {
  label: string;
  value: string;
  change?: number;
}

export interface TimeSeriesPoint {
  timestamp: number;
  label: string;
  value: number;
}

export interface TimeSeriesEntry {
  id: string;
  label: string;
  color: string;
  data: TimeSeriesPoint[];
}

export interface CategoryEntry {
  label: string;
  value: number;
  formattedValue: string;
  change?: number;
  color: string;
}

export interface CandlePoint {
  timestamp: number;
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface TableRowEntry {
  cells: string[];
  change?: number;
}

export interface VisualizationData {
  kind: VisualizationKind;
  title: string;
  subtitle: string;
  valuePrefix?: string;
  valueSuffix?: string;
  sourceLabel: string;
  updatedAt: string;
  kpis?: VisualizationKpi[];
  series?: TimeSeriesEntry[];
  categories?: CategoryEntry[];
  candles?: CandlePoint[];
  table?: {
    columns: string[];
    rows: TableRowEntry[];
  };
}
