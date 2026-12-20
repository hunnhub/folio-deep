// Minimal TypeScript support for repo scripts on Node 20: resolves the "@/"
// alias and extensionless relative imports, and strips types with the
// project's own TypeScript compiler. Use with `node --import ./scripts/ts-loader.mjs`.
import { register } from "node:module";

register("./ts-loader-hooks.mjs", import.meta.url);
