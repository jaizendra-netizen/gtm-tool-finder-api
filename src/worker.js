import DATA from "./data.js";

const SITE = "https://www.onegtmlab.dev";
const DIRECTORY = SITE + "/tool-directory";
const KINDS = ["tool", "category", "comparison", "glossary"];
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, HEAD, OPTIONS",
  "access-control-allow-headers": "content-type",
  "access-control-max-age": "86400",
};

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=3600",
      ...CORS,
      ...extra,
    },
  });
}

function search(q, kind, category) {
  const words = (q || "").toLowerCase().split(/\s+/).filter(Boolean);
  const hits = DATA.filter(
    (r) =>
      (!kind || r.kind === kind) &&
      (!category || r.category === category) &&
      words.every((w) => (r.name + " " + r.description).toLowerCase().includes(w))
  );
  const rank = (r) => (words.length && r.name.toLowerCase().startsWith(words[0]) ? 0 : 1);
  return hits
    .map((r, i) => [r, i])
    .sort((a, b) => rank(a[0]) - rank(b[0]) || KINDS.indexOf(a[0].kind) - KINDS.indexOf(b[0].kind) || a[1] - b[1])
    .map((x) => x[0]);
}

function categories() {
  return DATA.filter((r) => r.kind === "category").map((c) => ({
    id: c.id,
    slug: c.url.split("/").pop(),
    name: c.name,
    url: c.url,
    description: c.description,
    tool_count: DATA.filter((r) => r.kind === "tool" && r.category === c.url.split("/").pop()).length,
  }));
}

const OPENAPI = {
  openapi: "3.0.3",
  info: {
    title: "GTM Tool Finder API",
    version: "1.0.0",
    description:
      "Free, read-only, key-less JSON API over the public OneGTMLab GTM tool directory: API reviews for sales and marketing tools, head-to-head comparisons and plain-English glossary terms. Every record links back to its full page on onegtmlab.dev.",
    contact: { name: "OneGTMLab", url: SITE },
    license: { name: "MIT", url: "https://opensource.org/licenses/MIT" },
  },
  externalDocs: { description: "OneGTMLab GTM tool directory", url: DIRECTORY },
  servers: [{ url: "https://gtm-tool-finder-api.jaizendra.workers.dev" }],
  paths: {
    "/tools": {
      get: {
        summary: "Search the directory",
        operationId: "searchTools",
        parameters: [
          { name: "q", in: "query", schema: { type: "string" }, description: "Words that must all appear in the name or description." },
          { name: "kind", in: "query", schema: { type: "string", enum: KINDS } },
          { name: "category", in: "query", schema: { type: "string" }, description: "Category slug, for example crm or enrichment." },
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 20 } },
          { name: "offset", in: "query", schema: { type: "integer", minimum: 0, default: 0 } },
        ],
        responses: { 200: { description: "Matching entries", content: { "application/json": { schema: { $ref: "#/components/schemas/SearchResult" } } } } },
      },
    },
    "/tools/{id}": {
      get: {
        summary: "Get one entry",
        operationId: "getTool",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" }, example: "attio" }],
        responses: {
          200: { description: "The entry", content: { "application/json": { schema: { $ref: "#/components/schemas/Entry" } } } },
          404: { description: "Unknown id" },
        },
      },
    },
    "/categories": {
      get: {
        summary: "List the tool categories",
        operationId: "listCategories",
        responses: { 200: { description: "Categories with tool counts", content: { "application/json": { schema: { type: "object", properties: { count: { type: "integer" }, data: { type: "array", items: { $ref: "#/components/schemas/Category" } } } } } } } },
      },
    },
  },
  components: {
    schemas: {
      Entry: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          kind: { type: "string", enum: KINDS },
          category: { type: "string", nullable: true },
          url: { type: "string", format: "uri" },
          description: { type: "string" },
        },
      },
      Category: {
        type: "object",
        properties: {
          id: { type: "string" },
          slug: { type: "string" },
          name: { type: "string" },
          url: { type: "string", format: "uri" },
          description: { type: "string" },
          tool_count: { type: "integer" },
        },
      },
      SearchResult: {
        type: "object",
        properties: {
          total: { type: "integer" },
          limit: { type: "integer" },
          offset: { type: "integer" },
          data: { type: "array", items: { $ref: "#/components/schemas/Entry" } },
        },
      },
    },
  },
};

