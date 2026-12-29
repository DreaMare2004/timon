import {
  PLUGIN
} from "/api/ui/plugin-bundles/agent-chat/client-chunk-DQYCDJZ3.js";
import {
  currentInstances,
  deleteInstance,
  instanceTitle,
  loadInstances,
  renameInstanceAgents,
  saveInstance,
  subscribeInstances,
  t
} from "/api/ui/plugin-bundles/agent-chat/client-chunk-C7TBGLG2.js";

// src/client.tsx
import { createElement, lazy, Suspense, useSyncExternalStore } from "react";
import { Tile } from "@timon/ui";
import { AGENTS_CHANGED_EVENT, installPackageStyles, scopedToPackage } from "@timon/system";

// timon:styles
var styles_default = ":where([data-timon-in-agent-chat]) .pointer-events-none, :where([data-timon-in-agent-chat]).pointer-events-none {\npointer-events: none\n}\n:where([data-timon-in-agent-chat]) .\\!visible, :where([data-timon-in-agent-chat]).\\!visible {\nvisibility: visible !important\n}\n:where([data-timon-in-agent-chat]) .visible, :where([data-timon-in-agent-chat]).visible {\nvisibility: visible\n}\n:where([data-timon-in-agent-chat]) .fixed, :where([data-timon-in-agent-chat]).fixed {\nposition: fixed\n}\n:where([data-timon-in-agent-chat]) .absolute, :where([data-timon-in-agent-chat]).absolute {\nposition: absolute\n}\n:where([data-timon-in-agent-chat]) .relative, :where([data-timon-in-agent-chat]).relative {\nposition: relative\n}\n:where([data-timon-in-agent-chat]) .left-2\\.5, :where([data-timon-in-agent-chat]).left-2\\.5 {\nleft: 0.625rem\n}\n:where([data-timon-in-agent-chat]) .top-1\\/2, :where([data-timon-in-agent-chat]).top-1\\/2 {\ntop: 50%\n}\n:where([data-timon-in-agent-chat]) .z-50, :where([data-timon-in-agent-chat]).z-50 {\nz-index: 50\n}\n:where([data-timon-in-agent-chat]) .ml-auto, :where([data-timon-in-agent-chat]).ml-auto {\nmargin-left: auto\n}\n:where([data-timon-in-agent-chat]) .mt-2, :where([data-timon-in-agent-chat]).mt-2 {\nmargin-top: 0.5rem\n}\n:where([data-timon-in-agent-chat]) .block, :where([data-timon-in-agent-chat]).block {\ndisplay: block\n}\n:where([data-timon-in-agent-chat]) .flex, :where([data-timon-in-agent-chat]).flex {\ndisplay: flex\n}\n:where([data-timon-in-agent-chat]) .grid, :where([data-timon-in-agent-chat]).grid {\ndisplay: grid\n}\n:where([data-timon-in-agent-chat]) .size-10, :where([data-timon-in-agent-chat]).size-10 {\nwidth: 2.5rem;\nheight: 2.5rem\n}\n:where([data-timon-in-agent-chat]) .size-3\\.5, :where([data-timon-in-agent-chat]).size-3\\.5 {\nwidth: 0.875rem;\nheight: 0.875rem\n}\n:where([data-timon-in-agent-chat]) .size-6, :where([data-timon-in-agent-chat]).size-6 {\nwidth: 1.5rem;\nheight: 1.5rem\n}\n:where([data-timon-in-agent-chat]) .size-7, :where([data-timon-in-agent-chat]).size-7 {\nwidth: 1.75rem;\nheight: 1.75rem\n}\n:where([data-timon-in-agent-chat]) .max-h-56, :where([data-timon-in-agent-chat]).max-h-56 {\nmax-height: 14rem\n}\n:where([data-timon-in-agent-chat]) .max-h-\\[6\\.5rem\\], :where([data-timon-in-agent-chat]).max-h-\\[6\\.5rem\\] {\nmax-height: 6.5rem\n}\n:where([data-timon-in-agent-chat]) .min-h-0, :where([data-timon-in-agent-chat]).min-h-0 {\nmin-height: 0px\n}\n:where([data-timon-in-agent-chat]) .w-full, :where([data-timon-in-agent-chat]).w-full {\nwidth: 100%\n}\n:where([data-timon-in-agent-chat]) .min-w-0, :where([data-timon-in-agent-chat]).min-w-0 {\nmin-width: 0px\n}\n:where([data-timon-in-agent-chat]) .max-w-\\[45\\%\\], :where([data-timon-in-agent-chat]).max-w-\\[45\\%\\] {\nmax-width: 45%\n}\n:where([data-timon-in-agent-chat]) .max-w-md, :where([data-timon-in-agent-chat]).max-w-md {\nmax-width: 28rem\n}\n:where([data-timon-in-agent-chat]) .flex-1, :where([data-timon-in-agent-chat]).flex-1 {\nflex: 1 1 0%\n}\n:where([data-timon-in-agent-chat]) .shrink-0, :where([data-timon-in-agent-chat]).shrink-0 {\nflex-shrink: 0\n}\n:where([data-timon-in-agent-chat]) .-translate-y-1\\/2, :where([data-timon-in-agent-chat]).-translate-y-1\\/2 {\n--tw-translate-y: -50%;\ntransform: translate(var(--tw-translate-x), var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))\n}\n:where([data-timon-in-agent-chat]) .cursor-default, :where([data-timon-in-agent-chat]).cursor-default {\ncursor: default\n}\n:where([data-timon-in-agent-chat]) .cursor-pointer, :where([data-timon-in-agent-chat]).cursor-pointer {\ncursor: pointer\n}\n:where([data-timon-in-agent-chat]) .resize, :where([data-timon-in-agent-chat]).resize {\nresize: both\n}\n:where([data-timon-in-agent-chat]) .flex-col, :where([data-timon-in-agent-chat]).flex-col {\nflex-direction: column\n}\n:where([data-timon-in-agent-chat]) .flex-wrap, :where([data-timon-in-agent-chat]).flex-wrap {\nflex-wrap: wrap\n}\n:where([data-timon-in-agent-chat]) .place-items-center, :where([data-timon-in-agent-chat]).place-items-center {\nplace-items: center\n}\n:where([data-timon-in-agent-chat]) .items-center, :where([data-timon-in-agent-chat]).items-center {\nalign-items: center\n}\n:where([data-timon-in-agent-chat]) .justify-center, :where([data-timon-in-agent-chat]).justify-center {\njustify-content: center\n}\n:where([data-timon-in-agent-chat]) .gap-0\\.5, :where([data-timon-in-agent-chat]).gap-0\\.5 {\ngap: 0.125rem\n}\n:where([data-timon-in-agent-chat]) .gap-1, :where([data-timon-in-agent-chat]).gap-1 {\ngap: 0.25rem\n}\n:where([data-timon-in-agent-chat]) .gap-1\\.5, :where([data-timon-in-agent-chat]).gap-1\\.5 {\ngap: 0.375rem\n}\n:where([data-timon-in-agent-chat]) .gap-2, :where([data-timon-in-agent-chat]).gap-2 {\ngap: 0.5rem\n}\n:where([data-timon-in-agent-chat]) .gap-3, :where([data-timon-in-agent-chat]).gap-3 {\ngap: 0.75rem\n}\n:where([data-timon-in-agent-chat]) .gap-4, :where([data-timon-in-agent-chat]).gap-4 {\ngap: 1rem\n}\n:where([data-timon-in-agent-chat]) .gap-px, :where([data-timon-in-agent-chat]).gap-px {\ngap: 1px\n}\n:where([data-timon-in-agent-chat]) .overflow-hidden, :where([data-timon-in-agent-chat]).overflow-hidden {\noverflow: hidden\n}\n:where([data-timon-in-agent-chat]) .overflow-y-auto, :where([data-timon-in-agent-chat]).overflow-y-auto {\noverflow-y: auto\n}\n:where([data-timon-in-agent-chat]) .truncate, :where([data-timon-in-agent-chat]).truncate {\noverflow: hidden;\ntext-overflow: ellipsis;\nwhite-space: nowrap\n}\n:where([data-timon-in-agent-chat]) .rounded-full, :where([data-timon-in-agent-chat]).rounded-full {\nborder-radius: 9999px\n}\n:where([data-timon-in-agent-chat]) .rounded-lg, :where([data-timon-in-agent-chat]).rounded-lg {\nborder-radius: var(--radius)\n}\n:where([data-timon-in-agent-chat]) .rounded-md, :where([data-timon-in-agent-chat]).rounded-md {\nborder-radius: calc(var(--radius) * 0.8)\n}\n:where([data-timon-in-agent-chat]) .rounded-xl, :where([data-timon-in-agent-chat]).rounded-xl {\nborder-radius: min(16px, calc(var(--radius) * 1.2))\n}\n:where([data-timon-in-agent-chat]) .border, :where([data-timon-in-agent-chat]).border {\nborder-width: 1px\n}\n:where([data-timon-in-agent-chat]) .border-dashed, :where([data-timon-in-agent-chat]).border-dashed {\nborder-style: dashed\n}\n:where([data-timon-in-agent-chat]) .border-border, :where([data-timon-in-agent-chat]).border-border {\nborder-color: hsl(var(--border))\n}\n:where([data-timon-in-agent-chat]) .border-primary\\/60, :where([data-timon-in-agent-chat]).border-primary\\/60 {\nborder-color: hsl(var(--primary) / 0.6)\n}\n:where([data-timon-in-agent-chat]) .border-primary\\/70, :where([data-timon-in-agent-chat]).border-primary\\/70 {\nborder-color: hsl(var(--primary) / 0.7)\n}\n:where([data-timon-in-agent-chat]) .bg-background\\/60, :where([data-timon-in-agent-chat]).bg-background\\/60 {\nbackground-color: hsl(var(--background) / 0.6)\n}\n:where([data-timon-in-agent-chat]) .bg-card, :where([data-timon-in-agent-chat]).bg-card {\nbackground-color: hsl(var(--card))\n}\n:where([data-timon-in-agent-chat]) .bg-popover, :where([data-timon-in-agent-chat]).bg-popover {\nbackground-color: hsl(var(--popover))\n}\n:where([data-timon-in-agent-chat]) .bg-primary\\/15, :where([data-timon-in-agent-chat]).bg-primary\\/15 {\nbackground-color: hsl(var(--primary) / 0.15)\n}\n:where([data-timon-in-agent-chat]) .p-0, :where([data-timon-in-agent-chat]).p-0 {\npadding: 0px\n}\n:where([data-timon-in-agent-chat]) .p-0\\.5, :where([data-timon-in-agent-chat]).p-0\\.5 {\npadding: 0.125rem\n}\n:where([data-timon-in-agent-chat]) .p-1, :where([data-timon-in-agent-chat]).p-1 {\npadding: 0.25rem\n}\n:where([data-timon-in-agent-chat]) .p-1\\.5, :where([data-timon-in-agent-chat]).p-1\\.5 {\npadding: 0.375rem\n}\n:where([data-timon-in-agent-chat]) .p-2, :where([data-timon-in-agent-chat]).p-2 {\npadding: 0.5rem\n}\n:where([data-timon-in-agent-chat]) .p-3, :where([data-timon-in-agent-chat]).p-3 {\npadding: 0.75rem\n}\n:where([data-timon-in-agent-chat]) .px-1\\.5, :where([data-timon-in-agent-chat]).px-1\\.5 {\npadding-left: 0.375rem;\npadding-right: 0.375rem\n}\n:where([data-timon-in-agent-chat]) .px-2, :where([data-timon-in-agent-chat]).px-2 {\npadding-left: 0.5rem;\npadding-right: 0.5rem\n}\n:where([data-timon-in-agent-chat]) .px-2\\.5, :where([data-timon-in-agent-chat]).px-2\\.5 {\npadding-left: 0.625rem;\npadding-right: 0.625rem\n}\n:where([data-timon-in-agent-chat]) .px-3, :where([data-timon-in-agent-chat]).px-3 {\npadding-left: 0.75rem;\npadding-right: 0.75rem\n}\n:where([data-timon-in-agent-chat]) .py-1, :where([data-timon-in-agent-chat]).py-1 {\npadding-top: 0.25rem;\npadding-bottom: 0.25rem\n}\n:where([data-timon-in-agent-chat]) .py-1\\.5, :where([data-timon-in-agent-chat]).py-1\\.5 {\npadding-top: 0.375rem;\npadding-bottom: 0.375rem\n}\n:where([data-timon-in-agent-chat]) .pl-8, :where([data-timon-in-agent-chat]).pl-8 {\npadding-left: 2rem\n}\n:where([data-timon-in-agent-chat]) .pr-2, :where([data-timon-in-agent-chat]).pr-2 {\npadding-right: 0.5rem\n}\n:where([data-timon-in-agent-chat]) .pr-2\\.5, :where([data-timon-in-agent-chat]).pr-2\\.5 {\npadding-right: 0.625rem\n}\n:where([data-timon-in-agent-chat]) .pt-1, :where([data-timon-in-agent-chat]).pt-1 {\npadding-top: 0.25rem\n}\n:where([data-timon-in-agent-chat]) .pt-3, :where([data-timon-in-agent-chat]).pt-3 {\npadding-top: 0.75rem\n}\n:where([data-timon-in-agent-chat]) .text-\\[10\\.5px\\], :where([data-timon-in-agent-chat]).text-\\[10\\.5px\\] {\nfont-size: 10.5px\n}\n:where([data-timon-in-agent-chat]) .text-\\[10px\\], :where([data-timon-in-agent-chat]).text-\\[10px\\] {\nfont-size: 10px\n}\n:where([data-timon-in-agent-chat]) .text-\\[11\\.5px\\], :where([data-timon-in-agent-chat]).text-\\[11\\.5px\\] {\nfont-size: 11.5px\n}\n:where([data-timon-in-agent-chat]) .text-\\[11px\\], :where([data-timon-in-agent-chat]).text-\\[11px\\] {\nfont-size: 11px\n}\n:where([data-timon-in-agent-chat]) .text-\\[12px\\], :where([data-timon-in-agent-chat]).text-\\[12px\\] {\nfont-size: 12px\n}\n:where([data-timon-in-agent-chat]) .text-sm, :where([data-timon-in-agent-chat]).text-sm {\nfont-size: 0.875rem;\nline-height: 1.25rem\n}\n:where([data-timon-in-agent-chat]) .text-xs, :where([data-timon-in-agent-chat]).text-xs {\nfont-size: 0.75rem;\nline-height: 1rem\n}\n:where([data-timon-in-agent-chat]) .font-medium, :where([data-timon-in-agent-chat]).font-medium {\nfont-weight: 500\n}\n:where([data-timon-in-agent-chat]) .font-semibold, :where([data-timon-in-agent-chat]).font-semibold {\nfont-weight: 600\n}\n:where([data-timon-in-agent-chat]) .uppercase, :where([data-timon-in-agent-chat]).uppercase {\ntext-transform: uppercase\n}\n:where([data-timon-in-agent-chat]) .leading-snug, :where([data-timon-in-agent-chat]).leading-snug {\nline-height: 1.375\n}\n:where([data-timon-in-agent-chat]) .tracking-\\[0\\.14em\\], :where([data-timon-in-agent-chat]).tracking-\\[0\\.14em\\] {\nletter-spacing: 0.14em\n}\n:where([data-timon-in-agent-chat]) .text-destructive, :where([data-timon-in-agent-chat]).text-destructive {\ncolor: hsl(var(--destructive))\n}\n:where([data-timon-in-agent-chat]) .text-foreground, :where([data-timon-in-agent-chat]).text-foreground {\ncolor: hsl(var(--foreground))\n}\n:where([data-timon-in-agent-chat]) .text-muted-foreground, :where([data-timon-in-agent-chat]).text-muted-foreground {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-agent-chat]) .text-muted-foreground\\/60, :where([data-timon-in-agent-chat]).text-muted-foreground\\/60 {\ncolor: hsl(var(--muted-foreground) / 0.6)\n}\n:where([data-timon-in-agent-chat]) .text-muted-foreground\\/70, :where([data-timon-in-agent-chat]).text-muted-foreground\\/70 {\ncolor: hsl(var(--muted-foreground) / 0.7)\n}\n:where([data-timon-in-agent-chat]) .text-muted-foreground\\/75, :where([data-timon-in-agent-chat]).text-muted-foreground\\/75 {\ncolor: hsl(var(--muted-foreground) / 0.75)\n}\n:where([data-timon-in-agent-chat]) .text-muted-foreground\\/80, :where([data-timon-in-agent-chat]).text-muted-foreground\\/80 {\ncolor: hsl(var(--muted-foreground) / 0.8)\n}\n:where([data-timon-in-agent-chat]) .text-popover-foreground, :where([data-timon-in-agent-chat]).text-popover-foreground {\ncolor: hsl(var(--popover-foreground))\n}\n:where([data-timon-in-agent-chat]) .text-primary, :where([data-timon-in-agent-chat]).text-primary {\ncolor: hsl(var(--primary))\n}\n:where([data-timon-in-agent-chat]) .opacity-45, :where([data-timon-in-agent-chat]).opacity-45 {\nopacity: 0.45\n}\n:where([data-timon-in-agent-chat]) .opacity-65, :where([data-timon-in-agent-chat]).opacity-65 {\nopacity: 0.65\n}\n:where([data-timon-in-agent-chat]) .shadow-\\[0_0_0_2px_hsl\\(var\\(--primary\\)\\/0\\.35\\)\\2c 0_0_16px_-2px_hsl\\(var\\(--primary\\)\\/0\\.6\\)\\], :where([data-timon-in-agent-chat]).shadow-\\[0_0_0_2px_hsl\\(var\\(--primary\\)\\/0\\.35\\)\\2c 0_0_16px_-2px_hsl\\(var\\(--primary\\)\\/0\\.6\\)\\] {\n--tw-shadow: 0 0 0 2px hsl(var(--primary)/0.35),0 0 16px -2px hsl(var(--primary)/0.6);\n--tw-shadow-colored: 0 0 0 2px var(--tw-shadow-color), 0 0 16px -2px var(--tw-shadow-color);\nbox-shadow: var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow)\n}\n:where([data-timon-in-agent-chat]) .shadow-xl, :where([data-timon-in-agent-chat]).shadow-xl {\n--tw-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1);\n--tw-shadow-colored: 0 20px 25px -5px var(--tw-shadow-color), 0 8px 10px -6px var(--tw-shadow-color);\nbox-shadow: var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow)\n}\n:where([data-timon-in-agent-chat]) .outline-none, :where([data-timon-in-agent-chat]).outline-none {\noutline: 2px solid transparent;\noutline-offset: 2px\n}\n:where([data-timon-in-agent-chat]) .outline, :where([data-timon-in-agent-chat]).outline {\noutline-style: solid\n}\n:where([data-timon-in-agent-chat]) .blur, :where([data-timon-in-agent-chat]).blur {\n--tw-blur: blur(8px);\nfilter: var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)\n}\n:where([data-timon-in-agent-chat]) .filter, :where([data-timon-in-agent-chat]).filter {\nfilter: var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)\n}\n:where([data-timon-in-agent-chat]) .transition-\\[width\\2c height\\2c opacity\\2c box-shadow\\2c border-color\\], :where([data-timon-in-agent-chat]).transition-\\[width\\2c height\\2c opacity\\2c box-shadow\\2c border-color\\] {\ntransition-property: width,height,opacity,box-shadow,border-color;\ntransition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);\ntransition-duration: 150ms\n}\n:where([data-timon-in-agent-chat]) .transition-colors, :where([data-timon-in-agent-chat]).transition-colors {\ntransition-property: color, background-color, border-color, text-decoration-color, fill, stroke;\ntransition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);\ntransition-duration: 150ms\n}\n:where([data-timon-in-agent-chat]) .duration-150, :where([data-timon-in-agent-chat]).duration-150 {\ntransition-duration: 150ms\n}\n:where([data-timon-in-agent-chat]) .duration-200, :where([data-timon-in-agent-chat]).duration-200 {\ntransition-duration: 200ms\n}\n:where([data-timon-in-agent-chat]) .ease-out, :where([data-timon-in-agent-chat]).ease-out {\ntransition-timing-function: cubic-bezier(0, 0, 0.2, 1)\n}\n@keyframes enter {\nfrom {\nopacity: var(--tw-enter-opacity, 1);\ntransform: translate3d(var(--tw-enter-translate-x, 0), var(--tw-enter-translate-y, 0), 0) scale3d(var(--tw-enter-scale, 1), var(--tw-enter-scale, 1), var(--tw-enter-scale, 1)) rotate(var(--tw-enter-rotate, 0))\n}\n}\n@keyframes exit {\nto {\nopacity: var(--tw-exit-opacity, 1);\ntransform: translate3d(var(--tw-exit-translate-x, 0), var(--tw-exit-translate-y, 0), 0) scale3d(var(--tw-exit-scale, 1), var(--tw-exit-scale, 1), var(--tw-exit-scale, 1)) rotate(var(--tw-exit-rotate, 0))\n}\n}\n:where([data-timon-in-agent-chat]) .animate-in, :where([data-timon-in-agent-chat]).animate-in {\nanimation-name: enter;\nanimation-duration: 150ms;\n--tw-enter-opacity: initial;\n--tw-enter-scale: initial;\n--tw-enter-rotate: initial;\n--tw-enter-translate-x: initial;\n--tw-enter-translate-y: initial\n}\n:where([data-timon-in-agent-chat]) .fade-in-0, :where([data-timon-in-agent-chat]).fade-in-0 {\n--tw-enter-opacity: 0\n}\n:where([data-timon-in-agent-chat]) .zoom-in-95, :where([data-timon-in-agent-chat]).zoom-in-95 {\n--tw-enter-scale: .95\n}\n:where([data-timon-in-agent-chat]) .duration-150, :where([data-timon-in-agent-chat]).duration-150 {\nanimation-duration: 150ms\n}\n:where([data-timon-in-agent-chat]) .duration-200, :where([data-timon-in-agent-chat]).duration-200 {\nanimation-duration: 200ms\n}\n:where([data-timon-in-agent-chat]) .ease-out, :where([data-timon-in-agent-chat]).ease-out {\nanimation-timing-function: cubic-bezier(0, 0, 0.2, 1)\n}\n:where([data-timon-in-agent-chat]) .hover\\:border-primary\\/50:hover, :where([data-timon-in-agent-chat]).hover\\:border-primary\\/50:hover {\nborder-color: hsl(var(--primary) / 0.5)\n}\n:where([data-timon-in-agent-chat]) .hover\\:bg-muted\\/40:hover, :where([data-timon-in-agent-chat]).hover\\:bg-muted\\/40:hover {\nbackground-color: hsl(var(--muted) / 0.4)\n}\n:where([data-timon-in-agent-chat]) .hover\\:bg-primary\\/25:hover, :where([data-timon-in-agent-chat]).hover\\:bg-primary\\/25:hover {\nbackground-color: hsl(var(--primary) / 0.25)\n}\n:where([data-timon-in-agent-chat]) .hover\\:text-destructive:hover, :where([data-timon-in-agent-chat]).hover\\:text-destructive:hover {\ncolor: hsl(var(--destructive))\n}\n:where([data-timon-in-agent-chat]) .hover\\:text-foreground:hover, :where([data-timon-in-agent-chat]).hover\\:text-foreground:hover {\ncolor: hsl(var(--foreground))\n}\n:where([data-timon-in-agent-chat]) .hover\\:text-primary:hover, :where([data-timon-in-agent-chat]).hover\\:text-primary:hover {\ncolor: hsl(var(--primary))\n}\n:where([data-timon-in-agent-chat]) .hover\\:opacity-100:hover, :where([data-timon-in-agent-chat]).hover\\:opacity-100:hover {\nopacity: 1\n}\n:where([data-timon-in-agent-chat]) .focus\\:border-primary\\/60:focus, :where([data-timon-in-agent-chat]).focus\\:border-primary\\/60:focus {\nborder-color: hsl(var(--primary) / 0.6)\n}\n:where([data-timon-in-agent-chat]) .focus-visible\\:opacity-100:focus-visible, :where([data-timon-in-agent-chat]).focus-visible\\:opacity-100:focus-visible {\nopacity: 1\n}\n:where([data-timon-in-agent-chat]) .focus-visible\\:ring-2:focus-visible, :where([data-timon-in-agent-chat]).focus-visible\\:ring-2:focus-visible {\n--tw-ring-offset-shadow: var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);\n--tw-ring-shadow: var(--tw-ring-inset) 0 0 0 calc(2px + var(--tw-ring-offset-width)) var(--tw-ring-color);\nbox-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow, 0 0 #0000)\n}\n:where([data-timon-in-agent-chat]) .focus-visible\\:ring-primary:focus-visible, :where([data-timon-in-agent-chat]).focus-visible\\:ring-primary:focus-visible {\n--tw-ring-color: hsl(var(--primary))\n}\n:where([data-timon-in-agent-chat]) .disabled\\:cursor-not-allowed:disabled, :where([data-timon-in-agent-chat]).disabled\\:cursor-not-allowed:disabled {\ncursor: not-allowed\n}\n:where([data-timon-in-agent-chat]) .disabled\\:opacity-30:disabled, :where([data-timon-in-agent-chat]).disabled\\:opacity-30:disabled {\nopacity: 0.3\n}\n:where([data-timon-in-agent-chat]) .disabled\\:opacity-40:disabled, :where([data-timon-in-agent-chat]).disabled\\:opacity-40:disabled {\nopacity: 0.4\n}\n@media (prefers-reduced-motion: reduce) {\n:is([data-timon-in-agent-chat]) .motion-reduce\\:animate-none, :is([data-timon-in-agent-chat]).motion-reduce\\:animate-none {\nanimation: none\n}\n:is([data-timon-in-agent-chat]) .motion-reduce\\:transition-none, :is([data-timon-in-agent-chat]).motion-reduce\\:transition-none {\ntransition-property: none\n}\n}\n:where([data-timon-in-agent-chat]) :is(.\\[\\&_\\.flex-wrap\\]\\:flex-nowrap .flex-wrap), :where([data-timon-in-agent-chat]):is(.\\[\\&_\\.flex-wrap\\]\\:flex-nowrap .flex-wrap) {\nflex-wrap: nowrap\n}\n@media (pointer:coarse) {\n:is([data-timon-in-agent-chat]) .\\[\\@media_\\(pointer\\:coarse\\)\\]\\:text-\\[16px\\], :is([data-timon-in-agent-chat]).\\[\\@media_\\(pointer\\:coarse\\)\\]\\:text-\\[16px\\] {\nfont-size: 16px\n}\n}";

