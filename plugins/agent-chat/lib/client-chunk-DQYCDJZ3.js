// src/scope.tsx
import { createElement, Fragment } from "react";
import { scopedToPackage } from "@timon/system";
var PLUGIN = "agent-chat";
var Scope = scopedToPackage(PLUGIN, ({ children }) => /* @__PURE__ */ createElement(Fragment, null, children));

export {
  PLUGIN,
  Scope
};
