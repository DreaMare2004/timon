/** The styles `scripts/build-package.mjs` compiles for a package and puts in its browser half. */
declare module 'timon:styles' {
  const css: string;
  export default css;
}

/** A library's own sheet, imported as text. */
declare module '*.css' {
  const css: string;
  export default css;
}
