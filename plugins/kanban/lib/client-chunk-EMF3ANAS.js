import {
  ProductTodoLanding
} from "/api/ui/plugin-bundles/kanban/client-chunk-W42TNDDN.js";
import {
  safeHref
} from "/api/ui/plugin-bundles/kanban/client-chunk-TN5ISWK5.js";
import {
  Bug,
  Check,
  ChevronDown,
  Circle,
  CircleCheck,
  CircleDot,
  CircleDotDashed,
  Flame,
  FlaskConical,
  Lightbulb,
  Search,
  TriangleAlert
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/project-todo-tag-chips.tsx
import { createElement } from "react";
import {
  isCockpitAuthor,
  PROGRESS_CLASS,
  TODO_PROGRESSES,
  TODO_URGENCIES,
  URGENCY_CLASS
} from "@timon/system";
import { cn, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, t } from "@timon/ui";
var URGENCY_ICON = {
  critical: Flame,
  bug: Bug,
  minor: TriangleAlert,
  idea: Lightbulb
};
var PROGRESS_ICON = {
  todo: Circle,
  analyzed: Search,
  partial: CircleDotDashed,
  to_test: FlaskConical,
  done: CircleCheck
};
var CHIP = "inline-flex items-center gap-1 rounded-md border px-1.5 py-px text-[10.5px] font-medium leading-4";
var CHIP_COMPACT = "h-6 gap-0.5 px-1 py-0";
function UrgencyBadge({ value, compact, children }) {
  const Icon = URGENCY_ICON[value];
  return /* @__PURE__ */ createElement("span", { className: cn(CHIP, compact && CHIP_COMPACT, URGENCY_CLASS[value]) }, /* @__PURE__ */ createElement(Icon, { className: "size-3", "aria-hidden": true }), !compact && t(`projectTodo.urgency.${value}`), children);
}
function MetaBadge({ children, title }) {
  return /* @__PURE__ */ createElement("span", { title, className: cn(CHIP, "border-transparent bg-foreground/[0.06] normal-case tracking-normal text-muted-foreground tabular-nums") }, children);
}
function todoAuthorLabel(author) {
  return isCockpitAuthor(author) ? t("projectTodo.authorUser") : author;
}
function AuthorBadge({ author, links }) {
  if (links?.some((link) => link.provider === author)) return null;
  return /* @__PURE__ */ createElement(MetaBadge, null, todoAuthorLabel(author));
}
function UntypedBadge({ compact, children }) {
  return /* @__PURE__ */ createElement("span", { className: cn(CHIP, compact && CHIP_COMPACT, "border-transparent bg-foreground/[0.06] text-muted-foreground") }, /* @__PURE__ */ createElement(Circle, { className: "size-3", "aria-hidden": true }), !compact && t("projectTodo.urgencyNone"), children);
}
function ProgressBadge({ value }) {
  const Icon = PROGRESS_ICON[value];
  return /* @__PURE__ */ createElement("span", { className: cn(CHIP, PROGRESS_CLASS[value]) }, /* @__PURE__ */ createElement(Icon, { className: "size-3", "aria-hidden": true }), t(`projectTodo.progress.${value}`));
}
function Picker({
  values,
  selected,
  onSelect,
  classes,
  icons,
  labelKey,
  allowClear
}) {
  return /* @__PURE__ */ createElement("div", { className: "flex flex-wrap gap-1.5" }, values.map((v) => {
    const Icon = icons[v];
    const active = v === selected;
    return /* @__PURE__ */ createElement(
      "button",
      {
        key: v,
        type: "button",
        "aria-pressed": active,
        onClick: () => onSelect(active && allowClear ? null : v),
        className: cn(
          CHIP,
          "transition-opacity",
          active ? classes[v] : "border-border bg-transparent text-muted-foreground/70 opacity-70 hover:opacity-100"
        )
      },
      /* @__PURE__ */ createElement(Icon, { className: "size-3", "aria-hidden": true }),
      t(`${labelKey}.${v}`)
    );
  }));
}
function UrgencyPicker({ value, onChange }) {
  return /* @__PURE__ */ createElement(
    Picker,
    {
      values: TODO_URGENCIES,
      selected: value,
      onSelect: onChange,
      classes: URGENCY_CLASS,
      icons: URGENCY_ICON,
      labelKey: "projectTodo.urgency",
      allowClear: true
    }
  );
}
function ProgressPicker({ value, onChange }) {
  return /* @__PURE__ */ createElement(
    Picker,
    {
      values: TODO_PROGRESSES,
      selected: value,
      onSelect: (v) => {
        if (v) onChange(v);
      },
      classes: PROGRESS_CLASS,
      icons: PROGRESS_ICON,
      labelKey: "projectTodo.progress",
      allowClear: false
    }
  );
}
function TagMenu({
  values,
  selected,
  onSelect,
  classes,
  icons,
  labelKey,
  allowClear,
  emptyLabel,
  ariaLabel
}) {
  const Active = selected ? icons[selected] : null;
  return /* @__PURE__ */ createElement(DropdownMenu, null, /* @__PURE__ */ createElement(DropdownMenuTrigger, { asChild: true }, /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      "aria-label": ariaLabel,
      className: cn(
        CHIP,
        "transition-colors hover:brightness-125",
        selected ? classes[selected] : "border-dashed border-border text-muted-foreground"
      )
    },
    Active && /* @__PURE__ */ createElement(Active, { className: "size-3", "aria-hidden": true }),
    selected ? t(`${labelKey}.${selected}`) : emptyLabel,
    /* @__PURE__ */ createElement(ChevronDown, { className: "size-3 opacity-60", "aria-hidden": true })
  )), /* @__PURE__ */ createElement(DropdownMenuContent, { align: "start", className: "min-w-[10rem]" }, values.map((v) => {
    const Icon = icons[v];
    return /* @__PURE__ */ createElement(DropdownMenuItem, { key: v, onSelect: () => onSelect(v), className: "gap-2 text-[12.5px]" }, /* @__PURE__ */ createElement(Icon, { className: "size-3.5", "aria-hidden": true }), t(`${labelKey}.${v}`), v === selected && /* @__PURE__ */ createElement(Check, { className: "ml-auto size-3.5", "aria-hidden": true }));
  }), allowClear && selected && /* @__PURE__ */ createElement(DropdownMenuItem, { onSelect: () => onSelect(null), className: "text-[12.5px] text-muted-foreground" }, t("projectTodo.detail.clearTag"))));
}
function UrgencyMenu({ value, onChange }) {
  return /* @__PURE__ */ createElement(
    TagMenu,
    {
      values: TODO_URGENCIES,
      selected: value,
      onSelect: onChange,
      classes: URGENCY_CLASS,
      icons: URGENCY_ICON,
      labelKey: "projectTodo.urgency",
      allowClear: true,
      emptyLabel: t("projectTodo.detail.untyped"),
      ariaLabel: t("projectTodo.fieldUrgency")
    }
  );
}
function ProgressMenu({ value, onChange }) {
  return /* @__PURE__ */ createElement(
    TagMenu,
    {
      values: TODO_PROGRESSES,
      selected: value,
      onSelect: (v) => {
        if (v) onChange(v);
      },
      classes: PROGRESS_CLASS,
      icons: PROGRESS_ICON,
      labelKey: "projectTodo.progress",
      allowClear: false,
      emptyLabel: "",
      ariaLabel: t("projectTodo.fieldProgress")
    }
  );
}

