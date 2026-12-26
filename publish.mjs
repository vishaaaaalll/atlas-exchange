// Optional one-account deployment. GitHub Pages uses npm run build instead.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { build } from "vite";
process.env.VITE_WS_URL = "same-origin";
await build({ base: "./" });
const config = "wrangler.assets.toml";
writeFileSync(
  config,
  readFileSync("wrangler.toml", "utf8") +
    '\n[assets]\ndirectory = "./dist"\nbinding = "ASSETS"\n',
);
try {
  execFileSync(
    process.execPath,
    [
      "node_modules/wrangler/bin/wrangler.js",
      "deploy",
      "--config",
      config,
      ...process.argv.slice(2),
    ],
    { stdio: "inherit" },
  );
} finally {
  unlinkSync(config);
}
