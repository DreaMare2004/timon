import {
  ListTodo,
  MessageSquare
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/job-links-menu.tsx
import { createElement, Fragment } from "react";
import { chatMissionHref, Dropdown, requestNavigation } from "@timon/system";
import { t } from "@timon/ui";
var MENU_TODOS = 3;
function JobLinksMenuItems({ links, onOpenTodo, itemClassName }) {
  if (!links || links.todos.length === 0 && !links.pilot_mission_id) return null;
  const pilot = links.pilot_mission_id;
  return /* @__PURE__ */ createElement(Fragment, null, links.todos.slice(0, MENU_TODOS).map((todo) => /* @__PURE__ */ createElement(Dropdown.Item, { key: todo.id, "data-menu-todo": todo.id, onSelect: () => onOpenTodo(todo.id), className: itemClassName, title: todo.text }, /* @__PURE__ */ createElement(ListTodo, { className: "size-3.5" }), t("landings.links.showTodo", { id: todo.id }))), pilot && /* @__PURE__ */ createElement(Dropdown.Item, { "data-menu-pilot": pilot, onSelect: () => requestNavigation(chatMissionHref(pilot)), className: itemClassName }, /* @__PURE__ */ createElement(MessageSquare, { className: "size-3.5" }), t("landings.links.openJob")));
}

export {
  JobLinksMenuItems
};
