// src/project-todo-links.tsx
import { createElement } from "react";
function safeHref(url) {
  if (!url) return void 0;
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : void 0;
  } catch {
    return void 0;
  }
}
function ExternalLink({ link }) {
  const text = link.label || `${link.provider} · ${link.ref}`;
  const href = safeHref(link.url);
  return /* @__PURE__ */ createElement("li", { className: "flex items-baseline gap-2 text-[12.5px]", title: `${link.provider} · ${link.ref}` }, href ? /* @__PURE__ */ createElement("a", { href, target: "_blank", rel: "noopener noreferrer", className: "truncate text-primary underline-offset-2 hover:underline" }, text) : /* @__PURE__ */ createElement("span", { className: "truncate" }, text));
}

export {
  safeHref,
  ExternalLink
};
