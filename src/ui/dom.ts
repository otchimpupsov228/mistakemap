// A tiny helper for building HTML elements in TypeScript.
//
// Why not innerHTML? Text typed by the user (or loaded from an imported file)
// could contain something like <img onerror=...>. Setting it with textContent
// always shows it as plain text, so it can never run as code.

type Child = Node | string | null | undefined | false;

interface Props {
  className?: string;
  text?: string;
  attrs?: Record<string, string>;
  on?: Partial<Record<keyof HTMLElementEventMap, (event: Event) => void>>;
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  children: Child[] = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (props.className) node.className = props.className;
  if (props.text !== undefined) node.textContent = props.text;
  for (const [name, value] of Object.entries(props.attrs ?? {})) {
    node.setAttribute(name, value);
  }
  for (const [eventName, handler] of Object.entries(props.on ?? {})) {
    if (handler) node.addEventListener(eventName, handler);
  }
  for (const child of children) {
    // Skip empty children so callers can write `condition && el(...)`.
    if (child === null || child === undefined || child === false) continue;
    node.append(child); // append() treats strings as plain text, not HTML
  }
  return node;
}
