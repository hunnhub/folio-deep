import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const DIR = path.join(process.cwd(), "content", "courses");

function pass() {
  let lessons = 0, bytes = 0;
  for (const e of fs.readdirSync(DIR, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const d = path.join(DIR, e.name);
    for (const f of fs.readdirSync(d).filter((f) => f.endsWith(".md"))) {
      const raw = fs.readFileSync(path.join(d, f), "utf8");
      matter(raw);
      // second read+parse, as lessonIsPublished does in production
      const raw2 = fs.readFileSync(path.join(d, f), "utf8");
      matter(raw2);
      lessons++; bytes += raw.length * 2;
    }
  }
  return { lessons, bytes };
}

// cover images inlined as data URIs
function covers() {
  const A = path.join(process.cwd(), "public", "learn-assets");
  let n = 0, b = 0;
  const walk = (p) => {
    for (const e of fs.readdirSync(p, { withFileTypes: true })) {
      const q = path.join(p, e.name);
      if (e.isDirectory()) walk(q);
      else if (/\.(svg|png|jpe?g|webp)$/i.test(e.name)) {
        const buf = fs.readFileSync(q); buf.toString("base64"); n++; b += buf.length;
      }
    }
  };
  if (fs.existsSync(A)) walk(A);
  return { n, b };
}

pass(); // warm OS cache
const t = [];
for (let i = 0; i < 5; i++) { const s = performance.now(); const r = pass(); t.push(performance.now() - s); if (!i) console.log("lessons parsed:", r.lessons, "bytes read:", (r.bytes/1e6).toFixed(1)+"MB"); }
console.log("getAllCourses-equivalent md work per request: " + t.map(x=>x.toFixed(0)+"ms").join(", "));
const c = covers();
console.log("learn-asset images:", c.n, "totaling", (c.b/1e6).toFixed(1)+"MB");
