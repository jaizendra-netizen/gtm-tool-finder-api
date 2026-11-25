# GTM Tool Finder API

A free, read-only JSON API over the public [OneGTMLab GTM tool directory](https://www.onegtmlab.dev/tool-directory): API reviews for 66 sales and marketing tools (pricing, rate limits, keys, MCP support), 99 head-to-head comparisons, 110 plain-English glossary terms and 12 categories. No key, no sign-up, no user data. CORS is open. Runs on Cloudflare Workers.

Live: https://gtm-tool-finder-api.jaizendra.workers.dev (docs page), spec at `/openapi.json`.

## Endpoints

| Method and path | What it returns |
|---|---|
| `GET /tools?q=&kind=&category=&limit=&offset=` | Search. `kind` is `tool`, `category`, `comparison` or `glossary`. All words in `q` must appear in the name or description. |
| `GET /tools/{id}` | One entry, for example `/tools/attio`. |
| `GET /categories` | The 12 tool categories with tool counts. |
| `GET /openapi.json` | OpenAPI 3 spec. |

```bash
curl "https://gtm-tool-finder-api.jaizendra.workers.dev/tools?q=enrichment&kind=tool&limit=3"
```

Each record: `id`, `name`, `kind`, `category`, `url` (the full page on onegtmlab.dev) and `description`. Responses are cached for an hour; please keep to a few requests per second.

## Deploy your own

```bash
npm i -g wrangler
wrangler deploy
```

`src/data.js` is generated from `data.json`, the public directory index, which is also shipped in the [gtm-tool-finder](https://github.com/jaizendra-netizen/gtm-tool-finder) package and the [gtm-tool-finder-mcp](https://github.com/jaizendra-netizen/gtm-tool-finder-mcp) server.

Built by [OneGTMLab](https://www.onegtmlab.dev), a GTM engineering agency. MIT licensed.
