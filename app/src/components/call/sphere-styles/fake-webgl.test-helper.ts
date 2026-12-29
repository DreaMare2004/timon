/** A WebGL context that draws nothing and remembers what it was told, for jsdom. */
export function fakeWebgl() {
  const log = { opened: 0, released: 0, drawn: 0, uniforms: new Map<string, number[]>() };
  const context = () => {
    log.opened += 1;
    let lost = false;
    const methods: Record<string, unknown> = {
      getShaderParameter: () => true,
      getProgramParameter: () => true,
      createShader: () => ({}),
      createProgram: () => ({}),
      createBuffer: () => ({}),
      getAttribLocation: () => 0,
      getUniformLocation: (_program: unknown, name: string) => name,
      uniform1f: (name: string, value: number) => { log.uniforms.set(name, [value]); },
      uniform2f: (name: string, ...values: number[]) => { log.uniforms.set(name, values); },
      uniform3f: (name: string, ...values: number[]) => { log.uniforms.set(name, values); },
      drawArrays: () => { log.drawn += 1; },
      isContextLost: () => lost,
      getExtension: () => ({ loseContext: () => { if (!lost) log.released += 1; lost = true; } }),
    };
    return new Proxy(methods, { get: (target, key) => target[key as string] ?? (typeof key === 'string' && /^[a-z]/.test(key) ? () => {} : 1) }) as unknown as WebGLRenderingContext;
  };
  return { log, context, live: () => log.opened - log.released };
}
