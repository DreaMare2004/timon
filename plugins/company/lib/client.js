// src/client.tsx
import { createElement, lazy, Suspense } from "react";
import { registerProductPage, whilePageAllowed } from "@timon/system";
var Chart = lazy(() => import("/api/ui/plugin-bundles/company/client-company-view-G7O64ZCT.js").then((m) => ({ default: m.CompanyView })));
var CompanyView = () => /* @__PURE__ */ createElement(Suspense, { fallback: null }, /* @__PURE__ */ createElement(Chart, null));
function apply(ctx) {
  registerProductPage(ctx, { route: "/company", Component: CompanyView });
  ctx.effect(() => whilePageAllowed("/agents", () => ctx.slots.register({ slot: "agents.view", key: "company" }, CompanyView)));
}
export {
  apply
};
