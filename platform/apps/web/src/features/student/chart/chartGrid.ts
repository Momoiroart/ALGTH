// The sea chart's grid: columns and rows, shared by the overlay's letters and numbers and the chart pass. Kept apart from
// seaChartPass so the overlay (main bundle) does not pull three.js in statically.
export const CHART_GRID = { columns: 6, rows: 4 } as const;
