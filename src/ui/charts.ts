import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  LinearScale,
  Tooltip,
  type ChartConfiguration,
  type ChartType,
  type Plugin,
} from 'chart.js';

// Tell TypeScript about our own plugin's options, so `valueLabels: { which: 'all' }`
// is type-checked like Chart.js's built-in options.
declare module 'chart.js' {
  interface PluginOptionsByType<TType extends ChartType> {
    valueLabels?: { which?: 'all' | 'last' };
  }
}

import { prefersReducedMotion } from './motion';

// Chart.js setup, shared by every chart in the app.
// We only register the pieces we use (bar charts, two axes, tooltips), so the
// rest of Chart.js is left out of the build and the app stays small.
Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

// One calm style for all charts.
export const CHART_COLORS = {
  series: '#338ced', // the single series colour (validated palette, slot 1, dark-mode step)
  ink: '#efefef', // values printed on the chart
  inkMuted: '#a1a1aa', // axis labels
  grid: '#2e2e36', // hairline gridlines
  axis: '#4a4a52', // the baseline
};

Chart.defaults.font.family = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
Chart.defaults.font.size = 13;
Chart.defaults.color = CHART_COLORS.inkMuted;
Chart.defaults.animation = false; // calm: charts appear instantly, no bouncing bars
Chart.defaults.maintainAspectRatio = false; // the box around the canvas sets the height

/**
 * Our own tiny plugin: prints the value at the end of a bar.
 * `which: 'all'` labels every bar; `which: 'last'` only the last one (e.g. this week),
 * so the chart isn't covered in numbers.
 */
const valueLabels: Plugin<'bar'> = {
  id: 'valueLabels',
  afterDatasetsDraw(chart, _args, options) {
    const which = options.which;
    if (!which) return;
    const { ctx } = chart;
    const meta = chart.getDatasetMeta(0);
    const values = chart.data.datasets[0].data as number[];
    const horizontal = chart.options.indexAxis === 'y';

    ctx.save();
    ctx.fillStyle = CHART_COLORS.ink;
    ctx.font = `600 13px ${Chart.defaults.font.family}`;
    meta.data.forEach((bar, i) => {
      if (which === 'last' && i !== meta.data.length - 1) return;
      const { x, y } = bar.getProps(['x', 'y'], true);
      if (horizontal) {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(values[i]), x + 6, y);
      } else {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(String(values[i]), x, y - 4);
      }
    });
    ctx.restore();
  },
};

/** Shared look for bars: thin, rounded at the data end, square at the baseline. */
export const BAR_STYLE = {
  backgroundColor: CHART_COLORS.series,
  hoverBackgroundColor: '#1b64be',
  maxBarThickness: 24,
  borderRadius: 4,
  borderSkipped: 'start' as const, // keep the baseline end square
};

/** Axis styling: hairline grid on the value axis, none on the category axis. */
export function valueAxis() {
  return {
    beginAtZero: true,
    ticks: { precision: 0 }, // whole numbers only (you can't lose half a mistake)
    grid: { color: CHART_COLORS.grid },
    border: { color: CHART_COLORS.axis },
  };
}

export function categoryAxis() {
  return {
    grid: { display: false },
    border: { color: CHART_COLORS.axis },
  };
}

/** Tooltip styling shared by all charts. */
export const TOOLTIP_STYLE = {
  backgroundColor: '#f5f5f7', // a light tooltip stands out on the dark cards
  titleColor: '#101016',
  bodyColor: '#101016',
  padding: 10,
  cornerRadius: 8,
  displayColors: false,
  titleFont: { weight: 600 as const },
};

/** Creates a bar chart, with our value-label plugin available. */
export function createBarChart(canvas: HTMLCanvasElement, config: ChartConfiguration<'bar'>): Chart<'bar'> {
  // Bars grow from the axis when the chart first appears, one shortly after
  // another. Skipped if the person has asked their device for less motion.
  const animation = prefersReducedMotion()
    ? false
    : {
        duration: 800,
        easing: 'easeOutQuart' as const,
        delay: (context: { type: string; mode: string; dataIndex: number }) =>
          context.type === 'data' && context.mode === 'default' ? context.dataIndex * 60 : 0,
      };
  return new Chart(canvas, { ...config, options: { ...config.options, animation }, plugins: [valueLabels] });
}