// src/todo-issue-chips.tsx
import { createElement as createElement2, Fragment } from "react";
import { cn as cn2, t as t2 } from "@timon/ui";
var GITHUB_ISSUE_PROVIDER = "github";
var ISSUE_REF = /^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)#([1-9]\d{0,9})$/;
function linkIssue(link) {
  if (link.provider !== GITHUB_ISSUE_PROVIDER) return null;
  const m = ISSUE_REF.exec(link.ref.trim());
  if (!m || m[1] === "." || m[1] === ".." || m[2] === "." || m[2] === "..") return null;
  return { repo: `${m[1]}/${m[2]}`, number: Number(m[3]), href: safeHref(link.url) };
}
function todoIssues(item) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const link of item.links ?? []) {
    const issue = linkIssue(link);
    const key = issue && `${issue.repo.toLowerCase()}#${issue.number}`;
    if (!issue || !key || seen.has(key)) continue;
    seen.add(key);
    out.push(issue);
  }
  return out;
}
function todoIsExternal(item) {
  return (item.links ?? []).some((link) => !!link.plugin_id);
}
function todoHasOrigin(item) {
  return todoIsExternal(item) || todoIssues(item).length > 0;
}
var CHIP2 = "inline-flex items-center gap-1 rounded-md border border-transparent px-1.5 py-px text-[10.5px] font-medium leading-4";
var stop = (e) => {
  e.stopPropagation();
};
function IssueChip({ issue }) {
  const label = t2("projectTodo.origin.issue", { repo: issue.repo, number: issue.number });
  const body = /* @__PURE__ */ createElement2(Fragment, null, /* @__PURE__ */ createElement2(CircleDot, { className: "size-3", "aria-hidden": true }), /* @__PURE__ */ createElement2("span", { className: "tabular-nums" }, "#", issue.number));
  const tone = "bg-foreground/[0.06] text-muted-foreground";
  return issue.href ? /* @__PURE__ */ createElement2(
    "a",
    {
      href: issue.href,
      target: "_blank",
      rel: "noopener noreferrer",
      "data-todo-issue": issue.number,
      title: label,
      "aria-label": label,
      onClick: stop,
      onPointerDown: stop,
      className: cn2(CHIP2, tone, "underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring")
    },
    body
  ) : /* @__PURE__ */ createElement2("span", { "data-todo-issue": issue.number, title: label, "aria-label": label, className: cn2(CHIP2, tone) }, body);
}
function ExternalChip() {
  return /* @__PURE__ */ createElement2(
    "span",
    {
      "data-todo-external": "",
      title: t2("projectTodo.origin.externalHint"),
      className: cn2(CHIP2, "bg-sky-500/[0.14] text-sky-700 dark:text-sky-300")
    },
    t2("projectTodo.origin.external")
  );
}
function TodoOriginChips({ item }) {
  const issues = todoIssues(item);
  const external = todoIsExternal(item);
  if (issues.length === 0 && !external) return null;
  return /* @__PURE__ */ createElement2(Fragment, null, issues.map((issue) => /* @__PURE__ */ createElement2(IssueChip, { key: `${issue.repo}#${issue.number}`, issue })), external && /* @__PURE__ */ createElement2(ExternalChip, null));
}

// src/todo-landing-slot.tsx
import { createElement as createElement3 } from "react";
import { SlotSingle, TODO_LANDING_SLOT, TodoItemProvider, useSlotEntries } from "@timon/system";
function useTodoLandingReplaced() {
  const occupant = useSlotEntries(TODO_LANDING_SLOT)[0];
  return !!occupant && !occupant.fallback;
}
function TodoLandingSlot({ item }) {
  const replaced = useTodoLandingReplaced();
  if (!replaced && !item.landing) return null;
  return /* @__PURE__ */ createElement3(TodoItemProvider, { item }, replaced ? /* @__PURE__ */ createElement3(SlotSingle, { name: TODO_LANDING_SLOT }) : /* @__PURE__ */ createElement3(ProductTodoLanding, null));
}

export {
  UrgencyBadge,
  MetaBadge,
  todoAuthorLabel,
  AuthorBadge,
  UntypedBadge,
  ProgressBadge,
  UrgencyPicker,
  ProgressPicker,
  UrgencyMenu,
  ProgressMenu,
  linkIssue,
  todoIssues,
  todoHasOrigin,
  TodoOriginChips,
  useTodoLandingReplaced,
  TodoLandingSlot
};
