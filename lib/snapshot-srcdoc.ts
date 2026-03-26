/**
 * Injects hover/click selection UI into a full HTML document for srcdoc iframes.
 */
const SELECTION_SCRIPT = `
(function () {
  var overlay = document.createElement("div");
  overlay.setAttribute("data-copyui-overlay", "1");
  overlay.style.cssText =
    "position:fixed;pointer-events:none;border:2px dotted #2563eb;z-index:2147483647;background:rgba(37,99,235,0.06);display:none;box-sizing:border-box;";
  var badge = document.createElement("button");
  badge.type = "button";
  badge.setAttribute("data-copyui-main-badge", "1");
  badge.setAttribute("title", "Select main component");
  badge.setAttribute("aria-label", "Select main component");
  badge.style.cssText =
    "position:absolute;top:4px;right:4px;z-index:2;display:flex;align-items:center;gap:4px;max-width:calc(100% - 8px);padding:4px 7px;margin:0;border:none;border-radius:6px;background:rgba(37,99,235,0.96);color:#fff;font:600 10px/1.2 system-ui,-apple-system,sans-serif;cursor:pointer;pointer-events:auto;box-shadow:0 1px 4px rgba(0,0,0,0.2);text-align:left;";
  badge.innerHTML =
    '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>' +
    '<span style="white-space:normal">Select main component</span>';
  overlay.appendChild(badge);
  document.documentElement.appendChild(overlay);

  var currentHoverEl = null;

  function pick(el) {
    if (!el || el.nodeType !== 1) return null;
    if (el === overlay || el.closest("[data-copyui-overlay]")) return null;
    if (el === document.documentElement || el === document.body) return null;
    return el;
  }
  /** True when climbing to this node would mean "the whole page" (main column, app root, etc.). */
  function isLikelyPageShell(node) {
    if (!node || node.nodeType !== 1) return true;
    var tag = node.tagName;
    if (tag === "MAIN" || tag === "BODY" || tag === "HTML") return true;
    var role = node.getAttribute && node.getAttribute("role");
    if (role === "main" || role === "document") return true;
    var id = node.id || "";
    if (id === "__next" || id === "__nuxt" || id === "gatsby-focus-wrapper")
      return true;
    var r = node.getBoundingClientRect();
    var vw = window.innerWidth || document.documentElement.clientWidth;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    if (vw < 1 || vh < 1) return false;
    var w = r.width / vw;
    var h = r.height / vh;
    var area = (r.width * r.height) / (vw * vh);
    if (area > 0.78) return true;
    if (w > 0.94 && h > 0.84) return true;
    if (h > 0.9 && w > 0.76) return true;
    return false;
  }
  /** Walk up past nested wrappers, but stop before page shells so we keep one component, not the layout. */
  function climbOuterBlock(el, maxSteps) {
    var i = 0;
    while (i < maxSteps && el.parentElement) {
      var next = pick(el.parentElement);
      if (!next) break;
      if (isLikelyPageShell(next)) break;
      el = next;
      i++;
    }
    return el;
  }

  function syncOverlayToEl(el) {
    var r = el.getBoundingClientRect();
    overlay.style.display = "block";
    overlay.style.left = r.left + "px";
    overlay.style.top = r.top + "px";
    overlay.style.width = r.width + "px";
    overlay.style.height = r.height + "px";
    var tooSmall = r.width < 96 || r.height < 36;
    badge.style.display = tooSmall ? "none" : "flex";
  }

  badge.addEventListener(
    "click",
    function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (!currentHoverEl) return;
      var el = climbOuterBlock(currentHoverEl, 8);
      window.parent.postMessage(
        { type: "COPYUI_SNAPSHOT", outerHTML: el.outerHTML },
        "*",
      );
    },
    true,
  );

  document.addEventListener(
    "mousemove",
    function (e) {
      var el = pick(e.target);
      if (!el) {
        var raw = e.target;
        if (
          raw &&
          raw.nodeType === 1 &&
          raw.closest &&
          raw.closest("[data-copyui-main-badge]") &&
          currentHoverEl
        ) {
          syncOverlayToEl(currentHoverEl);
          return;
        }
        overlay.style.display = "none";
        currentHoverEl = null;
        return;
      }
      currentHoverEl = el;
      syncOverlayToEl(el);
    },
    true,
  );
  document.addEventListener(
    "click",
    function (e) {
      var rawClick = e.target;
      if (
        rawClick &&
        rawClick.nodeType === 1 &&
        rawClick.closest &&
        rawClick.closest("[data-copyui-main-badge]")
      )
        return;
      var el = pick(e.target);
      if (!el) return;
      if (e.shiftKey) {
        el = climbOuterBlock(el, 8);
      }
      e.preventDefault();
      e.stopPropagation();
      window.parent.postMessage(
        { type: "COPYUI_SNAPSHOT", outerHTML: el.outerHTML },
        "*",
      );
    },
    true,
  );
})();
`.trim();

export function buildSnapshotSrcdoc(fullHtml: string, baseHref: string): string {
  const safeBase = baseHref.replace(/"/g, "&quot;");
  const baseTag = `<base href="${safeBase}">`;
  const script = `<script>${SELECTION_SCRIPT}</script>`;

  let out = fullHtml;
  if (/<head[^>]*>/i.test(out)) {
    out = out.replace(/<head[^>]*>/i, (m) => `${m}<meta charset="utf-8">${baseTag}`);
  } else {
    out = `<!DOCTYPE html><html><head><meta charset="utf-8">${baseTag}</head><body>${out}</body></html>`;
  }
  if (/<\/body>/i.test(out)) {
    out = out.replace(/<\/body>/i, `${script}</body>`);
  } else {
    out += script;
  }
  return out;
}
