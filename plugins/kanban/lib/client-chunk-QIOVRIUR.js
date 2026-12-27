// src/scope.tsx
import { createElement, Fragment } from "react";
import { scopedToPackage } from "@timon/system";
var Scope = scopedToPackage("kanban", ({ children }) => /* @__PURE__ */ createElement(Fragment, null, children));

export {
  Scope
};