// src/client.tsx
var PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H9l-3 2.5V13h-.5a2 2 0 0 1-2-2z"/><path d="M15.5 8.5h3a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2h-.5v2.5L15 17h-3a2 2 0 0 1-2-2v-.5"/></svg>';
var PICTO_NEW = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-4 3.5V17H6a2 2 0 0 1-2-2z"/><path d="M12 7.5v6M9 10.5h6"/></svg>';
var AgentChatCard = lazy(() => import("/api/ui/plugin-bundles/agent-chat/client-agent-chat-card-2FHPNNXH.js").then((m) => ({ default: m.AgentChatCard })));
var InstanceConfig = lazy(() => import("/api/ui/plugin-bundles/agent-chat/client-instance-config-GKQNN2FU.js").then((m) => ({ default: m.InstanceConfig })));
var CLE_NOUVELLE_CARTE = "new";
var formerId = (key) => `plugin:@timon/agent-chat:${key}`;
var HAUTEUR_DEFAUT = 520;
var HAUTEUR_MIN = 280;
function useInstances() {
  return useSyncExternalStore(subscribeInstances, currentInstances, currentInstances);
}
function carteDeLInstance(id) {
  return function CarteAgentChat(props) {
    const instance = useInstances().find((i) => i.id === id);
    if (!instance) return null;
    return /* @__PURE__ */ createElement(Suspense, { fallback: null }, /* @__PURE__ */ createElement(
      AgentChatCard,
      {
        ...props,
        instance,
        onSave: (suivante) => void saveInstance(suivante),
        onDelete: () => void deleteInstance(id)
      }
    ));
  };
}
function NouvelleCarte({ handle, className, onReplace }) {
  return /* @__PURE__ */ createElement(Tile, { title: t("agentChat.newCard"), className, bodyClassName: "p-0", actions: handle }, /* @__PURE__ */ createElement("p", { className: "px-3 pt-3 text-[11px] leading-snug text-muted-foreground/70" }, t("agentChat.newCardHint")), /* @__PURE__ */ createElement(Suspense, { fallback: null }, /* @__PURE__ */ createElement(
    InstanceConfig,
    {
      instance: null,
      onSave: async (instance) => {
        if (!await saveInstance(instance)) return false;
        onReplace?.(`plugin:${PLUGIN}:${instance.id}`);
        return true;
      },
      onCancel: () => {
      }
    }
  )));
}
function apply(ctx) {
  ctx.effect(() => installPackageStyles(PLUGIN, styles_default));
  ctx.effect(() => ctx.slots.register(
    {
      slot: "cockpit.widget",
      key: CLE_NOUVELLE_CARTE,
      widget: {
        title: t("widgetCatalog.newAgentChat.title"),
        icon: PICTO_NEW,
        description: t("widgetCatalog.newAgentChat.description"),
        height: HAUTEUR_DEFAUT,
        heightMode: "fill",
        minHeight: HAUTEUR_MIN,
        frame: "none",
        formerIds: [formerId(CLE_NOUVELLE_CARTE)]
      }
    },
    // The slot registry only types propless components — the ordinary case,
    // where the host frames the card. `frame: 'none'` hands `WidgetProps` to
    // the widget instead; `registerWidget` casts the same way, once.
    scopedToPackage(PLUGIN, NouvelleCarte)
  ));
  const cartes = /* @__PURE__ */ new Map();
  let vivant = true;
  ctx.effect(() => () => {
    vivant = false;
    for (const carte of cartes.values()) carte.dispose();
    cartes.clear();
  });
  const synchroniser = () => {
    if (!vivant) return;
    const liste = currentInstances();
    for (const instance of liste) {
      const titre = instanceTitle(instance);
      const carte = cartes.get(instance.id);
      if (carte?.titre === titre) continue;
      carte?.dispose();
      cartes.set(instance.id, {
        titre,
        dispose: ctx.slots.register(
          {
            slot: "cockpit.widget",
            key: instance.id,
            widget: {
              title: titre,
              catalogTitle: t("widgetCatalog.agentChat.title"),
              icon: PICTO,
              description: t("widgetCatalog.agentChat.description", { agent: instance.agent }),
              height: HAUTEUR_DEFAUT,
              heightMode: "fill",
              minHeight: HAUTEUR_MIN,
              frame: "none",
              formerIds: [formerId(instance.id)],
              // A first-placement preference only: it only serves the seeded
              // card, which must open in the centre of the cockpit.
              ...instance.zone ? { zone: instance.zone } : {}
            }
          },
          scopedToPackage(PLUGIN, carteDeLInstance(instance.id))
        )
      });
    }
    for (const [id, carte] of [...cartes]) {
      if (liste.some((i) => i.id === id)) continue;
      carte.dispose();
      cartes.delete(id);
    }
  };
  ctx.effect(() => subscribeInstances(synchroniser));
  ctx.effect(() => {
    const onAgentsChanged = (event) => {
      const rename = event.detail;
      if (rename) renameInstanceAgents(rename);
    };
    window.addEventListener(AGENTS_CHANGED_EVENT, onAgentsChanged);
    return () => window.removeEventListener(AGENTS_CHANGED_EVENT, onAgentsChanged);
  });
  synchroniser();
  void loadInstances();
}
export {
  apply
};
