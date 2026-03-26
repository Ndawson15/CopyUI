import * as cheerio from "cheerio";
import type {
  AnyNode,
  Element as DomElement,
  Text as DomText,
} from "domhandler";
import * as prettier from "prettier/standalone";
import * as estree from "prettier/plugins/estree";
import * as babel from "prettier/plugins/babel";

const VOID = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

function attrName(name: string): string {
  if (name === "class") return "className";
  if (name === "for") return "htmlFor";
  if (!name.includes("-")) return name;
  const parts = name.split("-");
  return (
    parts[0] +
    parts
      .slice(1)
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
      .join("")
  );
}

function attrsToJsx(attribs: Record<string, string> | undefined): string {
  if (!attribs) return "";
  let s = "";
  for (const [k, v] of Object.entries(attribs)) {
    if (k.startsWith("on")) continue;
    if (k === "xmlns") continue;
    const name = attrName(k);
    if (v === "" || v === name) {
      s += ` ${name}`;
    } else {
      s += ` ${name}={${JSON.stringify(v)}}`;
    }
  }
  return s;
}

function escapeJsxText(text: string): string {
  const t = text.replace(/\u00a0/g, " ");
  if (/[{<>}]/.test(t)) {
    return `{${JSON.stringify(t)}}`;
  }
  return t;
}

function nodeToJsx(node: AnyNode): string {
  if (node.type === "text") {
    const t = (node as DomText).data ?? "";
    if (!t.trim()) return "";
    return escapeJsxText(t);
  }
  if (node.type === "comment") return "";
  if (node.type === "directive") return "";
  if (node.type === "cdata") return "";
  if (node.type === "tag") {
    const el = node as DomElement;
    const tag = el.name;
    if (tag === "script" || tag === "style" || tag === "noscript") return "";
    const attrs = attrsToJsx(el.attribs);
    const children = (el.children ?? []).map(nodeToJsx).join("");
    if (VOID.has(tag)) {
      return `<${tag}${attrs} />`;
    }
    return `<${tag}${attrs}>${children}</${tag}>`;
  }
  return "";
}

export async function htmlFragmentToJsxComponent(
  htmlFragment: string,
  componentName: string,
): Promise<string> {
  const wrapped = `<div data-copyui-root="1">${htmlFragment}</div>`;
  const $ = cheerio.load(wrapped);
  const root = $("div[data-copyui-root='1']").get(0) as DomElement | undefined;
  if (!root?.children?.length) {
    return formatComponent(componentName, "<div />");
  }
  const inner = root.children.map((c) => nodeToJsx(c)).join("\n");
  const body = inner.trim() ? inner : "<div />";
  return formatComponent(componentName, body);
}

async function formatComponent(name: string, jsxBody: string): Promise<string> {
  // Use React.Fragment so the preview iframe (Babel classic + UMD React) never misparses `<>`.
  const raw = `export default function ${name}() {
  return (
    <React.Fragment>
${indent(jsxBody, 6)}
    </React.Fragment>
  );
}
`;
  return prettier.format(raw, {
    parser: "babel-ts",
    plugins: [estree, babel],
    semi: true,
    singleQuote: false,
    trailingComma: "es5",
  });
}

function indent(s: string, spaces: number): string {
  const pad = " ".repeat(spaces);
  return s
    .split("\n")
    .map((line) => (line.trim() ? pad + line : line))
    .join("\n");
}
