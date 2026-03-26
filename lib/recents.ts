export type RecentSnippet = {
  id: string;
  mode: "paste" | "url";
  /** Legacy first-line preview; prefer componentName + display helpers. */
  label: string;
  code: string;
  /** From Extract from URL "Component name" when saved. */
  componentName?: string;
  sourceUrl?: string;
  createdAt: number;
};

const STORAGE_KEY = "copyui-recents-v1";
const MAX = 20;

function safeParse(raw: string | null): RecentSnippet[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is RecentSnippet =>
        typeof x === "object" &&
        x !== null &&
        typeof (x as RecentSnippet).id === "string" &&
        typeof (x as RecentSnippet).code === "string" &&
        typeof (x as RecentSnippet).createdAt === "number",
    );
  } catch {
    return [];
  }
}

export function loadRecents(): RecentSnippet[] {
  if (typeof window === "undefined") return [];
  return safeParse(window.localStorage.getItem(STORAGE_KEY))
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, MAX);
}

export function saveRecents(items: RecentSnippet[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX)));
}

function newId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function pushRecent(entry: {
  mode: "paste" | "url";
  label: string;
  code: string;
  sourceUrl?: string;
  componentName?: string;
}): void {
  const items = loadRecents();
  const cn = entry.componentName?.trim();
  const next: RecentSnippet = {
    id: newId(),
    mode: entry.mode,
    label: entry.label.slice(0, 120),
    code: entry.code,
    componentName: cn ? cn.slice(0, 120) : undefined,
    sourceUrl: entry.sourceUrl,
    createdAt: Date.now(),
  };
  const deduped = items.filter(
    (i) => i.code !== next.code || i.mode !== next.mode,
  );
  deduped.unshift(next);
  saveRecents(deduped);
}

export function deleteRecent(id: string): void {
  const items = loadRecents().filter((i) => i.id !== id);
  saveRecents(items);
}

export function snippetLabelFromCode(code: string): string {
  const line =
    code
      .split("\n")
      .map((l) => l.trim())
      .find(Boolean) ?? "Snippet";
  return line.slice(0, 120);
}

/** Parses `export default function Name` / `export default function Name(` */
export function defaultExportNameFromCode(code: string): string | null {
  const m = /export\s+default\s+function\s+(\w+)/.exec(code.trim());
  return m ? m[1] : null;
}

/** Title for Recents list: saved component name, else parsed export, else legacy label. */
export function snippetDisplayName(item: RecentSnippet): string {
  if (item.componentName?.trim()) return item.componentName.trim();
  const fromCode = defaultExportNameFromCode(item.code);
  if (fromCode) return fromCode;
  return item.label || "Snippet";
}
