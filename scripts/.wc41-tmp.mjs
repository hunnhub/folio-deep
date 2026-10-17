import fs from "node:fs";
import matter from "gray-matter";
const raw = fs.readFileSync(process.argv[2], "utf8").replace(/\r\n?/g, "\n");
const { content } = matter(raw);
const prose = content.replace(/^```[\s\S]*?^```[ \t]*$/gm, (b) => b.replace(/[^\n]/g, " "));
const wc = (t) => t.replace(/\]\([^)]*\)/g, "] ").replace(/^> \[![A-Z]+\]/gm, " ").replace(/`[^`]*`/g, " x ").replace(/[#>*_|[\]()-]/g, " ").split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
console.log("total", wc(prose));
for (const sec of prose.split(/^(?=## )/m)) console.log(wc(sec), sec.split("\n")[0].slice(0, 60));
