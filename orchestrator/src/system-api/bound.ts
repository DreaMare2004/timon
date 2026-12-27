/**
 * Some methods of one object of the daemon, by name, for a system area to hand
 * out. Bound: a method of `dbApi` that calls a sibling through `this` fails on
 * its first call once taken off its object, and TypeScript says nothing.
 */
export function boundMethods<T extends object, const K extends keyof T>(target: T, names: readonly K[]): Pick<T, K> {
  return Object.fromEntries(names.map((name) => {
    const method = target[name];
    return [name, typeof method === 'function' ? method.bind(target) : method];
  })) as Pick<T, K>;
}
