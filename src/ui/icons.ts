// Simple line icons for the phone tab bar. Each icon is a list of SVG path
// shapes on a 24 × 24 grid, drawn with the text colour (currentColor), so an
// icon changes colour together with its label.

const ICONS = {
  // A bar chart
  dashboard: ['M4 4v16h16', 'M9 16v-4', 'M13 16V8', 'M17 16v-6'],
  // A plus inside a circle
  log: ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z', 'M12 8v8', 'M8 12h8'],
  // A list with bullet points
  mistakes: ['M9 6h11', 'M9 12h11', 'M9 18h11', 'M4.5 6h.01', 'M4.5 12h.01', 'M4.5 18h.01'],
  // A calendar with a tick
  plan: ['M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M8 3v4', 'M16 3v4', 'M9 14l2 2 4-4'],
  // A box with a lid (your saved data)
  data: ['M4 9h16v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z', 'M3 5h18v4H3z', 'M10 13h4'],
} as const;

export type IconName = keyof typeof ICONS;

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Builds an icon. It's hidden from screen readers, because its label says the same thing. */
export function icon(name: IconName): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  for (const d of ICONS[name]) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}
