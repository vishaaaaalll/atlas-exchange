import {
  readFileSync as read,
  writeFileSync as write,
  readdirSync,
} from "node:fs";
import { resolve, dirname } from "node:path";
const path = "dist/assets/";
const file = (ext) => path + readdirSync(path).find((f) => f.endsWith(ext));
const css = read(file(".css"), "utf8").replace(
  /url\(([^)]+)\)/g,
  (_, relative) => {
    const target = resolve(path, relative.replace(/['"]/g, ""));
    return (
      "url(data:" +
      (target.endsWith("webp") ? "image/webp" : "font/woff2") +
      ";base64," +
      read(target).toString("base64") +
      ")"
    );
  },
);
let js = read(file(".js"), "utf8").replace(/<\/script/gi, "<\\/script");
let html = read("index.html", "utf8").replace(
  /<script.*?<\/script>/,
  () => "<style>" + css + '</style><script type="module">' + js + "</script>",
);
write(
  "AtlasPractice.html",
  html +
    "<!--" +
    read("public/NOTICE.txt", "utf8").replaceAll("--", "—") +
    "-->",
);
