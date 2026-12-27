// src/scope.tsx
import { createElement, Fragment } from "react";
import { scopedToPackage } from "@timon/system";
var PLUGIN = "workflows";
var PackageScope = scopedToPackage(PLUGIN, ({ children }) => /* @__PURE__ */ createElement(Fragment, null, children));

export {
  PLUGIN,
  PackageScope
};
