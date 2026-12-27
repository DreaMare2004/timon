import {
  __commonJS
} from "/api/ui/plugin-bundles/vault/client-chunk-L5S7XGT6.js";

// src/vendor/vault-graph/graphology.umd.min.js
var require_graphology_umd_min = __commonJS({
  "src/vendor/vault-graph/graphology.umd.min.js"(exports, module) {
    !(function(t, e) {
      "object" == typeof exports && "undefined" != typeof module ? module.exports = e() : "function" == typeof define && define.amd ? define(e) : (t = "undefined" != typeof globalThis ? globalThis : t || self).graphology = e();
    })(exports, (function() {
      "use strict";
      function t(t2) {
        if (void 0 === t2) throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
        return t2;
      }
      function e(t2, e2, n2) {
        return (e2 = (function(t3) {
          var e3 = (function(t4, e4) {
            if ("object" != typeof t4 || !t4) return t4;
            var n3 = t4[Symbol.toPrimitive];
            if (void 0 !== n3) {
              var r2 = n3.call(t4, e4 || "default");
              if ("object" != typeof r2) return r2;
              throw new TypeError("@@toPrimitive must return a primitive value.");
            }
            return ("string" === e4 ? String : Number)(t4);
          })(t3, "string");
          return "symbol" == typeof e3 ? e3 : e3 + "";
        })(e2)) in t2 ? Object.defineProperty(t2, e2, { value: n2, enumerable: true, configurable: true, writable: true }) : t2[e2] = n2, t2;
      }
      function n(t2) {
        return n = Object.setPrototypeOf ? Object.getPrototypeOf.bind() : function(t3) {
          return t3.__proto__ || Object.getPrototypeOf(t3);
        }, n(t2);
      }
      function r(t2, e2) {
        t2.prototype = Object.create(e2.prototype), t2.prototype.constructor = t2, o(t2, e2);
      }
      function i() {
        try {
          var t2 = !Boolean.prototype.valueOf.call(Reflect.construct(Boolean, [], (function() {
          })));
        } catch (t3) {
        }
        return (i = function() {
          return !!t2;
        })();
      }
      function o(t2, e2) {
        return o = Object.setPrototypeOf ? Object.setPrototypeOf.bind() : function(t3, e3) {
          return t3.__proto__ = e3, t3;
        }, o(t2, e2);
      }
      function a(t2) {
        return a = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t3) {
          return typeof t3;
        } : function(t3) {
          return t3 && "function" == typeof Symbol && t3.constructor === Symbol && t3 !== Symbol.prototype ? "symbol" : typeof t3;
        }, a(t2);
      }
      function c(t2) {
        var e2 = "function" == typeof Map ? /* @__PURE__ */ new Map() : void 0;
        return c = function(t3) {
          if (null === t3 || !(function(t4) {
            try {
              return -1 !== Function.toString.call(t4).indexOf("[native code]");
            } catch (e3) {
              return "function" == typeof t4;
            }
          })(t3)) return t3;
          if ("function" != typeof t3) throw new TypeError("Super expression must either be null or a function");
          if (void 0 !== e2) {
            if (e2.has(t3)) return e2.get(t3);
            e2.set(t3, r2);
          }
          function r2() {
            return (function(t4, e3, n2) {
              if (i()) return Reflect.construct.apply(null, arguments);
              var r3 = [null];
              r3.push.apply(r3, e3);
              var a2 = new (t4.bind.apply(t4, r3))();
              return n2 && o(a2, n2.prototype), a2;
            })(t3, arguments, n(this).constructor);
          }
          return r2.prototype = Object.create(t3.prototype, { constructor: { value: r2, enumerable: false, writable: true, configurable: true } }), o(r2, t3);
        }, c(t2);
      }
      var u = function() {
        for (var t2 = arguments[0], e2 = 1, n2 = arguments.length; e2 < n2; e2++) if (arguments[e2]) for (var r2 in arguments[e2]) t2[r2] = arguments[e2][r2];
        return t2;
      };
      function d(t2, e2, n2, r2) {
        var i2 = t2._nodes.get(e2), o2 = null;
        return i2 ? o2 = "mixed" === r2 ? i2.out && i2.out[n2] || i2.undirected && i2.undirected[n2] : "directed" === r2 ? i2.out && i2.out[n2] : i2.undirected && i2.undirected[n2] : o2;
      }
      function s(t2) {
        return "object" === a(t2) && null !== t2;
      }
      function h(t2) {
        var e2;
        for (e2 in t2) return false;
        return true;
      }
      function p(t2, e2, n2) {
        Object.defineProperty(t2, e2, { enumerable: false, configurable: false, writable: true, value: n2 });
      }
      function f(t2, e2, n2) {
        var r2 = { enumerable: true, configurable: true };
        "function" == typeof n2 ? r2.get = n2 : (r2.value = n2, r2.writable = false), Object.defineProperty(t2, e2, r2);
      }
      function l(t2) {
        return !!s(t2) && !(t2.attributes && !Array.isArray(t2.attributes));
      }
      function g() {
        var t2 = arguments, n2 = null, r2 = -1;
        return e(e({}, Symbol.iterator, (function() {
          return this;
        })), "next", (function() {
          for (var e2 = null; ; ) {
            if (null === n2) {
              if (++r2 >= t2.length) return { done: true };
              n2 = t2[r2][Symbol.iterator]();
            }
            if (!(e2 = n2.next()).done) break;
            n2 = null;
          }
          return e2;
        }));
      }
      function y() {
        return e(e({}, Symbol.iterator, (function() {
          return this;
        })), "next", (function() {
          return { done: true };
        }));
      }
      "function" == typeof Object.assign && (u = Object.assign);
      var w, v = { exports: {} }, b = "object" == typeof Reflect ? Reflect : null, m = b && "function" == typeof b.apply ? b.apply : function(t2, e2, n2) {
        return Function.prototype.apply.call(t2, e2, n2);
      };
      w = b && "function" == typeof b.ownKeys ? b.ownKeys : Object.getOwnPropertySymbols ? function(t2) {
        return Object.getOwnPropertyNames(t2).concat(Object.getOwnPropertySymbols(t2));
      } : function(t2) {
        return Object.getOwnPropertyNames(t2);
      };
      var k = Number.isNaN || function(t2) {
        return t2 != t2;
      };
      function _() {
        _.init.call(this);
      }
      v.exports = _, v.exports.once = function(t2, e2) {
        return new Promise((function(n2, r2) {
          function i2(n3) {
            t2.removeListener(e2, o2), r2(n3);
          }
          function o2() {
            "function" == typeof t2.removeListener && t2.removeListener("error", i2), n2([].slice.call(arguments));
          }
          j(t2, e2, o2, { once: true }), "error" !== e2 && (function(t3, e3, n3) {
            "function" == typeof t3.on && j(t3, "error", e3, n3);
          })(t2, i2, { once: true });
        }));
      }, _.EventEmitter = _, _.prototype._events = void 0, _.prototype._eventsCount = 0, _.prototype._maxListeners = void 0;
      var G = 10;
      function x(t2) {
        if ("function" != typeof t2) throw new TypeError('The "listener" argument must be of type Function. Received type ' + typeof t2);
      }
      function E(t2) {
        return void 0 === t2._maxListeners ? _.defaultMaxListeners : t2._maxListeners;
      }
      function A(t2, e2, n2, r2) {
        var i2, o2, a2, c2;
        if (x(n2), void 0 === (o2 = t2._events) ? (o2 = t2._events = /* @__PURE__ */ Object.create(null), t2._eventsCount = 0) : (void 0 !== o2.newListener && (t2.emit("newListener", e2, n2.listener ? n2.listener : n2), o2 = t2._events), a2 = o2[e2]), void 0 === a2) a2 = o2[e2] = n2, ++t2._eventsCount;
        else if ("function" == typeof a2 ? a2 = o2[e2] = r2 ? [n2, a2] : [a2, n2] : r2 ? a2.unshift(n2) : a2.push(n2), (i2 = E(t2)) > 0 && a2.length > i2 && !a2.warned) {
          a2.warned = true;
          var u2 = new Error("Possible EventEmitter memory leak detected. " + a2.length + " " + String(e2) + " listeners added. Use emitter.setMaxListeners() to increase limit");
          u2.name = "MaxListenersExceededWarning", u2.emitter = t2, u2.type = e2, u2.count = a2.length, c2 = u2, console && console.warn && console.warn(c2);
        }
        return t2;
      }
      function L() {
        if (!this.fired) return this.target.removeListener(this.type, this.wrapFn), this.fired = true, 0 === arguments.length ? this.listener.call(this.target) : this.listener.apply(this.target, arguments);
      }
      function S(t2, e2, n2) {
        var r2 = { fired: false, wrapFn: void 0, target: t2, type: e2, listener: n2 }, i2 = L.bind(r2);
        return i2.listener = n2, r2.wrapFn = i2, i2;
      }
      function D(t2, e2, n2) {
        var r2 = t2._events;
        if (void 0 === r2) return [];
        var i2 = r2[e2];
        return void 0 === i2 ? [] : "function" == typeof i2 ? n2 ? [i2.listener || i2] : [i2] : n2 ? (function(t3) {
          for (var e3 = new Array(t3.length), n3 = 0; n3 < e3.length; ++n3) e3[n3] = t3[n3].listener || t3[n3];
          return e3;
        })(i2) : N(i2, i2.length);
      }
      function U(t2) {
        var e2 = this._events;
        if (void 0 !== e2) {
          var n2 = e2[t2];
          if ("function" == typeof n2) return 1;
          if (void 0 !== n2) return n2.length;
        }
        return 0;
      }
      function N(t2, e2) {
        for (var n2 = new Array(e2), r2 = 0; r2 < e2; ++r2) n2[r2] = t2[r2];
        return n2;
      }
      function j(t2, e2, n2, r2) {
        if ("function" == typeof t2.on) r2.once ? t2.once(e2, n2) : t2.on(e2, n2);
        else {
          if ("function" != typeof t2.addEventListener) throw new TypeError('The "emitter" argument must be of type EventEmitter. Received type ' + typeof t2);
          t2.addEventListener(e2, (function i2(o2) {
            r2.once && t2.removeEventListener(e2, i2), n2(o2);
          }));
        }
      }
      Object.defineProperty(_, "defaultMaxListeners", { enumerable: true, get: function() {
        return G;
      }, set: function(t2) {
        if ("number" != typeof t2 || t2 < 0 || k(t2)) throw new RangeError('The value of "defaultMaxListeners" is out of range. It must be a non-negative number. Received ' + t2 + ".");
        G = t2;
      } }), _.init = function() {
        void 0 !== this._events && this._events !== Object.getPrototypeOf(this)._events || (this._events = /* @__PURE__ */ Object.create(null), this._eventsCount = 0), this._maxListeners = this._maxListeners || void 0;
      }, _.prototype.setMaxListeners = function(t2) {
        if ("number" != typeof t2 || t2 < 0 || k(t2)) throw new RangeError('The value of "n" is out of range. It must be a non-negative number. Received ' + t2 + ".");
        return this._maxListeners = t2, this;
      }, _.prototype.getMaxListeners = function() {
        return E(this);
      }, _.prototype.emit = function(t2) {
        for (var e2 = [], n2 = 1; n2 < arguments.length; n2++) e2.push(arguments[n2]);
        var r2 = "error" === t2, i2 = this._events;
        if (void 0 !== i2) r2 = r2 && void 0 === i2.error;
        else if (!r2) return false;
        if (r2) {
          var o2;
          if (e2.length > 0 && (o2 = e2[0]), o2 instanceof Error) throw o2;
          var a2 = new Error("Unhandled error." + (o2 ? " (" + o2.message + ")" : ""));
          throw a2.context = o2, a2;
        }
        var c2 = i2[t2];
        if (void 0 === c2) return false;
        if ("function" == typeof c2) m(c2, this, e2);
        else {
          var u2 = c2.length, d2 = N(c2, u2);
          for (n2 = 0; n2 < u2; ++n2) m(d2[n2], this, e2);
        }
        return true;
      }, _.prototype.addListener = function(t2, e2) {
        return A(this, t2, e2, false);
      }, _.prototype.on = _.prototype.addListener, _.prototype.prependListener = function(t2, e2) {
        return A(this, t2, e2, true);
      }, _.prototype.once = function(t2, e2) {
        return x(e2), this.on(t2, S(this, t2, e2)), this;
      }, _.prototype.prependOnceListener = function(t2, e2) {
        return x(e2), this.prependListener(t2, S(this, t2, e2)), this;
      }, _.prototype.removeListener = function(t2, e2) {
        var n2, r2, i2, o2, a2;
        if (x(e2), void 0 === (r2 = this._events)) return this;
        if (void 0 === (n2 = r2[t2])) return this;
        if (n2 === e2 || n2.listener === e2) 0 == --this._eventsCount ? this._events = /* @__PURE__ */ Object.create(null) : (delete r2[t2], r2.removeListener && this.emit("removeListener", t2, n2.listener || e2));
        else if ("function" != typeof n2) {
          for (i2 = -1, o2 = n2.length - 1; o2 >= 0; o2--) if (n2[o2] === e2 || n2[o2].listener === e2) {
            a2 = n2[o2].listener, i2 = o2;
            break;
          }
          if (i2 < 0) return this;
          0 === i2 ? n2.shift() : (function(t3, e3) {
            for (; e3 + 1 < t3.length; e3++) t3[e3] = t3[e3 + 1];
            t3.pop();
          })(n2, i2), 1 === n2.length && (r2[t2] = n2[0]), void 0 !== r2.removeListener && this.emit("removeListener", t2, a2 || e2);
        }
        return this;
      }, _.prototype.off = _.prototype.removeListener, _.prototype.removeAllListeners = function(t2) {
        var e2, n2, r2;
        if (void 0 === (n2 = this._events)) return this;
        if (void 0 === n2.removeListener) return 0 === arguments.length ? (this._events = /* @__PURE__ */ Object.create(null), this._eventsCount = 0) : void 0 !== n2[t2] && (0 == --this._eventsCount ? this._events = /* @__PURE__ */ Object.create(null) : delete n2[t2]), this;
        if (0 === arguments.length) {
          var i2, o2 = Object.keys(n2);
          for (r2 = 0; r2 < o2.length; ++r2) "removeListener" !== (i2 = o2[r2]) && this.removeAllListeners(i2);
          return this.removeAllListeners("removeListener"), this._events = /* @__PURE__ */ Object.create(null), this._eventsCount = 0, this;
        }
        if ("function" == typeof (e2 = n2[t2])) this.removeListener(t2, e2);
        else if (void 0 !== e2) for (r2 = e2.length - 1; r2 >= 0; r2--) this.removeListener(t2, e2[r2]);
        return this;
      }, _.prototype.listeners = function(t2) {
        return D(this, t2, true);
      }, _.prototype.rawListeners = function(t2) {
        return D(this, t2, false);
      }, _.listenerCount = function(t2, e2) {
        return "function" == typeof t2.listenerCount ? t2.listenerCount(e2) : U.call(t2, e2);
      }, _.prototype.listenerCount = U, _.prototype.eventNames = function() {
        return this._eventsCount > 0 ? w(this._events) : [];
      };
      var O = (function(t2) {
        function e2(e3) {
          var n2;
          return (n2 = t2.call(this) || this).name = "GraphError", n2.message = e3, n2;
        }
        return r(e2, t2), e2;
      })(c(Error)), C = (function(e2) {
        function n2(r2) {
          var i2;
          return (i2 = e2.call(this, r2) || this).name = "InvalidArgumentsGraphError", "function" == typeof Error.captureStackTrace && Error.captureStackTrace(t(i2), n2.prototype.constructor), i2;
        }
        return r(n2, e2), n2;
      })(O), M = (function(e2) {
        function n2(r2) {
          var i2;
          return (i2 = e2.call(this, r2) || this).name = "NotFoundGraphError", "function" == typeof Error.captureStackTrace && Error.captureStackTrace(t(i2), n2.prototype.constructor), i2;
        }
        return r(n2, e2), n2;
      })(O), z = (function(e2) {
        function n2(r2) {
          var i2;
          return (i2 = e2.call(this, r2) || this).name = "UsageGraphError", "function" == typeof Error.captureStackTrace && Error.captureStackTrace(t(i2), n2.prototype.constructor), i2;
        }
        return r(n2, e2), n2;
      })(O);
      function W(t2, e2) {
        this.key = t2, this.attributes = e2, this.clear();
      }
      function P(t2, e2) {
        this.key = t2, this.attributes = e2, this.clear();
      }
      function K(t2, e2) {
        this.key = t2, this.attributes = e2, this.clear();
      }
      function T(t2, e2, n2, r2, i2) {
        this.key = e2, this.attributes = i2, this.undirected = t2, this.source = n2, this.target = r2;
      }
      W.prototype.clear = function() {
        this.inDegree = 0, this.outDegree = 0, this.undirectedDegree = 0, this.undirectedLoops = 0, this.directedLoops = 0, this.in = {}, this.out = {}, this.undirected = {};
      }, P.prototype.clear = function() {
        this.inDegree = 0, this.outDegree = 0, this.directedLoops = 0, this.in = {}, this.out = {};
      }, K.prototype.clear = function() {
        this.undirectedDegree = 0, this.undirectedLoops = 0, this.undirected = {};
      }, T.prototype.attach = function() {
        var t2 = "out", e2 = "in";
        this.undirected && (t2 = e2 = "undirected");
        var n2 = this.source.key, r2 = this.target.key;
        this.source[t2][r2] = this, this.undirected && n2 === r2 || (this.target[e2][n2] = this);
      }, T.prototype.attachMulti = function() {
        var t2 = "out", e2 = "in", n2 = this.source.key, r2 = this.target.key;
        this.undirected && (t2 = e2 = "undirected");
        var i2 = this.source[t2], o2 = i2[r2];
        if (void 0 === o2) return i2[r2] = this, void (this.undirected && n2 === r2 || (this.target[e2][n2] = this));
        o2.previous = this, this.next = o2, i2[r2] = this, this.target[e2][n2] = this;
      }, T.prototype.detach = function() {
        var t2 = this.source.key, e2 = this.target.key, n2 = "out", r2 = "in";
        this.undirected && (n2 = r2 = "undirected"), delete this.source[n2][e2], delete this.target[r2][t2];
      }, T.prototype.detachMulti = function() {
        var t2 = this.source.key, e2 = this.target.key, n2 = "out", r2 = "in";
        this.undirected && (n2 = r2 = "undirected"), void 0 === this.previous ? void 0 === this.next ? (delete this.source[n2][e2], delete this.target[r2][t2]) : (this.next.previous = void 0, this.source[n2][e2] = this.next, this.target[r2][t2] = this.next) : (this.previous.next = this.next, void 0 !== this.next && (this.next.previous = this.previous));
      };
      var I = 0, R = 1, F = 3;
      function B(t2, e2, n2, r2, i2, o2, a2) {
        var c2, u2, d2, s2;
        if (r2 = "" + r2, n2 === I) {
          if (!(c2 = t2._nodes.get(r2))) throw new M("Graph.".concat(e2, ': could not find the "').concat(r2, '" node in the graph.'));
          d2 = i2, s2 = o2;
        } else if (n2 === F) {
          if (i2 = "" + i2, !(u2 = t2._edges.get(i2))) throw new M("Graph.".concat(e2, ': could not find the "').concat(i2, '" edge in the graph.'));
          var h2 = u2.source.key, p2 = u2.target.key;
          if (r2 === h2) c2 = u2.target;
          else {
            if (r2 !== p2) throw new M("Graph.".concat(e2, ': the "').concat(r2, '" node is not attached to the "').concat(i2, '" edge (').concat(h2, ", ").concat(p2, ")."));
            c2 = u2.source;
          }
          d2 = o2, s2 = a2;
        } else {
          if (!(u2 = t2._edges.get(r2))) throw new M("Graph.".concat(e2, ': could not find the "').concat(r2, '" edge in the graph.'));
          c2 = n2 === R ? u2.source : u2.target, d2 = i2, s2 = o2;
        }
        return [c2, d2, s2];
      }
      var Y = [{ name: function(t2) {
        return "get".concat(t2, "Attribute");
      }, attacher: function(t2, e2, n2) {
        t2.prototype[e2] = function(t3, r2, i2) {
          var o2 = B(this, e2, n2, t3, r2, i2), a2 = o2[0], c2 = o2[1];
          return a2.attributes[c2];
        };
      } }, { name: function(t2) {
        return "get".concat(t2, "Attributes");
      }, attacher: function(t2, e2, n2) {
        t2.prototype[e2] = function(t3, r2) {
          return B(this, e2, n2, t3, r2)[0].attributes;
        };
      } }, { name: function(t2) {
        return "has".concat(t2, "Attribute");
      }, attacher: function(t2, e2, n2) {
        t2.prototype[e2] = function(t3, r2, i2) {
          var o2 = B(this, e2, n2, t3, r2, i2), a2 = o2[0], c2 = o2[1];
          return a2.attributes.hasOwnProperty(c2);
        };
      } }, { name: function(t2) {
        return "set".concat(t2, "Attribute");
      }, attacher: function(t2, e2, n2) {
        t2.prototype[e2] = function(t3, r2, i2, o2) {
          var a2 = B(this, e2, n2, t3, r2, i2, o2), c2 = a2[0], u2 = a2[1], d2 = a2[2];
          return c2.attributes[u2] = d2, this.emit("nodeAttributesUpdated", { key: c2.key, type: "set", attributes: c2.attributes, name: u2 }), this;
        };
      } }, { name: function(t2) {
        return "update".concat(t2, "Attribute");
      }, attacher: function(t2, e2, n2) {
        t2.prototype[e2] = function(t3, r2, i2, o2) {
          var a2 = B(this, e2, n2, t3, r2, i2, o2), c2 = a2[0], u2 = a2[1], d2 = a2[2];
          if ("function" != typeof d2) throw new C("Graph.".concat(e2, ": updater should be a function."));
          var s2 = c2.attributes, h2 = d2(s2[u2]);
          return s2[u2] = h2, this.emit("nodeAttributesUpdated", { key: c2.key, type: "set", attributes: c2.attributes, name: u2 }), this;
        };
      } }, { name: function(t2) {
        return "remove".concat(t2, "Attribute");
      }, attacher: function(t2, e2, n2) {
        t2.prototype[e2] = function(t3, r2, i2) {
          var o2 = B(this, e2, n2, t3, r2, i2), a2 = o2[0], c2 = o2[1];
          return delete a2.attributes[c2], this.emit("nodeAttributesUpdated", { key: a2.key, type: "remove", attributes: a2.attributes, name: c2 }), this;
        };
      } }, { name: function(t2) {
        return "replace".concat(t2, "Attributes");
      }, attacher: function(t2, e2, n2) {
        t2.prototype[e2] = function(t3, r2, i2) {
          var o2 = B(this, e2, n2, t3, r2, i2), a2 = o2[0], c2 = o2[1];
          if (!s(c2)) throw new C("Graph.".concat(e2, ": provided attributes are not a plain object."));
          return a2.attributes = c2, this.emit("nodeAttributesUpdated", { key: a2.key, type: "replace", attributes: a2.attributes }), this;
        };
      } }, { name: function(t2) {
        return "merge".concat(t2, "Attributes");
      }, attacher: function(t2, e2, n2) {
        t2.prototype[e2] = function(t3, r2, i2) {
          var o2 = B(this, e2, n2, t3, r2, i2), a2 = o2[0], c2 = o2[1];
          if (!s(c2)) throw new C("Graph.".concat(e2, ": provided attributes are not a plain object."));
          return u(a2.attributes, c2), this.emit("nodeAttributesUpdated", { key: a2.key, type: "merge", attributes: a2.attributes, data: c2 }), this;
        };
      } }, { name: function(t2) {
        return "update".concat(t2, "Attributes");
      }, attacher: function(t2, e2, n2) {
        t2.prototype[e2] = function(t3, r2, i2) {
          var o2 = B(this, e2, n2, t3, r2, i2), a2 = o2[0], c2 = o2[1];
          if ("function" != typeof c2) throw new C("Graph.".concat(e2, ": provided updater is not a function."));
          return a2.attributes = c2(a2.attributes), this.emit("nodeAttributesUpdated", { key: a2.key, type: "update", attributes: a2.attributes }), this;
        };
      } }];
      var J = [{ name: function(t2) {
        return "get".concat(t2, "Attribute");
      }, attacher: function(t2, e2, n2) {
        t2.prototype[e2] = function(t3, r2) {
          var i2;
          if ("mixed" !== this.type && "mixed" !== n2 && n2 !== this.type) throw new z("Graph.".concat(e2, ": cannot find this type of edges in your ").concat(this.type, " graph."));
          if (arguments.length > 2) {
            if (this.multi) throw new z("Graph.".concat(e2, ": cannot use a {source,target} combo when asking about an edge's attributes in a MultiGraph since we cannot infer the one you want information about."));
            var o2 = "" + t3, a2 = "" + r2;
            if (r2 = arguments[2], !(i2 = d(this, o2, a2, n2))) throw new M("Graph.".concat(e2, ': could not find an edge for the given path ("').concat(o2, '" - "').concat(a2, '").'));
          } else {
            if ("mixed" !== n2) throw new z("Graph.".concat(e2, ": calling this method with only a key (vs. a source and target) does not make sense since an edge with this key could have the other type."));
            if (t3 = "" + t3, !(i2 = this._edges.get(t3))) throw new M("Graph.".concat(e2, ': could not find the "').concat(t3, '" edge in the graph.'));
          }
          return i2.attributes[r2];
        };
      } }, { name: function(t2) {
        return "get".concat(t2, "Attributes");
      }, attacher: function(t2, e2, n2) {
        t2.prototype[e2] = function(t3) {
          var r2;
          if ("mixed" !== this.type && "mixed" !== n2 && n2 !== this.type) throw new z("Graph.".concat(e2, ": cannot find this type of edges in your ").concat(this.type, " graph."));
          if (arguments.length > 1) {
            if (this.multi) throw new z("Graph.".concat(e2, ": cannot use a {source,target} combo when asking about an edge's attributes in a MultiGraph since we cannot infer the one you want information about."));
            var i2 = "" + t3, o2 = "" + arguments[1];
            if (!(r2 = d(this, i2, o2, n2))) throw new M("Graph.".concat(e2, ': could not find an edge for the given path ("').concat(i2, '" - "').concat(o2, '").'));
          } else {
            if ("mixed" !== n2) throw new z("Graph.".concat(e2, ": calling this method with only a key (vs. a source and target) does not make sense since an edge with this key could have the other type."));
            if (t3 = "" + t3, !(r2 = this._edges.get(t3))) throw new M("Graph.".concat(e2, ': could not find the "').concat(t3, '" edge in the graph.'));
          }
          return r2.attributes;
        };
      } }, { name: function(t2) {
        return "has".concat(t2, "Attribute");
      }, attacher: function(t2, e2, n2) {
        t2.prototype[e2] = function(t3, r2) {
          var i2;
          if ("mixed" !== this.type && "mixed" !== n2 && n2 !== this.type) throw new z("Graph.".concat(e2, ": cannot find this type of edges in your ").concat(this.type, " graph."));
          if (arguments.length > 2) {
            if (this.multi) throw new z("Graph.".concat(e2, ": cannot use a {source,target} combo when asking about an edge's attributes in a MultiGraph since we cannot infer the one you want information about."));
            var o2 = "" + t3, a2 = "" + r2;
            if (r2 = arguments[2], !(i2 = d(this, o2, a2, n2))) throw new M("Graph.".concat(e2, ': could not find an edge for the given path ("').concat(o2, '" - "').concat(a2, '").'));
          } else {
            if ("mixed" !== n2) throw new z("Graph.".concat(e2, ": calling this method with only a key (vs. a source and target) does not make sense since an edge with this key could have the other type."));
            if (t3 = "" + t3, !(i2 = this._edges.get(t3))) throw new M("Graph.".concat(e2, ': could not find the "').concat(t3, '" edge in the graph.'));
          }
          return i2.attributes.hasOwnProperty(r2);
        };
      } }, { name: function(t2) {
        return "set".concat(t2, "Attribute");
      }, attacher: function(t2, e2, n2) {
        t2.prototype[e2] = function(t3, r2, i2) {
          var o2;
          if ("mixed" !== this.type && "mixed" !== n2 && n2 !== this.type) throw new z("Graph.".concat(e2, ": cannot find this type of edges in your ").concat(this.type, " graph."));
          if (arguments.length > 3) {
            if (this.multi) throw new z("Graph.".concat(e2, ": cannot use a {source,target} combo when asking about an edge's attributes in a MultiGraph since we cannot infer the one you want information about."));
            var a2 = "" + t3, c2 = "" + r2;
            if (r2 = arguments[2], i2 = arguments[3], !(o2 = d(this, a2, c2, n2))) throw new M("Graph.".concat(e2, ': could not find an edge for the given path ("').concat(a2, '" - "').concat(c2, '").'));
          } else {
            if ("mixed" !== n2) throw new z("Graph.".concat(e2, ": calling this method with only a key (vs. a source and target) does not make sense since an edge with this key could have the other type."));
            if (t3 = "" + t3, !(o2 = this._edges.get(t3))) throw new M("Graph.".concat(e2, ': could not find the "').concat(t3, '" edge in the graph.'));
          }
          return o2.attributes[r2] = i2, this.emit("edgeAttributesUpdated", { key: o2.key, type: "set", attributes: o2.attributes, name: r2 }), this;
        };
      } }, { name: function(t2) {
        return "update".concat(t2, "Attribute");
      }, attacher: function(t2, e2, n2) {
        t2.prototype[e2] = function(t3, r2, i2) {
          var o2;
          if ("mixed" !== this.type && "mixed" !== n2 && n2 !== this.type) throw new z("Graph.".concat(e2, ": cannot find this type of edges in your ").concat(this.type, " graph."));
          if (arguments.length > 3) {
            if (this.multi) throw new z("Graph.".concat(e2, ": cannot use a {source,target} combo when asking about an edge's attributes in a MultiGraph since we cannot infer the one you want information about."));
            var a2 = "" + t3, c2 = "" + r2;
            if (r2 = arguments[2], i2 = arguments[3], !(o2 = d(this, a2, c2, n2))) throw new M("Graph.".concat(e2, ': could not find an edge for the given path ("').concat(a2, '" - "').concat(c2, '").'));
          } else {
            if ("mixed" !== n2) throw new z("Graph.".concat(e2, ": calling this method with only a key (vs. a source and target) does not make sense since an edge with this key could have the other type."));
            if (t3 = "" + t3, !(o2 = this._edges.get(t3))) throw new M("Graph.".concat(e2, ': could not find the "').concat(t3, '" edge in the graph.'));
          }
          if ("function" != typeof i2) throw new C("Graph.".concat(e2, ": updater should be a function."));
          return o2.attributes[r2] = i2(o2.attributes[r2]), this.emit("edgeAttributesUpdated", { key: o2.key, type: "set", attributes: o2.attributes, name: r2 }), this;
        };
      } }, { name: function(t2) {
        return "remove".concat(t2, "Attribute");
      }, attacher: function(t2, e2, n2) {
        t2.prototype[e2] = function(t3, r2) {
          var i2;
          if ("mixed" !== this.type && "mixed" !== n2 && n2 !== this.type) throw new z("Graph.".concat(e2, ": cannot find this type of edges in your ").concat(this.type, " graph."));
          if (arguments.length > 2) {
            if (this.multi) throw new z("Graph.".concat(e2, ": cannot use a {source,target} combo when asking about an edge's attributes in a MultiGraph since we cannot infer the one you want information about."));
            var o2 = "" + t3, a2 = "" + r2;
            if (r2 = arguments[2], !(i2 = d(this, o2, a2, n2))) throw new M("Graph.".concat(e2, ': could not find an edge for the given path ("').concat(o2, '" - "').concat(a2, '").'));
          } else {
            if ("mixed" !== n2) throw new z("Graph.".concat(e2, ": calling this method with only a key (vs. a source and target) does not make sense since an edge with this key could have the other type."));
            if (t3 = "" + t3, !(i2 = this._edges.get(t3))) throw new M("Graph.".concat(e2, ': could not find the "').concat(t3, '" edge in the graph.'));
          }
          return delete i2.attributes[r2], this.emit("edgeAttributesUpdated", { key: i2.key, type: "remove", attributes: i2.attributes, name: r2 }), this;
        };
      } }, { name: function(t2) {
        return "replace".concat(t2, "Attributes");
      }, attacher: function(t2, e2, n2) {
        t2.prototype[e2] = function(t3, r2) {
          var i2;
          if ("mixed" !== this.type && "mixed" !== n2 && n2 !== this.type) throw new z("Graph.".concat(e2, ": cannot find this type of edges in your ").concat(this.type, " graph."));
          if (arguments.length > 2) {
            if (this.multi) throw new z("Graph.".concat(e2, ": cannot use a {source,target} combo when asking about an edge's attributes in a MultiGraph since we cannot infer the one you want information about."));
            var o2 = "" + t3, a2 = "" + r2;
            if (r2 = arguments[2], !(i2 = d(this, o2, a2, n2))) throw new M("Graph.".concat(e2, ': could not find an edge for the given path ("').concat(o2, '" - "').concat(a2, '").'));
          } else {
            if ("mixed" !== n2) throw new z("Graph.".concat(e2, ": calling this method with only a key (vs. a source and target) does not make sense since an edge with this key could have the other type."));
            if (t3 = "" + t3, !(i2 = this._edges.get(t3))) throw new M("Graph.".concat(e2, ': could not find the "').concat(t3, '" edge in the graph.'));
          }
          if (!s(r2)) throw new C("Graph.".concat(e2, ": provided attributes are not a plain object."));
          return i2.attributes = r2, this.emit("edgeAttributesUpdated", { key: i2.key, type: "replace", attributes: i2.attributes }), this;
        };
      } }, { name: function(t2) {
        return "merge".concat(t2, "Attributes");
      }, attacher: function(t2, e2, n2) {
        t2.prototype[e2] = function(t3, r2) {
          var i2;
          if ("mixed" !== this.type && "mixed" !== n2 && n2 !== this.type) throw new z("Graph.".concat(e2, ": cannot find this type of edges in your ").concat(this.type, " graph."));
          if (arguments.length > 2) {
            if (this.multi) throw new z("Graph.".concat(e2, ": cannot use a {source,target} combo when asking about an edge's attributes in a MultiGraph since we cannot infer the one you want information about."));
            var o2 = "" + t3, a2 = "" + r2;
            if (r2 = arguments[2], !(i2 = d(this, o2, a2, n2))) throw new M("Graph.".concat(e2, ': could not find an edge for the given path ("').concat(o2, '" - "').concat(a2, '").'));
          } else {
            if ("mixed" !== n2) throw new z("Graph.".concat(e2, ": calling this method with only a key (vs. a source and target) does not make sense since an edge with this key could have the other type."));
            if (t3 = "" + t3, !(i2 = this._edges.get(t3))) throw new M("Graph.".concat(e2, ': could not find the "').concat(t3, '" edge in the graph.'));
          }
          if (!s(r2)) throw new C("Graph.".concat(e2, ": provided attributes are not a plain object."));
          return u(i2.attributes, r2), this.emit("edgeAttributesUpdated", { key: i2.key, type: "merge", attributes: i2.attributes, data: r2 }), this;
        };
      } }, { name: function(t2) {
        return "update".concat(t2, "Attributes");
      }, attacher: function(t2, e2, n2) {
        t2.prototype[e2] = function(t3, r2) {
          var i2;
          if ("mixed" !== this.type && "mixed" !== n2 && n2 !== this.type) throw new z("Graph.".concat(e2, ": cannot find this type of edges in your ").concat(this.type, " graph."));
          if (arguments.length > 2) {
            if (this.multi) throw new z("Graph.".concat(e2, ": cannot use a {source,target} combo when asking about an edge's attributes in a MultiGraph since we cannot infer the one you want information about."));
            var o2 = "" + t3, a2 = "" + r2;
            if (r2 = arguments[2], !(i2 = d(this, o2, a2, n2))) throw new M("Graph.".concat(e2, ': could not find an edge for the given path ("').concat(o2, '" - "').concat(a2, '").'));
          } else {
            if ("mixed" !== n2) throw new z("Graph.".concat(e2, ": calling this method with only a key (vs. a source and target) does not make sense since an edge with this key could have the other type."));
            if (t3 = "" + t3, !(i2 = this._edges.get(t3))) throw new M("Graph.".concat(e2, ': could not find the "').concat(t3, '" edge in the graph.'));
          }
          if ("function" != typeof r2) throw new C("Graph.".concat(e2, ": provided updater is not a function."));
          return i2.attributes = r2(i2.attributes), this.emit("edgeAttributesUpdated", { key: i2.key, type: "update", attributes: i2.attributes }), this;
        };
      } }];
      var q = [{ name: "edges", type: "mixed" }, { name: "inEdges", type: "directed", direction: "in" }, { name: "outEdges", type: "directed", direction: "out" }, { name: "inboundEdges", type: "mixed", direction: "in" }, { name: "outboundEdges", type: "mixed", direction: "out" }, { name: "directedEdges", type: "directed" }, { name: "undirectedEdges", type: "undirected" }];
      function H(t2, e2, n2, r2) {
        var i2 = false;
        for (var o2 in e2) if (o2 !== r2) {
          var a2 = e2[o2];
          if (i2 = n2(a2.key, a2.attributes, a2.source.key, a2.target.key, a2.source.attributes, a2.target.attributes, a2.undirected), t2 && i2) return a2.key;
        }
      }
      function Q(t2, e2, n2, r2) {
        var i2, o2, a2, c2 = false;
        for (var u2 in e2) if (u2 !== r2) {
          i2 = e2[u2];
          do {
            if (o2 = i2.source, a2 = i2.target, c2 = n2(i2.key, i2.attributes, o2.key, a2.key, o2.attributes, a2.attributes, i2.undirected), t2 && c2) return i2.key;
            i2 = i2.next;
          } while (void 0 !== i2);
        }
      }
      function V(t2, n2) {
        var r2, i2 = Object.keys(t2), o2 = i2.length, a2 = 0;
        return e(e({}, Symbol.iterator, (function() {
          return this;
        })), "next", (function() {
          do {
            if (r2) r2 = r2.next;
            else {
              if (a2 >= o2) return { done: true };
              var e2 = i2[a2++];
              if (e2 === n2) {
                r2 = void 0;
                continue;
              }
              r2 = t2[e2];
            }
          } while (!r2);
          return { done: false, value: { edge: r2.key, attributes: r2.attributes, source: r2.source.key, target: r2.target.key, sourceAttributes: r2.source.attributes, targetAttributes: r2.target.attributes, undirected: r2.undirected } };
        }));
      }
      function X(t2, e2, n2, r2) {
        var i2 = e2[n2];
        if (i2) {
          var o2 = i2.source, a2 = i2.target;
          return r2(i2.key, i2.attributes, o2.key, a2.key, o2.attributes, a2.attributes, i2.undirected) && t2 ? i2.key : void 0;
        }
      }
      function Z(t2, e2, n2, r2) {
        var i2 = e2[n2];
        if (i2) {
          var o2 = false;
          do {
            if (o2 = r2(i2.key, i2.attributes, i2.source.key, i2.target.key, i2.source.attributes, i2.target.attributes, i2.undirected), t2 && o2) return i2.key;
            i2 = i2.next;
          } while (void 0 !== i2);
        }
      }
      function $(t2, n2) {
        var r2 = t2[n2];
        if (void 0 !== r2.next) return e(e({}, Symbol.iterator, (function() {
          return this;
        })), "next", (function() {
          if (!r2) return { done: true };
          var t3 = { edge: r2.key, attributes: r2.attributes, source: r2.source.key, target: r2.target.key, sourceAttributes: r2.source.attributes, targetAttributes: r2.target.attributes, undirected: r2.undirected };
          return r2 = r2.next, { done: false, value: t3 };
        }));
        var i2 = false;
        return e(e({}, Symbol.iterator, (function() {
          return this;
        })), "next", (function() {
          return true === i2 ? { done: true } : (i2 = true, { done: false, value: { edge: r2.key, attributes: r2.attributes, source: r2.source.key, target: r2.target.key, sourceAttributes: r2.source.attributes, targetAttributes: r2.target.attributes, undirected: r2.undirected } });
        }));
      }
      function tt(t2, e2, n2, r2) {
        if (0 !== e2.size) {
          for (var i2, o2, a2 = "mixed" !== n2 && n2 !== e2.type, c2 = "undirected" === n2, u2 = false, d2 = e2._edges.values(); true !== (i2 = d2.next()).done; ) if (o2 = i2.value, !a2 || o2.undirected === c2) {
            var s2 = o2, h2 = s2.key, p2 = s2.attributes, f2 = s2.source, l2 = s2.target;
            if (u2 = r2(h2, p2, f2.key, l2.key, f2.attributes, l2.attributes, o2.undirected), t2 && u2) return h2;
          }
        }
      }
      function et(t2, e2, n2, r2, i2, o2) {
        var a2, c2 = e2 ? Q : H;
        if ("undirected" !== n2) {
          if ("out" !== r2 && (a2 = c2(t2, i2.in, o2), t2 && a2)) return a2;
          if ("in" !== r2 && (a2 = c2(t2, i2.out, o2, r2 ? void 0 : i2.key), t2 && a2)) return a2;
        }
        if ("directed" !== n2 && (a2 = c2(t2, i2.undirected, o2), t2 && a2)) return a2;
      }
      function nt(t2, e2, n2, r2, i2, o2, a2) {
        var c2, u2 = n2 ? Z : X;
        if ("undirected" !== e2) {
          if (void 0 !== i2.in && "out" !== r2 && (c2 = u2(t2, i2.in, o2, a2), t2 && c2)) return c2;
          if (void 0 !== i2.out && "in" !== r2 && (r2 || i2.key !== o2) && (c2 = u2(t2, i2.out, o2, a2), t2 && c2)) return c2;
        }
        if ("directed" !== e2 && void 0 !== i2.undirected && (c2 = u2(t2, i2.undirected, o2, a2), t2 && c2)) return c2;
      }
      function rt(t2, e2) {
        var n2 = e2.name, r2 = e2.type, i2 = e2.direction;
        t2.prototype[n2] = function(t3, e3) {
          if ("mixed" !== r2 && "mixed" !== this.type && r2 !== this.type) return [];
          if (!arguments.length) return (function(t4, e4) {
            if (0 === t4.size) return [];
            if ("mixed" === e4 || e4 === t4.type) return Array.from(t4._edges.keys());
            for (var n3, r3, i3 = "undirected" === e4 ? t4.undirectedSize : t4.directedSize, o3 = new Array(i3), a3 = "undirected" === e4, c2 = t4._edges.values(), u2 = 0; true !== (n3 = c2.next()).done; ) (r3 = n3.value).undirected === a3 && (o3[u2++] = r3.key);
            return o3;
          })(this, r2);
          if (1 === arguments.length) {
            t3 = "" + t3;
            var o2 = this._nodes.get(t3);
            if (void 0 === o2) throw new M("Graph.".concat(n2, ': could not find the "').concat(t3, '" node in the graph.'));
            return (function(t4, e4, n3, r3) {
              var i3 = [];
              return et(false, t4, e4, n3, r3, (function(t5) {
                i3.push(t5);
              })), i3;
            })(this.multi, "mixed" === r2 ? this.type : r2, i2, o2);
          }
          if (2 === arguments.length) {
            t3 = "" + t3, e3 = "" + e3;
            var a2 = this._nodes.get(t3);
            if (!a2) throw new M("Graph.".concat(n2, ':  could not find the "').concat(t3, '" source node in the graph.'));
            if (!this._nodes.has(e3)) throw new M("Graph.".concat(n2, ':  could not find the "').concat(e3, '" target node in the graph.'));
            return (function(t4, e4, n3, r3, i3) {
              var o3 = [];
              return nt(false, t4, e4, n3, r3, i3, (function(t5) {
                o3.push(t5);
              })), o3;
            })(r2, this.multi, i2, a2, e3);
          }
          throw new C("Graph.".concat(n2, ": too many arguments (expecting 0, 1 or 2 and got ").concat(arguments.length, ")."));
        };
      }
      function it(t2, n2) {
        var r2 = n2.name, i2 = n2.type, o2 = n2.direction, a2 = r2.slice(0, -1) + "Entries";
        t2.prototype[a2] = function(t3, n3) {
          if ("mixed" !== i2 && "mixed" !== this.type && i2 !== this.type) return y();
          if (!arguments.length) return (function(t4, n4) {
            if (0 === t4.size) return y();
            var r4 = "mixed" !== n4 && n4 !== t4.type, i3 = "undirected" === n4, o3 = t4._edges.values();
            return e(e({}, Symbol.iterator, (function() {
              return this;
            })), "next", (function() {
              for (var t5, e2; ; ) {
                if ((t5 = o3.next()).done) return t5;
                if (e2 = t5.value, !r4 || e2.undirected === i3) break;
              }
              return { value: { edge: e2.key, attributes: e2.attributes, source: e2.source.key, target: e2.target.key, sourceAttributes: e2.source.attributes, targetAttributes: e2.target.attributes, undirected: e2.undirected }, done: false };
            }));
          })(this, i2);
          if (1 === arguments.length) {
            t3 = "" + t3;
            var r3 = this._nodes.get(t3);
            if (!r3) throw new M("Graph.".concat(a2, ': could not find the "').concat(t3, '" node in the graph.'));
            return (function(t4, e2, n4) {
              var r4 = y();
              return "undirected" !== t4 && ("out" !== e2 && void 0 !== n4.in && (r4 = g(r4, V(n4.in))), "in" !== e2 && void 0 !== n4.out && (r4 = g(r4, V(n4.out, e2 ? void 0 : n4.key)))), "directed" !== t4 && void 0 !== n4.undirected && (r4 = g(r4, V(n4.undirected))), r4;
            })(i2, o2, r3);
          }
          if (2 === arguments.length) {
            t3 = "" + t3, n3 = "" + n3;
            var c2 = this._nodes.get(t3);
            if (!c2) throw new M("Graph.".concat(a2, ':  could not find the "').concat(t3, '" source node in the graph.'));
            if (!this._nodes.has(n3)) throw new M("Graph.".concat(a2, ':  could not find the "').concat(n3, '" target node in the graph.'));
            return (function(t4, e2, n4, r4) {
              var i3 = y();
              return "undirected" !== t4 && (void 0 !== n4.in && "out" !== e2 && r4 in n4.in && (i3 = g(i3, $(n4.in, r4))), void 0 !== n4.out && "in" !== e2 && r4 in n4.out && (e2 || n4.key !== r4) && (i3 = g(i3, $(n4.out, r4)))), "directed" !== t4 && void 0 !== n4.undirected && r4 in n4.undirected && (i3 = g(i3, $(n4.undirected, r4))), i3;
            })(i2, o2, c2, n3);
          }
          throw new C("Graph.".concat(a2, ": too many arguments (expecting 0, 1 or 2 and got ").concat(arguments.length, ")."));
        };
      }
      var ot = [{ name: "neighbors", type: "mixed" }, { name: "inNeighbors", type: "directed", direction: "in" }, { name: "outNeighbors", type: "directed", direction: "out" }, { name: "inboundNeighbors", type: "mixed", direction: "in" }, { name: "outboundNeighbors", type: "mixed", direction: "out" }, { name: "directedNeighbors", type: "directed" }, { name: "undirectedNeighbors", type: "undirected" }];
      function at() {
        this.A = null, this.B = null;
      }
      function ct(t2, e2, n2, r2, i2) {
        for (var o2 in r2) {
          var a2 = r2[o2], c2 = a2.source, u2 = a2.target, d2 = c2 === n2 ? u2 : c2;
          if (!e2 || !e2.has(d2.key)) {
            var s2 = i2(d2.key, d2.attributes);
            if (t2 && s2) return d2.key;
          }
        }
      }
      function ut(t2, e2, n2, r2, i2) {
        if ("mixed" !== e2) {
          if ("undirected" === e2) return ct(t2, null, r2, r2.undirected, i2);
          if ("string" == typeof n2) return ct(t2, null, r2, r2[n2], i2);
        }
        var o2, a2 = new at();
        if ("undirected" !== e2) {
          if ("out" !== n2) {
            if (o2 = ct(t2, null, r2, r2.in, i2), t2 && o2) return o2;
            a2.wrap(r2.in);
          }
          if ("in" !== n2) {
            if (o2 = ct(t2, a2, r2, r2.out, i2), t2 && o2) return o2;
            a2.wrap(r2.out);
          }
        }
        if ("directed" !== e2 && (o2 = ct(t2, a2, r2, r2.undirected, i2), t2 && o2)) return o2;
      }
      function dt(t2, n2, r2) {
        var i2 = Object.keys(r2), o2 = i2.length, a2 = 0;
        return e(e({}, Symbol.iterator, (function() {
          return this;
        })), "next", (function() {
          var e2 = null;
          do {
            if (a2 >= o2) return t2 && t2.wrap(r2), { done: true };
            var c2 = r2[i2[a2++]], u2 = c2.source, d2 = c2.target;
            e2 = u2 === n2 ? d2 : u2, t2 && t2.has(e2.key) && (e2 = null);
          } while (null === e2);
          return { done: false, value: { neighbor: e2.key, attributes: e2.attributes } };
        }));
      }
      function st(t2, e2) {
        var n2 = e2.name, r2 = e2.type, i2 = e2.direction;
        t2.prototype[n2] = function(t3) {
          if ("mixed" !== r2 && "mixed" !== this.type && r2 !== this.type) return [];
          t3 = "" + t3;
          var e3 = this._nodes.get(t3);
          if (void 0 === e3) throw new M("Graph.".concat(n2, ': could not find the "').concat(t3, '" node in the graph.'));
          return (function(t4, e4, n3) {
            if ("mixed" !== t4) {
              if ("undirected" === t4) return Object.keys(n3.undirected);
              if ("string" == typeof e4) return Object.keys(n3[e4]);
            }
            var r3 = [];
            return ut(false, t4, e4, n3, (function(t5) {
              r3.push(t5);
            })), r3;
          })("mixed" === r2 ? this.type : r2, i2, e3);
        };
      }
      function ht(t2, e2) {
        var n2 = e2.name, r2 = e2.type, i2 = e2.direction, o2 = n2.slice(0, -1) + "Entries";
        t2.prototype[o2] = function(t3) {
          if ("mixed" !== r2 && "mixed" !== this.type && r2 !== this.type) return y();
          t3 = "" + t3;
          var e3 = this._nodes.get(t3);
          if (void 0 === e3) throw new M("Graph.".concat(o2, ': could not find the "').concat(t3, '" node in the graph.'));
          return (function(t4, e4, n3) {
            if ("mixed" !== t4) {
              if ("undirected" === t4) return dt(null, n3, n3.undirected);
              if ("string" == typeof e4) return dt(null, n3, n3[e4]);
            }
            var r3 = y(), i3 = new at();
            return "undirected" !== t4 && ("out" !== e4 && (r3 = g(r3, dt(i3, n3, n3.in))), "in" !== e4 && (r3 = g(r3, dt(i3, n3, n3.out)))), "directed" !== t4 && (r3 = g(r3, dt(i3, n3, n3.undirected))), r3;
          })("mixed" === r2 ? this.type : r2, i2, e3);
        };
      }
      function pt(t2, e2, n2, r2, i2) {
        for (var o2, a2, c2, u2, d2, s2, h2, p2 = r2._nodes.values(), f2 = r2.type; true !== (o2 = p2.next()).done; ) {
          var l2 = false;
          if (a2 = o2.value, "undirected" !== f2) for (c2 in u2 = a2.out) {
            d2 = u2[c2];
            do {
              if (s2 = d2.target, l2 = true, h2 = i2(a2.key, s2.key, a2.attributes, s2.attributes, d2.key, d2.attributes, d2.undirected), t2 && h2) return d2;
              d2 = d2.next;
            } while (d2);
          }
          if ("directed" !== f2) {
            for (c2 in u2 = a2.undirected) if (!(e2 && a2.key > c2)) {
              d2 = u2[c2];
              do {
                if ((s2 = d2.target).key !== c2 && (s2 = d2.source), l2 = true, h2 = i2(a2.key, s2.key, a2.attributes, s2.attributes, d2.key, d2.attributes, d2.undirected), t2 && h2) return d2;
                d2 = d2.next;
              } while (d2);
            }
          }
          if (n2 && !l2 && (h2 = i2(a2.key, null, a2.attributes, null, null, null, null), t2 && h2)) return null;
        }
      }
      function ft(t2) {
        if (!s(t2)) throw new C('Graph.import: invalid serialized node. A serialized node should be a plain object with at least a "key" property.');
        if (!("key" in t2)) throw new C("Graph.import: serialized node is missing its key.");
        if ("attributes" in t2 && (!s(t2.attributes) || null === t2.attributes)) throw new C("Graph.import: invalid attributes. Attributes should be a plain object, null or omitted.");
      }
      function lt(t2) {
        if (!s(t2)) throw new C('Graph.import: invalid serialized edge. A serialized edge should be a plain object with at least a "source" & "target" property.');
        if (!("source" in t2)) throw new C("Graph.import: serialized edge is missing its source.");
        if (!("target" in t2)) throw new C("Graph.import: serialized edge is missing its target.");
        if ("attributes" in t2 && (!s(t2.attributes) || null === t2.attributes)) throw new C("Graph.import: invalid attributes. Attributes should be a plain object, null or omitted.");
        if ("undirected" in t2 && "boolean" != typeof t2.undirected) throw new C("Graph.import: invalid undirectedness information. Undirected should be boolean or omitted.");
      }
      at.prototype.wrap = function(t2) {
        null === this.A ? this.A = t2 : null === this.B && (this.B = t2);
      }, at.prototype.has = function(t2) {
        return null !== this.A && t2 in this.A || null !== this.B && t2 in this.B;
      };
      var gt, yt = (gt = 255 & Math.floor(256 * Math.random()), function() {
        return gt++;
      }), wt = /* @__PURE__ */ new Set(["directed", "undirected", "mixed"]), vt = /* @__PURE__ */ new Set(["domain", "_events", "_eventsCount", "_maxListeners"]), bt = { allowSelfLoops: true, multi: false, type: "mixed" };
      function mt(t2, e2, n2) {
        var r2 = new t2.NodeDataClass(e2, n2);
        return t2._nodes.set(e2, r2), t2.emit("nodeAdded", { key: e2, attributes: n2 }), r2;
      }
      function kt(t2, e2, n2, r2, i2, o2, a2, c2) {
        if (!r2 && "undirected" === t2.type) throw new z("Graph.".concat(e2, ": you cannot add a directed edge to an undirected graph. Use the #.addEdge or #.addUndirectedEdge instead."));
        if (r2 && "directed" === t2.type) throw new z("Graph.".concat(e2, ": you cannot add an undirected edge to a directed graph. Use the #.addEdge or #.addDirectedEdge instead."));
        if (c2 && !s(c2)) throw new C("Graph.".concat(e2, ': invalid attributes. Expecting an object but got "').concat(c2, '"'));
        if (o2 = "" + o2, a2 = "" + a2, c2 = c2 || {}, !t2.allowSelfLoops && o2 === a2) throw new z("Graph.".concat(e2, ': source & target are the same ("').concat(o2, `"), thus creating a loop explicitly forbidden by this graph 'allowSelfLoops' option set to false.`));
        var u2 = t2._nodes.get(o2), d2 = t2._nodes.get(a2);
        if (!u2) throw new M("Graph.".concat(e2, ': source node "').concat(o2, '" not found.'));
        if (!d2) throw new M("Graph.".concat(e2, ': target node "').concat(a2, '" not found.'));
        var h2 = { key: null, undirected: r2, source: o2, target: a2, attributes: c2 };
        if (n2) i2 = t2._edgeKeyGenerator();
        else if (i2 = "" + i2, t2._edges.has(i2)) throw new z("Graph.".concat(e2, ': the "').concat(i2, '" edge already exists in the graph.'));
        if (!t2.multi && (r2 ? void 0 !== u2.undirected[a2] : void 0 !== u2.out[a2])) throw new z("Graph.".concat(e2, ': an edge linking "').concat(o2, '" to "').concat(a2, `" already exists. If you really want to add multiple edges linking those nodes, you should create a multi graph by using the 'multi' option.`));
        var p2 = new T(r2, i2, u2, d2, c2);
        t2._edges.set(i2, p2);
        var f2 = o2 === a2;
        return r2 ? (u2.undirectedDegree++, d2.undirectedDegree++, f2 && (u2.undirectedLoops++, t2._undirectedSelfLoopCount++)) : (u2.outDegree++, d2.inDegree++, f2 && (u2.directedLoops++, t2._directedSelfLoopCount++)), t2.multi ? p2.attachMulti() : p2.attach(), r2 ? t2._undirectedSize++ : t2._directedSize++, h2.key = i2, t2.emit("edgeAdded", h2), i2;
      }
      function _t(t2, e2, n2, r2, i2, o2, a2, c2, d2) {
        if (!r2 && "undirected" === t2.type) throw new z("Graph.".concat(e2, ": you cannot merge/update a directed edge to an undirected graph. Use the #.mergeEdge/#.updateEdge or #.addUndirectedEdge instead."));
        if (r2 && "directed" === t2.type) throw new z("Graph.".concat(e2, ": you cannot merge/update an undirected edge to a directed graph. Use the #.mergeEdge/#.updateEdge or #.addDirectedEdge instead."));
        if (c2) {
          if (d2) {
            if ("function" != typeof c2) throw new C("Graph.".concat(e2, ': invalid updater function. Expecting a function but got "').concat(c2, '"'));
          } else if (!s(c2)) throw new C("Graph.".concat(e2, ': invalid attributes. Expecting an object but got "').concat(c2, '"'));
        }
        var h2;
        if (o2 = "" + o2, a2 = "" + a2, d2 && (h2 = c2, c2 = void 0), !t2.allowSelfLoops && o2 === a2) throw new z("Graph.".concat(e2, ': source & target are the same ("').concat(o2, `"), thus creating a loop explicitly forbidden by this graph 'allowSelfLoops' option set to false.`));
        var p2, f2, l2 = t2._nodes.get(o2), g2 = t2._nodes.get(a2);
        if (!n2 && (p2 = t2._edges.get(i2))) {
          if (!(p2.source.key === o2 && p2.target.key === a2 || r2 && p2.source.key === a2 && p2.target.key === o2)) throw new z("Graph.".concat(e2, ': inconsistency detected when attempting to merge the "').concat(i2, '" edge with "').concat(o2, '" source & "').concat(a2, '" target vs. ("').concat(p2.source.key, '", "').concat(p2.target.key, '").'));
          f2 = p2;
        }
        if (f2 || t2.multi || !l2 || (f2 = r2 ? l2.undirected[a2] : l2.out[a2]), f2) {
          var y2 = [f2.key, false, false, false];
          if (d2 ? !h2 : !c2) return y2;
          if (d2) {
            var w2 = f2.attributes;
            f2.attributes = h2(w2), t2.emit("edgeAttributesUpdated", { type: "replace", key: f2.key, attributes: f2.attributes });
          } else u(f2.attributes, c2), t2.emit("edgeAttributesUpdated", { type: "merge", key: f2.key, attributes: f2.attributes, data: c2 });
          return y2;
        }
        c2 = c2 || {}, d2 && h2 && (c2 = h2(c2));
        var v2 = { key: null, undirected: r2, source: o2, target: a2, attributes: c2 };
        if (n2) i2 = t2._edgeKeyGenerator();
        else if (i2 = "" + i2, t2._edges.has(i2)) throw new z("Graph.".concat(e2, ': the "').concat(i2, '" edge already exists in the graph.'));
        var b2 = false, m2 = false;
        l2 || (l2 = mt(t2, o2, {}), b2 = true, o2 === a2 && (g2 = l2, m2 = true)), g2 || (g2 = mt(t2, a2, {}), m2 = true), p2 = new T(r2, i2, l2, g2, c2), t2._edges.set(i2, p2);
        var k2 = o2 === a2;
        return r2 ? (l2.undirectedDegree++, g2.undirectedDegree++, k2 && (l2.undirectedLoops++, t2._undirectedSelfLoopCount++)) : (l2.outDegree++, g2.inDegree++, k2 && (l2.directedLoops++, t2._directedSelfLoopCount++)), t2.multi ? p2.attachMulti() : p2.attach(), r2 ? t2._undirectedSize++ : t2._directedSize++, v2.key = i2, t2.emit("edgeAdded", v2), [i2, true, b2, m2];
      }
      function Gt(t2, e2) {
        t2._edges.delete(e2.key);
        var n2 = e2.source, r2 = e2.target, i2 = e2.attributes, o2 = e2.undirected, a2 = n2 === r2;
        o2 ? (n2.undirectedDegree--, r2.undirectedDegree--, a2 && (n2.undirectedLoops--, t2._undirectedSelfLoopCount--)) : (n2.outDegree--, r2.inDegree--, a2 && (n2.directedLoops--, t2._directedSelfLoopCount--)), t2.multi ? e2.detachMulti() : e2.detach(), o2 ? t2._undirectedSize-- : t2._directedSize--, t2.emit("edgeDropped", { key: e2.key, attributes: i2, source: n2.key, target: r2.key, undirected: o2 });
      }
      var xt = (function(n2) {
        function i2(e2) {
          var r2;
          if (r2 = n2.call(this) || this, "boolean" != typeof (e2 = u({}, bt, e2)).multi) throw new C(`Graph.constructor: invalid 'multi' option. Expecting a boolean but got "`.concat(e2.multi, '".'));
          if (!wt.has(e2.type)) throw new C(`Graph.constructor: invalid 'type' option. Should be one of "mixed", "directed" or "undirected" but got "`.concat(e2.type, '".'));
          if ("boolean" != typeof e2.allowSelfLoops) throw new C(`Graph.constructor: invalid 'allowSelfLoops' option. Expecting a boolean but got "`.concat(e2.allowSelfLoops, '".'));
          var i3 = "mixed" === e2.type ? W : "directed" === e2.type ? P : K;
          p(t(r2), "NodeDataClass", i3);
          var o3 = "geid_" + yt() + "_", a2 = 0;
          return p(t(r2), "_attributes", {}), p(t(r2), "_nodes", /* @__PURE__ */ new Map()), p(t(r2), "_edges", /* @__PURE__ */ new Map()), p(t(r2), "_directedSize", 0), p(t(r2), "_undirectedSize", 0), p(t(r2), "_directedSelfLoopCount", 0), p(t(r2), "_undirectedSelfLoopCount", 0), p(t(r2), "_edgeKeyGenerator", (function() {
            var t2;
            do {
              t2 = o3 + a2++;
            } while (r2._edges.has(t2));
            return t2;
          })), p(t(r2), "_options", e2), vt.forEach((function(e3) {
            return p(t(r2), e3, r2[e3]);
          })), f(t(r2), "order", (function() {
            return r2._nodes.size;
          })), f(t(r2), "size", (function() {
            return r2._edges.size;
          })), f(t(r2), "directedSize", (function() {
            return r2._directedSize;
          })), f(t(r2), "undirectedSize", (function() {
            return r2._undirectedSize;
          })), f(t(r2), "selfLoopCount", (function() {
            return r2._directedSelfLoopCount + r2._undirectedSelfLoopCount;
          })), f(t(r2), "directedSelfLoopCount", (function() {
            return r2._directedSelfLoopCount;
          })), f(t(r2), "undirectedSelfLoopCount", (function() {
            return r2._undirectedSelfLoopCount;
          })), f(t(r2), "multi", r2._options.multi), f(t(r2), "type", r2._options.type), f(t(r2), "allowSelfLoops", r2._options.allowSelfLoops), f(t(r2), "implementation", (function() {
            return "graphology";
          })), r2;
        }
        r(i2, n2);
        var o2 = i2.prototype;
        return o2._resetInstanceCounters = function() {
          this._directedSize = 0, this._undirectedSize = 0, this._directedSelfLoopCount = 0, this._undirectedSelfLoopCount = 0;
        }, o2.hasNode = function(t2) {
          return this._nodes.has("" + t2);
        }, o2.hasDirectedEdge = function(t2, e2) {
          if ("undirected" === this.type) return false;
          if (1 === arguments.length) {
            var n3 = "" + t2, r2 = this._edges.get(n3);
            return !!r2 && !r2.undirected;
          }
          if (2 === arguments.length) {
            t2 = "" + t2, e2 = "" + e2;
            var i3 = this._nodes.get(t2);
            return !!i3 && i3.out.hasOwnProperty(e2);
          }
          throw new C("Graph.hasDirectedEdge: invalid arity (".concat(arguments.length, ", instead of 1 or 2). You can either ask for an edge id or for the existence of an edge between a source & a target."));
        }, o2.hasUndirectedEdge = function(t2, e2) {
          if ("directed" === this.type) return false;
          if (1 === arguments.length) {
            var n3 = "" + t2, r2 = this._edges.get(n3);
            return !!r2 && r2.undirected;
          }
          if (2 === arguments.length) {
            t2 = "" + t2, e2 = "" + e2;
            var i3 = this._nodes.get(t2);
            return !!i3 && i3.undirected.hasOwnProperty(e2);
          }
          throw new C("Graph.hasDirectedEdge: invalid arity (".concat(arguments.length, ", instead of 1 or 2). You can either ask for an edge id or for the existence of an edge between a source & a target."));
        }, o2.hasEdge = function(t2, e2) {
          if (1 === arguments.length) {
            var n3 = "" + t2;
            return this._edges.has(n3);
          }
          if (2 === arguments.length) {
            t2 = "" + t2, e2 = "" + e2;
            var r2 = this._nodes.get(t2);
            return !!r2 && (void 0 !== r2.out && r2.out.hasOwnProperty(e2) || void 0 !== r2.undirected && r2.undirected.hasOwnProperty(e2));
          }
          throw new C("Graph.hasEdge: invalid arity (".concat(arguments.length, ", instead of 1 or 2). You can either ask for an edge id or for the existence of an edge between a source & a target."));
        }, o2.directedEdge = function(t2, e2) {
          if ("undirected" !== this.type) {
            if (t2 = "" + t2, e2 = "" + e2, this.multi) throw new z("Graph.directedEdge: this method is irrelevant with multigraphs since there might be multiple edges between source & target. See #.directedEdges instead.");
            var n3 = this._nodes.get(t2);
            if (!n3) throw new M('Graph.directedEdge: could not find the "'.concat(t2, '" source node in the graph.'));
            if (!this._nodes.has(e2)) throw new M('Graph.directedEdge: could not find the "'.concat(e2, '" target node in the graph.'));
            var r2 = n3.out && n3.out[e2] || void 0;
            return r2 ? r2.key : void 0;
          }
        }, o2.undirectedEdge = function(t2, e2) {
          if ("directed" !== this.type) {
            if (t2 = "" + t2, e2 = "" + e2, this.multi) throw new z("Graph.undirectedEdge: this method is irrelevant with multigraphs since there might be multiple edges between source & target. See #.undirectedEdges instead.");
            var n3 = this._nodes.get(t2);
            if (!n3) throw new M('Graph.undirectedEdge: could not find the "'.concat(t2, '" source node in the graph.'));
            if (!this._nodes.has(e2)) throw new M('Graph.undirectedEdge: could not find the "'.concat(e2, '" target node in the graph.'));
            var r2 = n3.undirected && n3.undirected[e2] || void 0;
            return r2 ? r2.key : void 0;
          }
        }, o2.edge = function(t2, e2) {
          if (this.multi) throw new z("Graph.edge: this method is irrelevant with multigraphs since there might be multiple edges between source & target. See #.edges instead.");
          t2 = "" + t2, e2 = "" + e2;
          var n3 = this._nodes.get(t2);
          if (!n3) throw new M('Graph.edge: could not find the "'.concat(t2, '" source node in the graph.'));
          if (!this._nodes.has(e2)) throw new M('Graph.edge: could not find the "'.concat(e2, '" target node in the graph.'));
          var r2 = n3.out && n3.out[e2] || n3.undirected && n3.undirected[e2] || void 0;
          if (r2) return r2.key;
        }, o2.areDirectedNeighbors = function(t2, e2) {
          t2 = "" + t2, e2 = "" + e2;
          var n3 = this._nodes.get(t2);
          if (!n3) throw new M('Graph.areDirectedNeighbors: could not find the "'.concat(t2, '" node in the graph.'));
          return "undirected" !== this.type && (e2 in n3.in || e2 in n3.out);
        }, o2.areOutNeighbors = function(t2, e2) {
          t2 = "" + t2, e2 = "" + e2;
          var n3 = this._nodes.get(t2);
          if (!n3) throw new M('Graph.areOutNeighbors: could not find the "'.concat(t2, '" node in the graph.'));
          return "undirected" !== this.type && e2 in n3.out;
        }, o2.areInNeighbors = function(t2, e2) {
          t2 = "" + t2, e2 = "" + e2;
          var n3 = this._nodes.get(t2);
          if (!n3) throw new M('Graph.areInNeighbors: could not find the "'.concat(t2, '" node in the graph.'));
          return "undirected" !== this.type && e2 in n3.in;
        }, o2.areUndirectedNeighbors = function(t2, e2) {
          t2 = "" + t2, e2 = "" + e2;
          var n3 = this._nodes.get(t2);
          if (!n3) throw new M('Graph.areUndirectedNeighbors: could not find the "'.concat(t2, '" node in the graph.'));
          return "directed" !== this.type && e2 in n3.undirected;
        }, o2.areNeighbors = function(t2, e2) {
          t2 = "" + t2, e2 = "" + e2;
          var n3 = this._nodes.get(t2);
          if (!n3) throw new M('Graph.areNeighbors: could not find the "'.concat(t2, '" node in the graph.'));
          return "undirected" !== this.type && (e2 in n3.in || e2 in n3.out) || "directed" !== this.type && e2 in n3.undirected;
        }, o2.areInboundNeighbors = function(t2, e2) {
          t2 = "" + t2, e2 = "" + e2;
          var n3 = this._nodes.get(t2);
          if (!n3) throw new M('Graph.areInboundNeighbors: could not find the "'.concat(t2, '" node in the graph.'));
          return "undirected" !== this.type && e2 in n3.in || "directed" !== this.type && e2 in n3.undirected;
        }, o2.areOutboundNeighbors = function(t2, e2) {
          t2 = "" + t2, e2 = "" + e2;
          var n3 = this._nodes.get(t2);
          if (!n3) throw new M('Graph.areOutboundNeighbors: could not find the "'.concat(t2, '" node in the graph.'));
          return "undirected" !== this.type && e2 in n3.out || "directed" !== this.type && e2 in n3.undirected;
        }, o2.inDegree = function(t2) {
          t2 = "" + t2;
          var e2 = this._nodes.get(t2);
          if (!e2) throw new M('Graph.inDegree: could not find the "'.concat(t2, '" node in the graph.'));
          return "undirected" === this.type ? 0 : e2.inDegree;
        }, o2.outDegree = function(t2) {
          t2 = "" + t2;
          var e2 = this._nodes.get(t2);
          if (!e2) throw new M('Graph.outDegree: could not find the "'.concat(t2, '" node in the graph.'));
          return "undirected" === this.type ? 0 : e2.outDegree;
        }, o2.directedDegree = function(t2) {
          t2 = "" + t2;
          var e2 = this._nodes.get(t2);
          if (!e2) throw new M('Graph.directedDegree: could not find the "'.concat(t2, '" node in the graph.'));
          return "undirected" === this.type ? 0 : e2.inDegree + e2.outDegree;
        }, o2.undirectedDegree = function(t2) {
          t2 = "" + t2;
          var e2 = this._nodes.get(t2);
          if (!e2) throw new M('Graph.undirectedDegree: could not find the "'.concat(t2, '" node in the graph.'));
          return "directed" === this.type ? 0 : e2.undirectedDegree;
        }, o2.inboundDegree = function(t2) {
          t2 = "" + t2;
          var e2 = this._nodes.get(t2);
          if (!e2) throw new M('Graph.inboundDegree: could not find the "'.concat(t2, '" node in the graph.'));
          var n3 = 0;
          return "directed" !== this.type && (n3 += e2.undirectedDegree), "undirected" !== this.type && (n3 += e2.inDegree), n3;
        }, o2.outboundDegree = function(t2) {
          t2 = "" + t2;
          var e2 = this._nodes.get(t2);
          if (!e2) throw new M('Graph.outboundDegree: could not find the "'.concat(t2, '" node in the graph.'));
          var n3 = 0;
          return "directed" !== this.type && (n3 += e2.undirectedDegree), "undirected" !== this.type && (n3 += e2.outDegree), n3;
        }, o2.degree = function(t2) {
          t2 = "" + t2;
          var e2 = this._nodes.get(t2);
          if (!e2) throw new M('Graph.degree: could not find the "'.concat(t2, '" node in the graph.'));
          var n3 = 0;
          return "directed" !== this.type && (n3 += e2.undirectedDegree), "undirected" !== this.type && (n3 += e2.inDegree + e2.outDegree), n3;
        }, o2.inDegreeWithoutSelfLoops = function(t2) {
          t2 = "" + t2;
          var e2 = this._nodes.get(t2);
          if (!e2) throw new M('Graph.inDegreeWithoutSelfLoops: could not find the "'.concat(t2, '" node in the graph.'));
          return "undirected" === this.type ? 0 : e2.inDegree - e2.directedLoops;
        }, o2.outDegreeWithoutSelfLoops = function(t2) {
          t2 = "" + t2;
          var e2 = this._nodes.get(t2);
          if (!e2) throw new M('Graph.outDegreeWithoutSelfLoops: could not find the "'.concat(t2, '" node in the graph.'));
          return "undirected" === this.type ? 0 : e2.outDegree - e2.directedLoops;
        }, o2.directedDegreeWithoutSelfLoops = function(t2) {
          t2 = "" + t2;
          var e2 = this._nodes.get(t2);
          if (!e2) throw new M('Graph.directedDegreeWithoutSelfLoops: could not find the "'.concat(t2, '" node in the graph.'));
          return "undirected" === this.type ? 0 : e2.inDegree + e2.outDegree - 2 * e2.directedLoops;
        }, o2.undirectedDegreeWithoutSelfLoops = function(t2) {
          t2 = "" + t2;
          var e2 = this._nodes.get(t2);
          if (!e2) throw new M('Graph.undirectedDegreeWithoutSelfLoops: could not find the "'.concat(t2, '" node in the graph.'));
          return "directed" === this.type ? 0 : e2.undirectedDegree - 2 * e2.undirectedLoops;
        }, o2.inboundDegreeWithoutSelfLoops = function(t2) {
          t2 = "" + t2;
          var e2 = this._nodes.get(t2);
          if (!e2) throw new M('Graph.inboundDegreeWithoutSelfLoops: could not find the "'.concat(t2, '" node in the graph.'));
          var n3 = 0, r2 = 0;
          return "directed" !== this.type && (n3 += e2.undirectedDegree, r2 += 2 * e2.undirectedLoops), "undirected" !== this.type && (n3 += e2.inDegree, r2 += e2.directedLoops), n3 - r2;
        }, o2.outboundDegreeWithoutSelfLoops = function(t2) {
          t2 = "" + t2;
          var e2 = this._nodes.get(t2);
          if (!e2) throw new M('Graph.outboundDegreeWithoutSelfLoops: could not find the "'.concat(t2, '" node in the graph.'));
          var n3 = 0, r2 = 0;
          return "directed" !== this.type && (n3 += e2.undirectedDegree, r2 += 2 * e2.undirectedLoops), "undirected" !== this.type && (n3 += e2.outDegree, r2 += e2.directedLoops), n3 - r2;
        }, o2.degreeWithoutSelfLoops = function(t2) {
          t2 = "" + t2;
          var e2 = this._nodes.get(t2);
          if (!e2) throw new M('Graph.degreeWithoutSelfLoops: could not find the "'.concat(t2, '" node in the graph.'));
          var n3 = 0, r2 = 0;
          return "directed" !== this.type && (n3 += e2.undirectedDegree, r2 += 2 * e2.undirectedLoops), "undirected" !== this.type && (n3 += e2.inDegree + e2.outDegree, r2 += 2 * e2.directedLoops), n3 - r2;
        }, o2.source = function(t2) {
          t2 = "" + t2;
          var e2 = this._edges.get(t2);
          if (!e2) throw new M('Graph.source: could not find the "'.concat(t2, '" edge in the graph.'));
          return e2.source.key;
        }, o2.target = function(t2) {
          t2 = "" + t2;
          var e2 = this._edges.get(t2);
          if (!e2) throw new M('Graph.target: could not find the "'.concat(t2, '" edge in the graph.'));
          return e2.target.key;
        }, o2.extremities = function(t2) {
          t2 = "" + t2;
          var e2 = this._edges.get(t2);
          if (!e2) throw new M('Graph.extremities: could not find the "'.concat(t2, '" edge in the graph.'));
          return [e2.source.key, e2.target.key];
        }, o2.opposite = function(t2, e2) {
          t2 = "" + t2, e2 = "" + e2;
          var n3 = this._edges.get(e2);
          if (!n3) throw new M('Graph.opposite: could not find the "'.concat(e2, '" edge in the graph.'));
          var r2 = n3.source.key, i3 = n3.target.key;
          if (t2 === r2) return i3;
          if (t2 === i3) return r2;
          throw new M('Graph.opposite: the "'.concat(t2, '" node is not attached to the "').concat(e2, '" edge (').concat(r2, ", ").concat(i3, ")."));
        }, o2.hasExtremity = function(t2, e2) {
          t2 = "" + t2, e2 = "" + e2;
          var n3 = this._edges.get(t2);
          if (!n3) throw new M('Graph.hasExtremity: could not find the "'.concat(t2, '" edge in the graph.'));
          return n3.source.key === e2 || n3.target.key === e2;
        }, o2.isUndirected = function(t2) {
          t2 = "" + t2;
          var e2 = this._edges.get(t2);
          if (!e2) throw new M('Graph.isUndirected: could not find the "'.concat(t2, '" edge in the graph.'));
          return e2.undirected;
        }, o2.isDirected = function(t2) {
          t2 = "" + t2;
          var e2 = this._edges.get(t2);
          if (!e2) throw new M('Graph.isDirected: could not find the "'.concat(t2, '" edge in the graph.'));
          return !e2.undirected;
        }, o2.isSelfLoop = function(t2) {
          t2 = "" + t2;
          var e2 = this._edges.get(t2);
          if (!e2) throw new M('Graph.isSelfLoop: could not find the "'.concat(t2, '" edge in the graph.'));
          return e2.source === e2.target;
        }, o2.addNode = function(t2, e2) {
          var n3 = (function(t3, e3, n4) {
            if (n4 && !s(n4)) throw new C('Graph.addNode: invalid attributes. Expecting an object but got "'.concat(n4, '"'));
            if (e3 = "" + e3, n4 = n4 || {}, t3._nodes.has(e3)) throw new z('Graph.addNode: the "'.concat(e3, '" node already exist in the graph.'));
            var r2 = new t3.NodeDataClass(e3, n4);
            return t3._nodes.set(e3, r2), t3.emit("nodeAdded", { key: e3, attributes: n4 }), r2;
          })(this, t2, e2);
          return n3.key;
        }, o2.mergeNode = function(t2, e2) {
          if (e2 && !s(e2)) throw new C('Graph.mergeNode: invalid attributes. Expecting an object but got "'.concat(e2, '"'));
          t2 = "" + t2, e2 = e2 || {};
          var n3 = this._nodes.get(t2);
          return n3 ? (e2 && (u(n3.attributes, e2), this.emit("nodeAttributesUpdated", { type: "merge", key: t2, attributes: n3.attributes, data: e2 })), [t2, false]) : (n3 = new this.NodeDataClass(t2, e2), this._nodes.set(t2, n3), this.emit("nodeAdded", { key: t2, attributes: e2 }), [t2, true]);
        }, o2.updateNode = function(t2, e2) {
          if (e2 && "function" != typeof e2) throw new C('Graph.updateNode: invalid updater function. Expecting a function but got "'.concat(e2, '"'));
          t2 = "" + t2;
          var n3 = this._nodes.get(t2);
          if (n3) {
            if (e2) {
              var r2 = n3.attributes;
              n3.attributes = e2(r2), this.emit("nodeAttributesUpdated", { type: "replace", key: t2, attributes: n3.attributes });
            }
            return [t2, false];
          }
          var i3 = e2 ? e2({}) : {};
          return n3 = new this.NodeDataClass(t2, i3), this._nodes.set(t2, n3), this.emit("nodeAdded", { key: t2, attributes: i3 }), [t2, true];
        }, o2.dropNode = function(t2) {
          t2 = "" + t2;
          var e2, n3 = this._nodes.get(t2);
          if (!n3) throw new M('Graph.dropNode: could not find the "'.concat(t2, '" node in the graph.'));
          if ("undirected" !== this.type) {
            for (var r2 in n3.out) {
              e2 = n3.out[r2];
              do {
                Gt(this, e2), e2 = e2.next;
              } while (e2);
            }
            for (var i3 in n3.in) {
              e2 = n3.in[i3];
              do {
                Gt(this, e2), e2 = e2.next;
              } while (e2);
            }
          }
          if ("directed" !== this.type) for (var o3 in n3.undirected) {
            e2 = n3.undirected[o3];
            do {
              Gt(this, e2), e2 = e2.next;
            } while (e2);
          }
          this._nodes.delete(t2), this.emit("nodeDropped", { key: t2, attributes: n3.attributes });
        }, o2.dropEdge = function(t2) {
          var e2;
          if (arguments.length > 1) {
            var n3 = "" + arguments[0], r2 = "" + arguments[1];
            if (!(e2 = d(this, n3, r2, this.type))) throw new M('Graph.dropEdge: could not find the "'.concat(n3, '" -> "').concat(r2, '" edge in the graph.'));
          } else if (t2 = "" + t2, !(e2 = this._edges.get(t2))) throw new M('Graph.dropEdge: could not find the "'.concat(t2, '" edge in the graph.'));
          return Gt(this, e2), this;
        }, o2.dropDirectedEdge = function(t2, e2) {
          if (arguments.length < 2) throw new z("Graph.dropDirectedEdge: it does not make sense to try and drop a directed edge by key. What if the edge with this key is undirected? Use #.dropEdge for this purpose instead.");
          if (this.multi) throw new z("Graph.dropDirectedEdge: cannot use a {source,target} combo when dropping an edge in a MultiGraph since we cannot infer the one you want to delete as there could be multiple ones.");
          var n3 = d(this, t2 = "" + t2, e2 = "" + e2, "directed");
          if (!n3) throw new M('Graph.dropDirectedEdge: could not find a "'.concat(t2, '" -> "').concat(e2, '" edge in the graph.'));
          return Gt(this, n3), this;
        }, o2.dropUndirectedEdge = function(t2, e2) {
          if (arguments.length < 2) throw new z("Graph.dropUndirectedEdge: it does not make sense to drop a directed edge by key. What if the edge with this key is undirected? Use #.dropEdge for this purpose instead.");
          if (this.multi) throw new z("Graph.dropUndirectedEdge: cannot use a {source,target} combo when dropping an edge in a MultiGraph since we cannot infer the one you want to delete as there could be multiple ones.");
          var n3 = d(this, t2, e2, "undirected");
          if (!n3) throw new M('Graph.dropUndirectedEdge: could not find a "'.concat(t2, '" -> "').concat(e2, '" edge in the graph.'));
          return Gt(this, n3), this;
        }, o2.clear = function() {
          this._edges.clear(), this._nodes.clear(), this._resetInstanceCounters(), this.emit("cleared");
        }, o2.clearEdges = function() {
          for (var t2, e2 = this._nodes.values(); true !== (t2 = e2.next()).done; ) t2.value.clear();
          this._edges.clear(), this._resetInstanceCounters(), this.emit("edgesCleared");
        }, o2.getAttribute = function(t2) {
          return this._attributes[t2];
        }, o2.getAttributes = function() {
          return this._attributes;
        }, o2.hasAttribute = function(t2) {
          return this._attributes.hasOwnProperty(t2);
        }, o2.setAttribute = function(t2, e2) {
          return this._attributes[t2] = e2, this.emit("attributesUpdated", { type: "set", attributes: this._attributes, name: t2 }), this;
        }, o2.updateAttribute = function(t2, e2) {
          if ("function" != typeof e2) throw new C("Graph.updateAttribute: updater should be a function.");
          var n3 = this._attributes[t2];
          return this._attributes[t2] = e2(n3), this.emit("attributesUpdated", { type: "set", attributes: this._attributes, name: t2 }), this;
        }, o2.removeAttribute = function(t2) {
          return delete this._attributes[t2], this.emit("attributesUpdated", { type: "remove", attributes: this._attributes, name: t2 }), this;
        }, o2.replaceAttributes = function(t2) {
          if (!s(t2)) throw new C("Graph.replaceAttributes: provided attributes are not a plain object.");
          return this._attributes = t2, this.emit("attributesUpdated", { type: "replace", attributes: this._attributes }), this;
        }, o2.mergeAttributes = function(t2) {
          if (!s(t2)) throw new C("Graph.mergeAttributes: provided attributes are not a plain object.");
          return u(this._attributes, t2), this.emit("attributesUpdated", { type: "merge", attributes: this._attributes, data: t2 }), this;
        }, o2.updateAttributes = function(t2) {
          if ("function" != typeof t2) throw new C("Graph.updateAttributes: provided updater is not a function.");
          return this._attributes = t2(this._attributes), this.emit("attributesUpdated", { type: "update", attributes: this._attributes }), this;
        }, o2.updateEachNodeAttributes = function(t2, e2) {
          if ("function" != typeof t2) throw new C("Graph.updateEachNodeAttributes: expecting an updater function.");
          if (e2 && !l(e2)) throw new C("Graph.updateEachNodeAttributes: invalid hints. Expecting an object having the following shape: {attributes?: [string]}");
          for (var n3, r2, i3 = this._nodes.values(); true !== (n3 = i3.next()).done; ) (r2 = n3.value).attributes = t2(r2.key, r2.attributes);
          this.emit("eachNodeAttributesUpdated", { hints: e2 || null });
        }, o2.updateEachEdgeAttributes = function(t2, e2) {
          if ("function" != typeof t2) throw new C("Graph.updateEachEdgeAttributes: expecting an updater function.");
          if (e2 && !l(e2)) throw new C("Graph.updateEachEdgeAttributes: invalid hints. Expecting an object having the following shape: {attributes?: [string]}");
          for (var n3, r2, i3, o3, a2 = this._edges.values(); true !== (n3 = a2.next()).done; ) i3 = (r2 = n3.value).source, o3 = r2.target, r2.attributes = t2(r2.key, r2.attributes, i3.key, o3.key, i3.attributes, o3.attributes, r2.undirected);
          this.emit("eachEdgeAttributesUpdated", { hints: e2 || null });
        }, o2.forEachAdjacencyEntry = function(t2) {
          if ("function" != typeof t2) throw new C("Graph.forEachAdjacencyEntry: expecting a callback.");
          pt(false, false, false, this, t2);
        }, o2.forEachAdjacencyEntryWithOrphans = function(t2) {
          if ("function" != typeof t2) throw new C("Graph.forEachAdjacencyEntryWithOrphans: expecting a callback.");
          pt(false, false, true, this, t2);
        }, o2.forEachAssymetricAdjacencyEntry = function(t2) {
          if ("function" != typeof t2) throw new C("Graph.forEachAssymetricAdjacencyEntry: expecting a callback.");
          pt(false, true, false, this, t2);
        }, o2.forEachAssymetricAdjacencyEntryWithOrphans = function(t2) {
          if ("function" != typeof t2) throw new C("Graph.forEachAssymetricAdjacencyEntryWithOrphans: expecting a callback.");
          pt(false, true, true, this, t2);
        }, o2.nodes = function() {
          return Array.from(this._nodes.keys());
        }, o2.forEachNode = function(t2) {
          if ("function" != typeof t2) throw new C("Graph.forEachNode: expecting a callback.");
          for (var e2, n3, r2 = this._nodes.values(); true !== (e2 = r2.next()).done; ) t2((n3 = e2.value).key, n3.attributes);
        }, o2.findNode = function(t2) {
          if ("function" != typeof t2) throw new C("Graph.findNode: expecting a callback.");
          for (var e2, n3, r2 = this._nodes.values(); true !== (e2 = r2.next()).done; ) if (t2((n3 = e2.value).key, n3.attributes)) return n3.key;
        }, o2.mapNodes = function(t2) {
          if ("function" != typeof t2) throw new C("Graph.mapNode: expecting a callback.");
          for (var e2, n3, r2 = this._nodes.values(), i3 = new Array(this.order), o3 = 0; true !== (e2 = r2.next()).done; ) n3 = e2.value, i3[o3++] = t2(n3.key, n3.attributes);
          return i3;
        }, o2.someNode = function(t2) {
          if ("function" != typeof t2) throw new C("Graph.someNode: expecting a callback.");
          for (var e2, n3, r2 = this._nodes.values(); true !== (e2 = r2.next()).done; ) if (t2((n3 = e2.value).key, n3.attributes)) return true;
          return false;
        }, o2.everyNode = function(t2) {
          if ("function" != typeof t2) throw new C("Graph.everyNode: expecting a callback.");
          for (var e2, n3, r2 = this._nodes.values(); true !== (e2 = r2.next()).done; ) if (!t2((n3 = e2.value).key, n3.attributes)) return false;
          return true;
        }, o2.filterNodes = function(t2) {
          if ("function" != typeof t2) throw new C("Graph.filterNodes: expecting a callback.");
          for (var e2, n3, r2 = this._nodes.values(), i3 = []; true !== (e2 = r2.next()).done; ) t2((n3 = e2.value).key, n3.attributes) && i3.push(n3.key);
          return i3;
        }, o2.reduceNodes = function(t2, e2) {
          if ("function" != typeof t2) throw new C("Graph.reduceNodes: expecting a callback.");
          if (arguments.length < 2) throw new C("Graph.reduceNodes: missing initial value. You must provide it because the callback takes more than one argument and we cannot infer the initial value from the first iteration, as you could with a simple array.");
          for (var n3, r2, i3 = e2, o3 = this._nodes.values(); true !== (n3 = o3.next()).done; ) i3 = t2(i3, (r2 = n3.value).key, r2.attributes);
          return i3;
        }, o2.nodeEntries = function() {
          var t2 = this._nodes.values();
          return e(e({}, Symbol.iterator, (function() {
            return this;
          })), "next", (function() {
            var e2 = t2.next();
            if (e2.done) return e2;
            var n3 = e2.value;
            return { value: { node: n3.key, attributes: n3.attributes }, done: false };
          }));
        }, o2.export = function() {
          var t2 = this, e2 = new Array(this._nodes.size), n3 = 0;
          this._nodes.forEach((function(t3, r3) {
            e2[n3++] = (function(t4, e3) {
              var n4 = { key: t4 };
              return h(e3.attributes) || (n4.attributes = u({}, e3.attributes)), n4;
            })(r3, t3);
          }));
          var r2 = new Array(this._edges.size);
          return n3 = 0, this._edges.forEach((function(e3, i3) {
            r2[n3++] = (function(t3, e4, n4) {
              var r3 = { key: e4, source: n4.source.key, target: n4.target.key };
              return h(n4.attributes) || (r3.attributes = u({}, n4.attributes)), "mixed" === t3 && n4.undirected && (r3.undirected = true), r3;
            })(t2.type, i3, e3);
          })), { options: { type: this.type, multi: this.multi, allowSelfLoops: this.allowSelfLoops }, attributes: this.getAttributes(), nodes: e2, edges: r2 };
        }, o2.import = function(t2) {
          var e2, n3, r2, o3, a2, c2 = this, u2 = arguments.length > 1 && void 0 !== arguments[1] && arguments[1];
          if (t2 instanceof i2) return t2.forEachNode((function(t3, e3) {
            u2 ? c2.mergeNode(t3, e3) : c2.addNode(t3, e3);
          })), t2.forEachEdge((function(t3, e3, n4, r3, i3, o4, a3) {
            u2 ? a3 ? c2.mergeUndirectedEdgeWithKey(t3, n4, r3, e3) : c2.mergeDirectedEdgeWithKey(t3, n4, r3, e3) : a3 ? c2.addUndirectedEdgeWithKey(t3, n4, r3, e3) : c2.addDirectedEdgeWithKey(t3, n4, r3, e3);
          })), this;
          if (!s(t2)) throw new C("Graph.import: invalid argument. Expecting a serialized graph or, alternatively, a Graph instance.");
          if (t2.attributes) {
            if (!s(t2.attributes)) throw new C("Graph.import: invalid attributes. Expecting a plain object.");
            u2 ? this.mergeAttributes(t2.attributes) : this.replaceAttributes(t2.attributes);
          }
          if (t2.nodes) {
            if (r2 = t2.nodes, !Array.isArray(r2)) throw new C("Graph.import: invalid nodes. Expecting an array.");
            for (e2 = 0, n3 = r2.length; e2 < n3; e2++) {
              ft(o3 = r2[e2]);
              var d2 = o3, h2 = d2.key, p2 = d2.attributes;
              u2 ? this.mergeNode(h2, p2) : this.addNode(h2, p2);
            }
          }
          if (t2.edges) {
            var f2 = false;
            if ("undirected" === this.type && (f2 = true), r2 = t2.edges, !Array.isArray(r2)) throw new C("Graph.import: invalid edges. Expecting an array.");
            for (e2 = 0, n3 = r2.length; e2 < n3; e2++) {
              lt(a2 = r2[e2]);
              var l2 = a2, g2 = l2.source, y2 = l2.target, w2 = l2.attributes, v2 = l2.undirected, b2 = void 0 === v2 ? f2 : v2;
              "key" in a2 ? (u2 ? b2 ? this.mergeUndirectedEdgeWithKey : this.mergeDirectedEdgeWithKey : b2 ? this.addUndirectedEdgeWithKey : this.addDirectedEdgeWithKey).call(this, a2.key, g2, y2, w2) : (u2 ? b2 ? this.mergeUndirectedEdge : this.mergeDirectedEdge : b2 ? this.addUndirectedEdge : this.addDirectedEdge).call(this, g2, y2, w2);
            }
          }
          return this;
        }, o2.nullCopy = function(t2) {
          var e2 = new i2(u({}, this._options, t2));
          return e2.replaceAttributes(u({}, this.getAttributes())), e2;
        }, o2.emptyCopy = function(t2) {
          var e2 = this.nullCopy(t2);
          return this._nodes.forEach((function(t3, n3) {
            var r2 = u({}, t3.attributes);
            t3 = new e2.NodeDataClass(n3, r2), e2._nodes.set(n3, t3);
          })), e2;
        }, o2.copy = function(t2) {
          if ("string" == typeof (t2 = t2 || {}).type && t2.type !== this.type && "mixed" !== t2.type) throw new z('Graph.copy: cannot create an incompatible copy from "'.concat(this.type, '" type to "').concat(t2.type, '" because this would mean losing information about the current graph.'));
          if ("boolean" == typeof t2.multi && t2.multi !== this.multi && true !== t2.multi) throw new z("Graph.copy: cannot create an incompatible copy by downgrading a multi graph to a simple one because this would mean losing information about the current graph.");
          if ("boolean" == typeof t2.allowSelfLoops && t2.allowSelfLoops !== this.allowSelfLoops && true !== t2.allowSelfLoops) throw new z("Graph.copy: cannot create an incompatible copy from a graph allowing self loops to one that does not because this would mean losing information about the current graph.");
          for (var e2, n3, r2 = this.emptyCopy(t2), i3 = this._edges.values(); true !== (e2 = i3.next()).done; ) kt(r2, "copy", false, (n3 = e2.value).undirected, n3.key, n3.source.key, n3.target.key, u({}, n3.attributes));
          return r2;
        }, o2.toJSON = function() {
          return this.export();
        }, o2.toString = function() {
          return "[object Graph]";
        }, o2.inspect = function() {
          var t2 = this, e2 = {};
          this._nodes.forEach((function(t3, n4) {
            e2[n4] = t3.attributes;
          }));
          var n3 = {}, r2 = {};
          this._edges.forEach((function(e3, i4) {
            var o4, a2 = e3.undirected ? "--" : "->", c2 = "", u2 = e3.source.key, d2 = e3.target.key;
            e3.undirected && u2 > d2 && (o4 = u2, u2 = d2, d2 = o4);
            var s2 = "(".concat(u2, ")").concat(a2, "(").concat(d2, ")");
            i4.startsWith("geid_") ? t2.multi && (void 0 === r2[s2] ? r2[s2] = 0 : r2[s2]++, c2 += "".concat(r2[s2], ". ")) : c2 += "[".concat(i4, "]: "), n3[c2 += s2] = e3.attributes;
          }));
          var i3 = {};
          for (var o3 in this) this.hasOwnProperty(o3) && !vt.has(o3) && "function" != typeof this[o3] && "symbol" !== a(o3) && (i3[o3] = this[o3]);
          return i3.attributes = this._attributes, i3.nodes = e2, i3.edges = n3, p(i3, "constructor", this.constructor), i3;
        }, i2;
      })(v.exports.EventEmitter);
      "undefined" != typeof Symbol && (xt.prototype[/* @__PURE__ */ Symbol.for("nodejs.util.inspect.custom")] = xt.prototype.inspect), [{ name: function(t2) {
        return "".concat(t2, "Edge");
      }, generateKey: true }, { name: function(t2) {
        return "".concat(t2, "DirectedEdge");
      }, generateKey: true, type: "directed" }, { name: function(t2) {
        return "".concat(t2, "UndirectedEdge");
      }, generateKey: true, type: "undirected" }, { name: function(t2) {
        return "".concat(t2, "EdgeWithKey");
      } }, { name: function(t2) {
        return "".concat(t2, "DirectedEdgeWithKey");
      }, type: "directed" }, { name: function(t2) {
        return "".concat(t2, "UndirectedEdgeWithKey");
      }, type: "undirected" }].forEach((function(t2) {
        ["add", "merge", "update"].forEach((function(e2) {
          var n2 = t2.name(e2), r2 = "add" === e2 ? kt : _t;
          t2.generateKey ? xt.prototype[n2] = function(i2, o2, a2) {
            return r2(this, n2, true, "undirected" === (t2.type || this.type), null, i2, o2, a2, "update" === e2);
          } : xt.prototype[n2] = function(i2, o2, a2, c2) {
            return r2(this, n2, false, "undirected" === (t2.type || this.type), i2, o2, a2, c2, "update" === e2);
          };
        }));
      })), (function(t2) {
        Y.forEach((function(e2) {
          var n2 = e2.name, r2 = e2.attacher;
          r2(t2, n2("Node"), I), r2(t2, n2("Source"), R), r2(t2, n2("Target"), 2), r2(t2, n2("Opposite"), F);
        }));
      })(xt), (function(t2) {
        J.forEach((function(e2) {
          var n2 = e2.name, r2 = e2.attacher;
          r2(t2, n2("Edge"), "mixed"), r2(t2, n2("DirectedEdge"), "directed"), r2(t2, n2("UndirectedEdge"), "undirected");
        }));
      })(xt), (function(t2) {
        q.forEach((function(e2) {
          rt(t2, e2), (function(t3, e3) {
            var n2 = e3.name, r2 = e3.type, i2 = e3.direction, o2 = "forEach" + n2[0].toUpperCase() + n2.slice(1, -1);
            t3.prototype[o2] = function(t4, e4, n3) {
              if ("mixed" === r2 || "mixed" === this.type || r2 === this.type) {
                if (1 === arguments.length) return tt(false, this, r2, n3 = t4);
                if (2 === arguments.length) {
                  t4 = "" + t4, n3 = e4;
                  var a3 = this._nodes.get(t4);
                  if (void 0 === a3) throw new M("Graph.".concat(o2, ': could not find the "').concat(t4, '" node in the graph.'));
                  return et(false, this.multi, "mixed" === r2 ? this.type : r2, i2, a3, n3);
                }
                if (3 === arguments.length) {
                  t4 = "" + t4, e4 = "" + e4;
                  var c3 = this._nodes.get(t4);
                  if (!c3) throw new M("Graph.".concat(o2, ':  could not find the "').concat(t4, '" source node in the graph.'));
                  if (!this._nodes.has(e4)) throw new M("Graph.".concat(o2, ':  could not find the "').concat(e4, '" target node in the graph.'));
                  return nt(false, r2, this.multi, i2, c3, e4, n3);
                }
                throw new C("Graph.".concat(o2, ": too many arguments (expecting 1, 2 or 3 and got ").concat(arguments.length, ")."));
              }
            };
            var a2 = "map" + n2[0].toUpperCase() + n2.slice(1);
            t3.prototype[a2] = function() {
              var t4, e4 = Array.prototype.slice.call(arguments), n3 = e4.pop();
              if (0 === e4.length) {
                var i3 = 0;
                "directed" !== r2 && (i3 += this.undirectedSize), "undirected" !== r2 && (i3 += this.directedSize), t4 = new Array(i3);
                var a3 = 0;
                e4.push((function(e5, r3, i4, o3, c3, u3, d2) {
                  t4[a3++] = n3(e5, r3, i4, o3, c3, u3, d2);
                }));
              } else t4 = [], e4.push((function(e5, r3, i4, o3, a4, c3, u3) {
                t4.push(n3(e5, r3, i4, o3, a4, c3, u3));
              }));
              return this[o2].apply(this, e4), t4;
            };
            var c2 = "filter" + n2[0].toUpperCase() + n2.slice(1);
            t3.prototype[c2] = function() {
              var t4 = Array.prototype.slice.call(arguments), e4 = t4.pop(), n3 = [];
              return t4.push((function(t5, r3, i3, o3, a3, c3, u3) {
                e4(t5, r3, i3, o3, a3, c3, u3) && n3.push(t5);
              })), this[o2].apply(this, t4), n3;
            };
            var u2 = "reduce" + n2[0].toUpperCase() + n2.slice(1);
            t3.prototype[u2] = function() {
              var t4, e4, n3 = Array.prototype.slice.call(arguments);
              if (n3.length < 2 || n3.length > 4) throw new C("Graph.".concat(u2, ": invalid number of arguments (expecting 2, 3 or 4 and got ").concat(n3.length, ")."));
              if ("function" == typeof n3[n3.length - 1] && "function" != typeof n3[n3.length - 2]) throw new C("Graph.".concat(u2, ": missing initial value. You must provide it because the callback takes more than one argument and we cannot infer the initial value from the first iteration, as you could with a simple array."));
              2 === n3.length ? (t4 = n3[0], e4 = n3[1], n3 = []) : 3 === n3.length ? (t4 = n3[1], e4 = n3[2], n3 = [n3[0]]) : 4 === n3.length && (t4 = n3[2], e4 = n3[3], n3 = [n3[0], n3[1]]);
              var r3 = e4;
              return n3.push((function(e5, n4, i3, o3, a3, c3, u3) {
                r3 = t4(r3, e5, n4, i3, o3, a3, c3, u3);
              })), this[o2].apply(this, n3), r3;
            };
          })(t2, e2), (function(t3, e3) {
            var n2 = e3.name, r2 = e3.type, i2 = e3.direction, o2 = "find" + n2[0].toUpperCase() + n2.slice(1, -1);
            t3.prototype[o2] = function(t4, e4, n3) {
              if ("mixed" !== r2 && "mixed" !== this.type && r2 !== this.type) return false;
              if (1 === arguments.length) return tt(true, this, r2, n3 = t4);
              if (2 === arguments.length) {
                t4 = "" + t4, n3 = e4;
                var a3 = this._nodes.get(t4);
                if (void 0 === a3) throw new M("Graph.".concat(o2, ': could not find the "').concat(t4, '" node in the graph.'));
                return et(true, this.multi, "mixed" === r2 ? this.type : r2, i2, a3, n3);
              }
              if (3 === arguments.length) {
                t4 = "" + t4, e4 = "" + e4;
                var c3 = this._nodes.get(t4);
                if (!c3) throw new M("Graph.".concat(o2, ':  could not find the "').concat(t4, '" source node in the graph.'));
                if (!this._nodes.has(e4)) throw new M("Graph.".concat(o2, ':  could not find the "').concat(e4, '" target node in the graph.'));
                return nt(true, r2, this.multi, i2, c3, e4, n3);
              }
              throw new C("Graph.".concat(o2, ": too many arguments (expecting 1, 2 or 3 and got ").concat(arguments.length, ")."));
            };
            var a2 = "some" + n2[0].toUpperCase() + n2.slice(1, -1);
            t3.prototype[a2] = function() {
              var t4 = Array.prototype.slice.call(arguments), e4 = t4.pop();
              return t4.push((function(t5, n3, r3, i3, o3, a3, c3) {
                return e4(t5, n3, r3, i3, o3, a3, c3);
              })), !!this[o2].apply(this, t4);
            };
            var c2 = "every" + n2[0].toUpperCase() + n2.slice(1, -1);
            t3.prototype[c2] = function() {
              var t4 = Array.prototype.slice.call(arguments), e4 = t4.pop();
              return t4.push((function(t5, n3, r3, i3, o3, a3, c3) {
                return !e4(t5, n3, r3, i3, o3, a3, c3);
              })), !this[o2].apply(this, t4);
            };
          })(t2, e2), it(t2, e2);
        }));
      })(xt), (function(t2) {
        ot.forEach((function(e2) {
          st(t2, e2), (function(t3, e3) {
            var n2 = e3.name, r2 = e3.type, i2 = e3.direction, o2 = "forEach" + n2[0].toUpperCase() + n2.slice(1, -1);
            t3.prototype[o2] = function(t4, e4) {
              if ("mixed" === r2 || "mixed" === this.type || r2 === this.type) {
                t4 = "" + t4;
                var n3 = this._nodes.get(t4);
                if (void 0 === n3) throw new M("Graph.".concat(o2, ': could not find the "').concat(t4, '" node in the graph.'));
                ut(false, "mixed" === r2 ? this.type : r2, i2, n3, e4);
              }
            };
            var a2 = "map" + n2[0].toUpperCase() + n2.slice(1);
            t3.prototype[a2] = function(t4, e4) {
              var n3 = [];
              return this[o2](t4, (function(t5, r3) {
                n3.push(e4(t5, r3));
              })), n3;
            };
            var c2 = "filter" + n2[0].toUpperCase() + n2.slice(1);
            t3.prototype[c2] = function(t4, e4) {
              var n3 = [];
              return this[o2](t4, (function(t5, r3) {
                e4(t5, r3) && n3.push(t5);
              })), n3;
            };
            var u2 = "reduce" + n2[0].toUpperCase() + n2.slice(1);
            t3.prototype[u2] = function(t4, e4, n3) {
              if (arguments.length < 3) throw new C("Graph.".concat(u2, ": missing initial value. You must provide it because the callback takes more than one argument and we cannot infer the initial value from the first iteration, as you could with a simple array."));
              var r3 = n3;
              return this[o2](t4, (function(t5, n4) {
                r3 = e4(r3, t5, n4);
              })), r3;
            };
          })(t2, e2), (function(t3, e3) {
            var n2 = e3.name, r2 = e3.type, i2 = e3.direction, o2 = n2[0].toUpperCase() + n2.slice(1, -1), a2 = "find" + o2;
            t3.prototype[a2] = function(t4, e4) {
              if ("mixed" === r2 || "mixed" === this.type || r2 === this.type) {
                t4 = "" + t4;
                var n3 = this._nodes.get(t4);
                if (void 0 === n3) throw new M("Graph.".concat(a2, ': could not find the "').concat(t4, '" node in the graph.'));
                return ut(true, "mixed" === r2 ? this.type : r2, i2, n3, e4);
              }
            };
            var c2 = "some" + o2;
            t3.prototype[c2] = function(t4, e4) {
              return !!this[a2](t4, e4);
            };
            var u2 = "every" + o2;
            t3.prototype[u2] = function(t4, e4) {
              return !this[a2](t4, (function(t5, n3) {
                return !e4(t5, n3);
              }));
            };
          })(t2, e2), ht(t2, e2);
        }));
      })(xt);
      var Et = (function(t2) {
        function e2(e3) {
          var n2 = u({ type: "directed" }, e3);
          if ("multi" in n2 && false !== n2.multi) throw new C("DirectedGraph.from: inconsistent indication that the graph should be multi in given options!");
          if ("directed" !== n2.type) throw new C('DirectedGraph.from: inconsistent "' + n2.type + '" type in given options!');
          return t2.call(this, n2) || this;
        }
        return r(e2, t2), e2;
      })(xt), At = (function(t2) {
        function e2(e3) {
          var n2 = u({ type: "undirected" }, e3);
          if ("multi" in n2 && false !== n2.multi) throw new C("UndirectedGraph.from: inconsistent indication that the graph should be multi in given options!");
          if ("undirected" !== n2.type) throw new C('UndirectedGraph.from: inconsistent "' + n2.type + '" type in given options!');
          return t2.call(this, n2) || this;
        }
        return r(e2, t2), e2;
      })(xt), Lt = (function(t2) {
        function e2(e3) {
          var n2 = u({ multi: true }, e3);
          if ("multi" in n2 && true !== n2.multi) throw new C("MultiGraph.from: inconsistent indication that the graph should be simple in given options!");
          return t2.call(this, n2) || this;
        }
        return r(e2, t2), e2;
      })(xt), St = (function(t2) {
        function e2(e3) {
          var n2 = u({ type: "directed", multi: true }, e3);
          if ("multi" in n2 && true !== n2.multi) throw new C("MultiDirectedGraph.from: inconsistent indication that the graph should be simple in given options!");
          if ("directed" !== n2.type) throw new C('MultiDirectedGraph.from: inconsistent "' + n2.type + '" type in given options!');
          return t2.call(this, n2) || this;
        }
        return r(e2, t2), e2;
      })(xt), Dt = (function(t2) {
        function e2(e3) {
          var n2 = u({ type: "undirected", multi: true }, e3);
          if ("multi" in n2 && true !== n2.multi) throw new C("MultiUndirectedGraph.from: inconsistent indication that the graph should be simple in given options!");
          if ("undirected" !== n2.type) throw new C('MultiUndirectedGraph.from: inconsistent "' + n2.type + '" type in given options!');
          return t2.call(this, n2) || this;
        }
        return r(e2, t2), e2;
      })(xt);
      function Ut(t2) {
        t2.from = function(e2, n2) {
          var r2 = u({}, e2.options, n2), i2 = new t2(r2);
          return i2.import(e2), i2;
        };
      }
      return Ut(xt), Ut(Et), Ut(At), Ut(Lt), Ut(St), Ut(Dt), xt.Graph = xt, xt.DirectedGraph = Et, xt.UndirectedGraph = At, xt.MultiGraph = Lt, xt.MultiDirectedGraph = St, xt.MultiUndirectedGraph = Dt, xt.InvalidArgumentsGraphError = C, xt.NotFoundGraphError = M, xt.UsageGraphError = z, xt;
    }));
  }
});
export default require_graphology_umd_min();
