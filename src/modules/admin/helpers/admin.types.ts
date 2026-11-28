export interface StatusCount {
  status: string;
  count: number;
}

export interface CurrencyTotal {
  currency: string;
  total: number;
  count: number;
}

export interface SeriesRow {
  period: string;
  currency: string;
  total: number;
  count: number;
}
