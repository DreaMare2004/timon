import {
  en_default
} from "/api/ui/plugin-bundles/vault/client-chunk-U4N76QLL.js";
import "/api/ui/plugin-bundles/vault/client-chunk-L5S7XGT6.js";

// src/vendor/vault-graph/page.js
function mountVaultGraph(root, data, deps) {
  "use strict";
  var DATA = data;
  var locale = deps.locale || "en";
  var dictionary = Object.assign({}, en_default.disc, deps.dictionary);
  function tr(key, vars) {
    if (vars && vars.count === 1 && dictionary[key + "_one"]) key += "_one";
    return dictionary[key].replace(/\{(\w+)\}/g, function(_match, name) {
      return String(vars && vars[name] !== void 0 ? vars[name] : "");
    });
  }
  root.lang = locale;
  var englishMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var englishWeekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var formatDate = deps.formatDate || function(value, kind) {
    if (kind === "generated") return String(value);
    var date = new Date(value);
    if (kind === "month") return englishMonths[date.getUTCMonth()];
    var day = englishWeekdays[date.getUTCDay()];
    return kind === "weekdayNarrow" ? day[0] : day;
  };
  var Graph = deps.Graph;
  var SigmaCls = deps.Sigma;
  var RENDERING = deps.rendering || {};
  var LOGO_MASK = deps.logoMask || "";
  var WIN = deps.win || window;
  var DOC = deps.doc || root && root.ownerDocument || WIN && WIN.document || null;
  var API = null;
  var dead = false;
  var DISPOSERS = [];
  function onTeardown(fn) {
    DISPOSERS.push(fn);
  }
  function RAF(fn) {
    if (dead) return 0;
    return WIN.requestAnimationFrame(function(t) {
      if (!dead) fn(t);
    });
  }
  function TIMER(fn, ms) {
    if (dead) return 0;
    return WIN.setTimeout(function() {
      if (!dead) fn();
    }, ms);
  }
  var ID = "vg-";
  var $ = function(id) {
    return root.querySelector("#" + ID + id);
  };
  var ROOT = root;
  var setHTML = function(el, html) {
    var parsed = new DOMParser().parseFromString("<body>" + html + "</body>", "text/html");
    el.replaceChildren.apply(el, Array.prototype.slice.call(parsed.body.childNodes));
  };
  var css = function(name) {
    return getComputedStyle(ROOT).getPropertyValue(name).trim();
  };
  var s2lin = function(c) {
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  var lin2s = function(c) {
    c = Math.max(0, Math.min(1, c));
    return c <= 31308e-7 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  };
  function relLum(h) {
    h = String(h).trim().replace(/^#/, "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var c = [0, 2, 4].map(function(i) {
      return s2lin(parseInt(h.slice(i, i + 2), 16) / 255);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function hex2lab(h) {
    h = String(h).trim().replace(/^#/, "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = s2lin(parseInt(h.slice(0, 2), 16) / 255), g = s2lin(parseInt(h.slice(2, 4), 16) / 255), b = s2lin(parseInt(h.slice(4, 6), 16) / 255);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s2 = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s2,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s2,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s2
    ];
  }
  function lab2hex(L, A, B) {
    var l = Math.pow(L + 0.3963377774 * A + 0.2158037573 * B, 3), m = Math.pow(L - 0.1055613458 * A - 0.0638541728 * B, 3), s2 = Math.pow(L - 0.0894841775 * A - 1.291485548 * B, 3);
    var rgb = [
      lin2s(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s2),
      lin2s(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s2),
      lin2s(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s2)
    ];
    return "#" + rgb.map(function(v) {
      var n = Math.round(v * 255).toString(16);
      return n.length < 2 ? "0" + n : n;
    }).join("");
  }
  function shade(hex, dh, dL) {
    var lab = hex2lab(hex), C = Math.hypot(lab[1], lab[2]);
    var h = Math.atan2(lab[2], lab[1]) + dh * Math.PI / 180;
    var L = Math.max(0.18, Math.min(0.92, lab[0] + dL));
    return lab2hex(L, C * Math.cos(h), C * Math.sin(h));
  }
  var SLOT_NAMES = Array.from({ length: 12 }, function(_, i) {
    return tr("color" + (i + 1));
  });
  var THEME = {};
  function readTheme() {
    var surf = css("--surface-1");
    THEME = {
      dark: relLum(surf) < 0.4,
      text: css("--text-1"),
      dim: css("--dim"),
      today: css("--today"),
      edge: css("--edge"),
      edgeHi: css("--edge-hi"),
      surface: surf,
      hoverBg: css("--surface-2"),
      hoverBorder: css("--border-strong"),
      slots: [
        "--g1",
        "--g2",
        "--g3",
        "--g4",
        "--g5",
        "--g6",
        "--g7",
        "--g8",
        "--g9",
        "--g10",
        "--g11",
        "--g12"
      ].map(css),
      // Still here, and still used: --dim's neighbours for the colorOf fallback. They
      // are no longer the overflow palette -- slots 11-12 carry the same two values as
      // real slots, and the automatic run cycles rather than falling back.
      neutrals: ["--n1", "--n2", "--n3"].map(css)
    };
    THEME.byKey = /* @__PURE__ */ Object.create(null);
    THEME.slots.forEach(function(hex, i) {
      THEME.byKey["g" + (i + 1)] = hex;
    });
  }
  readTheme();
  function cleanFolderColors(raw) {
    var out = /* @__PURE__ */ Object.create(null);
    if (!raw || typeof raw !== "object") return out;
    Object.keys(raw).forEach(function(g) {
      var k = raw[g];
      if (typeof k === "string" && /^g([1-9]|1[0-2])$/.test(k)) out[g] = k;
    });
    return out;
  }
  var folderColors = cleanFolderColors(deps.folderColors);
  var panEnabled = deps.panEnabled === false ? false : true;
  var onPanEnabled = typeof deps.onPanEnabled === "function" ? deps.onPanEnabled : null;
  function isArchiveGroup(g) {
    return String(g).charAt(0) === "_";
  }
  var ARCHIVE_SLOT = "g11";
  function eyeSvg(on) {
    var lid = '<path d="M1.6 8S4 3.9 8 3.9 14.4 8 14.4 8 12 12.1 8 12.1 1.6 8 1.6 8z" fill="none" stroke="currentColor" stroke-width="1.25"/>';
    return '<svg viewBox="0 0 16 16" aria-hidden="true">' + lid + (on ? '<circle cx="8" cy="8" r="2" fill="currentColor"/>' : '<path d="M3 13L13 3" stroke="currentColor" stroke-width="1.25"/>') + "</svg>";
  }
  function cleanFolderShown(raw) {
    var out = /* @__PURE__ */ Object.create(null);
    if (!raw || typeof raw !== "object") return out;
    Object.keys(raw).forEach(function(g) {
      if (typeof raw[g] === "boolean") out[g] = raw[g];
    });
    return out;
  }
  var folderShown = cleanFolderShown(deps.folderShown);
  function hiddenByDefault(g) {
    if (typeof folderShown[g] === "boolean") return !folderShown[g];
    return isArchiveGroup(g);
  }
  var SETTINGS_UI = !!deps.settingsUI;
  var openHostSettings = typeof deps.openSettings === "function" ? deps.openSettings : null;
  var saveFolderColors = typeof deps.onFolderColors === "function" ? deps.onFolderColors : null;
  var saveFolderShown = typeof deps.onFolderShown === "function" ? deps.onFolderShown : null;
  var state = {
    // Grouping is fixed to the PARA folder and there is only one layout now, so
    // both are constants rather than switchable state.
    dim: "folder",
    layout: "rings",
    hiddenSub: /* @__PURE__ */ Object.create(null),
    // "folder/sub" -> true
    hidden: /* @__PURE__ */ Object.create(null),
    // dim -> {group: true}
    // Highlighting is a SEPARATE axis from visibility, which is the whole point of
    // the eye icons: the row used to hide a group, so there was no way to say "show
    // me where this one is" without hiding everything else.
    highlight: /* @__PURE__ */ Object.create(null),
    // group -> true: pushed out and haloed
    highlightSub: /* @__PURE__ */ Object.create(null),
    // "folder/sub" -> true: same, one subfolder
    // Hovering a legend row haloes its notes for as long as the pointer is on it. A
    // SEPARATE axis again, and transient: it never survives a rebuild of the legend and
    // it is never persisted, so it cannot leave the disc in a state nobody chose.
    hoverGroup: null,
    // group name under the pointer, or null
    // Path keys under the pointer, as a SET rather than one string. A depth-1 row can
    // stand for several subfolders at once -- the "N smaller subfolders" tail row carries
    // every index it pools -- so one row is not one key, and hovering it has to light all
    // of them or it lights the wrong part of the wedge it points at.
    hoverSub: /* @__PURE__ */ Object.create(null),
    // Every group starts COLLAPSED, so the legend opens as a list of the vault's
    // top-level folders and nothing else. It used to open with one level of subfolders
    // showing, on the reasoning that that level is what the pie already draws as
    // sub-wedges -- but on this vault that is 24 rows before you have asked anything,
    // and the folder names it is trying to show are the ones that get truncated. The
    // tree is still one click deep; it just is not unfolded for you.
    //
    // Filled by regroup(), which is the first place the group names exist.
    collapsed: /* @__PURE__ */ Object.create(null),
    // group -> true: its subfolder rows folded away
    tailOpen: /* @__PURE__ */ Object.create(null),
    // group -> true: "N smaller subfolders" unfolded
    // "PARA/a/b/..." -> true: that folder's children are unfolded. Any depth; the tree
    // comes from each note's own `dirs` chain, so nothing here assumes a level count.
    pathOpen: /* @__PURE__ */ Object.create(null),
    selected: null,
    hovered: null,
    // Days marked on the heatmap: one picked by clicking, one under the pointer.
    // Both halo their notes without moving them (see isPushed), and neither is a
    // visibility filter.
    //
    // markDay IS THE WHOLE OF "MARK TODAY" NOW. There used to be a separate `markToday`
    // flag behind a sidebar button, and clicking the band's today column already did the
    // same job by the same predicate -- `created === the key`, which for that column IS
    // today. Two controls answering one question, one of which had to be found in the
    // sidebar while the answer was drawn in the band. The button went; the band is the
    // control, so the fill treatment the button owned moved onto the picked day -- see
    // nodeStyle.
    markDay: null,
    hoverDay: null,
    // The year label under the pointer, if any. Same shape as hoverDay and read the same
    // way -- a transient halo answering "where did this year go", with no push.
    hoverYear: null,
    query: "",
    until: null,
    // timeline: reveal the oldest N notes, or null for all
    // DATE RANGE CAP. Two ends, either of which may be null for "no bound", in ms UTC at
    // midnight. Separate from `until` on purpose: that one reveals the oldest N notes and
    // is a growth animation, this one is a filter. They compose -- see timeFactor.
    from: null,
    to: null,
    // The RIGHT EDGE of the heatmap's 52-week window, or null for "the last 52 weeks".
    // The band was a fixed sliding window onto today, which is what made everything before
    // it unreachable: on the 10-year fixture that is nine years of the vault with no way to
    // point at it. Concepts that move the window write this.
    heatEnd: null,
    // Bow links away from the hub instead of chording across it. 91% of links cross
    // the disc, so straight is the case that would need the excuse. No longer a
    // control: these two are fixed, and the code paths for false are kept only
    // because flipping either here is still the way to compare the two renderings.
    curveEdges: true,
    // Logo colouring: true = the inner band's palette in the middle, fading out into
    // the outer's. false = the outer ring's palette across the whole mark.
    logoTwoRing: true
  };
  var graph = new Graph({ type: "undirected" });
  var N = DATA.nodes.length;
  DATA.nodes.forEach(function(n, i) {
    graph.addNode(String(i), {
      label: n.label,
      x: 0,
      y: 0,
      size: 4,
      folder: n.folder,
      sub: n.sub || "",
      dirs: n.dirs || [],
      ntype: n.type || "note",
      tags: n.tags || [],
      path: n.id,
      deg: n.deg,
      created: n.created || "",
      touched: n.touched || "",
      words: n.words || 0,
      ghost: !!n.ghost
    });
  });
  var EDGE_RAMP_START = 2e3, EDGE_RAMP_END = 1e4, EDGE_FLOOR = 0.1;
  var adj = /* @__PURE__ */ Object.create(null);
  var EDGE_TOTAL = 0;
  var edgeAttrsOf = function(w) {
    return { weight: w, size: Math.min(1.6, 0.35 + w * 0.25) };
  };
  var EDGE_SHOWN = 0;
  var lazyEdges = false;
  (function() {
    var seen = /* @__PURE__ */ Object.create(null), list = [];
    DATA.edges.forEach(function(e) {
      var a = String(e.s), b = String(e.t);
      var k = a < b ? a + "\0" + b : b + "\0" + a;
      if (seen[k]) return;
      seen[k] = 1;
      EDGE_TOTAL++;
      list.push({ a, b, w: e.w, k });
      (adj[a] || (adj[a] = [])).push({ o: b, w: e.w });
      if (b !== a) (adj[b] || (adj[b] = [])).push({ o: a, w: e.w });
    });
    var share = EDGE_TOTAL <= EDGE_RAMP_START ? 1 : EDGE_TOTAL >= EDGE_RAMP_END ? EDGE_FLOOR : 1 - (1 - EDGE_FLOOR) * (EDGE_TOTAL - EDGE_RAMP_START) / (EDGE_RAMP_END - EDGE_RAMP_START);
    EDGE_SHOWN = Math.round(EDGE_TOTAL * share);
    lazyEdges = EDGE_SHOWN < EDGE_TOTAL;
    if (lazyEdges) {
      list.sort(function(p, q) {
        return q.w - p.w || (p.k < q.k ? -1 : 1);
      });
      list.length = EDGE_SHOWN;
    }
    list.forEach(function(e) {
      if (!graph.hasEdge(e.a, e.b)) graph.addUndirectedEdge(e.a, e.b, edgeAttrsOf(e.w));
    });
  })();
  var NODE_MIN = 2.6, NODE_MAX = 11, NODE_ORPHAN = 6;
  graph.forEachNode(function(id, a) {
    graph.setNodeAttribute(id, "size", a.deg === 0 ? NODE_ORPHAN : Math.min(NODE_MAX, NODE_MIN + 1.55 * Math.sqrt(a.deg)));
  });
  measureDotTyp();
  var hubRank = /* @__PURE__ */ Object.create(null);
  (function() {
    graph.nodes().slice().sort(function(a, b) {
      return graph.getNodeAttribute(b, "deg") - graph.getNodeAttribute(a, "deg") || String(graph.getNodeAttribute(a, "label")).localeCompare(String(graph.getNodeAttribute(b, "label")));
    }).forEach(function(id, i) {
      hubRank[id] = i;
    });
  })();
  var subOrder = /* @__PURE__ */ Object.create(null);
  (function() {
    var tally = /* @__PURE__ */ Object.create(null);
    graph.forEachNode(function(_id, a) {
      var f = a.folder, sb = a.sub || "";
      if (!tally[f]) tally[f] = /* @__PURE__ */ Object.create(null);
      tally[f][sb] = (tally[f][sb] || 0) + 1;
    });
    Object.keys(tally).forEach(function(f) {
      subOrder[f] = Object.keys(tally[f]).sort(function(x, y) {
        return tally[f][y] - tally[f][x] || x.localeCompare(y);
      });
    });
  })();
  var base = {};
  var UNIT = 160;
  var UNLINKED = "(unlinked)";
  function groupOf(id) {
    if (!adj[id]) return UNLINKED;
    return graph.getNodeAttribute(id, "folder");
  }
  var SLOT_COUNT = 12;
  var groupColor = /* @__PURE__ */ Object.create(null);
  var groupSlot = /* @__PURE__ */ Object.create(null);
  var order = {};
  function computeOrder() {
    var count = {};
    graph.forEachNode(function(id) {
      var g = groupOf(id);
      count[g] = (count[g] || 0) + 1;
    });
    var names = Object.keys(count).sort(function(a, b) {
      var rank = function(s) {
        var c = s.charAt(0);
        return c === "_" ? 0 : c === "(" ? 1 : 2;
      };
      return rank(a) - rank(b) || a.localeCompare(b, void 0, { numeric: true });
    });
    order[state.dim] = names;
    return count;
  }
  var counts = {};
  function buildColors() {
    groupColor = /* @__PURE__ */ Object.create(null);
    var names = order[state.dim] || [];
    var byFolder = state.dim === "folder" ? folderColors : /* @__PURE__ */ Object.create(null);
    groupSlot = /* @__PURE__ */ Object.create(null);
    var auto = 0;
    names.forEach(function(g) {
      var k = byFolder[g];
      var picked = k && THEME.byKey[k] ? k : "";
      if (isArchiveGroup(g)) {
        var akey = picked || ARCHIVE_SLOT;
        groupColor[g] = THEME.byKey[akey];
        groupSlot[g] = akey;
        return;
      }
      var key = "g" + (auto++ % SLOT_COUNT + 1);
      var use = picked || key;
      groupColor[g] = THEME.byKey[use];
      groupSlot[g] = use;
    });
    buildSubShades();
  }
  function paletteInfo() {
    return SLOT_NAMES.map(function(name, i) {
      return { key: "g" + (i + 1), name, hex: THEME.slots[i] };
    });
  }
  function applyFolderShown(map) {
    folderShown = cleanFolderShown(map);
    return folderShown;
  }
  function applyFolderColors(map) {
    folderColors = cleanFolderColors(map);
    buildColors();
    if (renderer) renderer.refresh();
    try {
      placeLogo();
    } catch {
    }
    try {
      heatBuild();
    } catch {
    }
    try {
      buildLegend();
    } catch {
    }
    return folderColors;
  }
  function colorOf(group) {
    return groupColor[group] || THEME.neutrals[0];
  }
  var subShade = /* @__PURE__ */ Object.create(null);
  var SLICE_GAP = 2;
  var SUB_GAP = 0.3;
  var EDGE_PAD_ARC = 0;
  var EDGE_PAD_MAX = 0;
  var INNER_SCALE = 0.8;
  var INNER_FILL = 0.8;
  var GAP_BAND = { i: 0.5, o: 1 };
  var CLEAR_OF_ROOM = 0.12;
  var MIN_SPAN = 6 * Math.PI / 180;
  var HL_PUSH = 0.9;
  var DENSITY_MAX = 2.6;
  var BAND = null;
  function bandOf(k) {
    if (!BAND) {
      BAND = {
        i: { key: "i", sp: 1, rows: 0, room: 0, ramp: { m: 1, b: 0, lo: 0 }, gapDeg: 0, nG: 0 },
        o: { key: "o", sp: 1, rows: 0, room: 0, ramp: { m: 1, b: 0, lo: 0 }, gapDeg: 0, nG: 0 }
      };
    }
    return k === "i" ? BAND.i : BAND.o;
  }
  function bandScale(k) {
    return k === "i" ? INNER_SCALE : 1;
  }
  function pitchUnits(band) {
    return UNIT * (bandOf(band).sp || 1) * bandScale(band);
  }
  var NEST_MIN = 2;
  var SMALL_GROUP = 0;
  var SUB_SLOTS = 4;
  var SUB_NAMED = 3;
  var HUE_BUDGET_FRACTION = 0.6;
  var SUB_L_SPAN = 0.28;
  var SUB_L_LIMIT = 0.9;
  function hueOf(hex) {
    var l = hex2lab(hex);
    return (Math.atan2(l[2], l[1]) * 180 / Math.PI % 360 + 360) % 360;
  }
  function hueBudget(basecol) {
    var h = hueOf(basecol), gap = 180;
    Object.keys(groupColor).forEach(function(g) {
      var c = groupColor[g];
      if (c === basecol) return;
      var lab = hex2lab(c);
      if (Math.hypot(lab[1], lab[2]) < 0.02) return;
      var d = Math.abs(h - hueOf(c));
      d = Math.min(d, 360 - d);
      if (d < gap) gap = d;
    });
    return gap * HUE_BUDGET_FRACTION;
  }
  function subTintIndex(folder, sub) {
    var subs = subOrder[folder] || [];
    var k = subs.indexOf(sub || "");
    return k < 0 ? 0 : Math.min(k, SUB_SLOTS - 1);
  }
  function buildSubShades() {
    subShade = /* @__PURE__ */ Object.create(null);
    Object.keys(subOrder).forEach(function(f) {
      var subs = subOrder[f];
      if (subs.length < 2) return;
      var basecol = colorOf(f);
      var lab = hex2lab(basecol);
      var grey = Math.hypot(lab[1], lab[2]) < 0.02;
      if (grey) {
        subs.forEach(function(sb) {
          subShade[f + "/" + sb] = basecol;
        });
        return;
      }
      var sign = THEME.dark ? 1 : -1;
      var budget = hueBudget(basecol);
      var Lend = THEME.dark ? Math.min(SUB_L_LIMIT, lab[0] + SUB_L_SPAN) : Math.max(1 - SUB_L_LIMIT, lab[0] - SUB_L_SPAN);
      subs.forEach(function(sb) {
        var t = subTintIndex(f, sb) / (SUB_SLOTS - 1);
        subShade[f + "/" + sb] = shade(basecol, sign * budget * t, (Lend - lab[0]) * t);
      });
    });
  }
  function nodeColor(id) {
    var a = graph.getNodeAttributes(id);
    if (state.dim !== "folder") return colorOf(groupOf(id));
    if (groupOf(id) === UNLINKED) return colorOf(UNLINKED);
    return subShade[a.folder + "/" + (a.sub || "")] || colorOf(a.folder);
  }
  function isHidden(group) {
    var h = state.hidden[state.dim];
    return !!(h && h[group]);
  }
  var bandLock = null;
  var geomLock = null;
  var DBG = { on: false, cells: null, canvas: null };
  var SEAM_YELLOW = "rgb(255,196,0)";
  var SEAM_YELLOW_45 = "rgba(255,196,0,0.45)";
  var bandRefLock = null;
  var ringsMerged = /* @__PURE__ */ Object.create(null);
  var MERGED = "merged";
  function sweepAngle(sw) {
    return Math.PI / 2 - sw;
  }
  function angleSweep(a) {
    var t = (Math.PI / 2 - a) % (2 * Math.PI);
    return t < 0 ? t + 2 * Math.PI : t;
  }
  function isOrphan(id) {
    return !adj[id];
  }
  var SEAM_ROWS = 0.3;
  var SEAM_MAX_ROWS = 0.16;
  var REF_ROWS = 5;
  var SEAM_FALL = 1.5;
  var GAP_FULL_TO = 1e3;
  var GAP_ZERO_AT = 1e4;
  function gapScale() {
    var n = graph.order;
    if (n <= GAP_FULL_TO) return 1;
    if (n >= GAP_ZERO_AT) return 0;
    return 1 - (n - GAP_FULL_TO) / (GAP_ZERO_AT - GAP_FULL_TO);
  }
  function seamFall(band) {
    var k = band === "i" ? "i" : "o";
    var rows = bandOf(k).rows || REF_ROWS;
    return Math.pow(REF_ROWS / Math.max(1, rows), SEAM_FALL);
  }
  function seamAngle(band, frac) {
    var k = band === "i" ? "i" : "o";
    var r = geomLock && geomLock.bandR ? geomLock.bandR[k] : 0;
    if (!r) return SLICE_GAP * Math.PI / 180 * gapScale() * frac;
    var w = SEAM_ROWS * seamFall(band) * pitchUnits(band) * (GAP_BAND[k] || 1);
    var cap = SEAM_MAX_ROWS * UNIT;
    if (w > cap) w = cap;
    return w * frac / r;
  }
  function gapFor(nGroups, band) {
    var g = seamAngle(band, 1);
    return g * nGroups > Math.PI ? Math.PI / Math.max(1, nGroups) : g;
  }
  var SEAM_CAP = 0.45;
  var MARGIN_ROWS = 0.5;
  var EXCESS_KEEP = 0.35;
  var DOT_TYP_I = 0, DOT_TYP_O = 0;
  var dotTyp = function(band) {
    return band === "i" ? DOT_TYP_I : DOT_TYP_O;
  };
  function measureDotTyp() {
    var sizes = [];
    graph.forEachNode(function(id, a) {
      sizes.push(a.size || 4);
    });
    sizes.sort(function(x, y) {
      return x - y;
    });
    var mid = sizes.length ? sizes[Math.floor(sizes.length / 2)] : 4;
    DOT_TYP_I = dotUnits(mid, "i");
    DOT_TYP_O = dotUnits(mid, "o");
  }
  function dotUnits(size, band) {
    var z = size || 4;
    if (z > NODE_MAX) z = NODE_MAX;
    return DOT_OF_PITCH * pitchUnits(band) / bandScale(band) * (z / NODE_MAX);
  }
  function edgeSweep(c, which, rGraph) {
    var sm = seamAt(rGraph, c.nB, c.bandKey);
    return which === "lead" ? c.pLead + sm.gap / 2 : c.pTrail - sm.gap / 2;
  }
  function seamAt(r, nBoundaries, band) {
    var g = r > 1e-6 ? SEAM_ROWS * pitchUnits(band) / r : 0;
    var tot = g * nBoundaries;
    var cap = 2 * Math.PI * SEAM_CAP;
    if (tot > cap) {
      g *= cap / tot;
      tot = cap;
    }
    return { gap: g, avail: 2 * Math.PI - tot };
  }
  function allocateBand(list, weightOf, opts) {
    var TWO = 2 * Math.PI;
    var tot = 0, gw = /* @__PURE__ */ Object.create(null);
    list.forEach(function(c) {
      tot += weightOf(c);
      var g = gw[c.g] || (gw[c.g] = { w: 0 });
      g.w += weightOf(c);
    });
    var presOf = function(c) {
      return Math.min(1, weightOf(c));
    };
    var given = opts.groupPres || null;
    var groupPres = /* @__PURE__ */ Object.create(null), nG = 0;
    Object.keys(gw).forEach(function(k2) {
      var p = given && given[k2] !== void 0 ? given[k2] : gw[k2].w;
      groupPres[k2] = p < 0 ? 0 : p > 1 ? 1 : p;
      nG += groupPres[k2];
    });
    var nSub = 0;
    if (opts.subGaps) {
      var firstOf = /* @__PURE__ */ Object.create(null);
      list.forEach(function(c) {
        if (!firstOf[c.g]) {
          firstOf[c.g] = 1;
          return;
        }
        nSub += presOf(c);
      });
    }
    var gap = gapFor(nG, opts.band);
    var subGap = opts.subGaps ? gap : 0;
    var gapTotal = gap * nG + subGap * nSub;
    if (opts.clamp && gapTotal > TWO * opts.clamp) {
      var k = TWO * opts.clamp / gapTotal;
      gap *= k;
      subGap *= k;
      gapTotal *= k;
    }
    var avail = TWO - gapTotal;
    var floorAng = 0;
    if (opts.band && geomLock && geomLock.bandR) {
      var rRef = geomLock.bandR[opts.band === "i" ? "i" : "o"] || 0;
      if (rRef > 1e-6) floorAng = 0.8 * pitchUnits(opts.band) / rRef;
    }
    var shareMap = null;
    if (floorAng > 0 && tot > opts.totFloor) {
      shareMap = /* @__PURE__ */ Object.create(null);
      var floorFor = function(w, c0) {
        if (colWalk && c0 && colWalk[c0.g] !== void 0) return floorAng * colWalk[c0.g].f;
        return floorAng * (w > 1 ? 1 : w < 0 ? 0 : w);
      };
      var over = 0, under = 0, live = [];
      list.forEach(function(c) {
        var w = weightOf(c);
        var raw = w > 1e-4 ? avail * (w / Math.max(opts.totFloor, tot)) : 0;
        shareMap[c.k] = raw;
        if (raw <= 0) return;
        live.push(c);
        var fl = floorFor(w, c);
        if (raw < fl) under += fl - raw;
        else over += raw - fl;
      });
      var lift = under > 0 && over > 0 ? Math.min(1, over / under) : 0;
      if (lift > 0) {
        var take = under * lift / over;
        live.forEach(function(c) {
          var raw = shareMap[c.k], fl = floorFor(weightOf(c), c);
          shareMap[c.k] = raw < fl ? raw + (fl - raw) * lift : raw - (raw - fl) * take;
        });
      } else {
        shareMap = null;
      }
    }
    return {
      tot,
      nG,
      nSub,
      gap,
      subGap,
      avail,
      /** The angular floor actually applied, or 0. For the probe. */
      minArc: (function() {
        lastMinArc = shareMap ? floorAng : 0;
        return lastMinArc;
      })(),
      groupPres,
      presOf,
      shareOf: function(c) {
        if (shareMap && shareMap[c.k] !== void 0) return shareMap[c.k];
        return avail * (weightOf(c) / Math.max(opts.totFloor, tot));
      },
      // The share as a plain FRACTION of whatever arc is going. The rendered placement needs
      // this rather than shareOf, because the arc going depends on the radius and so cannot be
      // baked in here.
      fracOf: function(c) {
        if (shareMap && shareMap[c.k] !== void 0) {
          return avail > 1e-9 ? shareMap[c.k] / avail : 0;
        }
        return weightOf(c) / Math.max(opts.totFloor, tot);
      }
    };
  }
  function buildWedgePlan(onlyVisible, weightOf, rowsOf, spIn) {
    var W = weightOf || function() {
      return 1;
    };
    var all = order[state.dim] || [];
    var nested = state.dim === "folder";
    var SEP = "\0";
    var byCell = {}, cellsOf = {}, planTotal = 0;
    var presMax = /* @__PURE__ */ Object.create(null);
    var liveG = /* @__PURE__ */ Object.create(null);
    var liveN = /* @__PURE__ */ Object.create(null);
    graph.forEachNode(function(id) {
      if (onlyVisible && !(planKeep || willShow)(id)) return;
      var g0 = groupOf(id);
      var wv = W(id);
      liveG[g0] = (liveG[g0] || 0) + (wv > 1 ? 1 : wv < 0 ? 0 : wv);
      liveN[g0] = (liveN[g0] || 0) + 1;
    });
    var bandLive = { i: 0, o: 0 };
    Object.keys(liveG).forEach(function(g) {
      bandLive[bandLock && bandLock[g] ? "i" : "o"] += liveG[g];
    });
    var depthOfBand = function(isInner) {
      if (!geomLock) return REF_ROWS;
      var n = bandLive[isInner ? "i" : "o"];
      var thick = isInner ? (geomLock.rOuter - geomLock.r0) * INNER_FILL : geomLock.maxR - geomLock.rOuter;
      var scale = isInner ? INNER_SCALE : 1;
      var base2 = isInner ? geomLock.r0 : geomLock.rOuter;
      if (!(thick > 0) || !(n > 0.5)) return REF_ROWS;
      var T = thick * scale, R = (base2 + thick / 2) * scale;
      var rw = Math.round(T / Math.sqrt(2 * Math.PI * R * T / n));
      return rw < 1 ? 1 : rw > 200 ? 200 : rw;
    };
    var bandDepth = { i: 0, o: 0 };
    var splitOf = /* @__PURE__ */ Object.create(null);
    var splitFor = function(g) {
      if (splitOf[g] === void 0) {
        var bk = bandLock && bandLock[g] ? "i" : "o";
        if (!bandDepth[bk]) bandDepth[bk] = depthOfBand(bk === "i");
        var nSubs = (subOrder[g] || []).length;
        splitOf[g] = nested && nSubs > 1 && (liveN[g] || 0) >= Math.max(NEST_MIN, nSubs * bandDepth[bk]);
      }
      return splitOf[g];
    };
    graph.forEachNode(function(id) {
      if (onlyVisible && !(planKeep || willShow)(id)) return;
      var g = groupOf(id), a = graph.getNodeAttributes(id);
      var split = splitFor(g);
      var key = split ? g + SEP + subTintIndex(g, a.sub) : g;
      if (!byCell[key]) {
        byCell[key] = [];
        (cellsOf[g] || (cellsOf[g] = [])).push(key);
      }
      byCell[key].push(id);
      planTotal += W(id);
      var pw = W(id);
      if (colWalk && colWalk[g] !== void 0) pw = colWalk[g].f;
      if (!(presMax[g] >= pw)) presMax[g] = pw;
    });
    ringsMerged = /* @__PURE__ */ Object.create(null);
    var big = [], smallIds = [];
    all.filter(function(g) {
      return cellsOf[g];
    }).forEach(function(g) {
      if ((counts[g] || 0) >= SMALL_GROUP) {
        big.push(g);
        return;
      }
      ringsMerged[g] = true;
      cellsOf[g].forEach(function(k) {
        smallIds = smallIds.concat(byCell[k]);
      });
    });
    var cells = [];
    big.forEach(function(g) {
      var ks = cellsOf[g];
      if (nested) {
        ks.sort(function(x, y) {
          return +(x.split(SEP)[1] || 0) - +(y.split(SEP)[1] || 0);
        });
      }
      ks.forEach(function(k) {
        cells.push({ g, k, list: byCell[k] });
      });
    });
    if (smallIds.length) cells.push({ g: MERGED, k: MERGED, list: smallIds });
    if (!cells.length) return null;
    cells.forEach(function(c) {
      c.list.sort(function(a, b) {
        return hubRank[a] - hubRank[b];
      });
      c.wsum = 0;
      c.list.forEach(function(id) {
        c.wsum += W(id);
      });
    });
    var TOTAL = planTotal;
    var MIN = MIN_SPAN, TWO = 2 * Math.PI;
    var smallAt = TOTAL * (MIN / TWO);
    var groupInner = {};
    cells.forEach(function(c) {
      var small = c.wsum < smallAt;
      if (groupInner[c.g] === void 0) groupInner[c.g] = small;
      else groupInner[c.g] = groupInner[c.g] || small;
    });
    if (bandLock) cells.forEach(function(c) {
      if (bandLock[c.g] !== void 0) groupInner[c.g] = bandLock[c.g];
    });
    cells.forEach(function(c) {
      c.inner = groupInner[c.g];
    });
    var inner = cells.filter(function(c) {
      return c.inner;
    });
    var outer = cells.filter(function(c) {
      return !c.inner;
    });
    if (!outer.length && !bandLock) {
      inner.forEach(function(c) {
        c.inner = false;
      });
      outer = cells;
      inner = [];
    }
    var share = function(list, band) {
      var a = allocateBand(
        list,
        function(c) {
          return c.wsum;
        },
        { subGaps: false, clamp: null, totFloor: 1e-4, band }
      );
      lastGapN[band] = Math.round(a.nG * 1e3) / 1e3;
      list.forEach(function(c) {
        c.band = a.shareOf(c);
      });
    };
    share(inner, "i");
    share(outer, "o");
    cells.forEach(function(c) {
      c.bandRef = c.band;
    });
    var HOLE = 0.3;
    var fullTotal = geomLock && geomLock.total > 0 ? geomLock.total : planTotal;
    var density = spIn && typeof spIn === "object" ? spIn.o || 1 : spIn > 0 ? spIn : planTotal > 1e-4 ? Math.min(DENSITY_MAX, Math.sqrt(fullTotal / planTotal)) : 1;
    var SP = density;
    var given = spIn && typeof spIn === "object" ? spIn : null;
    var givenRoom = given && given.room ? given.room : null;
    var SP_I = given && given.i > 0 ? given.i : SP;
    var SP_O = given && given.o > 0 ? given.o : SP;
    var bandDensity = function(cells2, key) {
      if (!geomLock || !geomLock.bandTotal) return SP;
      var full = geomLock.bandTotal[key] || 0, now = 0;
      cells2.forEach(function(c) {
        now += c.wsum;
      });
      if (!(full > 1e-4) || !(now > 1e-4)) return SP;
      return Math.min(DENSITY_MAX, Math.sqrt(full / now));
    };
    var r0 = geomLock ? geomLock.r0 : Math.max(1.5, HOLE * Math.sqrt(
      Math.max(1, TOTAL) / (Math.PI * (1 - HOLE * HOLE))
    ));
    function rowsNeeded(span, n, st, sp) {
      if (!(n > 0)) return 0;
      var p = sp > 0 ? sp : SP;
      var i = 0, r = st, k = 0;
      while (i < n && k < 500) {
        i += Math.max(0.05, span * r / p);
        r += p;
        k++;
      }
      var cap = Math.ceil(n - 1e-9);
      return Math.max(1, cap > 0 && k > cap ? cap : k);
    }
    function padFor(base2, ref) {
      var refArc = base2 * (ref || 0) * UNIT;
      return refArc > 1e-6 ? Math.min(EDGE_PAD_MAX, EDGE_PAD_ARC / refArc) : 0;
    }
    function usableRef(c, base2) {
      c.pad = padFor(base2, c.bandRef);
      return c.bandRef * (1 - 2 * c.pad);
    }
    var GUTTER = 1.6 * SP;
    var BAND_RATIO = 0.55;
    if (!bandLock) (function balanceBands() {
      var names = [];
      cells.forEach(function(c) {
        if (names.indexOf(c.g) < 0) names.push(c.g);
      });
      if (names.length < 2) return;
      var assign = {};
      cells.forEach(function(c) {
        assign[c.g] = !!c.inner;
      });
      var PIN_BELOW = 10;
      var groupNotes = {};
      var totalNotes = 0;
      cells.forEach(function(c) {
        groupNotes[c.g] = (groupNotes[c.g] || 0) + c.list.length;
        totalNotes += c.list.length;
      });
      var pinnedInner = {};
      names.forEach(function(g) {
        if (assign[g] && (groupNotes[g] || 0) < PIN_BELOW) pinnedInner[g] = true;
      });
      var movable = names.filter(function(g) {
        return !pinnedInner[g];
      });
      if (!movable.length) return;
      var spanFor = function(ins, outs, rv) {
        var iR = 0;
        ins.forEach(function(c) {
          var r = rowsNeeded(usableRef(c, rv), c.wsum, rv);
          if (r > iR) iR = r;
        });
        var rOut = ins.length ? rv + iR * SP + GUTTER : rv;
        var oR = 0;
        outs.forEach(function(c) {
          var r = rowsNeeded(usableRef(c, rOut), c.wsum, rOut);
          if (r > oR) oR = r;
        });
        return {
          inner: Math.max(0, iR - 1) * SP * INNER_SCALE,
          outer: Math.max(0, oR - 1) * SP,
          iR,
          oR,
          // The hole as a share of the whole disc. Needed here because growing the hub to
          // hit a thickness ratio trades against the one thing HOLE exists to hold fixed.
          holeShare: rOut + oR * SP > 0 ? rv / (rOut + oR * SP) : 1
        };
      };
      var R0_BASE = r0;
      var HOLE_MAX = 0.36;
      var evaluate = function(a) {
        var ins = [], outs = [];
        cells.forEach(function(c) {
          (a[c.g] ? ins : outs).push(c);
        });
        if (!ins.length || !outs.length) return { cost: Infinity, r0: R0_BASE };
        share(ins, "i");
        share(outs, "o");
        cells.forEach(function(c) {
          c.bandRef = c.band;
        });
        var biggestInner = 0, smallestOuter = Infinity;
        names.forEach(function(g) {
          var n = groupNotes[g] || 0;
          if (a[g]) {
            if (n > biggestInner) biggestInner = n;
          } else if (n < smallestOuter) smallestOuter = n;
        });
        if (!isFinite(smallestOuter)) smallestOuter = biggestInner;
        var innerPeak = totalNotes ? Math.max(0, biggestInner - smallestOuter) / totalNotes : 0;
        var bc2 = Infinity, br = R0_BASE;
        for (var m = 100; m <= 300; m += 5) {
          var rv = R0_BASE * (m / 100), t = spanFor(ins, outs, rv);
          var c22 = Math.abs(t.inner - BAND_RATIO * t.outer) + (t.iR > t.oR ? INVERT_WEIGHT * (t.iR - t.oR) : 0) + SIZE_WEIGHT * SP * innerPeak + (t.inner >= t.outer ? 1e3 : 0) + // Priced, not forbidden: on a vault where nothing else works the least
          // bad answer is still a slightly larger hub, and a wall would leave the
          // search sitting on its starting point.
          (t.holeShare > HOLE_MAX ? 4e3 * (t.holeShare - HOLE_MAX) : 0);
          if (c22 < bc2 - 1e-9) {
            bc2 = c22;
            br = rv;
          }
        }
        return { cost: bc2, r0: br };
      };
      var INVERT_WEIGHT = 0.5;
      var SIZE_WEIGHT = 5;
      var cost = function(a) {
        return evaluate(a).cost;
      };
      var EXHAUSTIVE_UP_TO = 14;
      if (movable.length <= EXHAUSTIVE_UP_TO) {
        var bestMask = -1, bestCost = Infinity;
        for (var mask = 0; mask < 1 << movable.length; mask++) {
          for (var b = 0; b < movable.length; b++) assign[movable[b]] = !!(mask & 1 << b);
          var cm = cost(assign);
          if (cm < bestCost) {
            bestCost = cm;
            bestMask = mask;
          }
        }
        for (var b2 = 0; b2 < movable.length; b2++) {
          assign[movable[b2]] = !!(bestMask & 1 << b2);
        }
      } else {
        var best = cost(assign);
        for (var pass = 0; pass < 60 && best > 1e-9; pass++) {
          var move = null, bc = best;
          for (var i = 0; i < movable.length; i++) {
            assign[movable[i]] = !assign[movable[i]];
            var c2 = cost(assign);
            assign[movable[i]] = !assign[movable[i]];
            if (c2 < bc - 1e-9) {
              bc = c2;
              move = movable[i];
            }
          }
          if (!move) break;
          assign[move] = !assign[move];
          best = bc;
        }
      }
      cells.forEach(function(c) {
        c.inner = !!assign[c.g];
      });
      inner = cells.filter(function(c) {
        return c.inner;
      });
      outer = cells.filter(function(c) {
        return !c.inner;
      });
      share(inner, "i");
      share(outer, "o");
      cells.forEach(function(c) {
        c.bandRef = c.band;
      });
      r0 = evaluate(assign).r0;
    })();
    if (!given) {
      SP_I = bandDensity(inner, "i");
      SP_O = bandDensity(outer, "o");
    }
    var solveBand = function(list, base2, thick, scale, sp) {
      if (!list.length) return { sp, rows: 0 };
      var n = 0;
      list.forEach(function(c) {
        n += c.wsum;
      });
      if (!(n > 1e-4)) return { sp, rows: 0 };
      if (given || !(thick > 0) || !(n > 0.5)) {
        var rk = Math.round(thick > 0 && sp > 0 ? thick / sp : 1);
        return { sp, rows: rk > 0 ? rk : 1 };
      }
      var T = thick * scale, R = (base2 + thick / 2) * scale;
      var s = Math.sqrt(2 * Math.PI * R * T / n);
      var rw = Math.round(T / s);
      if (rw < 1) rw = 1;
      if (rw > 200) rw = 200;
      return { sp: thick / rw, rows: rw };
    };
    var thickI = geomLock ? (geomLock.rOuter - geomLock.r0) * INNER_FILL : 0;
    var innerRows = 0;
    if (geomLock && thickI > 0) {
      var si = solveBand(inner, r0, thickI, INNER_SCALE, SP_I);
      SP_I = si.sp;
      innerRows = si.rows;
      inner.forEach(function(c) {
        c.rows = c.wsum > 1e-4 ? innerRows : 0;
      });
    } else {
      inner.forEach(function(c) {
        c.rows = rowsNeeded(usableRef(c, r0), c.wsum, r0, SP_I);
        if (c.rows > innerRows) innerRows = c.rows;
      });
    }
    var rOuter = geomLock ? geomLock.rOuter : inner.length ? r0 + innerRows * SP_I + 1.6 * SP_I : r0;
    var thickO = geomLock ? geomLock.maxR - geomLock.rOuter : 0;
    var maxR = rOuter, outerRows = 0;
    if (geomLock && thickO > 0) {
      var so = solveBand(outer, rOuter, thickO, 1, SP_O);
      SP_O = so.sp;
      outerRows = so.rows;
      outer.forEach(function(c) {
        c.rows = c.wsum > 1e-4 ? outerRows : 0;
      });
      maxR = rOuter + outerRows * SP_O;
    } else {
      outer.forEach(function(c) {
        c.rows = rowsNeeded(usableRef(c, rOuter), c.wsum, rOuter, SP_O);
        if (c.rows > outerRows) outerRows = c.rows;
        var r = rOuter + c.rows * SP_O;
        if (r > maxR) maxR = r;
      });
    }
    function placeCell(c, rows, base2, bandRows) {
      var SP2 = c.inner ? SP_I : SP_O;
      var seq = c.list;
      var wTot = 0;
      seq.forEach(function(id) {
        wTot += W(id);
      });
      var nEff = wTot;
      var total = base2 * rows + SP2 * rows * rows / 2;
      var pad = typeof c.pad === "number" ? c.pad : padFor(base2, c.bandRef);
      var span = 1 - 2 * pad;
      var centred = bandRows > 0 && nEff > 1e-4 && nEff < bandRows - 1e-4;
      var cStart = centred ? Math.round((bandRows - nEff) / 2) : 0;
      var recs = [], acc = 0;
      seq.forEach(function(id, idx) {
        var w = W(id);
        var s = wTot > 1e-4 ? (acc + w / 2) / wTot : 0.5;
        acc += w;
        s = s < 0 ? 0 : s > 1 ? 1 : s;
        var target = s * total;
        var pp = SP2 > 1e-9 ? (-base2 + Math.sqrt(Math.max(0, base2 * base2 + 2 * SP2 * target))) / SP2 : target / Math.max(1e-9, base2);
        if (pp < 0) pp = 0;
        if (pp > rows - 1e-9) pp = Math.max(0, rows - 1e-9);
        var cRow = 0;
        if (centred) {
          var top = Math.max(0, Math.ceil(nEff - 1e-4) - 1);
          cRow = cStart + Math.min(Math.floor(s * nEff), top);
        }
        recs.push({ id, w, row: centred ? cRow : Math.floor(pp) });
      });
      var rowW = /* @__PURE__ */ Object.create(null), rowFirst = /* @__PURE__ */ Object.create(null), rowLast = /* @__PURE__ */ Object.create(null);
      var edgeA = /* @__PURE__ */ Object.create(null), edgeB = /* @__PURE__ */ Object.create(null);
      recs.forEach(function(r) {
        rowW[r.row] = (rowW[r.row] || 0) + r.w;
        if (rowFirst[r.row] === void 0) rowFirst[r.row] = r.w;
        rowLast[r.row] = r.w;
        var dz = graph.getNodeAttribute(r.id, "size") || 4;
        if (edgeA[r.row] === void 0) edgeA[r.row] = dz;
        edgeB[r.row] = dz;
      });
      var rowAcc = /* @__PURE__ */ Object.create(null);
      var out = [];
      recs.forEach(function(r) {
        var before = rowAcc[r.row] || 0, tot = rowW[r.row] || 0;
        var t = tot > 1e-9 ? (before + r.w / 2) / tot : 0.5;
        var hA = tot > 1e-9 ? (rowFirst[r.row] || 0) / (2 * tot) : 0;
        var hB = tot > 1e-9 ? (rowLast[r.row] || 0) / (2 * tot) : 0;
        var keep = 1 - hA - hB;
        if (keep > 1e-9) t = (t - hA) / keep;
        if (t < 0) t = 0;
        else if (t > 1) t = 1;
        rowAcc[r.row] = before + r.w;
        var rr = (base2 + r.row * SP2) * (c.inner ? INNER_SCALE : 1);
        var u0 = r.row % 2 === 1 ? 1 - t : t;
        var eA = edgeA[r.row] || 0, eB = edgeB[r.row] || 0;
        out.push({
          id: r.id,
          r: rr,
          u: pad + u0 * span,
          eA: r.row % 2 === 1 ? eB : eA,
          eB: r.row % 2 === 1 ? eA : eB
        });
      });
      return out;
    }
    cells.forEach(function(c) {
      var base2 = c.inner ? r0 : rOuter;
      var rf = rowsOf ? rowsOf(c) : c.rows;
      if (!rf) rf = c.rows;
      c.slots = placeCell(c, rf, base2, c.inner ? innerRows : outerRows);
    });
    var roomOf = function(list) {
      var v = [];
      list.forEach(function(c) {
        if (!c.slots || !c.slots.length) return;
        var rn = /* @__PURE__ */ Object.create(null);
        c.slots.forEach(function(sl) {
          rn[sl.r] = (rn[sl.r] || 0) + 1;
        });
        c.slots.forEach(function(sl) {
          var n = rn[sl.r] || 1;
          var step = (c.band || 0) * sl.r * UNIT / n;
          if (step > 1) v.push(step);
        });
      });
      if (!v.length) return 0;
      v.sort(function(x, y) {
        return x - y;
      });
      return v[Math.floor(v.length * 0.1)];
    };
    var roomPlan = givenRoom || { i: roomOf(inner), o: roomOf(outer) };
    var depthOf = function(list, fallback, band) {
      var given2 = spIn && typeof spIn === "object" && spIn.depth ? spIn.depth[band] : 0;
      if (given2 > 0) return given2;
      return fallback;
    };
    return {
      cells,
      maxR,
      total: planTotal,
      r0,
      rOuter,
      sp: SP_O,
      spInner: SP_I,
      density,
      room: roomPlan,
      // The sub-split gate's inputs, so a probe can see WHY a group did or did not
      // split rather than inferring it from the cell count.
      dbgLive: liveG,
      dbgSplit: splitOf,
      presMax,
      rows: {
        i: depthOf(inner, innerRows, "i"),
        o: depthOf(outer, outerRows || REF_ROWS, "o")
      }
    };
  }
  var REPACK_BELOW = 0.55;
  function ringsLayout(planIn, strict) {
    if (roomNow) {
      if (roomNow.i > 1) bandOf("i").room = roomNow.i;
      if (roomNow.o > 1) bandOf("o").room = roomNow.o;
    }
    var shownCount = 0;
    graph.forEachNode(function(id) {
      if (visible(id)) shownCount++;
    });
    var plan = planIn || pinnedPlan || buildWedgePlan(
      true,
      function(id) {
        return alpha[id] || 0;
      }
    );
    if (!plan) return null;
    var live = 0;
    plan.cells.forEach(function(c) {
      c.geom = 0;
      c.live = 0;
      c.slots.forEach(function(sl) {
        var al = alpha[sl.id] || 0;
        var will = willShow(sl.id);
        if (colWalk) {
          var cw = colWalk[groupOf(sl.id)];
          if (cw !== void 0) {
            c.geom = c.live = cw.n * cw.f;
            return;
          }
        }
        c.geom += fullRing || !will ? al : 1;
        c.live += al;
      });
      live += c.geom;
    });
    var shown = plan.cells.filter(function(c) {
      return c.geom > 1e-4;
    });
    if (!shown.length || !live) return null;
    lastMaxR = plan.maxR || lastMaxR;
    if (plan.sp > 0) bandOf("o").sp = plan.sp;
    if (plan.spInner > 0) bandOf("i").sp = plan.spInner;
    if (plan.rows) {
      bandOf("i").rows = plan.rows.i;
      bandOf("o").rows = plan.rows.o;
    }
    var TWO = 2 * Math.PI;
    var pos = {};
    var fit2 = /* @__PURE__ */ Object.create(null);
    var lastAt = null, firstAt = null;
    var roomPool = { i: [], o: [] };
    var cellRoomNext = /* @__PURE__ */ Object.create(null);
    var cellMin = /* @__PURE__ */ Object.create(null), cellOf = /* @__PURE__ */ Object.create(null);
    var edgeCapNext = /* @__PURE__ */ Object.create(null);
    var dbgCells = DBG.on ? [] : null;
    if (probe) {
      lastStart = /* @__PURE__ */ Object.create(null);
      lastArc = /* @__PURE__ */ Object.create(null);
      lastBand = /* @__PURE__ */ Object.create(null);
    }
    [true, false].forEach(function(isInner) {
      var band = shown.filter(function(c) {
        return !!c.inner === isInner;
      });
      if (!band.length) return;
      var tot = 0;
      band.forEach(function(c) {
        tot += c.geom;
      });
      var a = allocateBand(
        band,
        function(c) {
          return c.geom;
        },
        {
          subGaps: true,
          clamp: 0.45,
          totFloor: 1e-6,
          // FROM THE PLAN, on the same clock as everything else it packs.
          //
          // This used to be gapPres, walked 1 -> 0 across the whole cascade
          // on the cascade's own clock. A note's opacity runs on a per-note
          // fade clock that finishes far sooner: measured on a vault where
          // 07 - Yearly Reviews holds a single note, the note reached
          // present()'s 0.004 floor at 32% of the span and its cell was
          // correctly culled -- while the walked reservation still stood at
          // 0.767. Three quarters of a gap released in one frame, and every
          // wedge boundary in the band shifted to absorb it: 10.66 degrees
          // on 06 - Monthly Reviews, in a toggle where no note moved more
          // than 162 units. The wedge and its seams have to shrink on the
          // clock of the notes they belong to, and now they do.
          groupPres: plan.presMax || null,
          band: isInner ? "i" : "o"
        }
      );
      var gap = a.gap;
      bandOf(isInner ? "i" : "o").gapDeg = Math.round(gap * 180 / Math.PI * 1e3) / 1e3;
      bandOf(isInner ? "i" : "o").nG = Math.round(a.nG * 1e3) / 1e3;
      bandOf(isInner ? "i" : "o").nSub = Math.round(a.nSub * 1e3) / 1e3;
      band.forEach(function(c) {
        c.span = a.shareOf(c);
        if (probe && lastArc) {
          lastArc[c.g] = (lastArc[c.g] || 0) + c.span * 180 / Math.PI;
          lastBand[c.g] = isInner ? "i" : "o";
        }
      });
      lastAt = /* @__PURE__ */ Object.create(null);
      firstAt = /* @__PURE__ */ Object.create(null);
      var nB = a.nG + a.nSub;
      var refR = geomLock && geomLock.bandR ? geomLock.bandR[isInner ? "i" : "o"] : 0;
      var sBand = refR > 0 ? seamAt(refR, nB, isInner ? "i" : "o") : null;
      var rowShare = null;
      if (rowArcOn()) {
        rowShare = /* @__PURE__ */ Object.create(null);
        var presIn = /* @__PURE__ */ Object.create(null);
        band.forEach(function(c0, ci) {
          c0.slots.forEach(function(sl0) {
            var w0 = alpha[sl0.id] || 0;
            if (!(w0 > 4e-3)) return;
            if (w0 > 1) w0 = 1;
            var rk0 = Math.round(sl0.r * 1e3);
            var arr0 = presIn[rk0] || (presIn[rk0] = []);
            if (!(arr0[ci] >= w0)) arr0[ci] = w0;
          });
        });
        Object.keys(presIn).forEach(function(rk0) {
          var arr0 = presIn[rk0], tot0 = 0;
          band.forEach(function(c0, ci) {
            tot0 += a.fracOf(c0) * (arr0[ci] || 0);
          });
          if (!(tot0 > 1e-9)) return;
          var acc0 = 0, sb0 = 0, seams0 = [], before0 = [], frac0 = [];
          band.forEach(function(c0, ci) {
            var p0 = arr0[ci] || 0;
            sb0 += p0;
            seams0[ci] = sb0;
            before0[ci] = acc0;
            frac0[ci] = a.fracOf(c0) * p0 / tot0;
            acc0 += frac0[ci];
          });
          rowShare[rk0] = { seams: seams0, before: before0, frac: frac0, nB: sb0 };
        });
      }
      var seamsBefore = a.groupPres[band[0].g], fracBefore = 0, prevG = null;
      band.forEach(function(c, cIdx) {
        if (prevG !== null) seamsBefore += c.g !== prevG ? a.groupPres[c.g] : a.presOf(c);
        prevG = c.g;
        var frac = a.fracOf(c);
        if (probe && lastStart && lastStart[c.g] === void 0) {
          var sProbe = seamAt(refR, nB, isInner ? "i" : "o");
          lastStart[c.g] = Math.round((sProbe.gap * seamsBefore + sProbe.avail * fracBefore) * 180 / Math.PI * 1e3) / 1e3;
        }
        var open = c.geom > 1e-6 ? c.live / c.geom : 0;
        c.bandKey = isInner ? "i" : "o";
        c.nB = nB;
        if (sBand) {
          var A0c = sBand.gap * seamsBefore + sBand.avail * fracBefore;
          c.pLead = A0c - sBand.gap;
          c.pTrail = A0c + sBand.avail * frac * open;
        } else {
          c.pLead = void 0;
          c.pTrail = void 0;
        }
        if (dbgCells) {
          dbgCells.push({
            g: c.g,
            k: c.k,
            inner: !!c.inner,
            nB,
            bandKey: c.bandKey,
            seams: seamsBefore,
            f0: fracBefore,
            f1: fracBefore + frac * open,
            pLead: c.pLead,
            pTrail: c.pTrail,
            ids: c.slots.map(function(sl) {
              return sl.id;
            })
          });
        }
        var rowN = /* @__PURE__ */ Object.create(null);
        c.slots.forEach(function(sl) {
          var w = alpha[sl.id] || 0;
          if (w > 0) rowN[sl.r] = (rowN[sl.r] || 0) + w;
        });
        var rowsUsed = 0;
        Object.keys(rowN).forEach(function(rk) {
          rowsUsed += rowN[rk] > 1 ? 1 : rowN[rk];
        });
        if (!(rowsUsed > 0)) rowsUsed = 1;
        var maxRowR = -1;
        Object.keys(rowN).forEach(function(rk) {
          if (+rk > maxRowR) maxRowR = +rk;
        });
        c.slots.forEach(function(sl) {
          if (!present(sl.id)) return;
          var rs = rowShare ? rowShare[Math.round(sl.r * 1e3)] : null;
          var sm = seamAt(sl.r * UNIT, rs ? rs.nB : nB, isInner ? "i" : "o");
          var a0, a1;
          if (c.pLead !== void 0) {
            a0 = edgeSweep(c, "lead", sl.r * UNIT);
            a1 = edgeSweep(c, "trail", sl.r * UNIT);
          } else if (rs && rs.frac[cIdx] > 0) {
            a0 = sm.gap * rs.seams[cIdx] + sm.avail * rs.before[cIdx] - sm.gap / 2;
            a1 = a0 + sm.avail * rs.frac[cIdx] * open;
          } else {
            a0 = sm.gap * seamsBefore + sm.avail * fracBefore - sm.gap / 2;
            a1 = a0 + sm.avail * frac * open;
          }
          if (probe && probe.watch === sl.id) {
            probe.watched = {
              k: c.k,
              g: c.g,
              u: Math.round(sl.u * 1e5) / 1e5,
              slotR: Math.round(sl.r),
              slots: c.slots.length,
              a0: Math.round(a0 * 1e4) / 1e4,
              a1: Math.round(a1 * 1e4) / 1e4,
              span: Math.round(c.span * 1e4) / 1e4,
              open: Math.round((c.geom > 1e-6 ? c.live / c.geom : 0) * 1e4) / 1e4,
              geom: Math.round(c.geom * 1e3) / 1e3,
              live: Math.round(c.live * 1e3) / 1e3,
              inner: !!c.inner
            };
          }
          var arc = a1 - a0;
          var rGraph = Math.max(1e-6, sl.r * UNIT);
          var bk = isInner ? "i" : "o";
          var room = bandOf(bk).room > 1 ? bandOf(bk).room : pitchUnits(bk);
          var clear = CLEAR_OF_ROOM * room * (GAP_BAND[bk] || 1);
          var radOf = function(z) {
            return DOT_OF_PITCH * room * (Math.min(z || 4, NODE_MAX) / NODE_MAX);
          };
          var nRow = rowN[sl.r] > 1e-3 ? rowN[sl.r] : 1;
          if (nRow > 1.5) {
            var ownStep = arc * rGraph / nRow;
            roomPool[isInner ? "i" : "o"].push(ownStep);
            if (cellMin[c.k] === void 0 || ownStep < cellMin[c.k]) cellMin[c.k] = ownStep;
          }
          cellOf[sl.id] = c.k;
          var seamArc = sm.gap * rGraph / 2;
          var keep = EXCESS_KEEP * seamFall(isInner ? "i" : "o");
          var typ = dotTyp(isInner ? "i" : "o");
          var side = function(z) {
            var f = (z || NODE_MAX) / NODE_MAX;
            if (f > 1) f = 1;
            else if (f < 0.15) f = 0.15;
            return (clear + DOT_OF_PITCH * room * f) / rGraph;
          };
          var mgA = side(sl.eA), mgB = side(sl.eB);
          var arcCap = arc * 0.66;
          if (mgA + mgB > arcCap) {
            var k = arcCap / (mgA + mgB);
            mgA *= k;
            mgB *= k;
          }
          var t = sweepAngle(a0 + mgA + (arc - mgA - mgB) * sl.u);
          var spanArc = arc - mgA - mgB;
          var dEdge = Math.min(mgA + spanArc * sl.u, mgB + spanArc * (1 - sl.u)) * rGraph;
          if (dEdge > 0) edgeCapNext[sl.id] = dEdge;
          var dLo = (mgA + spanArc * sl.u) * rGraph;
          var dHi = (mgB + spanArc * (1 - sl.u)) * rGraph;
          var edgeRoom = 2 * Math.min(dLo, dHi);
          if (edgeRoom > 1 && (fit2[sl.id] === void 0 || edgeRoom < fit2[sl.id])) {
            fit2[sl.id] = edgeRoom;
          }
          var prev = lastAt[sl.r];
          if (prev) {
            var step = Math.abs(t - prev.t) * rGraph;
            if (step > 1) {
              if (fit2[sl.id] === void 0 || step < fit2[sl.id]) fit2[sl.id] = step;
              if (fit2[prev.id] === void 0 || step < fit2[prev.id]) fit2[prev.id] = step;
            }
          }
          lastAt[sl.r] = { t, id: sl.id };
          if (firstAt[sl.r] === void 0) firstAt[sl.r] = { t, id: sl.id };
          var rr = sl.r + (isPushed(sl.id) ? HL_PUSH : 0);
          pos[sl.id] = { x: rr * Math.cos(t), y: rr * Math.sin(t) };
        });
        fracBefore += frac * open;
      });
      Object.keys(firstAt).forEach(function(rk) {
        var fst = firstAt[rk], lst = lastAt[rk];
        if (!fst || !lst || fst.id === lst.id) return;
        var d = fst.t - lst.t;
        while (d < 0) d += TWO;
        var step = d * Math.max(1e-6, +rk * UNIT);
        if (step > 1) {
          if (fit2[fst.id] === void 0 || step < fit2[fst.id]) fit2[fst.id] = step;
          if (fit2[lst.id] === void 0 || step < fit2[lst.id]) fit2[lst.id] = step;
        }
      });
    });
    var scale = UNIT;
    var out = {};
    graph.forEachNode(function(id) {
      var q = pos[id];
      if (q) out[id] = { x: q.x * scale, y: q.y * scale };
      else if (!strict) out[id] = {
        x: graph.getNodeAttribute(id, "x"),
        y: graph.getNodeAttribute(id, "y")
      };
    });
    var pool = roomPool;
    var planRoom = plan.room || null;
    var pick = function(v) {
      if (!v.length) return 0;
      v.sort(function(x, y) {
        return x - y;
      });
      return v[Math.floor(v.length * 0.1)];
    };
    if (!roomNow) {
      bandOf("i").room = pick(pool.i);
      bandOf("o").room = pick(pool.o);
    }
    Object.keys(cellOf).forEach(function(id) {
      var m = cellMin[cellOf[id]];
      if (m > 1) cellRoomNext[id] = m;
    });
    cellRoom = cellNow || cellRoomNext;
    edgeCap = edgeNow || edgeCapNext;
    if (planRoom) {
    }
    dotFit = fit2;
    if (dbgCells) DBG.cells = dbgCells;
    return out;
  }
  var tlRank = /* @__PURE__ */ Object.create(null), tlDate = [], tlMax = 0;
  var tlDateMs = [];
  var tlMs = /* @__PURE__ */ Object.create(null);
  var dateSpan = null;
  function buildTimeline() {
    var dated = [];
    graph.forEachNode(function(id, a) {
      if (a.created) dated.push([id, a.created]);
    });
    dated.sort(function(x, y) {
      return x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0;
    });
    tlRank = /* @__PURE__ */ Object.create(null);
    tlDate = [];
    tlDateMs = [];
    tlMs = /* @__PURE__ */ Object.create(null);
    dated.forEach(function(pair, i) {
      tlRank[pair[0]] = i + 1;
      tlDate.push(pair[1]);
      var ms = heatParse(pair[1]);
      if (!Number.isNaN(ms)) tlMs[pair[0]] = ms;
      tlDateMs.push(ms);
    });
    tlMax = dated.length;
    buildDateSpan(dated);
  }
  function buildDateSpan(dated) {
    dateSpan = null;
    if (!dated.length) return;
    var lo = heatParse(dated[0][1]), hi = heatParse(dated[dated.length - 1][1]);
    if (Number.isNaN(lo) || Number.isNaN(hi)) return;
    var d0 = new Date(lo), d1 = new Date(hi);
    var y0 = d0.getUTCFullYear(), m0 = d0.getUTCMonth();
    var y1 = d1.getUTCFullYear(), m1 = d1.getUTCMonth();
    var months = [], index = /* @__PURE__ */ Object.create(null);
    for (var y = y0, m = m0; y < y1 || y === y1 && m <= m1; ) {
      var key = y + "-" + (m < 9 ? "0" : "") + (m + 1);
      index[key] = months.length;
      months.push({ key, y, m, ms: Date.UTC(y, m, 1), n: 0 });
      if (++m > 11) {
        m = 0;
        y++;
      }
    }
    var years = /* @__PURE__ */ Object.create(null);
    for (var i = 0; i < dated.length; i++) {
      var s = dated[i][1], k = s.slice(0, 7), ix = index[k];
      if (ix !== void 0) months[ix].n++;
      var yy = s.slice(0, 4);
      years[yy] = (years[yy] || 0) + 1;
    }
    var ylist = [];
    for (var yk = y0; yk <= y1; yk++) ylist.push({ y: yk, n: years[String(yk)] || 0 });
    var nMax = 1, tot = 0;
    months.forEach(function(mm) {
      if (mm.n > nMax) nMax = mm.n;
      tot += mm.n;
    });
    var sorted = months.map(function(mm) {
      return mm.n;
    }).sort(function(x, y2) {
      return x - y2;
    });
    var p90 = sorted.length ? sorted[Math.floor(sorted.length * 0.9)] : 1;
    var nRef = Math.max(1, p90, nMax * 0.35);
    var yMax = 1;
    ylist.forEach(function(yy2) {
      if (yy2.n > yMax) yMax = yy2.n;
    });
    dateSpan = {
      months,
      years: ylist,
      index,
      lo: months[0].ms,
      hi: Date.UTC(y1, m1 + 1, 0),
      // last day of the last month
      nMax,
      nRef,
      yMax,
      dated: tot,
      undated: graph.order - tot
    };
  }
  function rangeLabel() {
    if (!dateSpan) return "";
    var f = state.from === null ? dateSpan.lo : state.from;
    var t = state.to === null ? dateSpan.hi : state.to;
    var iso = function(ms) {
      return new Date(ms).toISOString().slice(0, 10);
    };
    return iso(f) + "  →  " + iso(t);
  }
  function setRangeMs(from, to) {
    if (!dateSpan) return;
    if (from !== null && to !== null && from > to) {
      var sw = from;
      from = to;
      to = sw;
    }
    state.from = from === null || from <= dateSpan.lo ? null : from;
    state.to = to === null || to >= dateSpan.hi ? null : to;
    applyRange();
  }
  function rangeChrome() {
    var el = $("rangenote");
    if (el) el.textContent = rangeLabel();
    if (dateSpan) {
      var lo = isoDay(dateSpan.lo), hi = isoDay(dateSpan.hi);
      var f = $("from"), t = $("to");
      if (f) {
        f.min = lo;
        f.max = hi;
        f.value = isoDay(state.from === null ? dateSpan.lo : state.from);
      }
      if (t) {
        t.min = lo;
        t.max = hi;
        t.value = isoDay(state.to === null ? dateSpan.hi : state.to);
      }
    }
    var btn = $("rangeall");
    if (btn) btn.disabled = state.from === null && state.to === null;
    drawDateUI();
  }
  function applyRange() {
    rangeChrome();
    cascade();
  }
  var TODAY = (function() {
    var d = /* @__PURE__ */ new Date(), p = function(n) {
      return (n < 10 ? "0" : "") + n;
    };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  })();
  function isMarkedDay(id) {
    if (!state.markDay && !state.hoverDay && state.hoverYear === null) return false;
    var c = graph.getNodeAttribute(id, "created");
    if (c === state.markDay || c === state.hoverDay) return true;
    return state.hoverYear !== null && !!c && c.slice(0, 4) === state.hoverYear;
  }
  function isHighlighted(id) {
    if (isMarkedDay(id)) return true;
    var g = groupOf(id);
    if (state.highlight[g]) return true;
    if (state.hoverGroup === g) return true;
    var a = graph.getNodeAttributes(id), d = a.dirs || [];
    for (var k = 1; k <= d.length; k++) {
      var pk = pathKey(a, k);
      if (state.highlightSub[pk]) return true;
      if (state.hoverSub[pk]) return true;
    }
    return false;
  }
  function cellNoteFrac(c) {
    if (!renderer || !c || !c.ids || !c.ids.length) return null;
    var q0 = renderer.graphToViewport({ x: 0, y: 0 });
    var q1 = renderer.graphToViewport({ x: UNIT, y: 0 });
    var d0 = Math.hypot(q1.x - q0.x, q1.y - q0.y);
    var perPx = d0 > 1e-3 ? UNIT / d0 : 0;
    var lo = Infinity, hi = -Infinity;
    c.ids.forEach(function(id) {
      if ((alpha[id] || 0) < 0.5) return;
      var at = graph.getNodeAttributes(id);
      var rl = Math.hypot(at.x, at.y) / UNIT;
      if (!(rl > 1e-6)) return;
      var dd = renderer.getNodeDisplayData(id);
      if (!dd || dd.hidden) return;
      var sn = seamAt(rl * UNIT, c.nB, c.inner ? "i" : "o");
      if (!(sn.avail > 1e-9)) return;
      var f = (angleSweep(Math.atan2(at.y, at.x)) + sn.gap / 2 - sn.gap * c.seams) / sn.avail;
      var half = renderer.scaleSize(dd.size) * perPx / (rl * UNIT) / sn.avail;
      if (f - half < lo) lo = f - half;
      if (f + half > hi) hi = f + half;
    });
    return lo < hi ? { lo, hi } : null;
  }
  function wedgeEdges(rLattice) {
    var cells = DBG.cells;
    if (!cells || !cells.length) return [];
    var out = [];
    ["i", "o"].forEach(function(bk) {
      var band = cells.filter(function(c) {
        return (c.inner ? "i" : "o") === bk;
      });
      if (!band.length) return;
      var r = rLattice || (geomLock ? bk === "i" ? geomLock.r0 + (geomLock.rOuter - geomLock.r0) * INNER_FILL * 0.5 : (geomLock.rOuter + geomLock.maxR) / 2 : 1);
      var sm = seamAt(r * UNIT, band[0].nB, bk);
      var sw = function(c, which) {
        if (c.pLead !== void 0) return edgeSweep(c, which === "f0" ? "lead" : "trail", r * UNIT);
        return sm.gap * c.seams + sm.avail * c[which] - sm.gap / 2;
      };
      var runs = [];
      band.slice().sort(function(x, y) {
        return x.f0 - y.f0;
      }).forEach(function(c) {
        var last = runs[runs.length - 1];
        if (last && last.g === c.g) {
          last.b = c;
          return;
        }
        runs.push({ g: c.g, band: bk, a: c, b: c });
      });
      var noteFrac = function(run) {
        var lo = Infinity, hi = -Infinity;
        band.filter(function(c) {
          return c.g === run.g && c.f0 >= run.a.f0 && c.f1 <= run.b.f1;
        }).forEach(function(c) {
          var e = cellNoteFrac(c);
          if (!e) return;
          if (e.lo < lo) lo = e.lo;
          if (e.hi > hi) hi = e.hi;
        });
        return lo < hi ? { lo, hi } : null;
      };
      runs.forEach(function(run, i) {
        var prev = runs[(i - 1 + runs.length) % runs.length];
        var next = runs[(i + 1) % runs.length];
        var lo = sw(prev.b, "f1"), hi = sw(next.a, "f0");
        if (runs.length < 2) {
          lo = sw(run.a, "f0") - sm.gap;
          hi = sw(run.b, "f1") + sm.gap;
        } else {
          while (hi < lo) hi += 2 * Math.PI;
        }
        var deg = function(x) {
          return sweepAngle(x) * 180 / Math.PI;
        };
        var nf = noteFrac(run);
        out.push({
          g: run.g,
          band: bk,
          r,
          // The note-hugging edges, in the same fraction space as f0/f1 so the
          // drawing can put its curve through them. Null when nothing is drawn.
          nf0: nf ? nf.lo : null,
          nf1: nf ? nf.hi : null,
          nStart: nf ? deg(sw({ seams: run.a.seams, f0: nf.lo }, "f0")) : null,
          nEnd: nf ? deg(sw({ seams: run.a.seams, f0: nf.hi }, "f0")) : null,
          // The raw terms too: a swing in `start` is either the seam count or the
          // fraction before it, and the sum alone cannot say which.
          seams: run.a.seams,
          f0: run.a.f0,
          f1: run.b.f1,
          gap: sm.gap * 180 / Math.PI,
          avail: sm.avail * 180 / Math.PI,
          start: deg(sw(run.a, "f0")),
          end: deg(sw(run.b, "f1")),
          arc: (sw(run.b, "f1") - sw(run.a, "f0")) * 180 / Math.PI,
          centre: deg((lo + hi) / 2)
        });
      });
    });
    return out;
  }
  function drawWedgeDebug() {
    var cv = DBG.canvas;
    if (!cv) return;
    if (!DBG.on || !renderer || !geomLock) {
      cv.hidden = true;
      return;
    }
    cv.hidden = false;
    var host = $("graph");
    var w = host.clientWidth, h = host.clientHeight, dpr = WIN.devicePixelRatio || 1;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.width = w + "px";
      cv.style.height = h + "px";
    }
    var g2 = cv.getContext("2d");
    g2.setTransform(dpr, 0, 0, dpr, 0, 0);
    g2.clearRect(0, 0, w, h);
    var perPx = (function() {
      var a0 = renderer.graphToViewport({ x: 0, y: 0 });
      var b0 = renderer.graphToViewport({ x: UNIT, y: 0 });
      var d0 = Math.hypot(b0.x - a0.x, b0.y - a0.y);
      return d0 > 1e-3 ? UNIT / d0 : 0;
    })();
    var seen = { i: null, o: null };
    graph.forEachNode(function(id, a) {
      if ((alpha[id] || 0) < 0.5 || isOrphan(id)) return;
      var dd = renderer.getNodeDisplayData(id);
      if (!dd || dd.hidden) return;
      var rl = Math.hypot(a.x, a.y) / UNIT;
      var dot = renderer.scaleSize(dd.size) * perPx / UNIT;
      var k = bandLock && bandLock[groupOf(id)] ? "i" : "o";
      var bb = seen[k] || (seen[k] = { lo: Infinity, hi: -Infinity });
      if (rl - dot < bb.lo) bb.lo = rl - dot;
      if (rl + dot > bb.hi) bb.hi = rl + dot;
    });
    var thickI = (geomLock.rOuter - geomLock.r0) * INNER_FILL;
    var bandR = { i: [geomLock.r0, geomLock.r0 + thickI], o: [geomLock.rOuter, geomLock.maxR] };
    ["i", "o"].forEach(function(k) {
      if (seen[k] && seen[k].lo < seen[k].hi) bandR[k] = [seen[k].lo, seen[k].hi];
    });
    var vp = function(rl, ang) {
      return renderer.graphToViewport({ x: rl * UNIT * Math.cos(ang), y: rl * UNIT * Math.sin(ang) });
    };
    var tint = function(g0, a) {
      return { c: colorOf(g0), a };
    };
    g2.lineWidth = 1;
    g2.strokeStyle = SEAM_YELLOW_45;
    g2.lineWidth = 2;
    g2.setLineDash([4, 4]);
    [bandR.i[0], bandR.i[1], bandR.o[0], bandR.o[1]].forEach(function(rl) {
      g2.beginPath();
      for (var i = 0; i <= 96; i++) {
        var q = vp(rl, i / 96 * 2 * Math.PI);
        if (i) g2.lineTo(q.x, q.y);
        else g2.moveTo(q.x, q.y);
      }
      g2.stroke();
    });
    g2.setLineDash([]);
    var cells = DBG.cells || [];
    ["i", "o"].forEach(function(bk) {
      var band = cells.filter(function(c) {
        return (c.inner ? "i" : "o") === bk;
      });
      if (!band.length) return;
      var lo = bandR[bk][0], hi = bandR[bk][1];
      var rMid = (lo + hi) / 2, loG = lo * UNIT, hiG = hi * UNIT;
      var fracOf = function(c, which) {
        var e = cellNoteFrac(c);
        return e ? which === "f0" ? e.lo : e.hi : c[which];
      };
      var angAt = function(c, which, rl) {
        var sm = seamAt(rl * UNIT, c.nB, c.inner ? "i" : "o");
        return sweepAngle(sm.gap * c.seams + sm.avail * fracOf(c, which) - sm.gap / 2);
      };
      var inkOf = function(c) {
        var out = [];
        var q0 = renderer.graphToViewport({ x: 0, y: 0 });
        var q1 = renderer.graphToViewport({ x: UNIT, y: 0 });
        var d0 = Math.hypot(q1.x - q0.x, q1.y - q0.y);
        var perPx2 = d0 > 1e-3 ? UNIT / d0 : 0;
        (c.ids || []).forEach(function(id) {
          if ((alpha[id] || 0) < 0.5) return;
          var dd = renderer.getNodeDisplayData(id);
          if (!dd || dd.hidden) return;
          var at = graph.getNodeAttributes(id);
          out.push({ x: at.x, y: at.y, rad: renderer.scaleSize(dd.size) * perPx2 });
        });
        return out;
      };
      (function() {
        var runs = [];
        band.slice().sort(function(x, y) {
          return x.f0 - y.f0;
        }).forEach(function(c0) {
          var last = runs[runs.length - 1];
          if (last && last.g === c0.g) {
            last.cells.push(c0);
            return;
          }
          runs.push({ g: c0.g, cells: [c0] });
        });
        runs.forEach(function(run) {
          var a0c = run.cells[0], b0c = run.cells[run.cells.length - 1];
          var fMid = (a0c.f0 + b0c.f1) / 2;
          var host0 = a0c;
          run.cells.forEach(function(c0) {
            if (c0.f0 <= fMid && fMid <= c0.f1) host0 = c0;
          });
          void b0c;
          var mid = function(rl) {
            if (a0c.pLead !== void 0) {
              return sweepAngle((edgeSweep(a0c, "lead", rl * UNIT) + edgeSweep(b0c, "trail", rl * UNIT)) / 2);
            }
            var sm0 = seamAt(rl * UNIT, host0.nB, host0.inner ? "i" : "o");
            return sweepAngle(sm0.gap * host0.seams + sm0.avail * fMid - sm0.gap / 2);
          };
          var pts = [];
          for (var qq = 0; qq <= 24; qq++) {
            var rq = lo + (hi - lo) * qq / 24;
            pts.push(vp(rq, mid(rq)));
          }
          g2.strokeStyle = "#fff";
          g2.globalAlpha = 0.6;
          g2.lineWidth = 2;
          g2.setLineDash([5, 5]);
          g2.beginPath();
          pts.forEach(function(pt, qq2) {
            if (qq2) g2.lineTo(pt.x, pt.y);
            else g2.moveTo(pt.x, pt.y);
          });
          g2.stroke();
          g2.setLineDash([]);
          g2.globalAlpha = 1;
        });
      })();
      var sorted = band.slice().sort(function(x, y) {
        return x.f0 - y.f0;
      });
      sorted.forEach(function(c, i) {
        var next = sorted[(i + 1) % sorted.length];
        if (next === c) return;
        var angOf = function(cell, which, rl) {
          if (cell.pLead !== void 0) {
            return edgeSweep(cell, which === "f0" ? "lead" : "trail", rl * UNIT);
          }
          var sm0 = seamAt(rl * UNIT, cell.nB, cell.inner ? "i" : "o");
          return sm0.gap * cell.seams + sm0.avail * cell[which] - sm0.gap / 2;
        };
        var chord = function(fn, style, width, dash, tag, rFrom) {
          if (DBG.trace) DBG.trace.push({
            tag: tag || "?",
            c: c.k,
            next: next.k,
            deg: sweepAngle(fn(DBG.traceR)) * 180 / Math.PI
          });
          g2.strokeStyle = style.c;
          g2.globalAlpha = style.a;
          g2.lineWidth = width;
          if (dash) g2.setLineDash(dash);
          var r0c = rFrom !== void 0 ? rFrom : lo;
          g2.beginPath();
          for (var q = 0; q <= 48; q++) {
            var rl = r0c + (hi - r0c) * q / 48;
            var pt = vp(rl, sweepAngle(fn(rl)));
            if (q) g2.lineTo(pt.x, pt.y);
            else g2.moveTo(pt.x, pt.y);
          }
          g2.stroke();
          if (dash) g2.setLineDash([]);
          g2.globalAlpha = 1;
        };
        var sweepA = function(rl) {
          return angOf(c, "f1", rl);
        };
        var sweepB = function(rl) {
          var a = angOf(next, "f0", rl), b = sweepA(rl);
          while (a < b) a += 2 * Math.PI;
          while (a - b > Math.PI) a -= 2 * Math.PI;
          return a;
        };
        var groupBoundary = c.g !== next.g;
        (function() {
          var mid = function(rl) {
            return sweepAngle((sweepA(rl) + sweepB(rl)) / 2);
          };
          var pOut = { x: hi * UNIT * Math.cos(mid(hi)), y: hi * UNIT * Math.sin(mid(hi)) };
          var pIn = { x: lo * UNIT * Math.cos(mid(lo)), y: lo * UNIT * Math.sin(mid(lo)) };
          var dx = pIn.x - pOut.x, dy = pIn.y - pOut.y, L = Math.hypot(dx, dy);
          if (!(L > 1e-6)) return;
          var reach = Math.hypot(pIn.x, pIn.y);
          var pEnd = { x: pIn.x + dx / L * reach, y: pIn.y + dy / L * reach };
          var q0 = renderer.graphToViewport(pOut), q1 = renderer.graphToViewport(pEnd);
          g2.strokeStyle = SEAM_YELLOW;
          g2.globalAlpha = groupBoundary ? 0.75 : 0.45;
          g2.lineWidth = 2;
          g2.setLineDash([3, 4]);
          g2.beginPath();
          g2.moveTo(q0.x, q0.y);
          g2.lineTo(q1.x, q1.y);
          g2.stroke();
          g2.setLineDash([]);
          g2.globalAlpha = 1;
        })();
        chord(
          sweepA,
          tint(c.g, groupBoundary ? 0.9 : 0.35),
          groupBoundary ? 3 : 2,
          null,
          c.g + " trailing"
        );
        chord(
          sweepB,
          tint(next.g, groupBoundary ? 0.9 : 0.35),
          groupBoundary ? 3 : 2,
          null,
          next.g + " leading"
        );
      });
    });
    drawWedgeLegend(g2);
  }
  function drawWedgeLegend(g2) {
    var rows = [
      ["solid, folder colour", "wedge edge"],
      ["dashed white", "wedge centre"],
      ["dotted yellow", "seam centre"],
      ["dashed yellow", "band radius"]
    ];
    var pad = 8, lh = 16, sw = 34, x = 12, y = 12;
    g2.font = "11px ui-monospace, monospace";
    g2.textBaseline = "middle";
    var wide = 0;
    rows.forEach(function(r) {
      wide = Math.max(wide, g2.measureText(r[1]).width);
    });
    var w = sw + 8 + wide + pad * 2, h = lh * (rows.length + 1) + pad * 2;
    g2.globalAlpha = 0.72;
    g2.fillStyle = "#000";
    g2.fillRect(x, y, w, h);
    g2.globalAlpha = 1;
    rows.forEach(function(r, i) {
      var yy = y + pad + lh * i + lh / 2;
      g2.strokeStyle = i === 0 ? "#e66767" : i === 1 ? "#fff" : SEAM_YELLOW;
      g2.globalAlpha = i === 0 ? 0.9 : i === 1 ? 0.5 : i === 2 ? 0.75 : 0.45;
      g2.lineWidth = i === 0 ? 1.5 : 1;
      g2.setLineDash(i === 0 ? [] : i === 1 ? [5, 5] : i === 2 ? [3, 4] : [4, 4]);
      g2.beginPath();
      g2.moveTo(x + pad, yy);
      g2.lineTo(x + pad + sw, yy);
      g2.stroke();
      g2.setLineDash([]);
      g2.globalAlpha = 0.85;
      g2.fillStyle = "#fff";
      g2.fillText(r[1], x + pad + sw + 8, yy);
    });
    g2.globalAlpha = 0.55;
    g2.fillStyle = "#fff";
    g2.fillText(
      "built " + (DATA && DATA.generated ? DATA.generated : "?"),
      x + pad,
      y + pad + lh * rows.length + lh / 2
    );
    g2.globalAlpha = 1;
  }
  function wedgeDebug(v) {
    DBG.on = !!v;
    if (DBG.on && !DBG.canvas) {
      var host = $("graph");
      if (host) {
        var cv = DOC.createElement("canvas");
        cv.className = "vg-wedge-debug";
        host.appendChild(cv);
        DBG.canvas = cv;
      }
    }
    if (!DBG.on) {
      DBG.cells = null;
      if (DBG.canvas) DBG.canvas.hidden = true;
    }
    if (renderer) renderer.refresh({ skipIndexation: true });
    return DBG.on;
  }
  function hoverHighlight(group, keys) {
    group = group || null;
    var next = /* @__PURE__ */ Object.create(null);
    (keys || []).forEach(function(k) {
      if (k) next[k] = true;
    });
    var a = Object.keys(state.hoverSub).sort().join(","), b = Object.keys(next).sort().join(",");
    if (state.hoverGroup === group && a === b) return;
    state.hoverGroup = group;
    state.hoverSub = next;
    if (renderer) renderer.refresh();
  }
  function ownsWedge(folder, sub) {
    var subs = subOrder[folder] || [];
    var k = subs.indexOf(sub || "");
    if (k < 0) return false;
    return k < SUB_NAMED || subs.length === SUB_NAMED + 1;
  }
  function isPushed(id) {
    if (state.highlight[groupOf(id)]) return true;
    var a = graph.getNodeAttributes(id);
    return !!state.highlightSub[pathKey(a, 1)] && ownsWedge(a.folder, a.sub || "");
  }
  function willShow(id) {
    return visible(id) && timeFactor(id) > 4e-3;
  }
  var TL_FADE = 8;
  function timeFactor(id) {
    if (state.from !== null || state.to !== null) {
      var ms = tlMs[id];
      if (ms !== void 0) {
        if (state.from !== null && ms < state.from) return 0;
        if (state.to !== null && ms > state.to) return 0;
      }
    }
    if (state.until === null) return 1;
    var rk = tlRank[id];
    if (!rk) return 1;
    var f = (state.until - rk + 1) / TL_FADE;
    return f <= 0 ? 0 : f >= 1 ? 1 : f;
  }
  var alpha = /* @__PURE__ */ Object.create(null);
  function present(id) {
    return (alpha[id] || 0) > 4e-3;
  }
  function syncAlpha() {
    graph.forEachNode(function(id) {
      alpha[id] = visible(id) ? timeFactor(id) : 0;
    });
  }
  function clearAlpha() {
    graph.forEachNode(function(id) {
      alpha[id] = 0;
    });
  }
  var rgbCache = /* @__PURE__ */ Object.create(null);
  function toRgb(hex) {
    var c = rgbCache[hex];
    if (c) return c;
    var h = String(hex).trim();
    if (h.charAt(0) === "#") {
      if (h.length === 4) h = "#" + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2) + h.charAt(3) + h.charAt(3);
      c = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    } else {
      var m = /(\d+)\D+(\d+)\D+(\d+)/.exec(h);
      c = m ? [+m[1], +m[2], +m[3]] : [128, 128, 128];
    }
    return rgbCache[hex] = c;
  }
  function withAlpha(color, a) {
    if (a >= 0.999) return color;
    var c = toRgb(color);
    return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a.toFixed(3) + ")";
  }
  var FADE_FRAMES = 12;
  var RADIAL_EASE = 0.25;
  var SPREAD_MAX = 78;
  var SPREAD_PER = 0.17;
  var SPREAD_MIN = 24;
  var TIME_SCALE = 1.25;
  var TIMELINE_MS = 4500;
  var CASCADE_MS = 1600;
  var TWEEN_MS = 380;
  var NOW = function() {
    return (window.performance || Date).now();
  };
  var fullRing = false;
  var planKeep = null;
  var cascadeRun = null;
  var pinnedPlan = null;
  var planMs = 0;
  var lastGapN = { i: 0, o: 0 };
  var lastStart = null;
  var lastArc = null;
  var lastBand = null;
  var lastMaxR = 0;
  var dotFit = /* @__PURE__ */ Object.create(null);
  var lastMinArc = 0;
  var roomNow = null;
  var colWalk = null;
  var posSrc = null, posDst = null;
  var cellRoom = /* @__PURE__ */ Object.create(null);
  var cellNow = null;
  var edgeNow = null;
  var edgeCap = /* @__PURE__ */ Object.create(null);
  var lastCascade = { ins: 0, outs: 0, span: 0, path: "none", frames: 0, ms: 0 };
  function pinPlan() {
    var t0 = (window.performance || Date).now();
    var keep = planKeep || visible;
    var shownCount = 0;
    graph.forEachNode(function(id) {
      if (keep(id)) shownCount++;
    });
    pinnedPlan = buildWedgePlan(true);
    planMs = (window.performance || Date).now() - t0;
    return pinnedPlan;
  }
  function cascade(done, opts) {
    opts = opts || {};
    stopPlay();
    if (anim) {
      WIN.cancelAnimationFrame(anim);
      anim = null;
    }
    if (animGuard) {
      WIN.clearTimeout(animGuard);
      animGuard = null;
    }
    if (cascadeRun) {
      WIN.cancelAnimationFrame(cascadeRun.raf);
      WIN.clearTimeout(cascadeRun.guard);
      cascadeRun = null;
    }
    fullRing = false;
    graph.forEachNode(function(id) {
      if (present(id)) fullRing = true;
    });
    if (opts.fullRing !== void 0) fullRing = !!opts.fullRing;
    planKeep = function(id) {
      return willShow(id) || present(id);
    };
    var plan = pinPlan();
    colWalk = null;
    var keep = /* @__PURE__ */ Object.create(null);
    graph.forEachNode(function(id) {
      keep[id] = alpha[id] || 0;
      alpha[id] = visible(id) ? timeFactor(id) : 0;
    });
    var pinWas = pinnedPlan, keepWas = planKeep, roomWas = roomNow;
    pinnedPlan = null;
    planKeep = null;
    roomNow = null;
    cellNow = null;
    edgeNow = null;
    colWalk = null;
    ringsLayout();
    var finalPos = ringsLayout() || {};
    pinnedPlan = pinWas;
    planKeep = keepWas;
    roomNow = roomWas;
    graph.forEachNode(function(id) {
      alpha[id] = keep[id];
    });
    var sweepOf = /* @__PURE__ */ Object.create(null);
    graph.forEachNode(function(id) {
      var q = finalPos[id];
      sweepOf[id] = q ? angleSweep(Math.atan2(q.y, q.x)) : 0;
    });
    var ins = [], outs = [], to = /* @__PURE__ */ Object.create(null), from = /* @__PURE__ */ Object.create(null);
    graph.forEachNode(function(id) {
      var want = visible(id) ? timeFactor(id) : 0;
      var now = alpha[id] || 0;
      if (Math.abs(now - want) <= 4e-3) return;
      to[id] = want;
      from[id] = now;
      (want ? ins : outs).push(id);
    });
    if (!ins.length && !outs.length) {
      lastCascade = { ins: 0, outs: 0, span: 0, path: "instant: nothing to move", frames: 0, ms: 0 };
      pinnedPlan = null;
      roomNow = null;
      cellNow = null;
      edgeNow = null;
      posSrc = posDst = null;
      applyLayout(true);
      return;
    }
    var clockwise = function(a, b) {
      return sweepOf[a] - sweepOf[b];
    };
    var rank = typeof opts.order === "function" ? opts.order : null;
    var arrival = rank ? function(a, b) {
      return rank(a) - rank(b);
    } : clockwise;
    ins.sort(arrival);
    outs.sort(arrival);
    var windowFor = function(n) {
      if (opts.spread > 0) return opts.spread;
      return Math.max(SPREAD_MIN, Math.min(SPREAD_MAX, n * SPREAD_PER)) * TIME_SCALE;
    };
    var delay = /* @__PURE__ */ Object.create(null);
    [ins, outs].forEach(function(set) {
      var w = windowFor(set.length);
      set.forEach(function(id, i) {
        delay[id] = set.length < 2 ? 0 : w * i / (set.length - 1);
      });
    });
    var span = Math.max(windowFor(ins.length), windowFor(outs.length)) + FADE_FRAMES * TIME_SCALE;
    var tglDir = /* @__PURE__ */ Object.create(null), tglN = /* @__PURE__ */ Object.create(null);
    if (opts.colToggle) (function() {
      var startN = /* @__PURE__ */ Object.create(null), outN = /* @__PURE__ */ Object.create(null), inN = /* @__PURE__ */ Object.create(null);
      graph.forEachNode(function(id) {
        if ((alpha[id] || 0) > 4e-3) {
          var g0 = groupOf(id);
          startN[g0] = (startN[g0] || 0) + 1;
        }
      });
      outs.forEach(function(id) {
        var g0 = groupOf(id);
        outN[g0] = (outN[g0] || 0) + 1;
      });
      ins.forEach(function(id) {
        var g0 = groupOf(id);
        inN[g0] = (inN[g0] || 0) + 1;
      });
      Object.keys(outN).forEach(function(g0) {
        if (!inN[g0] && outN[g0] === (startN[g0] || 0)) {
          tglDir[g0] = "out";
          tglN[g0] = outN[g0];
        }
      });
      Object.keys(inN).forEach(function(g0) {
        if (!outN[g0] && !(startN[g0] || 0)) {
          tglDir[g0] = "in";
          tglN[g0] = inN[g0];
        }
      });
    })();
    var moving = ins.concat(outs);
    lastCascade = {
      ins: ins.length,
      outs: outs.length,
      span: Math.round(span * 100) / 100,
      path: "animated",
      frames: 0,
      ms: 0,
      t0: NOW()
    };
    var settle = function() {
      if (!lastCascade.exit) lastCascade.exit = "settle() called from outside the loop";
      if (cascadeRun) {
        WIN.cancelAnimationFrame(cascadeRun.raf);
        WIN.clearTimeout(cascadeRun.guard);
        cascadeRun = null;
      }
      probeSample("pre-settle");
      moving.forEach(function(id) {
        alpha[id] = to[id];
      });
      pinnedPlan = null;
      planKeep = null;
      roomNow = null;
      cellNow = null;
      edgeNow = null;
      posSrc = posDst = null;
      colWalk = null;
      assignPositions(finalPos);
      renderer.refresh({ skipIndexation: false });
      probeSample("settled");
      if (done) done();
    };
    var weightOf = function(id) {
      return alpha[id] || 0;
    };
    var wasPresent = /* @__PURE__ */ Object.create(null);
    graph.forEachNode(function(id) {
      wasPresent[id] = present(id);
    });
    var shownAfter = 0;
    graph.forEachNode(function(id) {
      if (willShow(id)) shownAfter++;
    });
    var ovAfter = true;
    var spSrc = 1, spDst = 1;
    var spSrcB = { i: 1, o: 1 }, spDstB = { i: 1, o: 1 };
    var roomSrcB = { i: 0, o: 0 }, roomDstB = { i: 0, o: 0 };
    var cellSrc = null, cellDst = null;
    var edgeSrc = null, edgeDst = null;
    var rowsSrc = /* @__PURE__ */ Object.create(null), rowsDst = /* @__PURE__ */ Object.create(null);
    var bandSrc = /* @__PURE__ */ Object.create(null), bandDst = /* @__PURE__ */ Object.create(null);
    var staticPlan = function(presentFn) {
      var save = planKeep;
      planKeep = presentFn;
      var shown = 0;
      graph.forEachNode(function(id) {
        if (presentFn(id)) shown++;
      });
      var p = buildWedgePlan(
        true,
        function(id) {
          return presentFn(id) ? 1 : 0;
        }
      );
      planKeep = save;
      return p;
    };
    (function() {
      var a = staticPlan(function(id) {
        return wasPresent[id];
      });
      var cellsOfG = function(p0) {
        var m = /* @__PURE__ */ Object.create(null);
        if (p0) p0.cells.forEach(function(c) {
          m[c.g] = (m[c.g] || 0) + 1;
        });
        return m;
      };
      var b = staticPlan(function(id) {
        return willShow(id);
      });
      var aCells = cellsOfG(a), bCells = cellsOfG(b);
      Object.keys(tglDir).forEach(function(g0) {
        var n0 = tglDir[g0] === "out" ? aCells[g0] : bCells[g0];
        if (n0 !== 1) delete tglDir[g0];
      });
      var deepen = function(m, c) {
        var k = c.inner ? "i" : "o";
        if (m[k] === void 0 || c.rows > m[k]) m[k] = c.rows;
      };
      var record = function(rows, band) {
        return function(c) {
          if (c.wsum <= 1e-4) return;
          rows[c.k] = c.rows;
          deepen(band, c);
        };
      };
      if (a) a.cells.forEach(record(rowsSrc, bandSrc));
      if (b) b.cells.forEach(record(rowsDst, bandDst));
      ["i", "o"].forEach(function(k) {
        if (bandSrc[k] === void 0 && bandDst[k] !== void 0) bandSrc[k] = 1;
      });
      if (a && a.sp > 0) spSrc = a.sp;
      if (b && b.sp > 0) spDst = b.sp;
      if (a) {
        spSrcB = { i: a.spInner || a.sp || 1, o: a.sp || 1 };
      }
      if (b) {
        spDstB = { i: b.spInner || b.sp || 1, o: b.sp || 1 };
      }
      var roomOf = function(pl, alphaFn) {
        if (!pl) return null;
        var outPos = null;
        var keepAlpha = null;
        if (alphaFn) {
          keepAlpha = /* @__PURE__ */ Object.create(null);
          graph.forEachNode(function(id) {
            keepAlpha[id] = alpha[id];
            alpha[id] = alphaFn(id);
          });
        }
        var keepI = bandOf("i").room, keepO = bandOf("o").room;
        var keepFit = dotFit, keepCell = cellRoom, keepEdge = edgeCap;
        var keepPin = pinnedPlan, keepKeep = planKeep;
        var saved = roomNow, savedCell = cellNow, savedEdge = edgeNow;
        roomNow = null;
        cellNow = null;
        edgeNow = null;
        edgeNow = null;
        outPos = ringsLayout(pl, true);
        var got = {
          i: bandOf("i").room,
          o: bandOf("o").room,
          pos: outPos,
          cells: cellRoom,
          edges: edgeCap
        };
        roomNow = saved;
        cellNow = savedCell;
        edgeNow = savedEdge;
        bandOf("i").room = keepI;
        bandOf("o").room = keepO;
        dotFit = keepFit;
        cellRoom = keepCell;
        edgeCap = keepEdge;
        pinnedPlan = keepPin;
        planKeep = keepKeep;
        if (keepAlpha) graph.forEachNode(function(id) {
          alpha[id] = keepAlpha[id];
        });
        return got;
      };
      var rA = roomOf(a, null);
      var rB = roomOf(b, function(id) {
        return willShow(id) ? timeFactor(id) : 0;
      });
      if (rA) roomSrcB = { i: rA.i || 0, o: rA.o || 0 };
      if (rB) roomDstB = { i: rB.i || 0, o: rB.o || 0 };
      cellSrc = rA && rA.cells || null;
      cellDst = rB && rB.cells || null;
      edgeSrc = rA && rA.edges || null;
      edgeDst = rB && rB.edges || null;
      posSrc = /* @__PURE__ */ Object.create(null);
      graph.forEachNode(function(id) {
        posSrc[id] = { x: graph.getNodeAttribute(id, "x"), y: graph.getNodeAttribute(id, "y") };
      });
      posDst = finalPos;
    })();
    var STALL_MS = 400;
    var watchdog = function() {
      if (cascadeRun && NOW() - cascadeRun.tick < STALL_MS) {
        cascadeRun.guard = TIMER(watchdog, STALL_MS);
        return;
      }
      settle();
    };
    var msPerFrame = (opts.totalMs > 0 ? opts.totalMs : CASCADE_MS * TIME_SCALE) / Math.max(1, span);
    var MIN_FRAMES = 20;
    var maxAdv = Math.max(1, span) / MIN_FRAMES;
    var frame = 0, tPrev = NOW(), tailFrames = 0;
    cascadeRun = { raf: 0, tick: NOW(), guard: TIMER(watchdog, STALL_MS) };
    (function step() {
      var tn = NOW();
      var adv = (tn - tPrev) / msPerFrame;
      tPrev = tn;
      if (adv > maxAdv) adv = maxAdv;
      frame += adv;
      if (cascadeRun) cascadeRun.tick = tn;
      var busy = false;
      for (var i = 0; i < moving.length; i++) {
        var id = moving[i];
        var q = (frame - delay[id]) / (FADE_FRAMES * TIME_SCALE);
        q = q < 0 ? 0 : q > 1 ? 1 : q;
        alpha[id] = from[id] + (to[id] - from[id]) * (q * q * (3 - 2 * q));
        if (q < 1) busy = true;
      }
      var pr = Math.min(1, frame / Math.max(1, span));
      var ease = pr * pr * (3 - 2 * pr);
      if (opts.onFrame) opts.onFrame(pr);
      (function() {
        var stretch = Math.max(1, span - FADE_FRAMES * TIME_SCALE);
        Object.keys(tglDir).forEach(function(g0) {
          var set = (tglDir[g0] === "out" ? outs : ins).filter(function(id2) {
            return groupOf(id2) === g0;
          });
          if (!set.length) return;
          set.sort(function(p, q2) {
            var ap = graph.getNodeAttributes(p), aq = graph.getNodeAttributes(q2);
            var d = Math.hypot(ap.x, ap.y) - Math.hypot(aq.x, aq.y);
            return tglDir[g0] === "out" ? d : -d;
          });
          if (tglDir[g0] === "out") {
            set.forEach(function(id2, i2) {
              delay[id2] = set.length < 2 ? stretch : stretch * i2 / (set.length - 1);
            });
          } else {
            var base0 = set.map(function(id2) {
              return delay[id2] || 0;
            }).sort(function(x, y) {
              return x - y;
            });
            set.forEach(function(id2, i2) {
              delay[id2] = base0[i2];
            });
          }
        });
      })();
      var rowsAt = function(c) {
        var s = rowsSrc[c.k], d = rowsDst[c.k];
        if (s === void 0 && d === void 0) return 0;
        var bk = c.inner ? "i" : "o";
        if (s === void 0) s = bandSrc[bk] !== void 0 ? bandSrc[bk] : d;
        if (d === void 0) d = bandDst[bk] !== void 0 ? bandDst[bk] : s;
        return s + (d - s) * ease;
      };
      var roomWalk = function(k) {
        var sv = roomSrcB[k], dv = roomDstB[k];
        if (!(sv > 1)) return dv;
        if (!(dv > 1)) return sv;
        return sv + (dv - sv) * ease;
      };
      var depthWalk = function(k) {
        var a2 = bandSrc[k], b2 = bandDst[k];
        if (a2 === void 0 && b2 === void 0) return 0;
        if (a2 === void 0) a2 = b2;
        if (b2 === void 0) b2 = a2;
        return a2 + (b2 - a2) * ease;
      };
      var spNow = {
        i: spSrcB.i + (spDstB.i - spSrcB.i) * ease,
        o: spSrcB.o + (spDstB.o - spSrcB.o) * ease,
        depth: { i: depthWalk("i"), o: depthWalk("o") }
      };
      roomNow = { i: roomWalk("i"), o: roomWalk("o") };
      colWalk = /* @__PURE__ */ Object.create(null);
      Object.keys(tglDir).forEach(function(g0) {
        colWalk[g0] = { f: tglDir[g0] === "out" ? 1 - pr : pr, n: tglN[g0] || 1 };
      });
      if (cellSrc || cellDst) {
        var cn = /* @__PURE__ */ Object.create(null);
        var put = function(id2) {
          if (cn[id2] !== void 0) return;
          var a0 = cellSrc ? cellSrc[id2] : void 0, b0 = cellDst ? cellDst[id2] : void 0;
          if (a0 === void 0 && b0 === void 0) return;
          if (a0 === void 0) a0 = b0;
          if (b0 === void 0) b0 = a0;
          cn[id2] = a0 + (b0 - a0) * ease;
        };
        if (cellSrc) Object.keys(cellSrc).forEach(put);
        if (cellDst) Object.keys(cellDst).forEach(put);
        cellNow = cn;
      }
      if (edgeSrc || edgeDst) {
        var en = /* @__PURE__ */ Object.create(null);
        var putE = function(id2) {
          if (en[id2] !== void 0) return;
          var a1 = edgeSrc ? edgeSrc[id2] : void 0, b1 = edgeDst ? edgeDst[id2] : void 0;
          if (a1 === void 0 && b1 === void 0) return;
          if (a1 === void 0) a1 = b1;
          if (b1 === void 0) b1 = a1;
          en[id2] = a1 + (b1 - a1) * ease;
        };
        if (edgeSrc) Object.keys(edgeSrc).forEach(putE);
        if (edgeDst) Object.keys(edgeDst).forEach(putE);
        edgeNow = en;
      }
      var plan2 = buildWedgePlan(ovAfter, weightOf, rowsAt, spNow);
      var targets = plan2 ? ringsLayout(plan2, true) : null;
      var ez = pr < 1 ? RADIAL_EASE : Math.min(1, RADIAL_EASE + tailFrames * 0.15);
      var resid = 0;
      if (targets) graph.forEachNode(function(id2) {
        var q2 = targets[id2];
        if (!q2) return;
        var x = graph.getNodeAttribute(id2, "x"), y = graph.getNodeAttribute(id2, "y");
        var h = Math.atan2(q2.y, q2.x);
        var rNow = Math.hypot(x, y), rWant = Math.hypot(q2.x, q2.y);
        var gap = rWant - rNow;
        if (gap < 0 ? -gap > resid : gap > resid) resid = gap < 0 ? -gap : gap;
        var r = rNow + gap * ez;
        graph.mergeNodeAttributes(id2, { x: r * Math.cos(h), y: r * Math.sin(h) });
      });
      if (pr >= 1) tailFrames++;
      probeSample("cascade");
      lastCascade.frames++;
      lastCascade.ms = Math.round(NOW() - lastCascade.t0);
      renderer.refresh({ skipIndexation: true });
      if (probe) lastCascade.last = {
        adv: Math.round(adv * 1e3) / 1e3,
        frame: Math.round(frame * 100) / 100,
        span: Math.round(span * 100) / 100,
        pr: Math.round(pr * 1e3) / 1e3,
        busy,
        resid: Math.round(resid * 100) / 100,
        msPerFrame: Math.round(msPerFrame * 1e3) / 1e3,
        moving: moving.length,
        run: !!cascadeRun
      };
      if (busy || pr < 1 || resid > 0.5) cascadeRun.raf = RAF(step);
      else {
        lastCascade.exit = "converged";
        settle();
      }
    })();
  }
  var probe = null;
  function probeSample(tag) {
    if (!probe) return;
    var iMin = Infinity, iMax = 0, oMin = Infinity, oMax = 0, iN = 0, oN = 0;
    var prev = probe.prevAng, now = /* @__PURE__ */ Object.create(null);
    var prevR = probe.prevR, nowR = /* @__PURE__ */ Object.create(null);
    var tanStep = 0, tanId = null, tanOver = 0, tanSum = 0, tanN = 0;
    var radStep = 0, radId = null, radSum = 0, radN = 0;
    graph.forEachNode(function(id, a) {
      var r = Math.hypot(a.x, a.y);
      if (present(id)) {
        var th = Math.atan2(a.y, a.x);
        now[id] = th;
        nowR[id] = r;
        if (prevR && prevR[id] !== void 0) {
          var dr = Math.abs(r - prevR[id]);
          if (dr > radStep) {
            radStep = dr;
            radId = id;
          }
          radSum += dr;
          radN++;
        }
        if (prev && prev[id] !== void 0) {
          var d = th - prev[id];
          while (d > Math.PI) d -= 2 * Math.PI;
          while (d < -Math.PI) d += 2 * Math.PI;
          var moved = Math.abs(d) * r;
          if (moved > tanStep) {
            tanStep = moved;
            tanId = id;
          }
          if (moved > 160) tanOver++;
          tanSum += moved;
          tanN++;
        }
      }
      if (probe.set && !probe.set[id]) return;
      if (bandLock && bandLock[groupOf(id)]) {
        iN++;
        if (r < iMin) iMin = r;
        if (r > iMax) iMax = r;
      } else {
        oN++;
        if (r < oMin) oMin = r;
        if (r > oMax) oMax = r;
      }
    });
    probe.prevAng = now;
    probe.prevR = nowR;
    if (probe.watch) probe.watchSeries.push(probe.watched || null);
    probe.samples.push({
      tag,
      ms: Math.round(NOW() - probe.t0),
      gapI: lastGapN.i,
      gapO: lastGapN.o,
      ngI: bandOf("i").nG,
      ngO: bandOf("o").nG,
      gapDegI: bandOf("i").gapDeg,
      gapDegO: bandOf("o").gapDeg,
      radStep: Math.round(radStep),
      radId,
      radMean: Math.round(radN ? radSum / radN : 0),
      tanStep: Math.round(tanStep),
      tanId,
      tanOver,
      tanMean: Math.round(tanN ? tanSum / tanN : 0),
      // Where each group's wedge STARTS. "The gap jumped" is precisely this series
      // moving in a step rather than a ramp, and it is what a person sees: every
      // wedge boundary shifting round the disc at once.
      starts: lastStart,
      arcs: lastArc,
      bands: lastBand,
      innerN: iN,
      innerMin: Math.round(iMin === Infinity ? 0 : iMin),
      innerMax: Math.round(iMax),
      outerN: oN,
      outerMin: Math.round(oMin === Infinity ? 0 : oMin),
      outerMax: Math.round(oMax)
    });
  }
  var anim = null, animGuard = null;
  function assignPositions(targets) {
    graph.forEachNode(function(id) {
      var t = targets[id];
      if (t) graph.mergeNodeAttributes(id, { x: t.x, y: t.y });
    });
  }
  function animateTo(targets, done) {
    if (anim) {
      WIN.cancelAnimationFrame(anim);
      anim = null;
    }
    if (animGuard) WIN.clearTimeout(animGuard);
    var polar = state.layout === "rings";
    var from = {};
    graph.forEachNode(function(id, a) {
      var t = targets[id] || { x: a.x, y: a.y };
      if (!polar) {
        from[id] = { x: a.x, y: a.y, tx: t.x, ty: t.y };
        return;
      }
      var r0_ = Math.hypot(a.x, a.y), r1_ = Math.hypot(t.x, t.y);
      var h0 = Math.atan2(a.y, a.x), h1 = Math.atan2(t.y, t.x);
      var d = h1 - h0;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      from[id] = { r: r0_, h: h0, dr: r1_ - r0_, dh: d };
    });
    var settle = function() {
      if (anim) {
        WIN.cancelAnimationFrame(anim);
        anim = null;
      }
      if (animGuard) {
        WIN.clearTimeout(animGuard);
        animGuard = null;
      }
      assignPositions(targets);
      renderer.refresh({ skipIndexation: false });
      if (done) done();
    };
    var dur = TWEEN_MS * TIME_SCALE;
    var lastFrame = NOW();
    var TWEEN_STALL = 400;
    var tweenDog = function() {
      if (anim && NOW() - lastFrame < TWEEN_STALL) {
        animGuard = TIMER(tweenDog, TWEEN_STALL);
        return;
      }
      settle();
    };
    animGuard = TIMER(tweenDog, TWEEN_STALL);
    var MIN_FRAMES = 20;
    var p = 0, tPrev = NOW();
    (function step() {
      var tn = NOW();
      lastFrame = tn;
      var adv = (tn - tPrev) / dur;
      tPrev = tn;
      if (adv > 1 / MIN_FRAMES) adv = 1 / MIN_FRAMES;
      p = Math.min(1, p + adv);
      var e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      graph.forEachNode(function(id) {
        var f = from[id];
        if (!f) return;
        if (polar) {
          var r = f.r + f.dr * e, h = f.h + f.dh * e;
          graph.mergeNodeAttributes(id, { x: r * Math.cos(h), y: r * Math.sin(h) });
        } else {
          graph.mergeNodeAttributes(id, {
            x: f.x + (f.tx - f.x) * e,
            y: f.y + (f.ty - f.y) * e
          });
        }
      });
      probeSample("tween");
      renderer.refresh({ skipIndexation: false });
      if (p < 1) {
        anim = RAF(step);
      } else {
        settle();
      }
    })();
  }
  function applyLayout(animate) {
    var targets = ringsLayout();
    if (!targets) return;
    if (animate) animateTo(targets);
    else {
      assignPositions(targets);
      renderer.refresh({ skipIndexation: false });
    }
  }
  var renderer, neighbourCache = null;
  function neighboursOf(id) {
    if (!neighbourCache) neighbourCache = {};
    if (!neighbourCache[id]) {
      neighbourCache[id] = (adj[id] || []).map(function(e) {
        return e.o;
      });
    }
    return neighbourCache[id];
  }
  var lazyShown = null, lazyAdded = [];
  function syncLazyEdges() {
    if (!lazyEdges) return;
    var want = state.hovered || state.selected || null;
    if (want === lazyShown) return;
    lazyAdded.forEach(function(pr) {
      if (graph.hasEdge(pr[0], pr[1])) graph.dropEdge(pr[0], pr[1]);
    });
    lazyAdded = [];
    if (want) (adj[want] || []).forEach(function(e) {
      if (!graph.hasEdge(want, e.o)) {
        graph.addUndirectedEdge(want, e.o, edgeAttrsOf(e.w));
        lazyAdded.push([want, e.o]);
      }
    });
    lazyShown = want;
  }
  function pathKey(a, k) {
    return a.folder + "/" + (a.dirs || []).slice(0, k).join("/");
  }
  function visible(id) {
    var a = graph.getNodeAttributes(id);
    if (isHidden(groupOf(id))) return false;
    if (state.dim === "folder") {
      var d = a.dirs || [];
      if (!d.length && state.hiddenSub[a.folder + "/"]) return false;
      for (var k = 1; k <= d.length; k++) if (state.hiddenSub[pathKey(a, k)]) return false;
    }
    return true;
  }
  var HOVER_MS = 150;
  var HOVER_GROW = 0.45;
  var hoverT = 0, hoverAim = 0, hoverRaf = 0, hoverPrev = 0;
  var mixCache = /* @__PURE__ */ Object.create(null);
  function mixHex(from, to, t) {
    if (t <= 0) return from;
    if (t >= 1) return to;
    var key = from + to + t.toFixed(2);
    var hit = mixCache[key];
    if (hit) return hit;
    var a = toRgb(from), b = toRgb(to), out = "#";
    for (var i = 0; i < 3; i++) {
      var v = Math.round(a[i] + (b[i] - a[i]) * t).toString(16);
      out += v.length < 2 ? "0" + v : v;
    }
    return mixCache[key] = out;
  }
  function hoverAmount() {
    return state.hovered ? hoverT : 1;
  }
  function hoverTo(aim) {
    hoverAim = aim;
    if (hoverRaf) return;
    hoverPrev = NOW();
    (function step() {
      var now = NOW(), dt = now - hoverPrev;
      hoverPrev = now;
      var adv = Math.min(dt, HOVER_MS) / (HOVER_MS * TIME_SCALE);
      hoverT += hoverAim > hoverT ? adv : -adv;
      if (hoverT > 1) hoverT = 1;
      if (hoverT < 0) hoverT = 0;
      var landed = hoverT === hoverAim;
      if (landed && hoverT === 0) {
        state.hovered = null;
        syncLazyEdges();
      }
      renderer.refresh({ skipIndexation: true });
      if (landed) {
        hoverRaf = 0;
        return;
      }
      hoverRaf = RAF(step);
    })();
  }
  var hl = /* @__PURE__ */ Object.create(null);
  var hlRaf = 0, hlPrev = 0, hlSig = "";
  var HL_GROW = 0.2;
  function hlSignature() {
    return Object.keys(state.highlight).join(",") + "|" + Object.keys(state.highlightSub).join(",") + "|" + (state.markDay || "") + "|" + (state.hoverDay || "") + "|" + // Both hover sources belong here for the same reason everything else does:
    // this is what decides whether the per-note sweep runs at all, so a source
    // missing from it is a source whose highlight silently never ramps.
    (state.hoverGroup || "") + "|" + Object.keys(state.hoverSub).join(",") + "|" + // The hovered YEAR, for exactly that reason: it haloes notes, so it has to be
    // able to change the signature or the ramp never starts.
    (state.hoverYear || "");
  }
  function hlWalk() {
    if (hlRaf) return;
    hlPrev = NOW();
    (function step() {
      var now = NOW(), dt = now - hlPrev;
      hlPrev = now;
      var adv = Math.min(dt, TWEEN_MS) / (TWEEN_MS * TIME_SCALE);
      var moving = false;
      graph.forEachNode(function(id) {
        var aim = isHighlighted(id) ? 1 : 0, v = hl[id] || 0;
        if (v === aim) return;
        v += aim > v ? adv : -adv;
        if (v > 1) v = 1;
        if (v < 0) v = 0;
        hl[id] = v;
        if (v !== aim) moving = true;
      });
      renderer.refresh({ skipIndexation: true });
      if (!moving) {
        hlRaf = 0;
        return;
      }
      hlRaf = RAF(step);
    })();
  }
  function hlSync() {
    var sig = hlSignature();
    if (sig === hlSig) return;
    hlSig = sig;
    hlWalk();
  }
  function focusSet() {
    var f = state.hovered || state.selected;
    if (!f) return null;
    var set = /* @__PURE__ */ Object.create(null);
    set[f] = true;
    neighboursOf(f).forEach(function(n) {
      set[n] = true;
    });
    return set;
  }
  function drawHover(ctx, data2, settings) {
    if (typeof data2.label !== "string" || !data2.label) return;
    var n = settings.labelSize;
    ctx.font = settings.labelWeight + " " + n + "px " + settings.labelFont;
    var w = ctx.measureText(data2.label).width;
    var x0 = data2.x + data2.size, x1 = x0 + w + 9;
    var h = n + 9, y0 = data2.y - h / 2, y1 = data2.y + h / 2, r = 5;
    ctx.beginPath();
    ctx.moveTo(x0 + r, y0);
    ctx.lineTo(x1 - r, y0);
    ctx.quadraticCurveTo(x1, y0, x1, y0 + r);
    ctx.lineTo(x1, y1 - r);
    ctx.quadraticCurveTo(x1, y1, x1 - r, y1);
    ctx.lineTo(x0 + r, y1);
    ctx.quadraticCurveTo(x0, y1, x0, y1 - r);
    ctx.lineTo(x0, y0 + r);
    ctx.quadraticCurveTo(x0, y0, x0 + r, y0);
    ctx.closePath();
    ctx.fillStyle = THEME.hoverBg;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = THEME.hoverBorder;
    ctx.stroke();
    ctx.fillStyle = THEME.text;
    ctx.fillText(data2.label, data2.x + data2.size + 5, data2.y + n / 3);
  }
  function nodeStyle(id, a) {
    var r = Object.assign({}, a);
    r.color = nodeColor(id);
    var hv = hl[id] || 0;
    if (state.markDay && graph.getNodeAttribute(id, "created") === state.markDay) {
      r.color = mixHex(r.color, THEME.today, hv);
      r.zIndex = 3;
    }
    if (haloOn && hv > 4e-3) {
      r.type = "halo";
      r.haloColor = mixHex(nodeColor(id), THEME.today, hv);
      r.size = (r.size || a.size) * (1 + (0.3 + HL_GROW) * hv);
      r.zIndex = 4;
    }
    if (state.query) {
      if (a.label.toLowerCase().indexOf(state.query) < 0) {
        r.color = THEME.dim;
        r.label = "";
        r.zIndex = 0;
        return r;
      }
      r.zIndex = 2;
      r.highlighted = true;
      r.forceLabel = true;
      return r;
    }
    var focusNode = state.hovered || state.selected;
    var focus = focusSet();
    var ht = hoverAmount();
    if (focus && !focus[id]) {
      r.color = mixHex(r.color || nodeColor(id), THEME.dim, ht);
      r.label = "";
      r.zIndex = 0;
      return r;
    }
    if (focus) r.zIndex = 2;
    if (id === focusNode) {
      r.size = (r.size || a.size) * (1 + HOVER_GROW * ht);
      if (ht > 0.5) {
        r.highlighted = true;
        r.forceLabel = true;
      }
      return r;
    }
    r.label = "";
    return r;
  }
  var LOGO_OF_HOLE = 0.5;
  var LOGO_PX = 128;
  var RING_BUCKETS = 144;
  var LOGO_BLEND_BUCKETS = 5;
  var CORE_SOLID = 9, CORE_FADE = 34;
  var lastGradient = "", lastGradientInner = "";
  var logoMaskReady = false, logoMaskImg = null;
  var LOGO_INNER_FADE = "16%, 40%";
  function ringColors() {
    var o = bandColors(false), i = bandColors(true);
    if (!o) return i || new Array(RING_BUCKETS);
    if (!i) return o;
    var t = outerPresence();
    if (t >= 0.999) return o;
    if (t <= 1e-3) return i;
    return mixColorArrays(i, o, t);
  }
  var BAND_HANDOVER = 0.5;
  function outerPresence() {
    var s = 0, n = 0;
    graph.forEachNode(function(id) {
      if (bandLock && bandLock[groupOf(id)]) return;
      n++;
      s += alpha[id] || 0;
    });
    if (!n) return 0;
    var t = Math.max(0, Math.min(1, s / n / BAND_HANDOVER));
    return t * t * (3 - 2 * t);
  }
  function mixColorArrays(a, b, t) {
    var out = new Array(RING_BUCKETS);
    for (var i = 0; i < RING_BUCKETS; i++) {
      var x = toRgb(a[i] || "#888"), y = toRgb(b[i] || "#888");
      out[i] = "rgb(" + Math.round(x[0] + (y[0] - x[0]) * t) + "," + Math.round(x[1] + (y[1] - x[1]) * t) + "," + Math.round(x[2] + (y[2] - x[2]) * t) + ")";
    }
    return out;
  }
  function bandColors(wantInner) {
    var col = new Array(RING_BUCKETS), rad = new Array(RING_BUCKETS), any = false;
    graph.forEachNode(function(id, a) {
      if (!present(id)) return;
      if ((bandLock ? !!bandLock[groupOf(id)] : false) !== wantInner) return;
      var r = Math.hypot(a.x, a.y);
      if (!(r > 1e-6)) return;
      var k = Math.floor(angleSweep(Math.atan2(a.y, a.x)) / (2 * Math.PI) * RING_BUCKETS);
      k = (k % RING_BUCKETS + RING_BUCKETS) % RING_BUCKETS;
      if (rad[k] === void 0 || r > rad[k]) {
        rad[k] = r;
        col[k] = nodeColor(id);
        any = true;
      }
    });
    if (!any) return null;
    var first = -1;
    for (var i = 0; i < RING_BUCKETS; i++) if (col[i]) {
      first = i;
      break;
    }
    var carry = col[first];
    for (var n = 0; n < RING_BUCKETS; n++) {
      var j = (first + n) % RING_BUCKETS;
      if (col[j]) carry = col[j];
      else col[j] = carry;
    }
    return col;
  }
  function ringColorsSmooth(src) {
    var col = src || ringColors();
    if (!col || !col[0]) return col || new Array(RING_BUCKETS);
    var n = RING_BUCKETS, w = LOGO_BLEND_BUCKETS, out = new Array(n);
    for (var i = 0; i < n; i++) {
      var r = 0, g = 0, b = 0, k = 0;
      for (var d = -w; d <= w; d++) {
        var c = toRgb(col[((i + d) % n + n) % n]);
        r += c[0];
        g += c[1];
        b += c[2];
        k++;
      }
      out[i] = "rgb(" + Math.round(r / k) + "," + Math.round(g / k) + "," + Math.round(b / k) + ")";
    }
    return out;
  }
  function ringGradient(src) {
    var col = ringColorsSmooth(src);
    if (!col || !col[0]) return "";
    var step = 360 / RING_BUCKETS, stops = [];
    for (var i = 0; i < RING_BUCKETS; i++) {
      var prev = col[(i - 1 + RING_BUCKETS) % RING_BUCKETS];
      var next = col[(i + 1) % RING_BUCKETS];
      if (col[i] === prev && col[i] === next) continue;
      stops.push(col[i] + " " + ((i + 0.5) * step).toFixed(2) + "deg");
    }
    var seam = (function() {
      var a = toRgb(col[RING_BUCKETS - 1]), b = toRgb(col[0]);
      return "rgb(" + Math.round((a[0] + b[0]) / 2) + "," + Math.round((a[1] + b[1]) / 2) + "," + Math.round((a[2] + b[2]) / 2) + ")";
    })();
    stops.unshift(seam + " 0deg");
    stops.push(seam + " 360deg");
    var conic = "conic-gradient(from 0deg at 50% 50%, " + stops.join(", ") + ")";
    var m = [0, 0, 0], k = 0;
    for (var q = 0; q < RING_BUCKETS; q++) {
      var c = toRgb(col[q]);
      m[0] += c[0];
      m[1] += c[1];
      m[2] += c[2];
      k++;
    }
    k = Math.max(1, k);
    var mean = "rgba(" + Math.round(m[0] / k) + "," + Math.round(m[1] / k) + "," + Math.round(m[2] / k) + ",";
    var core = "radial-gradient(circle at 50% 50%, " + mean + "1) 0%, " + mean + "0.92) " + CORE_SOLID + "%, " + mean + "0) " + CORE_FADE + "%)";
    return core + ", " + conic;
  }
  function placeLogo() {
    var el = $("logo");
    if (!el || !logoMaskReady || !renderer || !geomLock) return;
    var two = state.logoTwoRing;
    var g = ringGradient();
    var inner = two ? bandColors(true) : null;
    var gi = two && inner ? ringGradient(inner) : "";
    if (g && g !== lastGradient) {
      lastGradient = g;
      el.style.background = g;
    }
    var eli = $("logoInner");
    if (eli) {
      if (gi) {
        if (gi !== lastGradientInner) {
          lastGradientInner = gi;
          eli.style.background = gi;
        }
      } else if (lastGradientInner) {
        lastGradientInner = "";
      }
      eli.hidden = !gi;
    }
    var c = renderer.graphToViewport({ x: 0, y: 0 });
    var edge = renderer.graphToViewport({ x: geomLock.r0 * UNIT, y: 0 });
    var holePx = Math.hypot(edge.x - c.x, edge.y - c.y);
    var size = Math.max(24, Math.min(LOGO_PX, holePx * 2 * LOGO_OF_HOLE));
    el.style.width = size + "px";
    el.style.height = size + "px";
    el.style.left = c.x + "px";
    el.style.top = c.y + "px";
    el.hidden = false;
    if (eli && gi) {
      eli.style.width = size + "px";
      eli.style.height = size + "px";
      eli.style.left = c.x + "px";
      eli.style.top = c.y + "px";
    }
  }
  var REF_PITCH = 28;
  var DOT_OF_PITCH = 11 / 28;
  var DOT_MIN_PX = 1.5;
  var DOT_MAX_SPREAD = DENSITY_MAX;
  var DOT_ROOM_MAX = DENSITY_MAX;
  var sizeScale = 1;
  var haloOn = !!RENDERING.createNodeBorderProgram;
  function measureSizeScale() {
    if (!renderer) return sizeScale;
    var a = renderer.graphToViewport({ x: 0, y: 0 });
    var b = renderer.graphToViewport({ x: UNIT * (bandOf("o").sp || 1), y: 0 });
    var pitch = Math.hypot(b.x - a.x, b.y - a.y);
    if (!(pitch > 0)) return sizeScale;
    var cam = renderer.getCamera().getState().ratio || 1;
    pitch *= cam;
    var rampFor = function(units) {
      var bb = renderer.graphToViewport({ x: units, y: 0 });
      var pit = Math.hypot(bb.x - a.x, bb.y - a.y) * cam;
      var hi = DOT_OF_PITCH * pit;
      var hiCap = DOT_OF_PITCH * UNIT * DOT_MAX_SPREAD * cam;
      if (hi > hiCap) hi = hiCap;
      var lo = Math.min(hi, DOT_MIN_PX * cam);
      return {
        m: (hi - lo) / Math.max(1e-6, NODE_MAX - NODE_MIN),
        b: lo - (hi - lo) / Math.max(1e-6, NODE_MAX - NODE_MIN) * NODE_MIN,
        lo,
        hi
      };
    };
    var ro = rampFor(UNIT * (bandOf("o").sp || 1) * bandScale("o"));
    var ri = rampFor(UNIT * (bandOf("i").sp || 1) * bandScale("i"));
    bandOf("o").ramp = ro;
    bandOf("i").ramp = ri;
    return ro.hi / NODE_MAX;
  }
  function dotPx(size, id) {
    var isIn = id !== void 0 && bandLock && !!bandLock[groupOf(id)];
    var rp = bandOf(isIn ? "i" : "o").ramp;
    var v = rp.m * (size || 4) + rp.b;
    var scale = 1;
    if (id !== void 0) {
      var room = bandOf(isIn ? "i" : "o").room;
      var mine = cellRoom[id];
      if (colWalk) {
        var cwd = colWalk[groupOf(id)];
        if (cwd !== void 0) mine = (mine === void 0 ? room : mine) * cwd.f;
      }
      if (mine !== void 0 && mine > 1 && (!(room > 1) || mine < room)) room = mine;
      room *= 0.92;
      var pit = pitchUnits(isIn ? "i" : "o");
      if (room !== void 0 && pit > 1e-9) {
        var f = room / pit;
        if (f > DOT_ROOM_MAX) f = DOT_ROOM_MAX;
        v *= f;
        scale = f;
      }
    }
    var lo = (rp.lo || DOT_MIN_PX) * scale;
    if (v < lo) v = lo;
    var capU = edgeCap[id];
    if (capU !== void 0 && capU > 0) {
      var pitU = pitchUnits(isIn ? "i" : "o");
      var hiU = DOT_OF_PITCH * pitU;
      if (hiU > 1e-6) {
        var capV = rp.m * NODE_MAX + rp.b;
        var vMax = capV * (capU / hiU);
        if (v > vMax) v = vMax;
      }
    }
    return v;
  }
  function syncSizeScale() {
    var next = measureSizeScale();
    if (Math.abs(next - sizeScale) < 0.01) return false;
    sizeScale = next;
    return true;
  }
  function refreshSizeScale() {
    if (syncSizeScale() && renderer) renderer.refresh();
  }
  var CURVE_MIN = 0.05, CURVE_MAX = 0.55;
  function discR() {
    return geomLock && geomLock.maxR ? geomLock.maxR * UNIT : 1;
  }
  function curvatureFor(s, t) {
    var dx = t.x - s.x, dy = t.y - s.y;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (!len) return CURVE_MIN;
    var h = Math.abs(s.x * t.y - s.y * t.x) / len;
    var near = 1 - Math.min(1, h / (discR() * 0.5));
    var mag = CURVE_MIN + (CURVE_MAX - CURVE_MIN) * near * near;
    var out = -dy / len * (s.x + t.x) / 2 + dx / len * (s.y + t.y) / 2;
    return out >= 0 ? mag : -mag;
  }
  function makeRenderer() {
    renderer = new SigmaCls(graph, $("graph"), {
      allowInvalidContainer: true,
      renderLabels: true,
      labelRenderedSizeThreshold: 11,
      labelDensity: 0.2,
      labelGridCellSize: 150,
      labelFont: 'ui-sans-serif, "Segoe UI", system-ui, sans-serif',
      labelSize: 11,
      labelWeight: "500",
      // Sigma defaults these to black-on-anything and a hardcoded #FFF hover pill,
      // which is illegible / jarring on the dark surface.
      labelColor: { color: THEME.text },
      defaultDrawNodeHover: drawHover,
      zIndex: true,
      // SIZES SCALE WITH THE LATTICE, NOT WITH ITS SQUARE ROOT.
      //
      // Sigma's default zoomToSizeRatioFunction is Math.sqrt, so a node's drawn radius goes as
      // 1/sqrt(ratio) while its POSITION goes as 1/ratio. The two therefore diverge on every
      // zoom, and no choice of size can hold a dot at a fixed fraction of the gap to its
      // neighbour. Measured, drawn diameter over row pitch: 0.76 at rest, 1.44 three notches
      // in, 3.51 at the far end -- dots that end up swallowing their neighbours, which is
      // exactly what "they still touch when zooming in" was.
      //
      // Identity makes the multiplier 1/ratio, the same law the positions follow, so the
      // relationship between a dot and the space it has is the one thing that does NOT change
      // as the camera moves. The sizes fed in are then pinned to the lattice once (see
      // measureSizeScale) rather than re-derived per frame.
      zoomToSizeRatioFunction: function(x) {
        return x;
      },
      minCameraRatio: 0.02,
      maxCameraRatio: 12,
      // PANNING IS ON, and the centre lock that used to fight it is gone.
      //
      // The disc was pinned to the middle of the stage on the reasoning that it is the whole
      // point of the view, with a camera listener that put x and y back to 0.5 after every
      // update. That is defensible while the only camera gesture is zoom -- but it also
      // makes zoom-toward-pointer a lie, since the camera is dragged back the moment it
      // moves, so zooming in on one wedge walks it off the far edge instead. Panning plus a
      // reset is the ordinary answer, and it costs nothing that a reset does not give back.
      //
      // Rotation stays off: the wedge labels and the heatmap's day rows both assume up is up.
      //
      // The initial value is the SETTING rather than a literal: the host may have persisted
      // it off, and starting on and correcting afterwards would let one drag through before
      // the lock arrived.
      enableCameraPanning: panEnabled,
      enableCameraRotation: false,
      enableCameraZooming: true,
      // ONE WHEEL NOTCH WAS 70%. Sigma's default zoomingRatio is 1.7, so every notch
      // multiplied or divided the ratio by that -- three notches and the disc has gone from
      // filling the stage to a sixth of it. 1.2 is about 32 notches across the whole
      // 0.02..12 range, which is a scroll rather than a teleport.
      //
      // The animation is shortened with it. 250ms per notch is fine at 70% and lags visibly
      // at 20%, because the next notch arrives before the last one has landed.
      zoomingRatio: 1.2,
      zoomDuration: 120,
      defaultEdgeType: "line",
      // Both programs are registered up front so the toggle is a per-edge `type`
      // in the reducer rather than a renderer rebuild. Sigma merges these with its
      // own defaults, so "line" survives. NB the programs live on
      // Sigma.rendering, NOT on Sigma -- getting that wrong makes a program
      // silently never appear, with no error anywhere.
      edgeProgramClasses: RENDERING.EdgeCurveProgram ? { curve: RENDERING.EdgeCurveProgram } : {},
      // A ring around highlighted notes. borders[0] is the OUTER band and the
      // {fill:true} entry is the CORE -- the reverse of what the option order
      // suggests, which is worth stating because getting it backwards silently
      // draws a solid blob in the halo colour.
      nodeProgramClasses: RENDERING.createNodeBorderProgram ? {
        halo: RENDERING.createNodeBorderProgram({
          borders: [
            { size: { value: 0.26 }, color: { attribute: "haloColor" } },
            { size: { fill: true }, color: { attribute: "color" } }
          ]
        })
      } : {},
      enableEdgeEvents: false,
      // Opacity is applied here, once, rather than at each of nodeStyle's five
      // exits. Everything below 0.004 is genuinely hidden, so a fully faded note
      // costs nothing to render and drops out of hit-testing.
      nodeReducer: function(id, a) {
        var al = alpha[id] || 0;
        if (al <= 4e-3) {
          var h = Object.assign({}, a);
          h.hidden = true;
          return h;
        }
        var r = nodeStyle(id, a);
        if (al < 0.999) {
          r.color = withAlpha(r.color || a.color, al);
          r.size = (r.size || a.size) * (0.45 + 0.55 * al);
          if (al < 0.62) {
            r.label = "";
            r.forceLabel = false;
            r.highlighted = false;
          }
        }
        if (colWalk) {
          var cwr = colWalk[groupOf(id)];
          if (cwr !== void 0) {
            r.size = Math.max(0.05, (r.size === void 0 ? base2 : r.size) * cwr.f);
          }
        }
        var base2 = a.size || 4;
        r.size = dotPx(base2, id) * ((r.size === void 0 ? base2 : r.size) / base2);
        return r;
      },
      edgeReducer: function(id, a) {
        var r = Object.assign({}, a);
        var x = graph.extremities(id);
        var al = Math.min(alpha[x[0]] || 0, alpha[x[1]] || 0);
        if (al <= 4e-3) {
          r.hidden = true;
          return r;
        }
        if (state.curveEdges && RENDERING.EdgeCurveProgram) {
          r.type = "curve";
          r.curvature = curvatureFor(
            graph.getNodeAttributes(x[0]),
            graph.getNodeAttributes(x[1])
          );
        }
        r.color = THEME.edge;
        var focus = focusSet();
        if (state.query) {
          r.color = THEME.dim;
          return r;
        }
        if (focus) {
          var ht = hoverAmount(), base2 = a.size || 1;
          if (focus[x[0]] && focus[x[1]]) {
            r.color = mixHex(THEME.edge, THEME.edgeHi, ht);
            r.size = base2 + (1.4 - base2) * ht;
            r.zIndex = 2;
          } else {
            r.color = mixHex(THEME.edge, THEME.dim, ht);
            r.zIndex = 0;
          }
        }
        if (al < 0.999) r.color = withAlpha(r.color, al * al);
        return r;
      }
    });
    (function() {
      var cam = renderer.getCamera();
      cam.on("updated", function() {
        placeLogo();
        refreshSizeScale();
      });
    })();
    var rzTimer = null;
    var onResize = function() {
      if (rzTimer) WIN.clearTimeout(rzTimer);
      rzTimer = TIMER(function() {
        rzTimer = null;
        refreshSizeScale();
        placeLogo();
      }, 120);
    };
    if (window.ResizeObserver) {
      var sizeRo = new ResizeObserver(onResize);
      sizeRo.observe(root);
      onTeardown(function() {
        sizeRo.disconnect();
      });
    } else {
      window.addEventListener("resize", onResize);
      onTeardown(function() {
        window.removeEventListener("resize", onResize);
      });
    }
    onTeardown(function() {
      if (rzTimer) {
        WIN.clearTimeout(rzTimer);
        rzTimer = null;
      }
    });
    renderer.on("afterRender", function() {
      if (DBG.on) drawWedgeDebug();
      placeLogo();
      refreshSizeScale();
      heatDraw();
      hlSync();
    });
    renderer.on("enterNode", function(e) {
      state.hovered = e.node;
      syncLazyEdges();
      showTip(e.node);
      hoverTo(1);
    });
    renderer.on("leaveNode", function() {
      hideTip();
      hoverTo(0);
    });
    renderer.on("clickNode", function(e) {
      select(e.node);
    });
    renderer.on("clickStage", function() {
      select(null);
    });
    var onDoubleClick = function(e) {
      if (e && e.preventSigmaDefault) e.preventSigmaDefault();
      fit();
    };
    renderer.on("doubleClickStage", onDoubleClick);
    renderer.on("doubleClickNode", onDoubleClick);
    if (wantWedgeDebug()) wedgeDebug(true);
  }
  function showTip(id) {
    var a = graph.getNodeAttributes(id), t = $("tip");
    var p = renderer.graphToViewport({ x: a.x, y: a.y });
    setHTML(t, '<div class="t">' + esc(a.label) + '</div><div class="m">' + esc(groupOf(id)) + " &middot; " + esc(tr("links", { count: a.deg })) + "<br>" + esc(a.ntype) + " &middot; " + esc(a.folder) + (a.sub ? " / " + esc(a.sub) : "") + "</div>");
    t.hidden = false;
    var box = t.getBoundingClientRect(), st = $("canvas").getBoundingClientRect();
    var x = Math.min(p.x + 14, st.width - box.width - 8);
    var y = Math.min(Math.max(p.y - box.height - 10, 8), st.height - box.height - 8);
    t.style.left = x + "px";
    t.style.top = y + "px";
  }
  function hideTip() {
    $("tip").hidden = true;
  }
  function select(id) {
    state.selected = id;
    syncLazyEdges();
    var d = $("detail");
    if (!id) {
      d.hidden = true;
      renderer.refresh();
      return;
    }
    var a = graph.getNodeAttributes(id);
    var nb = neighboursOf(id).slice().sort(function(p, q) {
      return graph.getNodeAttribute(q, "deg") - graph.getNodeAttribute(p, "deg");
    });
    var vault = encodeURIComponent(DATA.vault);
    var file = encodeURIComponent(a.path.replace(/\.md$/, ""));
    var h = '<button class="x" title="' + esc(tr("close")) + '">&times;</button><h2>' + esc(a.label) + '</h2><div class="meta"><span><b style="color:' + colorOf(groupOf(id)) + '">&#9632;</b> ' + esc(groupOf(id)) + "</span><span>" + esc(tr("links", { count: a.deg })) + "</span>" + (a.words ? "<span>" + esc(tr("words", { count: a.words })) + "</span>" : "") + (a.created ? "<span>" + esc(a.created) + "</span>" : "") + "</div><div>" + (a.tags || []).slice(0, 8).map(function(t) {
      return '<span class="chip">#' + esc(t) + "</span>";
    }).join("") + '</div><div class="chip" style="border-style:dashed">' + esc(a.folder) + (a.sub ? " / " + esc(a.sub) : "") + " / " + esc(a.ntype) + "</div>" + (a.ghost ? "" : '<div><a class="open" href="obsidian://open?vault=' + vault + "&file=" + file + '">' + esc(tr("openNote")) + "</a></div>");
    if (nb.length) {
      h += '<div class="nb">' + esc(tr("linkedNotes", { count: nb.length })) + "</div><ul>" + nb.slice(0, 40).map(function(n) {
        return '<li><button data-go="' + n + '">' + esc(graph.getNodeAttribute(n, "label")) + ' <span style="color:var(--text-3)">' + graph.getNodeAttribute(n, "deg") + "</span></button></li>";
      }).join("") + "</ul>";
    } else {
      h += '<div class="nb">' + esc(tr("noLinks")) + "</div>";
    }
    setHTML(d, h);
    d.hidden = false;
    d.querySelector(".x").onclick = function() {
      select(null);
    };
    Array.prototype.forEach.call(d.querySelectorAll("[data-go]"), function(b) {
      b.onclick = function() {
        select(b.getAttribute("data-go"));
        centerOn(b.getAttribute("data-go"));
      };
    });
    renderer.refresh();
  }
  function centerOn(id) {
    var d = renderer.getNodeDisplayData(id);
    if (!d) return;
    renderer.getCamera().animate({ x: d.x, y: d.y, ratio: 0.22 }, { duration: 420 });
  }
  function buildLegend() {
    hoverHighlight(null, null);
    var names = order[state.dim] || [];
    $("gcount").textContent = "(" + names.length + ")";
    var subCount = /* @__PURE__ */ Object.create(null);
    var kids = /* @__PURE__ */ Object.create(null);
    if (state.dim === "folder") {
      graph.forEachNode(function(_id, a) {
        var k = a.folder + "/" + (a.sub || "");
        subCount[k] = (subCount[k] || 0) + 1;
        var d = a.dirs || [];
        for (var i = 0; i < d.length; i++) {
          var pk = a.folder + "/" + d.slice(0, i).join("/");
          if (!kids[pk]) kids[pk] = /* @__PURE__ */ Object.create(null);
          kids[pk][d[i]] = (kids[pk][d[i]] || 0) + 1;
        }
      });
    }
    var eyeBtn = function(attrs, on, what) {
      return '<button class="eye" ' + attrs + ' aria-pressed="' + on + '" title="' + esc(tr(on ? "hideGroup" : "showGroup", { group: what })) + '">' + eyeSvg(on) + "</button>";
    };
    var twBtn = function(attrs, open) {
      return attrs ? '<button class="tw" ' + attrs + ' aria-expanded="' + open + '">' + (open ? "▾" : "▸") + "</button>" : '<span class="tw none">▸</span>';
    };
    var subtree = function(prefix, depth, col) {
      var m = kids[prefix];
      if (!m || !state.pathOpen[prefix]) return "";
      return Object.keys(m).sort(function(a, b) {
        return m[b] - m[a] || a.localeCompare(b);
      }).map(function(nm) {
        var pk = prefix + "/" + nm;
        var on = !state.hiddenSub[pk];
        var hlk = !!state.highlightSub[pk];
        return '<div class="lgr sub' + Math.min(depth, 4) + '">' + twBtn(kids[pk] ? 'data-twp="' + esc(pk) + '"' : null, !!state.pathOpen[pk]) + eyeBtn('data-epath="' + esc(pk) + '"', on, nm) + '<button class="lgs" data-hpath="' + esc(pk) + '" data-hl="' + (hlk ? "on" : "off") + '" aria-pressed="' + on + '" title="' + esc(tr("highlightGroup", { group: nm })) + '"><span class="sw" style="background:' + col + ';border-radius:50%"></span><span class="nm">' + esc(nm) + '</span><span class="only" data-only="1" title="' + esc(tr("onlyGroup", { group: nm })) + '">' + esc(tr("only")) + '</span><span class="ct">' + m[nm] + "</span></button></div>" + subtree(pk, depth + 1, col);
      }).join("");
    };
    setHTML($("legend"), names.map(function(g) {
      var vis = !isHidden(g);
      var hasSubs = state.dim === "folder" && (subOrder[g] || []).length > 1 && (counts[g] || 0) >= NEST_MIN;
      var open = hasSubs && !state.collapsed[g];
      var hl2 = !!state.highlight[g];
      var row = '<div class="lgr">' + twBtn(hasSubs ? 'data-tw="' + esc(g) + '"' : null, open) + eyeBtn('data-eye="' + esc(g) + '"', vis, g) + '<button class="lg" data-g="' + esc(g) + '" data-hl="' + (hl2 ? "on" : "off") + '" aria-pressed="' + vis + '" title="' + esc(tr("highlightGroup", { group: g })) + '"><span class="sw' + (bandLock && bandLock[g] ? " sw-in" : "") + '" title="' + esc(tr(bandLock && bandLock[g] ? "innerRing" : "outerRing")) + '" style="background:' + colorOf(g) + '"></span><span class="nm" title="' + esc(g) + '">' + esc(g) + '</span><span class="only" data-only="1" title="' + esc(tr("onlyGroup", { group: g })) + '">' + esc(tr("only")) + '</span><span class="ct">' + counts[g] + "</span></button></div>";
      if (open && vis) {
        var subs = subOrder[g];
        var srow = function(col, nm, ct, idx, depth, twAttrs, twOpen) {
          var on = !state.hiddenSub[g + "/" + subs[idx[0]]];
          var hlSub = idx.every(function(i) {
            return !!state.highlightSub[g + "/" + subs[+i]];
          });
          return '<div class="lgr ' + (depth === 2 ? "sub2" : "sub") + '">' + twBtn(twAttrs || null, !!twOpen) + eyeBtn('data-esub="' + esc(g) + '" data-idx="' + idx.join(",") + '"', on, nm) + '<button class="lgs" data-hsub="' + esc(g) + '" data-idx="' + idx.join(",") + '" data-hl="' + (hlSub ? "on" : "off") + '" aria-pressed="' + on + '" title="' + esc(tr("highlightGroup", { group: nm })) + '"><span class="sw" style="background:' + col + ';border-radius:50%"></span><span class="nm">' + esc(nm) + '</span><span class="only" data-only="1" title="' + esc(tr("onlyGroup", { group: nm })) + '">' + esc(tr("only")) + '</span><span class="ct">' + ct + "</span></button></div>";
        };
        subs.slice(0, SUB_NAMED).forEach(function(sb, k) {
          var pk = g + "/" + sb, tint = subShade[pk] || colorOf(g);
          row += srow(
            tint,
            sb || "(directly in folder)",
            subCount[pk] || 0,
            [k],
            1,
            kids[pk] ? 'data-twp="' + esc(pk) + '"' : null,
            !!state.pathOpen[pk]
          );
          row += subtree(pk, 2, tint);
        });
        var tail = subs.slice(SUB_NAMED);
        if (tail.length) {
          var n = 0;
          tail.forEach(function(sb) {
            n += subCount[g + "/" + sb] || 0;
          });
          var tOpen = !!state.tailOpen[g];
          row += srow(
            subShade[g + "/" + tail[0]] || colorOf(g),
            tail.length + " smaller subfolders",
            n,
            tail.map(function(_, j) {
              return SUB_NAMED + j;
            }),
            1,
            'data-twtail="' + esc(g) + '"',
            tOpen
          );
          if (tOpen) {
            tail.forEach(function(sb, j) {
              var pk = g + "/" + sb, tint = subShade[pk] || colorOf(g);
              row += srow(
                tint,
                sb || "(directly in folder)",
                subCount[pk] || 0,
                [SUB_NAMED + j],
                2,
                kids[pk] ? 'data-twp="' + esc(pk) + '"' : null,
                !!state.pathOpen[pk]
              );
              row += subtree(pk, 3, tint);
            });
          }
        }
      }
      return row;
    }).join(""));
    var each = function(sel, fn) {
      Array.prototype.forEach.call($("legend").querySelectorAll(sel), fn);
    };
    var onlySubs = function(g, keep) {
      var h = state.hidden[state.dim] || (state.hidden[state.dim] = /* @__PURE__ */ Object.create(null));
      (order[state.dim] || []).forEach(function(n) {
        h[n] = n !== g;
      });
      state.hiddenSub = /* @__PURE__ */ Object.create(null);
      (subOrder[g] || []).forEach(function(sb) {
        if (keep.indexOf(sb) < 0) state.hiddenSub[g + "/" + sb] = true;
      });
    };
    var onlyUnder = function(g, path) {
      var h = state.hidden[state.dim] || (state.hidden[state.dim] = /* @__PURE__ */ Object.create(null));
      (order[state.dim] || []).forEach(function(n) {
        h[n] = n !== g;
      });
      state.hiddenSub = /* @__PURE__ */ Object.create(null);
      var rest = path.slice(g.length + 1);
      var want = rest ? rest.split("/") : [];
      graph.forEachNode(function(_id, a) {
        if (a.folder !== g) return;
        var d = a.dirs || [], i = 0;
        while (i < want.length && i < d.length && d[i] === want[i]) i++;
        if (i === want.length) return;
        state.hiddenSub[g + "/" + d.slice(0, i + 1).join("/")] = true;
      });
    };
    each("[data-tw]", function(b) {
      var g = b.getAttribute("data-tw");
      b.onmouseenter = function() {
        hoverHighlight(g, null);
      };
      b.onmouseleave = function() {
        hoverHighlight(null, null);
      };
      b.onclick = function() {
        if (state.collapsed[g]) delete state.collapsed[g];
        else state.collapsed[g] = true;
        buildLegend();
      };
    });
    each("[data-twp]", function(b) {
      b.onclick = function() {
        var p = b.getAttribute("data-twp");
        if (state.pathOpen[p]) delete state.pathOpen[p];
        else state.pathOpen[p] = true;
        buildLegend();
      };
    });
    each("[data-epath]", function(b) {
      b.onclick = function() {
        var p = b.getAttribute("data-epath");
        if (state.hiddenSub[p]) delete state.hiddenSub[p];
        else state.hiddenSub[p] = true;
        buildLegend();
        cascade(null, { colToggle: true });
      };
    });
    each("[data-hpath]", function(b) {
      var hp = b.getAttribute("data-hpath");
      b.onmouseenter = function() {
        hoverHighlight(null, [hp]);
      };
      b.onmouseleave = function() {
        hoverHighlight(null, null);
      };
      b.onclick = function(ev) {
        var p = b.getAttribute("data-hpath");
        if (ev && ev.target && ev.target.getAttribute("data-only")) {
          onlyUnder(p.slice(0, p.indexOf("/")), p);
          buildLegend();
          cascade(null, { colToggle: true });
          return;
        }
        if (state.highlightSub[p]) delete state.highlightSub[p];
        else state.highlightSub[p] = true;
        buildLegend();
        applyLayout(true);
        renderer.refresh();
      };
    });
    each("[data-twtail]", function(b) {
      b.onclick = function() {
        var g = b.getAttribute("data-twtail");
        if (state.tailOpen[g]) delete state.tailOpen[g];
        else state.tailOpen[g] = true;
        buildLegend();
      };
    });
    each("[data-eye]", function(b) {
      var g = b.getAttribute("data-eye");
      b.onclick = function() {
        var h = state.hidden[state.dim] || (state.hidden[state.dim] = /* @__PURE__ */ Object.create(null));
        h[g] = !h[g];
        buildLegend();
        cascade(null, { colToggle: true });
      };
    });
    each("[data-esub]", function(b) {
      b.onclick = function() {
        var f = b.getAttribute("data-esub");
        var subs = subOrder[f] || [];
        var off = b.getAttribute("aria-pressed") === "true";
        b.getAttribute("data-idx").split(",").forEach(function(i) {
          var key = f + "/" + subs[+i];
          if (off) state.hiddenSub[key] = true;
          else delete state.hiddenSub[key];
        });
        buildLegend();
        cascade(null, { colToggle: true });
      };
    });
    each("[data-hsub]", function(b) {
      var hoverKeys = function() {
        var f = b.getAttribute("data-hsub");
        var subs = subOrder[f] || [];
        return b.getAttribute("data-idx").split(",").map(function(i) {
          return f + "/" + subs[+i];
        });
      };
      b.onmouseenter = function() {
        hoverHighlight(null, hoverKeys());
      };
      b.onmouseleave = function() {
        hoverHighlight(null, null);
      };
      b.onclick = function(ev) {
        var f = b.getAttribute("data-hsub");
        var subs = subOrder[f] || [];
        var idx = b.getAttribute("data-idx").split(",");
        if (ev && ev.target && ev.target.getAttribute("data-only")) {
          onlySubs(f, idx.map(function(i) {
            return subs[+i];
          }));
          buildLegend();
          cascade(null, { colToggle: true });
          return;
        }
        var allOn = idx.every(function(i) {
          return !!state.highlightSub[f + "/" + subs[+i]];
        });
        idx.forEach(function(i) {
          var key = f + "/" + subs[+i];
          if (allOn) delete state.highlightSub[key];
          else state.highlightSub[key] = true;
        });
        buildLegend();
        applyLayout(true);
        renderer.refresh();
      };
    });
    each(".lg[data-g]", function(b) {
      var g = b.getAttribute("data-g");
      b.onmouseenter = function() {
        hoverHighlight(g, null);
      };
      b.onmouseleave = function() {
        hoverHighlight(null, null);
      };
      b.onclick = function(ev) {
        if (ev.target && ev.target.getAttribute("data-only")) {
          var h = state.hidden[state.dim] || (state.hidden[state.dim] = /* @__PURE__ */ Object.create(null));
          (order[state.dim] || []).forEach(function(n) {
            h[n] = n !== g;
          });
          buildLegend();
          cascade(null, { colToggle: true });
          return;
        }
        if (state.highlight[g]) delete state.highlight[g];
        else state.highlight[g] = true;
        buildLegend();
        applyLayout(true);
        renderer.refresh();
      };
    });
  }
  function seedHidden() {
    var h = state.hidden[state.dim] = /* @__PURE__ */ Object.create(null);
    (order[state.dim] || []).forEach(function(g) {
      if (hiddenByDefault(g)) h[g] = true;
    });
  }
  function collapseAll() {
    state.collapsed = /* @__PURE__ */ Object.create(null);
    (order[state.dim] || []).forEach(function(g) {
      state.collapsed[g] = true;
    });
  }
  var collapsedInit = false;
  function regroup() {
    counts = computeOrder();
    buildColors();
    if (!collapsedInit) {
      collapsedInit = true;
      collapseAll();
      seedHidden();
    }
    if (!bandLock) {
      var base2 = buildWedgePlan(false);
      if (base2) {
        bandLock = /* @__PURE__ */ Object.create(null);
        base2.cells.forEach(function(c) {
          bandLock[c.g] = c.inner;
        });
        var bandTotal = { i: 0, o: 0 };
        base2.cells.forEach(function(c) {
          bandTotal[c.inner ? "i" : "o"] += c.wsum;
        });
        var bandR = { i: 0, o: 0 }, bandRows = { i: 0, o: 0 };
        base2.cells.forEach(function(c) {
          var k = c.inner ? "i" : "o";
          if (c.rows > bandRows[k]) bandRows[k] = c.rows;
          (c.slots || []).forEach(function(sl) {
            var rr = sl.r * UNIT;
            if (rr > bandR[k]) bandR[k] = rr;
          });
        });
        geomLock = {
          r0: base2.r0,
          rOuter: base2.rOuter,
          maxR: base2.maxR,
          total: base2.total,
          bandTotal,
          bandR,
          rows: bandRows
        };
        var again = buildWedgePlan(false);
        if (again) geomLock = {
          r0: again.r0,
          rOuter: again.rOuter,
          maxR: again.maxR,
          total: again.total,
          bandTotal,
          bandR,
          rows: bandRows
        };
        if (renderer) {
          var span = base2.maxR * UNIT * 1.02;
          renderer.setCustomBBox({ x: [-span, span], y: [-span, span] });
        }
      }
    }
    buildLegend();
    syncAlpha();
    applyLayout(false);
    if (heat) {
      heatSig = "";
      heatDraw();
    }
  }
  function buildSearch() {
    var q = $("q");
    q.oninput = function() {
      state.query = q.value.trim().toLowerCase();
      var hits = $("hits");
      if (!state.query) {
        hits.replaceChildren();
        renderer.refresh();
        return;
      }
      var found = [];
      graph.forEachNode(function(id, a) {
        if (a.label.toLowerCase().indexOf(state.query) > -1) found.push(id);
      });
      found.sort(function(p, o) {
        return graph.getNodeAttribute(o, "deg") - graph.getNodeAttribute(p, "deg");
      });
      setHTML(hits, found.slice(0, 40).map(function(id) {
        return '<button data-hit="' + id + '">' + esc(graph.getNodeAttribute(id, "label")) + ' <span style="color:var(--text-3)">' + graph.getNodeAttribute(id, "deg") + "</span></button>";
      }).join("") || '<div style="color:var(--text-3);font-size:11px;padding:4px">' + esc(tr("noMatch")) + "</div>");
      Array.prototype.forEach.call(hits.querySelectorAll("[data-hit]"), function(b) {
        b.onclick = function() {
          var id = b.getAttribute("data-hit");
          q.value = "";
          state.query = "";
          hits.replaceChildren();
          select(id);
          centerOn(id);
        };
      });
      renderer.refresh();
    };
    q.onkeydown = function(e) {
      if (e.key !== "Enter") return;
      var first = $("hits").querySelector("[data-hit]");
      if (first) first.click();
    };
  }
  var play = null;
  var introOwed = false;
  if (DOC && typeof DOC.addEventListener === "function") {
    var onVisibility = function() {
      var away = typeof DOC.visibilityState === "string" ? DOC.visibilityState === "hidden" : !!DOC.hidden;
      if (!away) {
        if (introOwed) {
          introOwed = false;
          playTimeline();
        }
        return;
      }
      if (!play && !cascadeRun && !anim) return;
      var wasPlaying = !!play;
      stopPlay();
      if (cascadeRun) {
        WIN.cancelAnimationFrame(cascadeRun.raf);
        WIN.clearTimeout(cascadeRun.guard);
        cascadeRun = null;
      }
      if (anim) {
        WIN.cancelAnimationFrame(anim);
        anim = null;
      }
      if (animGuard) {
        WIN.clearTimeout(animGuard);
        animGuard = null;
      }
      pinnedPlan = null;
      planKeep = null;
      roomNow = null;
      cellNow = null;
      edgeNow = null;
      colWalk = null;
      posSrc = posDst = null;
      state.until = null;
      timelineFrame(true);
      if (wasPlaying) introOwed = true;
    };
    DOC.addEventListener("visibilitychange", onVisibility);
    onTeardown(function() {
      DOC.removeEventListener("visibilitychange", onVisibility);
    });
  }
  function stopPlay() {
    if (!play) return;
    var viaCascade = play.viaCascade;
    WIN.cancelAnimationFrame(play.raf);
    if (play.guard) WIN.clearTimeout(play.guard);
    play = null;
    endSweep();
    if (!viaCascade) return;
    if (cascadeRun) {
      WIN.cancelAnimationFrame(cascadeRun.raf);
      WIN.clearTimeout(cascadeRun.guard);
      cascadeRun = null;
    }
    pinnedPlan = null;
    planKeep = null;
    roomNow = null;
    cellNow = null;
    edgeNow = null;
    posSrc = posDst = null;
    colWalk = null;
    state.until = null;
    timelineFrame(true);
  }
  function timelineFrame(full) {
    fullRing = true;
    syncAlpha();
    var targets = ringsLayout();
    if (targets) assignPositions(targets);
    renderer.refresh({ skipIndexation: !full });
  }
  function playTimeline() {
    stopPlay();
    if (cascadeRun) {
      WIN.cancelAnimationFrame(cascadeRun.raf);
      WIN.clearTimeout(cascadeRun.guard);
      cascadeRun = null;
    }
    if (anim) {
      WIN.cancelAnimationFrame(anim);
      anim = null;
    }
    if (animGuard) {
      WIN.clearTimeout(animGuard);
      animGuard = null;
    }
    pinnedPlan = null;
    planKeep = null;
    roomNow = null;
    cellNow = null;
    edgeNow = null;
    colWalk = null;
    posSrc = posDst = null;
    var dur = TIMELINE_MS * TIME_SCALE;
    state.until = null;
    state.from = null;
    state.to = null;
    rangeChrome();
    clearAlpha();
    cascade(function() {
      if (play) play = null;
      endSweep();
    }, {
      fullRing: true,
      order: function(id) {
        return tlRank[id] || 0;
      },
      // NO spread override: the stagger is windowFor(n), the same expression a folder toggle
      // uses, so a note's own fade is the same fraction of the animation in both. Overriding it
      // (240 frames against windowFor's ~74) made the timeline a visibly different animation
      // rather than the same one over a longer clock, which is the whole point of it going
      // through cascade().
      totalMs: dur,
      onFrame: function(pr) {
        sweepTo(pr);
      }
    });
    play = { raf: 0, guard: 0, viaCascade: true };
  }
  function sweepTo(pr) {
    if (!dateSpan || !tlMax) return;
    var k = Math.max(0, Math.min(1, pr)) * tlMax;
    var i = Math.round(k) - 1;
    if (i < 0) i = 0;
    if (i > tlDateMs.length - 1) i = tlDateMs.length - 1;
    var ms = tlDateMs[i];
    if (!(ms >= dateSpan.lo)) ms = dateSpan.lo;
    if (ms > dateSpan.hi) ms = dateSpan.hi;
    brushSweep = pr >= 1 ? dateSpan.hi : ms;
    drawRibbon();
    if (pr >= 1) {
      hideRTip();
      return;
    }
    showRTip(ribbonX(brushSweep, ribbonW()), isoDay(brushSweep));
  }
  function endSweep() {
    if (brushSweep === null) return;
    brushSweep = null;
    hideRTip();
    drawDateUI();
  }
  function resetView() {
    stopPlay();
    seedHidden();
    state.hiddenSub = /* @__PURE__ */ Object.create(null);
    state.highlight = /* @__PURE__ */ Object.create(null);
    state.highlightSub = /* @__PURE__ */ Object.create(null);
    collapseAll();
    state.tailOpen = /* @__PURE__ */ Object.create(null);
    state.pathOpen = /* @__PURE__ */ Object.create(null);
    state.markDay = null;
    state.hoverDay = null;
    state.until = null;
    state.query = "";
    state.hovered = null;
    select(null);
    hideTip();
    $("q").value = "";
    $("hits").replaceChildren();
    state.from = null;
    state.to = null;
    state.heatEnd = null;
    rangeChrome();
    buildLegend();
  }
  function buildTools() {
    $("allon").onclick = function() {
      state.hidden[state.dim] = /* @__PURE__ */ Object.create(null);
      state.hiddenSub = /* @__PURE__ */ Object.create(null);
      buildLegend();
      cascade(null, { colToggle: true });
    };
    $("alloff").onclick = function() {
      var h = state.hidden[state.dim] = /* @__PURE__ */ Object.create(null);
      (order[state.dim] || []).forEach(function(g) {
        h[g] = true;
      });
      buildLegend();
      cascade(null, { colToggle: true });
    };
    var onRefresh = typeof deps.onRefresh === "function" ? deps.onRefresh : null;
    if (onRefresh) {
      $("refresh").title = tr("rebuildHint");
    }
    $("refresh").onclick = function() {
      if (onRefresh) {
        onRefresh();
        return;
      }
      resetView();
      fit();
      playTimeline();
    };
    if ($("reset")) $("reset").onclick = fit;
    if ($("zin")) $("zin").onclick = function() {
      zoomBy(1);
    };
    if ($("zout")) $("zout").onclick = function() {
      zoomBy(-1);
    };
    if ($("pan")) $("pan").onclick = function() {
      setPan(!panEnabled, true);
    };
    setPan(panEnabled, false);
    $("png").onclick = savePng;
    if ($("dbg")) $("dbg").onclick = function() {
      var txt = JSON.stringify(API.debugDump(), null, 2);
      var done = function(how) {
        var b = $("dbg");
        b.textContent = how;
        TIMER(function() {
          b.textContent = tr("debug");
        }, 1600);
      };
      var save = function() {
        try {
          var a = DOC.createElement("a");
          a.href = "data:application/json;charset=utf-8," + encodeURIComponent(txt);
          a.download = "vault-graph-debug.json";
          a.click();
          done(tr("saved"));
        } catch (e2) {
          done(tr("failed"));
        }
      };
      try {
        WIN.navigator.clipboard.writeText(txt).then(function() {
          done(tr("copied"));
        }, save);
      } catch (e) {
        save();
      }
    };
    if (openHostSettings) {
      $("gear").hidden = false;
      $("gear").removeAttribute("aria-expanded");
      $("gear").removeAttribute("aria-controls");
      $("gear").onclick = function() {
        openHostSettings();
      };
    } else if (SETTINGS_UI) {
      $("gear").hidden = false;
      $("gear").onclick = function() {
        var open = $("settings").hidden;
        $("settings").hidden = !open;
        $("gear").setAttribute("aria-expanded", String(open));
        if (open) buildSettings();
      };
      $("fcreset").onclick = function() {
        pickColor(null, null);
      };
      $("setbody").addEventListener("click", function(ev) {
        var t = ev.target instanceof Element ? ev.target : null;
        if (!t) return;
        var v = t.closest("[data-vis]");
        if (v) {
          pickVisible(v.getAttribute("data-vis"));
          return;
        }
        var b = t.closest("[data-fc]");
        if (b) pickColor(b.getAttribute("data-fc"), b.getAttribute("data-key") || null);
      });
    }
    function pickColor(folder, key) {
      var next = /* @__PURE__ */ Object.create(null);
      if (folder) {
        Object.keys(folderColors).forEach(function(g) {
          next[g] = folderColors[g];
        });
        if (key) next[folder] = key;
        else delete next[folder];
      }
      var saved = applyFolderColors(next);
      if (saveFolderColors) saveFolderColors(Object.assign({}, saved));
      buildSettings();
    }
    function pickVisible(folder) {
      var next = /* @__PURE__ */ Object.create(null);
      Object.keys(folderShown).forEach(function(g) {
        next[g] = folderShown[g];
      });
      next[folder] = hiddenByDefault(folder);
      var saved = applyFolderShown(next);
      if (saveFolderShown) saveFolderShown(Object.assign({}, saved));
      var h = state.hidden[state.dim] || (state.hidden[state.dim] = /* @__PURE__ */ Object.create(null));
      if (hiddenByDefault(folder)) h[folder] = true;
      else delete h[folder];
      buildLegend();
      cascade(null, { colToggle: true });
      buildSettings();
    }
    function buildSettings() {
      var pal = paletteInfo();
      var rows = (order[state.dim] || []).map(function(g) {
        var pinned = folderColors[g] || "";
        var cur = pinned || groupSlot[g] || "";
        var sws = pal.map(function(p) {
          var on = cur === p.key;
          return '<button class="swatch vg-' + p.key + '" role="radio" data-fc="' + esc(g) + '" data-key="' + p.key + '" aria-checked="' + on + '"' + (on && !pinned ? ' data-auto="1"' : "") + ' title="' + esc(p.name + (on ? tr(pinned ? "chosen" : "automatic") : "")) + '" aria-label="' + esc(p.name) + '"></button>';
        }).join("");
        var shown = !hiddenByDefault(g);
        return '<div class="scr" role="radiogroup" aria-label="' + esc(tr("colorFor", { group: g })) + '"><div class="scrh"><button class="eye vis" data-vis="' + esc(g) + '" aria-pressed="' + shown + '" title="' + esc(tr(shown ? "shownDefault" : "hiddenDefault")) + '" aria-label="' + esc(tr(shown ? "hideGroup" : "showGroup", { group: g })) + '">' + eyeSvg(shown) + '</button><span class="nm" title="' + esc(g) + '">' + esc(g) + '</span><button class="auto" data-fc="' + esc(g) + '" data-key="" aria-pressed="' + !pinned + '" title="' + esc(tr("autoHint")) + '">' + esc(tr("auto")) + '</button></div><span class="sws">' + sws + "</span></div>";
      }).join("");
      setHTML($("setbody"), rows);
    }
  }
  var FIT_RATIO = 1.08;
  function fitRatio() {
    var locked = geomLock && geomLock.maxR ? geomLock.maxR : 0;
    var live = lastMaxR;
    if (!locked || !live) return FIT_RATIO;
    var k = live / locked;
    if (k > 1.35) k = 1.35;
    if (k < 0.12) k = 0.12;
    return FIT_RATIO * k;
  }
  function fit() {
    var to = { x: 0.5, y: 0.5, ratio: fitRatio(), angle: 0 };
    if (!panEnabled) {
      renderer.setSetting("enableCameraPanning", true);
      renderer.getCamera().animate(to, { duration: 380 }, function() {
        renderer.setSetting("enableCameraPanning", false);
      });
      return;
    }
    renderer.getCamera().animate(to, { duration: 380 });
  }
  function zoomBy(dir) {
    var cam = renderer.getCamera();
    var step = renderer.getSetting("zoomingRatio") || 1.2;
    var r = cam.getState().ratio * (dir > 0 ? 1 / step : step);
    var lo = renderer.getSetting("minCameraRatio"), hi = renderer.getSetting("maxCameraRatio");
    if (typeof lo === "number" && r < lo) r = lo;
    if (typeof hi === "number" && r > hi) r = hi;
    cam.animate({ ratio: r }, { duration: renderer.getSetting("zoomDuration") || 120 });
  }
  function setPan(on, persist) {
    panEnabled = !!on;
    var btn = $("pan");
    if (btn) btn.setAttribute("aria-pressed", panEnabled ? "true" : "false");
    if (renderer) {
      if (panEnabled) renderer.setSetting("enableCameraPanning", true);
      else fit();
    }
    if (persist && onPanEnabled) onPanEnabled(panEnabled);
    return panEnabled;
  }
  function savePng() {
    var canvases = renderer.getCanvases();
    var src = canvases.nodes;
    var out = DOC.createElement("canvas");
    out.width = src.width;
    out.height = src.height;
    var ctx = out.getContext("2d");
    ctx.fillStyle = css("--surface-1");
    ctx.fillRect(0, 0, out.width, out.height);
    var lg = $("logo");
    if (lg && logoMaskImg && logoMaskImg.complete && !lg.hidden) {
      var w = parseFloat(lg.style.width) || 0;
      var dpr = src.width / ($("graph").clientWidth || src.width);
      if (w > 0) {
        var side = Math.round(w * dpr);
        var layer = function(cols) {
          var lc = DOC.createElement("canvas");
          lc.width = side;
          lc.height = side;
          var lx = lc.getContext("2d");
          var cx = side / 2, step = 2 * Math.PI / RING_BUCKETS;
          for (var i = 0; i < RING_BUCKETS; i++) {
            if (!cols[i]) continue;
            lx.beginPath();
            lx.moveTo(cx, cx);
            lx.arc(cx, cx, side, i * step - Math.PI / 2, (i + 1) * step - Math.PI / 2);
            lx.closePath();
            lx.fillStyle = cols[i];
            lx.fill();
          }
          var mm = [0, 0, 0], mk = 0;
          for (var j = 0; j < RING_BUCKETS; j++) {
            if (!cols[j]) continue;
            var cc = toRgb(cols[j]);
            mm[0] += cc[0];
            mm[1] += cc[1];
            mm[2] += cc[2];
            mk++;
          }
          if (mk) {
            var mr = Math.round(mm[0] / mk), mg = Math.round(mm[1] / mk), mb = Math.round(mm[2] / mk);
            var half = side / 2;
            var cg = lx.createRadialGradient(half, half, 0, half, half, half * CORE_FADE / 100);
            cg.addColorStop(0, "rgba(" + mr + "," + mg + "," + mb + ",1)");
            cg.addColorStop(CORE_SOLID / CORE_FADE, "rgba(" + mr + "," + mg + "," + mb + ",0.92)");
            cg.addColorStop(1, "rgba(" + mr + "," + mg + "," + mb + ",0)");
            lx.fillStyle = cg;
            lx.fillRect(0, 0, side, side);
          }
          lx.globalCompositeOperation = "destination-in";
          lx.drawImage(logoMaskImg, 0, 0, side, side);
          return lc;
        };
        var two = state.logoTwoRing;
        var base2 = layer(ringColorsSmooth());
        var innerRaw = two ? bandColors(true) : null;
        if (two && innerRaw) {
          var ic = layer(ringColorsSmooth(innerRaw));
          var ix = ic.getContext("2d");
          var f = LOGO_INNER_FADE.split(",");
          var r0f = parseFloat(f[0]) / 100 * (side / 2), r1f = parseFloat(f[1]) / 100 * (side / 2);
          var rg = ix.createRadialGradient(side / 2, side / 2, r0f, side / 2, side / 2, r1f);
          rg.addColorStop(0, "rgba(0,0,0,1)");
          rg.addColorStop(1, "rgba(0,0,0,0)");
          ix.globalCompositeOperation = "destination-in";
          ix.fillStyle = rg;
          ix.fillRect(0, 0, side, side);
          base2.getContext("2d").drawImage(ic, 0, 0);
        }
        ctx.globalAlpha = 0.95;
        ctx.drawImage(
          base2,
          (parseFloat(lg.style.left) - w / 2) * dpr,
          (parseFloat(lg.style.top) - w / 2) * dpr,
          side,
          side
        );
        ctx.globalAlpha = 1;
      }
    }
    ["edges", "nodes", "labels"].forEach(function(k) {
      if (canvases[k]) ctx.drawImage(canvases[k], 0, 0);
    });
    var a = DOC.createElement("a");
    a.href = out.toDataURL("image/png");
    a.download = "vault-graph.png";
    a.click();
  }
  function buildStats() {
    var s = DATA.stats;
    $("vname").textContent = tr("graphTitle", { vault: DATA.vault });
    setHTML($("stats"), esc(tr("notes", { count: s.nodes })) + " &middot; " + esc(tr("links", { count: s.edges })) + " &middot; " + esc(tr("unlinked", { count: s.orphans })) + "<br>" + esc(tr("unresolved", { count: s.unresolved })) + esc(tr(s.ghostsIncluded ? "ghosts" : "hidden")) + "<br>" + (s.templatesExcluded ? esc(tr("templatesExcluded")) : "") + esc(tr("generated", { date: formatDate(DATA.generated, "generated") })));
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function(c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var HEAT_WEEKS = 52;
  var HEAT_WEEKS_MIN = 8;
  var HEAT_GAP = 2, HEAT_CELL_MIN = 7, HEAT_CELL_MAX = 13;
  var HEAT_GUTTER = 18;
  var HEAT_MONTH_H = 12;
  var HEAT_ARROW_W = 9;
  var HEAT_EMPTY_A = 0.5;
  var DAY_MS = 864e5, WEEK_MS = 7 * DAY_MS;
  var WEEKDAY_INITIALS = Array.from({ length: 7 }, function(_, i) {
    return i === 0 || i === 2 || i === 4 ? formatDate(Date.UTC(2024, 0, i + 1), "weekdayNarrow") : "";
  });
  var MONTH_ABBR = Array.from({ length: 12 }, function(_, i) {
    return formatDate(Date.UTC(2024, i, 1), "month");
  });
  var heat = null;
  var heatSig = "";
  var heatRz = null;
  function heatParse(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN;
  }
  function heatKey(ms) {
    var d = new Date(ms), p = function(n) {
      return (n < 10 ? "0" : "") + n;
    };
    return d.getUTCFullYear() + "-" + p(d.getUTCMonth() + 1) + "-" + p(d.getUTCDate());
  }
  function heatMonday(ms) {
    return ms - (new Date(ms).getUTCDay() + 6) % 7 * DAY_MS;
  }
  function heatGeom() {
    var wrap = $("heatwrap");
    var avail = (wrap && wrap.clientWidth || $("stage").clientWidth || 900) - HEAT_GUTTER;
    avail -= HEAT_ARROW_W;
    var want = Math.floor((avail + HEAT_GAP) / (HEAT_CELL_MAX + HEAT_GAP));
    var span = dateSpan ? Math.ceil((dateSpan.hi - dateSpan.lo) / WEEK_MS) + 1 : HEAT_WEEKS;
    var cols = Math.max(HEAT_WEEKS_MIN, Math.min(HEAT_WEEKS, span, want));
    var cell = Math.floor((avail - (cols - 1) * HEAT_GAP) / cols);
    return { cols, cell: Math.max(HEAT_CELL_MIN, Math.min(HEAT_CELL_MAX, cell)) };
  }
  function heatBuild() {
    var wrap = $("heatwrap"), cv = $("heatc");
    if (!wrap || !cv) return;
    var g = heatGeom();
    var cols = g.cols, cell = g.cell;
    var pitch = cell + HEAT_GAP;
    var endMs = state.heatEnd === null ? heatParse(TODAY) : state.heatEnd;
    var start = heatMonday(endMs) - (cols - 1) * WEEK_MS;
    var days = /* @__PURE__ */ Object.create(null), keys = [];
    for (var c = 0; c < cols; c++) {
      for (var r = 0; r < 7; r++) {
        var ms = start + c * WEEK_MS + r * DAY_MS;
        var k = heatKey(ms);
        days[k] = { key: k, ms, col: c, row: r, ids: [], parts: [], n: 0 };
        keys.push(k);
      }
    }
    var before = 0, after = 0, undated = 0, all = /* @__PURE__ */ Object.create(null);
    graph.forEachNode(function(id, a) {
      var k2 = a.created;
      if (!heatParse(k2)) {
        undated++;
        return;
      }
      all[k2] = (all[k2] || 0) + 1;
      var d = days[k2];
      if (d) d.ids.push(id);
      else if (heatParse(k2) < start) before++;
      else after++;
    });
    var counts2 = [];
    for (var kk in all) counts2.push(all[kk]);
    counts2.sort(function(x, y) {
      return x - y;
    });
    var q = function(p) {
      return counts2.length ? counts2[Math.min(counts2.length - 1, Math.floor(p * counts2.length))] : 1;
    };
    var cuts = [q(0.2), q(0.4), q(0.6), q(0.8)];
    var nMax = 1;
    for (var w = 0; w < keys.length; w++) {
      var wn = days[keys[w]].ids.length;
      if (wn > nMax) nMax = wn;
    }
    heat = {
      cols,
      cell,
      pitch,
      start,
      days,
      keys,
      cuts,
      nMax,
      before,
      after,
      undated,
      dated: counts2.length,
      w: HEAT_GUTTER + cols * pitch - HEAT_GAP + HEAT_ARROW_W,
      h: HEAT_MONTH_H + 7 * pitch - HEAT_GAP
    };
    var hkey = /* @__PURE__ */ Object.create(null);
    graph.forEachNode(function(id) {
      var c2 = nodeColor(id), l = hex2lab(c2);
      hkey[id] = [hueOf(c2), l[0]];
    });
    keys.forEach(function(k2) {
      days[k2].ids.sort(function(a, b) {
        return hkey[a][0] - hkey[b][0] || hkey[a][1] - hkey[b][1];
      });
    });
    var dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(heat.w * dpr);
    cv.height = Math.round(heat.h * dpr);
    cv.style.width = heat.w + "px";
    cv.style.height = heat.h + "px";
    var inWin = 0;
    for (var i = 0; i < keys.length; i++) inWin += days[keys[i]].ids.length;
    $("heatnote").textContent = tr("heatSummary", { weeks: cols, count: inWin, total: graph.order }) + (before ? tr("earlier", { count: before }) : "") + (after ? tr("later", { count: after }) : "") + (undated ? tr("undated", { count: undated }) : "");
    heatSig = "";
    heatDraw();
  }
  function heatLevel(n) {
    var c = heat.cuts;
    for (var i = 0; i < c.length; i++) if (n <= c[i]) return i;
    return c.length;
  }
  function heatTile(ctx, x, y, side, parts) {
    var n = parts.length;
    if (!n) return;
    var cols = Math.max(1, Math.round(Math.sqrt(n)));
    for (var c = 0; c < cols; c++) {
      var i0 = Math.floor(c * n / cols), i1 = Math.floor((c + 1) * n / cols);
      if (i1 <= i0) continue;
      var x0 = x + side * c / cols, x1 = x + side * (c + 1) / cols;
      var m = i1 - i0;
      for (var j = 0; j < m; j++) {
        var q = parts[i0 + j];
        var y0 = y + side * j / m, y1 = y + side * (j + 1) / m;
        ctx.globalAlpha = q.w;
        ctx.fillStyle = q.c;
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      }
    }
    ctx.globalAlpha = 1;
  }
  function heatCompute() {
    for (var i = 0; i < heat.keys.length; i++) {
      var d = heat.days[heat.keys[i]];
      d.n = 0;
      d.parts.length = 0;
      for (var j = 0; j < d.ids.length; j++) {
        var id = d.ids[j], w = alpha[id] || 0;
        if (w <= 4e-3) continue;
        d.n += w;
        d.parts.push({ c: nodeColor(id), w });
      }
    }
  }
  function heatDraw() {
    var cv = $("heatc");
    if (!heat || !cv || !cv.getContext) return;
    heatCompute();
    var sig = [];
    for (var i = 0; i < heat.keys.length; i++) {
      sig.push(Math.round(heat.days[heat.keys[i]].n * 4));
    }
    sig.push(state.markDay || "", state.hoverDay || "", heat.cell);
    sig = sig.join(",");
    if (sig === heatSig) return;
    heatSig = sig;
    var dpr = window.devicePixelRatio || 1;
    var ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, heat.w, heat.h);
    var cell = heat.cell, pitch = heat.pitch;
    var R = Math.max(2, Math.round(cell * 0.22));
    var td = heat.days[TODAY];
    ctx.font = "9px ui-sans-serif, -apple-system, 'Segoe UI', system-ui, sans-serif";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = THEME.text;
    ctx.globalAlpha = 0.45;
    var lastEnd = -99;
    for (var c = 0; c < heat.cols; c++) {
      var first = new Date(heat.start + c * WEEK_MS);
      if (first.getUTCDate() > 7) continue;
      var x = HEAT_GUTTER + c * pitch;
      if (x < lastEnd + 4) continue;
      var lab2 = MONTH_ABBR[first.getUTCMonth()];
      ctx.fillText(lab2, x, HEAT_MONTH_H - 3);
      lastEnd = x + ctx.measureText(lab2).width;
    }
    ctx.globalAlpha = 1;
    if (td) {
      var ax = HEAT_GUTTER + heat.cols * pitch - HEAT_GAP;
      var ay = HEAT_MONTH_H + td.row * pitch + cell / 2;
      ctx.fillStyle = THEME.today;
      ctx.beginPath();
      ctx.moveTo(ax + 2.5, ay);
      ctx.lineTo(ax + HEAT_ARROW_W - 1, ay - 3.5);
      ctx.lineTo(ax + HEAT_ARROW_W - 1, ay + 3.5);
      ctx.closePath();
      ctx.fill();
    }
    var INIT = WEEKDAY_INITIALS;
    ctx.fillStyle = THEME.text;
    ctx.globalAlpha = 0.45;
    for (var r = 0; r < 7; r++) {
      if (INIT[r]) ctx.fillText(INIT[r], 0, HEAT_MONTH_H + r * pitch + cell - 1);
    }
    ctx.globalAlpha = 1;
    for (var i2 = 0; i2 < heat.keys.length; i2++) {
      var d = heat.days[heat.keys[i2]];
      var x2 = HEAT_GUTTER + d.col * pitch, y2 = HEAT_MONTH_H + d.row * pitch;
      ctx.globalAlpha = HEAT_EMPTY_A;
      ctx.fillStyle = THEME.dim;
      heatRect(ctx, x2, y2, cell, cell, R);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (d.n > 4e-3) {
        ctx.save();
        heatRect(ctx, x2, y2, cell, cell, R);
        ctx.clip();
        heatTile(ctx, x2, y2, cell, d.parts);
        ctx.restore();
      }
      if (d.key === state.markDay) {
        ctx.strokeStyle = THEME.today;
        ctx.lineWidth = 1.5;
        heatRect(ctx, x2 - 1, y2 - 1, cell + 2, cell + 2, R + 1);
        ctx.stroke();
      } else if (d.key === state.hoverDay) {
        ctx.strokeStyle = THEME.today;
        ctx.globalAlpha = 0.75;
        ctx.lineWidth = 1;
        heatRect(ctx, x2 - 1, y2 - 1, cell + 2, cell + 2, R + 1);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (d.key === TODAY) {
        ctx.strokeStyle = THEME.today;
        ctx.lineWidth = 1;
        heatRect(ctx, x2 - 1, y2 - 1, cell + 2, cell + 2, R + 1);
        ctx.stroke();
      }
    }
    heatDrawKey(cell, R);
  }
  function heatDrawKey(cell, R) {
    var cv = $("heatkey");
    if (!cv || !cv.getContext) return;
    var anchors = [];
    heat.cuts.concat([heat.nMax]).forEach(function(a) {
      if (anchors.indexOf(a) < 0) anchors.push(a);
    });
    var pitch = cell + 4;
    var dpr = window.devicePixelRatio || 1;
    var w = anchors.length * pitch - 4;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(cell * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(cell * dpr);
      cv.style.width = w + "px";
      cv.style.height = cell + "px";
    }
    var ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, cell);
    var greys = [THEME.neutrals[0], THEME.neutrals[2]];
    for (var i = 0; i < anchors.length; i++) {
      var parts = [];
      for (var j = 0; j < anchors[i]; j++) parts.push({ c: greys[j % 2], w: 1 });
      ctx.save();
      heatRect(ctx, i * pitch, 0, cell, cell, R);
      ctx.clip();
      heatTile(ctx, i * pitch, 0, cell, parts);
      ctx.restore();
    }
    cv.title = anchors.map(function(a) {
      return tr("notes", { count: a });
    }).join("  ·  ");
  }
  function heatRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function heatHit(ev) {
    if (!heat) return null;
    var b = $("heatc").getBoundingClientRect();
    var x = ev.clientX - b.left - HEAT_GUTTER, y = ev.clientY - b.top - HEAT_MONTH_H;
    if (x < 0 || y < 0) return null;
    var c = Math.floor(x / heat.pitch), r = Math.floor(y / heat.pitch);
    if (c < 0 || c >= heat.cols || r < 0 || r > 6) return null;
    if (x - c * heat.pitch > heat.cell || y - r * heat.pitch > heat.cell) return null;
    return heat.days[heatKey(heat.start + c * WEEK_MS + r * DAY_MS)] || null;
  }
  var HEAT_WD = Array.from({ length: 7 }, function(_, i) {
    return formatDate(Date.UTC(2024, 0, i + 1), "weekday");
  });
  function heatShowTip(d) {
    var t = $("htip"), n = Math.round(d.n);
    var by = /* @__PURE__ */ Object.create(null);
    for (var i = 0; i < d.ids.length; i++) {
      if ((alpha[d.ids[i]] || 0) <= 4e-3) continue;
      var g = groupOf(d.ids[i]);
      by[g] = (by[g] || 0) + 1;
    }
    var top = Object.keys(by).sort(function(a, b) {
      return by[b] - by[a];
    }).slice(0, 3);
    var wd = HEAT_WD[(new Date(d.ms).getUTCDay() + 6) % 7];
    setHTML(t, '<div class="t">' + esc(d.key) + " · " + esc(wd) + (d.key === TODAY ? esc(tr("today")) : "") + '</div><div class="m">' + esc(n ? tr("added", { count: n }) : tr("nothingAdded")) + (top.length ? "<br>" + top.map(function(g2) {
      return '<b style="color:' + colorOf(g2) + '">■</b> ' + esc(g2) + " " + by[g2];
    }).join("<br>") : "") + (n ? "<br><i>" + esc(tr("markHint")) + "</i>" : "") + "</div>");
    t.hidden = false;
    var box = t.getBoundingClientRect();
    var host = $("heat").getBoundingClientRect(), cv = $("heatc").getBoundingClientRect();
    var cx = cv.left - host.left + HEAT_GUTTER + d.col * heat.pitch + heat.cell / 2;
    var cy = cv.top - host.top + HEAT_MONTH_H + d.row * heat.pitch;
    t.style.left = Math.max(4, Math.min(cx - box.width / 2, host.width - box.width - 4)) + "px";
    var above = cy - box.height - 8;
    t.style.top = (above >= 2 ? above : cy + heat.cell + 8) + "px";
  }
  function buildHeatmapUI() {
    var cv = $("heatc");
    var setHover = function(key) {
      if (state.hoverDay === key) return;
      state.hoverDay = key;
      heatSig = "";
      renderer.refresh();
    };
    cv.addEventListener("mousemove", function(ev) {
      var d = heatHit(ev);
      if (d) heatShowTip(d);
      else $("htip").hidden = true;
      cv.style.cursor = d && d.n > 4e-3 ? "pointer" : "default";
      setHover(d && d.n > 4e-3 ? d.key : null);
    });
    cv.addEventListener("mouseleave", function() {
      $("htip").hidden = true;
      setHover(null);
    });
    cv.addEventListener("click", function(ev) {
      var d = heatHit(ev);
      if (!d || d.n <= 4e-3) return;
      state.markDay = state.markDay === d.key ? null : d.key;
      heatSig = "";
      renderer.refresh();
    });
    var reflow = function() {
      if (heatRz) WIN.clearTimeout(heatRz);
      heatRz = TIMER(function() {
        heatRz = null;
        var g = heatGeom();
        if (heat && g.cell === heat.cell && g.cols === heat.cols) return;
        heatBuild();
      }, 60);
    };
    if (window.ResizeObserver) {
      var heatRo = new ResizeObserver(reflow);
      heatRo.observe($("heatwrap"));
      onTeardown(function() {
        heatRo.disconnect();
      });
    } else {
      window.addEventListener("resize", reflow);
      onTeardown(function() {
        window.removeEventListener("resize", reflow);
      });
    }
  }
  var DEMO_DONE_TITLE = "vault-graph demo complete";
  var RIBBON_BARS = 26;
  var RIBBON_TRACK = 14;
  var RIBBON_H = RIBBON_BARS + RIBBON_TRACK;
  var GRAB_PX = 6;
  var DRAG_MIN = 3;
  var brushDrag = null;
  var brushSweep = null;
  function drawDateUI() {
    ribW = measureRibbon() || ribW;
    drawRibbon();
    buildYears();
  }
  function buildYears() {
    var host = $("years");
    if (!host) return;
    if (!dateSpan || !dateSpan.years.length) {
      host.textContent = "";
      return;
    }
    var w = ribbonW();
    var span = dateSpan.hi - dateSpan.lo;
    var pitchY = span > 0 ? w * (365.25 * 864e5) / span : w;
    var every = pitchY < 20 ? 2 : 1;
    var cur = null;
    var cf = state.from === null ? dateSpan.lo : state.from;
    var ct = state.to === null ? dateSpan.hi : state.to;
    var ca = new Date(cf), cb = new Date(ct);
    if (ca.getUTCFullYear() === cb.getUTCFullYear() && ca.getUTCMonth() === 0 && ca.getUTCDate() === 1 && (cb.getUTCMonth() === 11 && cb.getUTCDate() === 31 || ct >= dateSpan.hi)) cur = ca.getUTCFullYear();
    var made = [];
    dateSpan.years.forEach(function(yy) {
      if (yy.y % every !== 0) return;
      var at = Math.max(0, Math.min(w, ribbonX(Date.UTC(yy.y, 0, 1), w)));
      var b = DOC.createElement("button");
      b.type = "button";
      b.setAttribute("data-yr", String(yy.y));
      b.setAttribute("aria-pressed", cur === yy.y ? "true" : "false");
      b.title = yy.y + " -- " + tr("notes", { count: yy.n });
      b.style.setProperty("left", Math.round(at) + "px");
      b.textContent = "'" + String(yy.y).slice(2);
      made.push(b);
    });
    host.replaceChildren.apply(host, made);
  }
  function fitCanvas(cv, w, h) {
    var dpr = Math.min(2, WIN.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    cv.style.width = w + "px";
    cv.style.height = h + "px";
    var cx = cv.getContext("2d");
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, w, h);
    return cx;
  }
  function dateRamp(t) {
    return t <= 0 ? css("--dim") : mixHex(css("--surface-2"), css("--accent"), 0.25 + 0.75 * Math.min(1, t));
  }
  function scrubColor() {
    return mixHex(css("--accent"), css("--text-1"), 0.3);
  }
  function rgbaHex(hex, a) {
    var c = toRgb(hex);
    return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")";
  }
  var ribW = 0;
  function measureRibbon() {
    var cv = $("ribbon");
    if (!cv) return 0;
    var keep = cv.style.width;
    cv.style.removeProperty("width");
    var w = cv.getBoundingClientRect().width;
    if (keep) cv.style.setProperty("width", keep);
    return w;
  }
  function ribbonW() {
    if (!ribW) ribW = measureRibbon();
    return ribW || 600;
  }
  function ribbonX(ms, w) {
    var span = dateSpan.hi - dateSpan.lo;
    return span > 0 ? (ms - dateSpan.lo) / span * w : 0;
  }
  function ribbonMs(x, w) {
    return dateSpan.lo + Math.max(0, Math.min(w, x)) / w * (dateSpan.hi - dateSpan.lo);
  }
  function brushEnds() {
    if (brushDrag && brushDrag.pFrom !== void 0) return [brushDrag.pFrom, brushDrag.pTo];
    if (brushSweep !== null) return [dateSpan.lo, brushSweep];
    return [
      state.from === null ? dateSpan.lo : state.from,
      state.to === null ? dateSpan.hi : state.to
    ];
  }
  function winEndNow() {
    if (state.heatEnd !== null) return state.heatEnd;
    return heat ? heat.start + heat.cols * WEEK_MS : heatParse(TODAY);
  }
  function drawRibbon() {
    var cv = $("ribbon");
    if (!cv || !dateSpan) return;
    var w = Math.max(200, ribbonW());
    var cx = fitCanvas(cv, w, RIBBON_H);
    var top = RIBBON_BARS;
    var ms = dateSpan.months, n = ms.length;
    var pitch = w / n;
    for (var i = 0; i < n; i++) {
      var m = ms[i];
      var t = Math.min(1, m.n / dateSpan.nRef);
      var bh = m.n ? Math.max(1.5, (top - 2) * t) : 0;
      cx.fillStyle = m.n ? dateRamp(t) : css("--dim");
      cx.fillRect(i * pitch, top - bh, Math.max(1, pitch - 0.6), bh || 1);
    }
    for (var j = 0; j < n; j++) {
      if (ms[j].m !== 0) continue;
      cx.fillStyle = rgbaHex(css("--text-3"), 0.28);
      cx.fillRect(j * pitch, 0, 1, top);
    }
    var tw = winTrack(w);
    cx.fillStyle = rgbaHex(css("--text-3"), 0.16);
    heatRect(cx, 0, tw.y + tw.h / 2 - 1, w, 2, 1);
    cx.fill();
    var pillW = Math.max(10, tw.x1 - tw.x0);
    cx.fillStyle = scrubColor();
    cx.globalAlpha = brushDrag && brushDrag.mode === "win" ? 1 : 0.86;
    heatRect(cx, tw.x0, tw.y, pillW, tw.h, tw.h / 2);
    cx.fill();
    cx.globalAlpha = 1;
    cx.strokeStyle = rgbaHex(css("--surface-0"), 0.9);
    cx.lineWidth = 1;
    heatRect(cx, tw.x0, tw.y, pillW, tw.h, tw.h / 2);
    cx.stroke();
    var e = brushEnds(), x0 = ribbonX(e[0], w), x1 = ribbonX(e[1], w);
    cx.fillStyle = rgbaHex(css("--surface-0"), 0.72);
    cx.fillRect(0, 0, x0, top);
    cx.fillRect(x1, 0, w - x1, top);
    var col = scrubColor(), rim = rgbaHex(css("--surface-0"), 0.92);
    var gw = 9, gh = Math.max(12, top - 8), gy = (top - gh) / 2;
    [x0, x1].forEach(function(x) {
      var gx = Math.max(0, Math.min(w - gw, x - gw / 2));
      cx.fillStyle = rim;
      cx.fillRect(x - 2.5, 0, 5, top);
      cx.fillStyle = col;
      cx.fillRect(x - 1.5, 0, 3, top);
      heatRect(cx, gx, gy, gw, gh, 3);
      cx.fill();
      cx.strokeStyle = rim;
      cx.lineWidth = 1;
      heatRect(cx, gx, gy, gw, gh, 3);
      cx.stroke();
      cx.fillStyle = rim;
      cx.fillRect(gx + gw / 2 - 2, gy + gh / 2 - 3, 1, 6);
      cx.fillRect(gx + gw / 2 + 1, gy + gh / 2 - 3, 1, 6);
    });
  }
  function rebuildBand() {
    var endMs = state.heatEnd === null ? heatParse(TODAY) : state.heatEnd;
    var wantStart = heatMonday(endMs) - ((heat ? heat.cols : HEAT_WEEKS) - 1) * WEEK_MS;
    var moved = !heat || heat.start !== wantStart;
    if (moved) heatBuild();
    drawDateUI();
    if (moved) heatDraw();
  }
  function winTrack(w) {
    var span = (heat ? heat.cols : HEAT_WEEKS) * WEEK_MS;
    var end = winEndNow();
    return {
      x0: ribbonX(end - span, w),
      x1: ribbonX(end, w),
      y: RIBBON_BARS + 2,
      h: RIBBON_TRACK - 5
    };
  }
  function inWinTrack(y) {
    return y >= RIBBON_BARS && y < RIBBON_BARS + RIBBON_TRACK;
  }
  function winSpan() {
    return (heat ? heat.cols : HEAT_WEEKS) * WEEK_MS;
  }
  function clampWinEnd(ms) {
    var todayMs = heatParse(TODAY);
    var lo = dateSpan.lo + winSpan();
    return Math.max(Math.min(ms, todayMs), Math.min(lo, todayMs));
  }
  function winEndCentred(ms) {
    return clampWinEnd(ms + winSpan() / 2);
  }
  function brushHit(x, w, y) {
    if (y !== void 0 && inWinTrack(y)) return "win";
    var e = brushEnds(), x0 = ribbonX(e[0], w), x1 = ribbonX(e[1], w);
    var d0 = Math.abs(x - x0), d1 = Math.abs(x - x1);
    if (d0 <= GRAB_PX || d1 <= GRAB_PX) return d0 <= d1 ? "from" : "to";
    if (x > x0 && x < x1) {
      return state.from === null && state.to === null ? "new" : "body";
    }
    return "new";
  }
  function showRTip(x, text) {
    var t = $("rtip"), rib = $("ribbon"), band = $("heat");
    if (!t || !rib || !band) return;
    setHTML(t, esc(text));
    t.hidden = false;
    var bb = band.getBoundingClientRect(), rb = rib.getBoundingClientRect();
    var tb = t.getBoundingClientRect();
    var left = Math.max(4, Math.min(bb.width - tb.width - 4, rb.left - bb.left + x - tb.width / 2));
    t.style.left = left + "px";
    t.style.top = rb.top - bb.top - tb.height - 3 + "px";
  }
  function hideRTip() {
    var t = $("rtip");
    if (t) t.hidden = true;
  }
  function isoDay(ms) {
    return new Date(ms).toISOString().slice(0, 10);
  }
  function winLabel() {
    if (!heat) return "";
    return isoDay(heat.start) + "  →  " + isoDay(heat.start + heat.cols * WEEK_MS - DAY_MS);
  }
  function buildDateUI() {
    var rib = $("ribbon");
    if (!rib) return;
    var pend = null, pendRaf = 0;
    var flush = function() {
      pendRaf = 0;
      var f = pend;
      pend = null;
      if (f) f();
    };
    var onFrame = function(fn) {
      pend = fn;
      if (!pendRaf) pendRaf = RAF(flush);
    };
    onTeardown(function() {
      if (pendRaf) {
        WIN.cancelAnimationFrame(pendRaf);
        pendRaf = 0;
      }
    });
    $("rangeall").onclick = function() {
      state.from = null;
      state.to = null;
      state.heatEnd = null;
      heatBuild();
      applyRange();
      heatDraw();
    };
    var fieldMs = function(el) {
      var v = el && el.value;
      if (!v) return null;
      var t = heatParse(v);
      return isFinite(t) ? t : null;
    };
    ["from", "to"].forEach(function(which) {
      var el = $(which);
      if (!el) return;
      el.onchange = function() {
        setRangeMs(fieldMs($("from")), fieldMs($("to")));
      };
    });
    var xOf = function(ev) {
      return ev.clientX - rib.getBoundingClientRect().left;
    };
    var yOf = function(ev) {
      return ev.clientY - rib.getBoundingClientRect().top;
    };
    rib.addEventListener("pointerdown", function(ev) {
      if (!dateSpan) return;
      var w = ribbonW(), x = xOf(ev), mode = brushHit(x, w, yOf(ev)), e = brushEnds();
      brushDrag = {
        mode,
        x0: ev.clientX,
        moved: false,
        // For an edge drag the OTHER end is the anchor and does not move. For a
        // body drag both ends move together, so both originals are kept.
        anchor: mode === "from" ? e[1] : e[0],
        from0: e[0],
        to0: e[1],
        grab: ribbonMs(x, w),
        winEnd0: heat ? heat.start + heat.cols * WEEK_MS : 0
      };
      try {
        rib.setPointerCapture(ev.pointerId);
      } catch {
      }
      rib.setAttribute("data-grab", mode === "win" ? "moving" : mode === "body" ? "moving" : "edge");
      if (mode === "win") {
        state.heatEnd = winEndCentred(ribbonMs(x, w));
        rebuildBand();
        showRTip(x, winLabel());
      }
    });
    rib.addEventListener("pointermove", function(ev) {
      if (!brushDrag) {
        if (dateSpan) {
          var x = xOf(ev), w2 = ribbonW(), m = brushHit(x, w2, yOf(ev));
          if (m === "win") rib.setAttribute("data-grab", "body");
          else if (m === "from" || m === "to") rib.setAttribute("data-grab", "edge");
          else if (m === "body") rib.setAttribute("data-grab", "body");
          else rib.removeAttribute("data-grab");
          showRTip(x, m === "win" ? winLabel() : isoDay(ribbonMs(x, w2)));
        }
        return;
      }
      if (Math.abs(ev.clientX - brushDrag.x0) > DRAG_MIN) brushDrag.moved = true;
      if (!brushDrag.moved) return;
      var w = ribbonW(), here = ribbonMs(xOf(ev), w), lo, hi, follow;
      if (brushDrag.mode === "win") {
        var wx = xOf(ev);
        onFrame(function() {
          if (!brushDrag) return;
          state.heatEnd = winEndCentred(here);
          rebuildBand();
          showRTip(wx, winLabel());
        });
        return;
      }
      if (brushDrag.mode === "body") {
        var d = here - brushDrag.grab;
        var width = brushDrag.to0 - brushDrag.from0;
        lo = Math.max(dateSpan.lo, Math.min(dateSpan.hi - width, brushDrag.from0 + d));
        hi = lo + width;
        follow = hi;
      } else if (brushDrag.mode === "from" || brushDrag.mode === "to") {
        lo = Math.min(brushDrag.anchor, here);
        hi = Math.max(brushDrag.anchor, here);
        follow = here;
      } else {
        lo = Math.min(brushDrag.grab, here);
        hi = Math.max(brushDrag.grab, here);
        follow = here;
      }
      var mode = brushDrag.mode;
      brushDrag.pFrom = lo;
      brushDrag.pTo = hi;
      onFrame(function() {
        if (!brushDrag) return;
        showRTip(
          ribbonX(follow, w),
          mode === "body" ? isoDay(lo) + "  →  " + isoDay(hi) : isoDay(follow)
        );
        drawDateUI();
        var el = $("rangenote");
        if (el) el.textContent = isoDay(lo) + "  →  " + isoDay(hi);
      });
    });
    var endDrag = function(ev) {
      if (!brushDrag) return;
      var d = brushDrag;
      brushDrag = null;
      rib.removeAttribute("data-grab");
      hideRTip();
      try {
        rib.releasePointerCapture(ev.pointerId);
      } catch {
      }
      if (d.mode === "win") return;
      if (d.moved && d.pFrom !== void 0) {
        state.from = d.pFrom <= dateSpan.lo ? null : d.pFrom;
        state.to = d.pTo >= dateSpan.hi ? null : d.pTo;
        applyRange();
      } else {
        rangeChrome();
      }
    };
    rib.addEventListener("pointerup", endDrag);
    rib.addEventListener("pointercancel", endDrag);
    rib.addEventListener("pointerleave", function() {
      if (!brushDrag) hideRTip();
    });
    var yrHost = $("years");
    var hoverYear = function(yr) {
      if (state.hoverYear === yr) return;
      state.hoverYear = yr;
      if (renderer) renderer.refresh();
    };
    if (yrHost) {
      var yrOf = function(ev) {
        var b = ev.target && ev.target.closest && ev.target.closest("button[data-yr]");
        return b ? b.getAttribute("data-yr") : null;
      };
      yrHost.addEventListener("click", function(ev) {
        var yr = yrOf(ev);
        if (yr === null) return;
        state.hoverYear = null;
        setRangeMs(Date.UTC(+yr, 0, 1), Date.UTC(+yr, 11, 31));
      });
      yrHost.addEventListener("pointerover", function(ev) {
        hoverYear(yrOf(ev));
      });
      yrHost.addEventListener("pointerout", function(ev) {
        if (!ev.relatedTarget || !yrHost.contains(ev.relatedTarget)) hoverYear(null);
      });
    }
    var onSlot = function() {
      var w = measureRibbon();
      if (w && Math.abs(w - ribW) < 0.5) return;
      ribW = w;
      drawDateUI();
    };
    if (WIN.ResizeObserver) {
      var slotRo = new WIN.ResizeObserver(onSlot);
      slotRo.observe($("heat"));
      onTeardown(function() {
        slotRo.disconnect();
      });
    } else {
      WIN.addEventListener("resize", onSlot);
      onTeardown(function() {
        WIN.removeEventListener("resize", onSlot);
      });
    }
    applyRange();
  }
  function wantWedgeDebug() {
    var q = String(WIN.location ? WIN.location.search : "") + " " + String(WIN.location ? WIN.location.hash : "");
    if (/(^|[?&#])nowedges\b/.test(q)) return false;
    if (/(^|[?&#])wedges\b/.test(q)) return true;
    return !!(DATA && DATA.dev);
  }
  function restOn() {
    return /(^|[?&#])rest\b/.test(String(location.search) + " " + String(location.hash));
  }
  function rowArcOn() {
    return /(^|[?&#])rowarc/.test(String(location.search) + " " + String(location.hash));
  }
  function demoOn() {
    return /(^|[?&#])demo\b/.test(String(location.search) + " " + String(location.hash));
  }
  function demoBusy() {
    return !!(play || cascadeRun || anim || hoverRaf || hlRaf);
  }
  function demoGroup(spec) {
    var names = order[state.dim] || [];
    if (!names.length) return null;
    var bySize = names.slice().sort(function(a, b) {
      return (counts[b] || 0) - (counts[a] || 0);
    });
    if (/^#\d+$/.test(spec)) return bySize[parseInt(spec.slice(1), 10) - 1] || null;
    for (var i = 0; i < names.length; i++) {
      if (names[i].indexOf(spec) === 0) return names[i];
    }
    return bySize[0];
  }
  function demoFind(kind, arg) {
    if (kind === "id") return $(arg);
    if (kind === "stage") {
      var stageEl = $("graph");
      if (!stageEl) return null;
      var sb = stageEl.getBoundingClientRect();
      var f = arg === "centre" || !arg ? [0.5, 0.5] : String(arg).split(",").map(Number);
      return demoPoint(
        sb.left + sb.width * f[0],
        sb.top + sb.height * f[1],
        2,
        2,
        "stage " + (arg || "centre")
      );
    }
    if (kind === "brush") return demoRibbonPoint(arg);
    if (kind === "eye" || kind === "group") {
      var g = demoGroup(arg);
      if (!g) return null;
      var attr = kind === "eye" ? "data-eye" : "data-g";
      var all = $("legend").querySelectorAll("[" + attr + "]");
      for (var i = 0; i < all.length; i++) {
        if (all[i].getAttribute(attr) === g) return all[i];
      }
      return null;
    }
    if (kind === "sub") {
      var slash = arg.indexOf("/");
      var g2 = demoGroup(arg.slice(0, slash)), nm = arg.slice(slash + 1);
      if (!g2) return null;
      var subs2 = subOrder[g2] || [];
      var k2 = subs2.indexOf(nm);
      if (k2 < 0) k2 = subs2.length ? 0 : -1;
      if (k2 < 0) return null;
      var rows = $("legend").querySelectorAll("[data-hsub]");
      for (var j = 0; j < rows.length; j++) {
        if (rows[j].getAttribute("data-hsub") !== g2) continue;
        var idx = rows[j].getAttribute("data-idx").split(",");
        if (idx.indexOf(String(k2)) >= 0) return rows[j];
      }
      return null;
    }
    if (kind === "twisty") {
      var gt = demoGroup(arg);
      if (!gt) return null;
      var tws = $("legend").querySelectorAll("[data-tw]");
      for (var t = 0; t < tws.length; t++) {
        if (tws[t].getAttribute("data-tw") === gt) return tws[t];
      }
      return null;
    }
    if (kind === "only") {
      var row = demoFind("group", arg);
      return row ? row.querySelector(".only") : null;
    }
    if (kind === "swatch") {
      var cut = arg.indexOf("/");
      var gsw = demoGroup(arg.slice(0, cut)), key = arg.slice(cut + 1);
      if (!gsw) return null;
      var sw = $("setbody").querySelectorAll(".swatch");
      for (var s = 0; s < sw.length; s++) {
        if (sw[s].getAttribute("data-fc") === gsw && sw[s].getAttribute("data-key") === key) return sw[s];
      }
      return null;
    }
    if (kind === "year") {
      var yh = $("years");
      if (!yh || !dateSpan) return null;
      var chips = [].slice.call(yh.querySelectorAll("button[data-yr]"));
      if (!chips.length) return null;
      var have = /* @__PURE__ */ Object.create(null);
      dateSpan.years.forEach(function(yy) {
        have[String(yy.y)] = yy.n;
      });
      var pickY = null, bestN = -1;
      chips.forEach(function(c) {
        var y = c.getAttribute("data-yr");
        if (arg && /^\d{4}$/.test(arg)) {
          if (y === arg) pickY = c;
          return;
        }
        var n = have[y] || 0;
        if (n > bestN) {
          bestN = n;
          pickY = c;
        }
      });
      if (!pickY || !arg && bestN <= 0) return null;
      pickY.demoLabel = "year " + pickY.getAttribute("data-yr") + " (" + (have[pickY.getAttribute("data-yr")] || 0) + " notes)";
      return pickY;
    }
    if (kind === "note") return demoNoteRect(arg);
    if (kind === "day") return demoCellRect(heat && heat.days[arg]);
    if (kind === "busiest") {
      if (!heat) return null;
      var ds = [];
      for (var kk in heat.days) if (heat.days[kk].n > 4e-3) ds.push(heat.days[kk]);
      ds.sort(function(a, b) {
        return b.n - a.n;
      });
      return demoCellRect(ds[Math.max(1, parseInt(arg, 10) || 1) - 1]);
    }
    return null;
  }
  function demoNoteRect(prefix) {
    var g = demoGroup(prefix);
    if (!g || !renderer) return null;
    var org = $("graph").getBoundingClientRect();
    var pts = [], maxR = 0;
    graph.forEachNode(function(id, a) {
      if ((alpha[id] || 0) < 0.5) return;
      var v = renderer.graphToViewport({ x: a.x, y: a.y });
      v = { x: v.x + org.left, y: v.y + org.top };
      var r = renderer.scaleSize ? renderer.scaleSize(dotPx(a.size, id)) : dotPx(a.size, id);
      if (r > maxR) maxR = r;
      pts.push({ id, x: v.x, y: v.y, r, mine: a.folder === g, label: a.label });
    });
    var best = null, bestGap = -1;
    for (var i = 0; i < pts.length; i++) {
      if (!pts[i].mine) continue;
      var gap = Infinity;
      for (var j = 0; j < pts.length; j++) {
        if (i === j) continue;
        var dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y;
        var d2 = dx * dx + dy * dy;
        if (d2 < gap) gap = d2;
      }
      if (gap > bestGap) {
        bestGap = gap;
        best = pts[i];
      }
    }
    if (!best) return null;
    var box = Math.max(6, best.r * 1.5);
    return {
      left: best.x - box / 2,
      top: best.y - box / 2,
      width: box,
      height: box,
      // `expect` lets the driver confirm afterwards that the hover landed where it aimed.
      // The title is logged because it is on camera anyway -- and the storyboard aims only
      // at date-titled folders, which is what makes that safe.
      expect: best.id,
      gap: Math.round(Math.sqrt(bestGap) * 10) / 10,
      demoLabel: "note " + best.label
    };
  }
  function demoCellRect(d) {
    if (!d || !heat) return null;
    var b = $("heatc").getBoundingClientRect();
    return {
      left: b.left + HEAT_GUTTER + d.col * heat.pitch,
      top: b.top + HEAT_MONTH_H + d.row * heat.pitch,
      width: heat.cell,
      height: heat.cell,
      demoLabel: "heatmap " + d.key + " (" + Math.round(d.n) + " notes)"
    };
  }
  function demoPoint(cx, cy, w, h, label) {
    return {
      getBoundingClientRect: function() {
        return { left: cx - w / 2, top: cy - h / 2, width: w, height: h };
      },
      demoLabel: label
    };
  }
  function demoRibbonPoint(which) {
    var rib = $("ribbon");
    if (!rib || !dateSpan) return null;
    var b = rib.getBoundingClientRect();
    var w = b.width;
    if (which === "window") {
      var t = winTrack(w);
      return demoPoint(b.left + (t.x0 + t.x1) / 2, b.top + t.y + t.h / 2, 8, 8, "band window");
    }
    var e = brushEnds();
    var x = ribbonX(which === "to" ? e[1] : e[0], w);
    x = Math.max(2, Math.min(w - 2, x));
    return demoPoint(
      b.left + x,
      b.top + RIBBON_BARS / 2,
      8,
      8,
      which === "to" ? "range end" : "range start"
    );
  }
  function demoWhere(kind, arg) {
    var el = demoFind(kind, arg);
    if (!el) return null;
    if (el.scrollIntoView) el.scrollIntoView({ block: "nearest", inline: "nearest" });
    var b = el.getBoundingClientRect ? el.getBoundingClientRect() : el;
    if (!b.width || !b.height) return null;
    return {
      x: Math.round(b.left + b.width / 2),
      y: Math.round(b.top + b.height / 2),
      w: Math.round(b.width),
      h: Math.round(b.height),
      expect: el.expect || null,
      // How much clear space the aim actually had, when the target knows. Reported rather
      // than asserted: the driver verifies the hit itself, and this is the number that
      // explains a miss.
      gap: el.gap != null ? el.gap : null,
      // Truncated: a control's `title` is help text, not a name -- Refresh's runs to
      // 180 characters and swamped the driver's log line for that beat.
      label: (el.demoLabel || el.getAttribute && (el.getAttribute("title") || el.id) || kind + " " + arg).slice(0, 44)
    };
  }
  function demoMode() {
    return [
      /* --- 1. the vault, growing --------------------------------------- */
      // The intro is a BEAT, not the page's own boot animation -- see the `?demo` branch
      // at the bottom of this file. Refresh is the real control for "replay it", so the
      // demo presses it rather than calling playTimeline() behind the scenes.
      //
      // It also shows the STRIP now: the intro sweeps the range end from one end of the
      // ribbon to the other, with the date under the handle, so this one beat says both
      // "here is the vault" and "here is the control that scrubs it". Which is why the act
      // that picks that handle up by hand comes next but one.
      { settle: true, why: "start from a disc at rest" },
      { click: true, target: ["id", "refresh"], why: "replay the intro on camera" },
      { settle: true, why: "the vault grows from its first note to now, and the range end sweeps with it" },
      /* --- 2. one note -------------------------------------------------- */
      // Hovering a note names it, lifts it, and lights its links while the rest of the
      // disc recedes. The FOLDERS here are chosen, not incidental: daily notes and
      // weekly reviews are titled by date, so the label that appears on camera carries
      // no personal information -- unlike a note in 03 - Resources / People.
      // "04"/"05" resolve by prefix on a PARA-ish vault and fall back to the largest
      // group elsewhere. Both are date-titled folders on the vaults this is recorded
      // against -- see the note on demoNoteRect.
      //
      // BEFORE ANY FILTER RUNS, which is why this act moved up past the legend as well as
      // past the ribbon: demoNoteRect picks the most ISOLATED visible note, and the more
      // the disc has been thinned the further that aim drifts from a typical note.
      { hover: true, target: ["note", "04"], why: "hover a daily note" },
      { hover: true, target: ["note", "05"], why: "hover a meeting note" },
      /* --- 3. the timeline ---------------------------------------------- */
      // The strip under the band carries every month of the vault, and it is the timeline:
      // two handles that are the filter, a pill below them for the 52 weeks the grid above
      // is drawing, and a chip per year. Moved up from LAST -- the sidebar's rank slider is
      // gone and this is the only timeline now, so it belongs beside the intro that has
      // just swept it rather than after the preference panel.
      //
      // The `to` handle first, and deliberately the same one the intro moved: the intro
      // showed it travelling, this shows a hand doing it. The disc waits for the release on
      // each of these, by design -- a drag repaints one small canvas and the filter lands
      // once, when the button comes up.
      { drag: [-320, 0], target: ["brush", "to"], why: "pull the range end back by hand -- the handle the intro just swept" },
      { settle: true, why: "let the disc thin out" },
      { drag: [200, 0], target: ["brush", "from"], why: "...and bring the range start forward" },
      { settle: true, why: "let it thin further" },
      // THE YEAR CHIPS, which have never been in the demo. Hover haloes that year's notes
      // wherever they landed; clicking sets the range to that calendar year, and the chip
      // reads pressed. "busiest" picks the fullest year that has a chip, so the hover
      // always lights something -- see demoFind.
      { hover: true, target: ["year", "busiest"], why: "hover a year to find it on the disc" },
      { click: true, target: ["year", "busiest"], why: "...and click it to filter to that year" },
      { settle: true, why: "let the year land" },
      // The band's window, moved on its own. The range above stays exactly where it was --
      // which is most of what this act is for: they are two instruments, not one.
      { drag: [-260, 0], target: ["brush", "window"], why: "slide the heatmap window back on its own" },
      { settle: true, why: "let the band redraw" },
      { drag: [170, 0], target: ["brush", "window"], why: "...and forward again" },
      { settle: true, why: "let the band redraw" },
      // Clear it, so everything after this runs on the whole vault. Also puts the window
      // back, which is what makes the `busiest` targets in the next act land on cells that
      // are actually on screen.
      { click: true, target: ["id", "rangeall"], why: "clear the date range" },
      { settle: true, why: "let the whole vault come back" },
      /* --- 4. the heatmap ----------------------------------------------- */
      // Hovering a day haloes the notes added that day, wherever they landed on the disc.
      // Ranked by what is VISIBLE rather than by date, so this works on any vault.
      { hover: true, target: ["busiest", "1"], why: "hover the busiest day" },
      { hover: true, target: ["busiest", "2"], why: "...and the next" },
      { hover: true, target: ["busiest", "3"], why: "...and the next" },
      // AND CLICKING KEEPS IT. This is what replaced the sidebar's "Mark today" in 1.7.0:
      // a picked day's notes are recoloured to the neutral extreme as well as haloed, and
      // it stays when the pointer leaves. Clicking today's square -- the last cell of the
      // grid -- is the whole of what that button did.
      //
      // The busiest day rather than today, because today is allowed to hold no notes and a
      // beat that marks nothing reads as a mis-click. Clicked twice, so nothing is left
      // marked for the acts below.
      { click: true, target: ["busiest", "1"], why: "click a day to keep it marked -- recoloured, haloed, nothing moved" },
      { settle: true, why: "let the mark ramp in" },
      { click: true, target: ["busiest", "1"], why: "...and click again to let it go" },
      { settle: true, why: "let it ramp back" },
      /* --- 5. folders --------------------------------------------------- */
      // Hiding: the wedges reallocate and the disc stays a full circle.
      { click: true, target: ["eye", "04"], why: "hide a folder -- the wedges reallocate" },
      { settle: true, why: "let the wedges reallocate" },
      // And `only`, which is the fastest way to answer "where does one folder live".
      // SAFE HERE because nothing has been unfolded yet: see the note at the top about the
      // 97px row shift that soloing an unfolded legend causes.
      { click: true, target: ["only", "08"], why: "solo a single folder" },
      { settle: true, why: "let everything else recede" },
      { click: true, target: ["id", "allon"], why: "show everything again" },
      { settle: true, why: "let the whole disc come back" },
      /* --- 6. subfolders ------------------------------------------------ */
      // The tree starts folded, so getting to a subfolder means opening its folder first.
      // That is the honest sequence and it is worth showing: the disc already draws 03's
      // sub-wedges, and this is where the legend admits they are there. It is also
      // load-bearing -- the row the next beats aim at does not exist until this has run.
      { click: true, target: ["twisty", "03"], why: "unfold a folder to reach its subfolders" },
      // HOVER FIRST, and at both levels. It is the cheaper question and the one you would
      // try first: a halo, with nothing hidden and no wedge moved.
      { hover: true, target: ["group", "01"], why: "hover a folder to find it on the disc" },
      { hover: true, target: ["sub", "03/People"], why: "...and one subfolder inside it" },
      // Then the click, which is the same question answered permanently: highlighting is
      // a SEPARATE axis from visibility -- the whole point of the eye being its own
      // control -- and on a subfolder that owns a sub-wedge it moves as a block rather
      // than only being ringed. Hover haloes; a click also pushes. Shown back to back so
      // the difference is visible rather than asserted.
      { click: true, target: ["sub", "03/People"], why: "click it instead: haloed AND pushed out" },
      { settle: true, why: "let the sub-wedge push out" },
      { click: true, target: ["sub", "03/People"], why: "...and let it back down" },
      { settle: true, why: "let it settle back" },
      { click: true, target: ["twisty", "03"], why: "fold the subfolders away again" },
      /* --- 7. the camera ------------------------------------------------ */
      // Zoom in a few notches rather than one. One notch is a fifth now, which is the point
      // -- it is a scroll and not a teleport -- and a single notch on camera looks like
      // nothing happened.
      { wheel: 4, target: ["stage", "0.42,0.40"], why: "zoom in, a fifth per notch" },
      { settle: true, why: "let the last notch land" },
      // Then pan, which is only possible now that the disc is not pinned to the middle. Held
      // button the whole way, or the page sees a click and a release with nothing between.
      { drag: [190, 110], target: ["stage", "0.55,0.45"], why: "drag the disc around" },
      { settle: true, why: "let the pan settle" },
      // Two ways back, both shown, because the button is discoverable and the double-click is
      // faster once you know it.
      { dblclick: true, target: ["stage", "centre"], why: "double-click anywhere to reset" },
      { settle: true, why: "let the view come back" },
      { wheel: 3, target: ["stage", "0.60,0.55"], why: "zoom in again, to have something to reset" },
      { settle: true, why: "let it land" },
      { click: true, target: ["id", "reset"], why: "...and the reset button in the corner" },
      { settle: true, why: "let the view come back" },
      /* --- 8. colours --------------------------------------------------- */
      // LAST on purpose. It is a preference panel, and it was landing before the timeline.
      // The gear has to come first regardless -- the panel's swatches do not exist in the
      // DOM until buildSettings has run, so the `swatch` targets below resolve to nothing
      // without this beat. Two folders are recoloured rather than one, because one swatch
      // click looks like a highlight and two look like a choice; and the second is a grey,
      // which is the answer to "can a folder recede on purpose" that the archives rule
      // only implies.
      { click: true, target: ["id", "gear"], why: "open the settings panel" },
      { click: true, target: ["swatch", "01/g8"], why: "give a folder a colour of its own" },
      { settle: true, why: "the disc repaints -- no relayout, nothing moves" },
      { click: true, target: ["swatch", "03/g11"], why: "...and let another one go grey" },
      { settle: true, why: "let the second repaint land" },
      { click: true, target: ["id", "fcreset"], why: "put every folder back to automatic" },
      { settle: true, why: "let the palette snap back" },
      { click: true, target: ["id", "gear"], why: "close the panel" },
      // Pointer out of the way, so the last frame is the disc rather than a hover state
      // left behind by the last click.
      { park: true, why: "leave the final frame clean" }
    ];
  }
  var demoApi = {
    on: demoOn,
    doneTitle: DEMO_DONE_TITLE,
    storyboard: demoMode,
    busy: demoBusy,
    /**
     * WHICH of the five things busy() ors together is still running.
     *
     * busy() answers "is anything moving", which is the right question for a driver deciding
     * whether to act. It is the wrong question for a driver that has GIVEN UP waiting: then
     * the only useful thing to know is what it was waiting for, and a boolean cannot say.
     * Every "settle timed out" before this was a guess between five candidates.
     */
    busyWhy: function() {
      return {
        play: !!play,
        cascade: !!cascadeRun,
        anim: !!anim,
        hover: !!hoverRaf,
        highlight: !!hlRaf
      };
    },
    where: demoWhere,
    // What is hovered right now. The driver compares this against a target's `expect`
    // after a hover beat: aiming at a dot is only as good as the hit-test agreeing, and
    // a silent miss puts the wrong note's NAME on camera.
    hovered: function() {
      return state.hovered;
    },
    // Called by the driver when the last beat lands. The title is the signal on
    // purpose: a screen recorder outside the browser can poll a window title with no
    // debugging port of its own, no extension and nothing injected.
    finish: function(ms, trace) {
      window.__vgDemoDone = { ms, trace: trace || [] };
      DOC.title = DEMO_DONE_TITLE;
      return true;
    }
  };
  var initTimer = WIN.setTimeout(function() {
    initTimer = 0;
    if (dead) return;
    makeRenderer();
    API = window.__vg = {
      graph,
      state,
      // Re-read the palette from CSS. Called once at init, and again by a
      // host whose theme changed: THEME is a snapshot, so without this a
      // theme flip restyles the DOM and leaves every canvas colour behind.
      readTheme,
      get renderer() {
        return renderer;
      },
      ringsLayout,
      visible,
      groupOf,
      alpha,
      cascade,
      syncAlpha,
      // The lazy-edge seam, exposed for the probes: a test that wants to know
      // whether hover materialisation works should drive the same function the
      // pointer does, not re-implement it.
      syncLazyEdges,
      get lazyEdges() {
        return lazyEdges;
      },
      // The page's own definition of unlinked. A check that re-derives it from
      // graph.degree gets a different answer in a budgeted vault, where a note
      // whose links were all trimmed has degree 0 and is not unlinked at all.
      isOrphan,
      // The wedge overlay, and the numbers it draws. wedgeEdges() is the honest
      // answer to "where is this wedge", in the same screen-angle convention as
      // a node's atan2 -- a probe that re-derives it from lastStart is working in
      // sweep space and off by the half-gap rotation.
      wedgeDebug,
      wedgeEdges,
      // The locked band radii, in graph units -- what the boundary rays are
      // pinned at, and the number a unit slip in it silently disables.
      bandRef: function() {
        return geomLock ? geomLock.bandR : null;
      },
      // Every line the overlay draws, with its angle at one radius: the only way
      // to tell a line that is misplaced from a line that is missing.
      wedgeTrace: function(rLattice) {
        DBG.trace = [];
        DBG.traceR = rLattice;
        drawWedgeDebug();
        var out = DBG.trace;
        DBG.trace = null;
        return out;
      },
      // The raw captured cells, for diagnosing what the overlay drew: one entry
      // per CELL, which is one per sub-wedge, not one per folder.
      wedgeCells: function() {
        return (DBG.cells || []).map(function(c) {
          return {
            g: c.g,
            k: c.k,
            band: c.inner ? "i" : "o",
            seams: c.seams,
            f0: c.f0,
            f1: c.f1,
            pLead: c.pLead,
            pTrail: c.pTrail,
            n: (c.ids || []).length
          };
        });
      },
      // The two terms a wedge edge is made of, so a probe can decompose a
      // measured swing instead of guessing which one moved.
      seamDeg: function(bk) {
        return bandOf(bk).gapDeg || 0;
      },
      seamNB: function(bk) {
        return (bandOf(bk).nG || 0) + (bandOf(bk).nSub || 0);
      },
      clearAlpha,
      buildWedgePlan,
      // Both added after wanting them from a test page: applyLayout to
      // settle without waiting on rAF (which a hidden tab throttles,
      // making a working animation look like a no-op), and
      // isHighlighted to check the predicate directly.
      applyLayout,
      isHighlighted,
      // Logo internals: placeLogo has to be callable directly, because
      // refresh() only schedules a render and a tab that is not being
      // composited never runs one -- so testing the mark through the
      // renderer silently measures a stale DOM.
      placeLogo,
      ringColors,
      // Folder colours, for the two settings UIs and for the suite. The
      // setter repaints rather than rebuilds -- colour is not an input to
      // the layout, and an override must not be able to move a node.
      palette: paletteInfo,
      groupOrder: function() {
        return (order[state.dim] || []).slice();
      },
      groupCount: function(g) {
        return counts[g] || 0;
      },
      colorOf,
      // The slot a group is ON, which is not derivable from its position any
      // more: archives are skipped in the rotation, and sit on no slot at
      // all. "" means exactly that.
      slotOf: function(g) {
        return groupSlot[g] || "";
      },
      isArchiveGroup,
      get folderColors() {
        return Object.assign(/* @__PURE__ */ Object.create(null), folderColors);
      },
      setFolderColors: applyFolderColors,
      // Visibility DEFAULTS. Setting these does not move the live filter --
      // the host is expected to apply them, which is what setHiddenDefaults
      // is for.
      get folderShown() {
        return Object.assign(/* @__PURE__ */ Object.create(null), folderShown);
      },
      setFolderShown: applyFolderShown,
      // The saved default, applied live. Mirrors setFolderShown: the host owns
      // the store and this owns the camera.
      setPanEnabled: function(v) {
        return setPan(v !== false, false);
      },
      get panEnabled() {
        return panEnabled;
      },
      hiddenByDefault,
      // Push the defaults into the live filter and repaint. This is the
      // "and now show it" half, kept separate so loading saved settings at
      // boot cannot be confused with a person clicking an eye.
      applyHiddenDefaults: function() {
        seedHidden();
        buildLegend();
        cascade(null, { colToggle: true });
      },
      // The band, for the same reason placeLogo is exposed: it paints
      // from afterRender, so a tab that is not being composited never
      // repaints it and testing through the renderer measures a stale
      // canvas.
      heatBuild,
      heatDraw,
      get heat() {
        return heat;
      },
      // Live, for the same reason radialEase and subGap are: the cell
      // size trades how legible the mosaic inside one square is against
      // how much of the stage the band takes from the disc, and that is
      // a looking-at-it decision, not a derivable one. The cap is what
      // moves; the floor and the width still decide the actual size, so
      // a narrow window is unaffected.
      get heatCell() {
        return HEAT_CELL_MAX;
      },
      set heatCell(v) {
        HEAT_CELL_MAX = Math.max(HEAT_CELL_MIN, +v || HEAT_CELL_MAX);
        heatBuild();
      },
      heatReport: function() {
        if (!heat) return "not built";
        heatCompute();
        var lv = [0, 0, 0, 0, 0], nz = 0, top = null;
        heat.keys.forEach(function(k) {
          var d = heat.days[k];
          if (d.n <= 4e-3) return;
          nz++;
          lv[heatLevel(d.n)]++;
          if (!top || d.n > top.n) top = { day: k, n: Math.round(d.n) };
        });
        var out = {
          cell: heat.cell,
          cols: heat.cols,
          canvas: heat.w + "x" + heat.h,
          cuts: heat.cuts,
          nMax: heat.nMax,
          daysWithNotes: nz,
          byLevel: lv,
          blocksAtBusiest: heat.days[top ? top.day : ""] ? heat.days[top.day].parts.length : 0,
          pxPerNoteAtBusiest: top ? +(heat.cell * heat.cell / top.n).toFixed(2) : null,
          busiest: top,
          inWindow: heat.keys.reduce(function(a, k) {
            return a + heat.days[k].ids.length;
          }, 0),
          earlier: heat.before,
          later: heat.after,
          undated: heat.undated,
          markDay: state.markDay,
          hoverDay: state.hoverDay
        };
        return out;
      },
      bandColors,
      outerPresence,
      get planMs() {
        return planMs;
      },
      get fullRing() {
        return fullRing;
      },
      set fullRing(v) {
        fullRing = v;
      },
      get timeScale() {
        return TIME_SCALE;
      },
      set timeScale(v) {
        TIME_SCALE = +v > 0 ? +v : 1;
      },
      // Spacing knobs, live. Same motive as timeScale: these three
      // trade edge collisions against interior ones against how much
      // whitespace the disc carries, and that balance is only findable
      // by measuring, not by reasoning. Setting any of them needs
      // bandLock cleared, since pads feed the row counts.
      // How far a note closes the gap to its target RADIUS per frame.
      // 1 = follow exactly. Below 1 it smooths a row-count TICK, which
      // the code above wrongly assumed no longer existed. Live, so it
      // can be swept against the probe.
      get radialEase() {
        return RADIAL_EASE;
      },
      set radialEase(v) {
        RADIAL_EASE = +v > 0 ? Math.min(1, +v) : 1;
      },
      get subGap() {
        return SUB_GAP;
      },
      set subGap(v) {
        SUB_GAP = +v;
      },
      get edgePadArc() {
        return EDGE_PAD_ARC;
      },
      set edgePadArc(v) {
        EDGE_PAD_ARC = +v;
      },
      get edgePadMax() {
        return EDGE_PAD_MAX;
      },
      set edgePadMax(v) {
        EDGE_PAD_MAX = +v;
      },
      // ZERO-WEIGHT INVARIANCE. The strongest of the plan guarantees, and the
      // one that actually catches this class of bug: **a member with no weight
      // must not change any output.**
      //
      // The cascade and the resting path legitimately disagree on MEMBERSHIP --
      // a departing note is still in the plan while it fades, and gone once it
      // has -- so they can never be made identical. What must hold instead is
      // that the extra zero-weight members cost nothing. They did not: the gap
      // count counted GROUPS PRESENT rather than weight present, so handing over
      // from one membership set to the other moved every wedge by one 2-degree
      // gap. Measured, one isolated frame of 33 graph units / 6 screen px after
      // the animation had already converged.
      //
      // This compares the plan over visible notes against the same plan with
      // every hidden note added back at weight 0. Every cell's rows and maxR must
      // be identical.
      checkZeroWeightInvariance: function() {
        var W = function(id) {
          return visible(id) ? 1 : 0;
        };
        var save = planKeep;
        planKeep = function(id) {
          return visible(id);
        };
        var lean = buildWedgePlan(true, W);
        planKeep = function() {
          return true;
        };
        var padded = buildWedgePlan(true, W);
        planKeep = save;
        var rows = function(p) {
          var m = {};
          p.cells.forEach(function(c) {
            m[c.k] = c.rows;
          });
          return m;
        };
        var a = rows(lean), b = rows(padded), diffs = {};
        Object.keys(a).concat(Object.keys(b)).forEach(function(k) {
          if ((a[k] || 0) !== (b[k] || 0)) {
            diffs[k] = { withoutZeros: a[k] || 0, withZeros: b[k] || 0 };
          }
        });
        var out = {
          leanMaxR: Math.round(lean.maxR),
          paddedMaxR: Math.round(padded.maxR),
          maxRMatches: Math.round(lean.maxR) === Math.round(padded.maxR),
          cellsLean: lean.cells.length,
          cellsPadded: padded.cells.length,
          rowDiffs: diffs,
          invariantOK: Object.keys(diffs).length === 0 && Math.round(lean.maxR) === Math.round(padded.maxR)
        };
        return out;
      },
      // DENSITY. The question github#13 is about: does the disc that is on
      // screen depend on how many notes are on screen, or on how many the
      // vault happens to hold? Everything here is measured, not planned --
      // the plan is what the layout intends, and after a cascade the two
      // agree while during one they do not.
      //
      // pitchPx is the whole point. It is one lattice row in SCREEN pixels,
      // which is what decides whether two notes in a column touch, and with
      // the normalisation box pinned and the camera still it is invariant to
      // note count by construction -- so it reads the same at 1500 notes and
      // at 500, which is the bug.
      //
      // pitchRoot is that made scale-free: if a filtered disc were to refill
      // its box, area per note would scale as 1/n and pitch as its root, so
      // pitchPx * sqrt(shown) would hold still across every filter state.
      // That product is the invariant, and it does not need a second vault to
      // compare against.
      densityReport: function() {
        var shown = 0, lit = 0, shownI = 0, shownO = 0;
        graph.forEachNode(function(id) {
          if (visible(id)) {
            shown++;
            if (bandLock && bandLock[groupOf(id)]) shownI++;
            else shownO++;
          }
          if ((alpha[id] || 0) > 4e-3) lit++;
        });
        var pitchPx = null, pitchPxI = null, unitPx = null, discPx = null;
        if (renderer) {
          var a = renderer.graphToViewport({ x: 0, y: 0 });
          var u = renderer.graphToViewport({ x: UNIT, y: 0 });
          unitPx = Math.hypot(u.x - a.x, u.y - a.y);
          var b = renderer.graphToViewport({ x: UNIT * (bandOf("o").sp || 1), y: 0 });
          pitchPx = Math.hypot(b.x - a.x, b.y - a.y);
          var bi = renderer.graphToViewport({
            x: UNIT * (bandOf("i").sp || 1) * bandScale("i"),
            y: 0
          });
          pitchPxI = Math.hypot(bi.x - a.x, bi.y - a.y);
          var e = renderer.graphToViewport({ x: (lastMaxR || 0) * UNIT, y: 0 });
          discPx = Math.hypot(e.x - a.x, e.y - a.y);
        }
        var sizes = [];
        if (renderer) {
          graph.forEachNode(function(id) {
            if (!visible(id)) return;
            var d = renderer.getNodeDisplayData(id);
            if (d && d.size > 0) sizes.push(d.size);
          });
          sizes.sort(function(x, y) {
            return x - y;
          });
        }
        var med = sizes.length ? sizes[Math.floor(sizes.length / 2)] : null;
        var r3 = function(v) {
          return v === null ? null : Math.round(v * 1e3) / 1e3;
        };
        return {
          shown,
          lit,
          total: graph.order,
          // The locked geometry, and how much of it the notes reach.
          lockedMaxR: geomLock ? Math.round(geomLock.maxR) : null,
          liveMaxR: Math.round(lastMaxR || 0),
          reach: geomLock && geomLock.maxR ? r3((lastMaxR || 0) / geomLock.maxR) : null,
          r0: geomLock ? r3(geomLock.r0) : null,
          // The hole as a SHARE of what is drawn. The r0 formula exists to hold
          // this constant; pinning r0 while the disc shrinks is what breaks it.
          holeShare: lastMaxR ? r3((geomLock ? geomLock.r0 : 0) / lastMaxR) : null,
          sp: r3(bandOf("o").sp),
          unitPx: r3(unitPx),
          pitchPx: r3(pitchPx),
          // PITCH TIMES THE ROOT OF THE NOTE COUNT, and both PER BAND.
          //
          // The quantity that is conserved is sqrt(area): a band of fixed area
          // holding n notes on a square lattice has pitch sqrt(area/n), so
          // pitch * sqrt(n) is the band's own constant. Multiplying the OUTER
          // band's pitch by the WHOLE disc's note count -- which this reported,
          // and which was right when one spacing served both rings -- mixes two
          // bands, so hiding folders from one of them moves it for a reason that
          // is not a density change. The bands were made independent because a
          // single spacing made each ring answer for the other's filtering, which
          // was a reported bug; this is the same correction applied to its
          // measurement.
          shownInner: shownI,
          shownOuter: shownO,
          pitchPxInner: r3(pitchPxI),
          pitchRoot: pitchPx ? r3(pitchPx * Math.sqrt(Math.max(1, shown))) : null,
          pitchRootOuter: pitchPx ? r3(pitchPx * Math.sqrt(Math.max(1, shownO))) : null,
          pitchRootInner: pitchPxI ? r3(pitchPxI * Math.sqrt(Math.max(1, shownI))) : null,
          sizeScale: r3(sizeScale),
          sizeMedian: r3(med),
          sizeMin: r3(sizes.length ? sizes[0] : null),
          sizeMax: r3(sizes.length ? sizes[sizes.length - 1] : null),
          cameraRatio: r3(renderer ? renderer.getCamera().ratio : null)
        };
      },
      // PLAN PARITY. The cascade must animate between the static
      // planner's own outputs, or it walks between packings nothing else
      // renders -- which is every jump chased on 2026-08-22. This
      // compares, for the CURRENT visibility state, the plan the static
      // path builds against the one the cascade would end on. Per-cell
      // row counts and maxR must match exactly. Run it with a folder
      // hidden, not just at full vault, since the REPACK_BELOW flag is
      // what used to differ.
      checkPlanParity: function() {
        var shown = 0;
        graph.forEachNode(function(id) {
          if (visible(id)) shown++;
        });
        var ov = true;
        var stat = buildWedgePlan(ov, function(id) {
          return visible(id) ? 1 : 0;
        });
        var live = buildWedgePlan(ov, function(id) {
          return alpha[id] || 0;
        });
        var diffs = {};
        var rows = function(p) {
          var m = {};
          p.cells.forEach(function(c) {
            m[c.k] = c.rows;
          });
          return m;
        };
        var rs = rows(stat), rl = rows(live);
        Object.keys(rs).concat(Object.keys(rl)).forEach(function(k) {
          if (rs[k] !== rl[k]) diffs[k] = { staticPlan: rs[k], livePlan: rl[k] };
        });
        var out = {
          shown,
          threshold: Math.round(graph.order * REPACK_BELOW),
          onlyVisible: ov,
          staticMaxR: Math.round(stat.maxR),
          liveMaxR: Math.round(live.maxR),
          maxRMatches: Math.round(stat.maxR) === Math.round(live.maxR),
          cellsStatic: stat.cells.length,
          cellsLive: live.cells.length,
          rowDiffs: diffs,
          parityOK: Object.keys(diffs).length === 0 && Math.round(stat.maxR) === Math.round(live.maxR)
        };
        return out;
      },
      // Record each band's radial extent per animated frame. probe(true)
      // then toggle, then probeReport() -- it names the biggest single
      // frame step per band, which is what "a jump" actually is.
      probe: function(on) {
        probe = on === false ? null : {
          t0: NOW(),
          samples: [],
          prevAng: null,
          prevR: null,
          set: (function() {
            var m = /* @__PURE__ */ Object.create(null);
            graph.forEachNode(function(id) {
              if ((alpha[id] || 0) >= 0.999) m[id] = 1;
            });
            return m;
          })(),
          watch: arguments.length > 1 ? String(arguments[1]) : null,
          watched: null,
          watchSeries: []
        };
        return probe ? "recording" : "off";
      },
      probeReport: function() {
        if (!probe || !probe.samples.length) return "nothing recorded -- call __vg.probe(true) first";
        var s = probe.samples, worst = { inner: 0, outer: 0 }, at = { inner: 0, outer: 0 };
        var tanWorst = 0, tanAt = 0, tanWho = null, ngWorst = 0, ngAt = 0;
        var startWorst = 0, startAt = 0, startG = null, overWorst = 0;
        for (var i = 1; i < s.length; i++) {
          var di = Math.abs(s[i].innerMax - s[i - 1].innerMax);
          var doo = Math.abs(s[i].outerMax - s[i - 1].outerMax);
          if (di > worst.inner) {
            worst.inner = di;
            at.inner = s[i].ms;
          }
          if (doo > worst.outer) {
            worst.outer = doo;
            at.outer = s[i].ms;
          }
          if (s[i].tanStep > tanWorst) {
            tanWorst = s[i].tanStep;
            tanAt = s[i].ms;
            tanWho = s[i].tanId;
          }
          var ds = 0, dsG = null;
          Object.keys(s[i].starts || {}).forEach(function(g) {
            var was = (s[i - 1].starts || {})[g];
            if (was === void 0) return;
            var dd = Math.abs(s[i].starts[g] - was);
            if (dd > 180) dd = 360 - dd;
            if (dd > ds) {
              ds = dd;
              dsG = g;
            }
          });
          if (ds > startWorst) {
            startWorst = ds;
            startAt = s[i].ms;
            startG = dsG;
          }
          var dng = Math.max(Math.abs(s[i].ngO - s[i - 1].ngO), Math.abs(s[i].ngI - s[i - 1].ngI));
          if (dng > ngWorst) {
            ngWorst = dng;
            ngAt = s[i].ms;
          }
        }
        var out = {
          frames: s.length,
          spanMs: s[s.length - 1].ms,
          // The per-note radial worst, and the mean note's move. This is the
          // radial counterpart of tanMaxStep and the number to judge a jump by;
          // the band extents below are kept for context but are a max over a
          // churning set, so their step is not a step in the disc.
          radMaxStep: (function() {
            var w = 0, who = null, when = 0;
            for (var j = 0; j < s.length; j++) {
              if (s[j].radStep > w) {
                w = s[j].radStep;
                who = s[j].radId;
                when = s[j].ms;
              }
            }
            return { step: w, node: who, atMs: when };
          })(),
          radMeanStep: (function() {
            var t = 0, k = 0;
            for (var j = 0; j < s.length; j++) {
              t += s[j].radMean || 0;
              k++;
            }
            return Math.round(k ? t / k : 0);
          })(),
          innerMaxStep: worst.inner,
          innerStepAtMs: at.inner,
          outerMaxStep: worst.outer,
          outerStepAtMs: at.outer,
          // HOW FAR EACH BAND WENT IN TOTAL. A per-frame step means nothing
          // on its own: a smooth animation over a long distance and a snap
          // over a short one produce the same number. Reported so a caller
          // can ask the only question that scales -- is this frame's move a
          // reasonable multiple of the average frame's share of the trip.
          // Needed once the lattice spacing began following the visible count
          // (github#13), which made a range cascade travel much further.
          innerTravel: Math.abs(s[s.length - 1].innerMax - s[0].innerMax),
          outerTravel: Math.abs(s[s.length - 1].outerMax - s[0].outerMax),
          // AND THE PATH, which is the honest denominator. Travel is net, so a
          // band that moves out and part-way back reports less than it went --
          // and comparing a frame's step against a net figure then flags a
          // smooth animation whose target was moving. The path is the sum of
          // the steps, so path / frames is the mean frame, and a frame can be
          // judged as a multiple of that.
          innerPath: (function() {
            var t = 0;
            for (var j = 1; j < s.length; j++) t += Math.abs(s[j].innerMax - s[j - 1].innerMax);
            return Math.round(t);
          })(),
          outerPath: (function() {
            var t = 0;
            for (var j = 1; j < s.length; j++) t += Math.abs(s[j].outerMax - s[j - 1].outerMax);
            return Math.round(t);
          })(),
          // The tangential jump, and the gap reservation behind it.
          tanMaxStep: tanWorst,
          tanStepAtMs: tanAt,
          tanStepNode: tanWho,
          // The handover frame, called out on its own: settle() replacing
          // the interpolation with a fresh rest computation.
          settleStep: (function() {
            for (var j = 1; j < s.length; j++) {
              if (s[j].tag === "settled") {
                return {
                  tan: s[j].tanStep,
                  over: s[j].tanOver,
                  mean: s[j].tanMean,
                  ngBefore: s[j - 1].ngO,
                  ngAfter: s[j].ngO,
                  startsMoved: (function() {
                    var m = 0, g = null, a = s[j].starts || {}, b = s[j - 1].starts || {};
                    Object.keys(a).forEach(function(k) {
                      if (b[k] === void 0) return;
                      var d = Math.abs(a[k] - b[k]);
                      if (d > 180) d = 360 - d;
                      if (d > m) {
                        m = d;
                        g = k;
                      }
                    });
                    return { deg: Math.round(m * 1e3) / 1e3, group: g };
                  })()
                };
              }
            }
            return null;
          })(),
          // A wedge boundary moving in one step IS the gap jumping.
          startMaxStep: Math.round(startWorst * 1e3) / 1e3,
          startStepAtMs: startAt,
          startStepGroup: startG,
          ngMaxStep: Math.round(ngWorst * 1e3) / 1e3,
          ngStepAtMs: ngAt,
          first: s[0],
          last: s[s.length - 1],
          samples: s,
          watch: probe.watch,
          watchSeries: probe.watchSeries
        };
        return out;
      },
      // What is ACTUALLY pushed and haloed right now, grouped by full
      // path, plus the highlight keys that are set. Reading the code was
      // not enough to settle whether a depth-2 selection pushes: every
      // write path stores the clicked path and isPushed only reads
      // pathKey(a,1), yet the movement is visible. Click the row, then
      // run this -- if PUSHED is 0 the movement is coming from somewhere
      // other than the highlight, and the paths tell us where.
      pushReport: function() {
        var pushed = [], haloed = [];
        graph.forEachNode(function(id) {
          if (isPushed(id)) pushed.push(id);
          if (isHighlighted(id)) haloed.push(id);
        });
        var byPath = function(ids) {
          var m = /* @__PURE__ */ Object.create(null);
          ids.forEach(function(id) {
            var a = graph.getNodeAttributes(id);
            var k = a.folder + "/" + (a.dirs || []).join("/");
            m[k] = (m[k] || 0) + 1;
          });
          return m;
        };
        var out = {
          highlightSubKeys: Object.keys(state.highlightSub),
          highlightGroups: Object.keys(state.highlight),
          pushedCount: pushed.length,
          pushedByPath: byPath(pushed),
          haloedCount: haloed.length,
          haloedByPath: byPath(haloed)
        };
        return out;
      },
      // The demo, as data plus two questions about the page. The driver
      // lives in scripts/demo.mjs and does the input through CDP; nothing
      // in here clicks anything.
      demo: demoApi,
      // The hover tween, for measuring it. Everything visible about a
      // hover is a function of hoverT, so a ramp that is wrong is only
      // findable by sampling it -- reading the reducers proves nothing.
      get hoverT() {
        return hoverT;
      },
      get hoverBusy() {
        return !!hoverRaf;
      },
      // The highlight ramp, per note. Same motive as hoverT: the size and
      // the ring are functions of it, so a ramp that is wrong is only
      // findable by sampling it.
      hl,
      get hlBusy() {
        return !!hlRaf;
      },
      // Re-derive the locked geometry, then settle. Needed after any of
      // the above, because r0/rOuter/band membership are locked at load.
      // The date range, for the suite and the shooter.
      get dateSpan() {
        return dateSpan;
      },
      setRange: function(fromISO, toISO) {
        state.from = fromISO ? heatParse(fromISO) : null;
        state.to = toISO ? heatParse(toISO) : null;
        applyRange();
        heatDraw();
      },
      setHeatEnd: function(iso) {
        state.heatEnd = iso ? heatParse(iso) : null;
        heatBuild();
        drawDateUI();
        heatDraw();
      },
      lastCascade: function() {
        return lastCascade;
      },
      // The gap the LAST layout pass actually spent, per band. The probe
      // reports this per frame during an animation; a resting disc has no
      // frames, and "do two rest states agree about the gap" is the whole
      // question behind a jump at the end of one.
      // Where the strip puts a date, for checking the year buttons line up.
      ribbonXOf: function(ms) {
        return ribbonX(ms, ribbonW());
      },
      /**
       * The two ends the strip is DRAWING, and where they are on it.
       *
       * Not state.from/state.to: a drag and the intro's sweep are both previews
       * that deliberately leave state alone, so state cannot answer "where is
       * the handle". This is brushEnds() -- the one thing drawRibbon reads --
       * so a check of the sweep is a check of the pixels rather than of a
       * variable that happens to be nearby.
       */
      brushNow: function() {
        if (!dateSpan) return null;
        var w = ribbonW(), e = brushEnds();
        return {
          from: e[0],
          to: e[1],
          fromISO: isoDay(e[0]),
          toISO: isoDay(e[1]),
          x0: ribbonX(e[0], w),
          x1: ribbonX(e[1], w),
          w,
          sweeping: brushSweep !== null
        };
      },
      /**
       * EVERYTHING NEEDED TO REPRODUCE WHAT IS ON SCREEN, as one object.
       *
       * Reporting a layout problem by describing it costs a round trip per
       * unknown -- which folders were hidden, what the range was, how deep each
       * band was, what the spacing came out as. Most of this session's
       * measurements were a probe written to answer one of those and then thrown
       * away. This is those probes, kept, behind a button.
       *
       * Measured off the LIVE state, not the plan: what matters is the disc a
       * person is looking at, and the two have disagreed more than once.
       */
      debugDump: function() {
        var a0 = renderer ? renderer.graphToViewport({ x: 0, y: 0 }) : null;
        var b0 = renderer ? renderer.graphToViewport({ x: UNIT, y: 0 }) : null;
        var pxPerRow = a0 && b0 ? Math.hypot(b0.x - a0.x, b0.y - a0.y) : 0;
        var perPx = pxPerRow > 0 ? UNIT / pxPerRow : 0;
        var pts = [];
        graph.forEachNode(function(id, a) {
          if ((alpha[id] || 0) <= 4e-3) return;
          var d = renderer && renderer.getNodeDisplayData(id);
          pts.push({
            r: Math.hypot(a.x, a.y),
            th: Math.atan2(a.y, a.x),
            rad: (d && renderer ? renderer.scaleSize(d.size) : 4) * perPx,
            g: a.folder
          });
        });
        pts.sort(function(x, y) {
          return x.r - y.r;
        });
        var gi = 0, gap = 0;
        for (var i = 1; i < pts.length; i++) {
          var gg = pts[i].r - pts[i - 1].r;
          if (gg > gap) {
            gap = gg;
            gi = i;
          }
        }
        var r3 = function(v) {
          return Math.round(v * 1e3) / 1e3;
        };
        var bandStat = function(arr) {
          if (!arr.length) return null;
          var rows = {}, steps = [], clears = [], worst = 1e9;
          arr.forEach(function(q2) {
            var k = Math.round(q2.r / 8) * 8;
            (rows[k] || (rows[k] = [])).push(q2);
          });
          Object.keys(rows).forEach(function(k) {
            var row = rows[k].slice().sort(function(x, y) {
              return x.th - y.th;
            });
            for (var i2 = 1; i2 < row.length; i2++) {
              var arc = (row[i2].th - row[i2 - 1].th) * +k;
              if (!(arc > 1 && arc < 3e3)) continue;
              steps.push(arc);
              var cl = arc - row[i2].rad - row[i2 - 1].rad;
              clears.push(cl);
              if (cl < worst) worst = cl;
            }
          });
          steps.sort(function(x, y) {
            return x - y;
          });
          var q = function(f) {
            return steps.length ? Math.round(steps[Math.floor(steps.length * f)]) : 0;
          };
          var radii = arr.map(function(x) {
            return x.rad;
          }).sort(function(x, y) {
            return x - y;
          });
          return {
            notes: arr.length,
            rows: Object.keys(rows).length,
            inner: Math.round(arr[0].r),
            outer: Math.round(arr[arr.length - 1].r),
            step35: q(0.35),
            step95: q(0.95),
            channelRatio: q(0.35) ? r3(q(0.95) / q(0.35)) : 0,
            dotRadius: {
              min: Math.round(radii[0]),
              med: Math.round(radii[Math.floor(radii.length / 2)]),
              max: Math.round(radii[radii.length - 1])
            },
            worstPairClearance: worst === 1e9 ? null : Math.round(worst),
            overlappingPairs: clears.filter(function(c) {
              return c < 0;
            }).length
          };
        };
        var cam = renderer ? renderer.getCamera().getState() : null;
        var hidden2 = Object.keys(state.hidden[state.dim] || {}).filter(function(k) {
          return (state.hidden[state.dim] || {})[k];
        });
        return {
          note: "vault-graph debug dump -- paste this back verbatim",
          vault: {
            name: DATA.vault || "",
            notes: graph.order,
            // EDGE_TOTAL, not graph.size: in a budgeted vault the graph
            // holds only the resting share, and a dump that said
            // "links: 8027" about a 37k-link vault would send whoever
            // reads it in the wrong direction. linksShown is the budget.
            links: EDGE_TOTAL,
            linksShown: EDGE_SHOWN,
            lazyEdges,
            generated: DATA.generated || ""
          },
          screen: {
            win: WIN.innerWidth + "x" + WIN.innerHeight,
            dpr: WIN.devicePixelRatio || 1,
            stage: $("canvas") ? Math.round($("canvas").clientWidth) + "x" + Math.round($("canvas").clientHeight) : "",
            pxPerRow: r3(pxPerRow)
          },
          camera: cam ? { x: r3(cam.x), y: r3(cam.y), ratio: r3(cam.ratio) } : null,
          filters: {
            hiddenFolders: hidden2,
            hiddenSub: Object.keys(state.hiddenSub || {}),
            range: rangeLabel(),
            from: state.from,
            to: state.to,
            heatEnd: state.heatEnd,
            timelineUntil: state.until,
            markDay: state.markDay,
            shown: pts.length
          },
          // The room each band reports and the arc floor in force -- both feed
          // POSITIONS now, so a jump investigation needs to see them per frame.
          room: { i: r3(bandOf("i").room), o: r3(bandOf("o").room) },
          minArcDeg: r3(lastMinArc * 180 / Math.PI),
          spacing: {
            spOuter: r3(bandOf("o").sp),
            spInner: r3(bandOf("i").sp),
            rowsOuter: bandOf("o").rows,
            rowsInner: bandOf("i").rows,
            pitchOuterUnits: r3(pitchUnits("o")),
            pitchInnerUnits: r3(pitchUnits("i"))
          },
          seam: {
            outerDeg: bandOf("o").gapDeg,
            innerDeg: bandOf("i").gapDeg,
            nGOuter: bandOf("o").nG,
            nGInner: bandOf("i").nG,
            nSubOuter: bandOf("o").nSub,
            nSubInner: bandOf("i").nSub,
            fallOuter: r3(seamFall("o")),
            fallInner: r3(seamFall("i"))
          },
          locked: geomLock ? {
            r0: r3(geomLock.r0),
            rOuter: r3(geomLock.rOuter),
            maxR: r3(geomLock.maxR),
            rows: geomLock.rows,
            bandTotal: geomLock.bandTotal
          } : null,
          bands: { inner: bandStat(pts.slice(0, gi)), outer: bandStat(pts.slice(gi)) },
          dots: {
            ofPitch: r3(DOT_OF_PITCH),
            minPx: DOT_MIN_PX,
            maxSpread: DOT_MAX_SPREAD,
            m: r3(bandOf("o").ramp.m),
            b: r3(bandOf("o").ramp.b),
            lo: r3(bandOf("o").ramp.lo)
          }
        };
      },
      lastGap: function() {
        return {
          ngI: bandOf("i").nG,
          ngO: bandOf("o").nG,
          gapDegI: bandOf("i").gapDeg,
          gapDegO: bandOf("o").gapDeg
        };
      },
      rangeReport: function() {
        var lit = 0, dated = 0;
        var byYear = /* @__PURE__ */ Object.create(null);
        graph.forEachNode(function(id) {
          if ((alpha[id] || 0) > 4e-3) lit++;
          if (tlMs[id] !== void 0) {
            dated++;
            var y = new Date(tlMs[id]).getUTCFullYear();
            byYear[y] = (byYear[y] || 0) + 1;
          }
        });
        return {
          byYear,
          from: state.from,
          to: state.to,
          heatEnd: state.heatEnd,
          lit,
          dated,
          total: graph.order,
          label: rangeLabel()
        };
      },
      relayout: function() {
        bandLock = null;
        geomLock = null;
        regroup();
        applyLayout(false);
        renderer.refresh();
      }
    };
    buildTimeline();
    buildSearch();
    buildTools();
    buildStats();
    if (LOGO_MASK) {
      var mu = 'url("' + LOGO_MASK + '")';
      $("logo").style.webkitMaskImage = mu;
      $("logo").style.maskImage = mu;
      var fade = "radial-gradient(circle at 50% 50%, #000 " + LOGO_INNER_FADE.split(",")[0].trim() + ", transparent " + LOGO_INNER_FADE.split(",")[1].trim() + ")";
      var eli = $("logoInner");
      eli.style.webkitMaskImage = mu + ", " + fade;
      eli.style.maskImage = mu + ", " + fade;
      logoMaskReady = true;
      logoMaskImg = new Image();
      logoMaskImg.src = LOGO_MASK;
    }
    regroup();
    buildHeatmapUI();
    heatBuild();
    buildDateUI();
    fit();
    syncSizeScale();
    var hidden = DOC ? typeof DOC.visibilityState === "string" ? DOC.visibilityState === "hidden" : !!DOC.hidden : false;
    if (hidden && !demoOn() && !restOn()) introOwed = true;
    if (demoOn() || restOn() || hidden) {
      timelineFrame(true);
    } else {
      playTimeline();
    }
    $("busy").hidden = true;
  }, 20);
  return {
    get api() {
      return API;
    },
    get ready() {
      return API !== null;
    },
    /**
     * Tear this view down. ON THE HANDLE, NOT ON API, for the same reason `api` is a getter:
     * init runs inside a setTimeout, so API is null for the first 20ms of the view's life and
     * a destroy() hung off it would be a no-op for exactly the unmount that happens fastest.
     *
     * Idempotent: a host may call it and then be unmounted again, and the second call has to
     * be silent rather than throw on the handles the first one already released.
     */
    destroy: function() {
      if (dead) return;
      dead = true;
      try {
        if (initTimer) WIN.clearTimeout(initTimer);
      } catch (e) {
      }
      initTimer = 0;
      try {
        if (anim) {
          WIN.cancelAnimationFrame(anim);
          anim = null;
        }
        if (animGuard) {
          WIN.clearTimeout(animGuard);
          animGuard = null;
        }
        if (cascadeRun) {
          WIN.cancelAnimationFrame(cascadeRun.raf);
          WIN.clearTimeout(cascadeRun.guard);
          cascadeRun = null;
        }
        if (play) {
          WIN.cancelAnimationFrame(play.raf);
          if (play.guard) WIN.clearTimeout(play.guard);
          play = null;
        }
        if (hoverRaf) {
          WIN.cancelAnimationFrame(hoverRaf);
          hoverRaf = 0;
        }
        if (hlRaf) {
          WIN.cancelAnimationFrame(hlRaf);
          hlRaf = 0;
        }
        if (heatRz) {
          WIN.clearTimeout(heatRz);
          heatRz = null;
        }
      } catch (e) {
      }
      for (var i = 0; i < DISPOSERS.length; i++) {
        try {
          DISPOSERS[i]();
        } catch (e) {
        }
      }
      DISPOSERS.length = 0;
      if (renderer && typeof renderer.kill === "function") {
        try {
          renderer.kill();
        } catch (e) {
        }
      }
      if (typeof window !== "undefined" && window.__vg === API) {
        try {
          delete window.__vg;
        } catch (e) {
          window.__vg = void 0;
        }
      }
      API = null;
    }
  };
}
export {
  mountVaultGraph
};