function home(origin) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>GTM Tool Finder API</title>
<meta name="description" content="Free, read-only JSON API over the public OneGTMLab GTM tool directory: tool API reviews, comparisons and glossary terms.">
<style>body{font:16px/1.55 system-ui,sans-serif;max-width:760px;margin:2rem auto;padding:0 1rem;color:#1b1f24}code,pre{background:#f2f4f7;border-radius:4px}code{padding:.1em .3em}pre{padding:.8em;overflow:auto}h1{margin-bottom:.2em}a{color:#0b5fd0}</style></head>
<body>
<h1>GTM Tool Finder API</h1>
<p>A free, read-only JSON API over the public <a href="${DIRECTORY}">OneGTMLab GTM tool directory</a>: ${DATA.filter((r) => r.kind === "tool").length} sales and marketing tool API reviews, ${DATA.filter((r) => r.kind === "comparison").length} head-to-head comparisons, ${DATA.filter((r) => r.kind === "glossary").length} glossary terms and ${DATA.filter((r) => r.kind === "category").length} categories. No key, no sign-up, no user data. CORS is open.</p>
<h2>Endpoints</h2>
<ul>
<li><code>GET /tools?q=&amp;kind=&amp;category=&amp;limit=&amp;offset=</code> search the directory. <code>kind</code> is one of ${KINDS.join(", ")}.</li>
<li><code>GET /tools/{id}</code> one entry, for example <a href="/tools/attio">/tools/attio</a>.</li>
<li><code>GET /categories</code> the <a href="/categories">tool categories</a> with tool counts.</li>
<li><code>GET /openapi.json</code> the <a href="/openapi.json">OpenAPI 3 spec</a>.</li>
</ul>
<h2>Example</h2>
<pre>curl "${origin}/tools?q=enrichment&amp;kind=tool&amp;limit=3"</pre>
<p>Every record has <code>id</code>, <code>name</code>, <code>kind</code>, <code>category</code>, <code>url</code> and <code>description</code>. The <code>url</code> is the full page on onegtmlab.dev.</p>
<h2>Usage</h2>
<p>Responses are cached for an hour. Please keep requests to a few per second.</p>
<h2>About</h2>
<p>Built and maintained by <a href="${SITE}">OneGTMLab</a>, a GTM engineering agency. The data is the public <a href="${DIRECTORY}">tool directory</a> at ${SITE}. Source code: <a href="https://github.com/jaizendra-netizen/gtm-tool-finder-api">github.com/jaizendra-netizen/gtm-tool-finder-api</a> (MIT).</p>
</body></html>`;
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (request.method !== "GET" && request.method !== "HEAD") return json({ error: "method not allowed" }, 405, { allow: "GET, HEAD, OPTIONS" });
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (path === "/") {
      return new Response(home(url.origin), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=3600", ...CORS } });
    }
    if (path === "/openapi.json") return json({ ...OPENAPI, servers: [{ url: url.origin }] });
    if (path === "/robots.txt") return new Response("User-agent: *\nAllow: /\n", { headers: { "content-type": "text/plain", ...CORS } });
    if (path === "/categories") {
      const data = categories();
      return json({ count: data.length, data });
    }
    if (path === "/tools") {
      const kind = (url.searchParams.get("kind") || "").toLowerCase();
      if (kind && !KINDS.includes(kind)) return json({ error: "kind must be one of " + KINDS.join(", ") }, 400);
      const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "20", 10) || 20));
      const offset = Math.max(0, parseInt(url.searchParams.get("offset") || "0", 10) || 0);
      const hits = search(url.searchParams.get("q"), kind, url.searchParams.get("category"));
      return json({ total: hits.length, limit, offset, data: hits.slice(offset, offset + limit) });
    }
    const m = path.match(/^\/tools\/([^/]+)$/);
    if (m) {
      const id = decodeURIComponent(m[1]).toLowerCase();
      const hit = DATA.find((r) => r.id === id);
      return hit ? json(hit) : json({ error: "not found", id }, 404);
    }
    return json({ error: "not found", docs: url.origin + "/" }, 404);
  },
};
