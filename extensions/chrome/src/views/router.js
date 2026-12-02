// The router: views register under a name and open each other through `go`, so no view imports another one
// (a new view is one module plus one `register` line in sidepanel.js).
const views = new Map();

export function register(name, render) {
  views.set(name, render);
}

export function go(name, ...args) {
  const render = views.get(name);
  if (!render) throw new Error(`unknown view: ${name}`);
  return render(...args);
}
