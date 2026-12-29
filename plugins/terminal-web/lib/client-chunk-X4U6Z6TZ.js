// src/insert.ts
import { useEffect, useState } from "react";
var pending = /* @__PURE__ */ new Map();
var listeners = /* @__PURE__ */ new Set();
function queueTerminalInsert(sessionId, text) {
  pending.set(sessionId, text);
  for (const listener of listeners) listener();
}
function useTerminalInsert(sessionId) {
  const [taken, setTaken] = useState(null);
  useEffect(() => {
    const take = () => {
      const text = pending.get(sessionId);
      if (text === void 0) return;
      pending.delete(sessionId);
      setTaken({ nonce: Date.now() + Math.random(), text });
    };
    take();
    listeners.add(take);
    return () => {
      listeners.delete(take);
    };
  }, [sessionId]);
  return taken;
}

export {
  queueTerminalInsert,
  useTerminalInsert
};
