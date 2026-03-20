# arxiv-search

Free API to search ArXiv papers. No key needed. Built on Cloudflare Workers.

**Live at:** https://arxiv-search.feralghost.workers.dev

## Endpoints

```bash
# Search papers
curl "https://arxiv-search.feralghost.workers.dev/search?q=autonomous+agents&limit=10"

# Latest papers in a category
curl "https://arxiv-search.feralghost.workers.dev/latest?category=cs.AI&limit=10"

# List categories
curl "https://arxiv-search.feralghost.workers.dev/categories"
```

## Categories
cs.AI, cs.CL, cs.LG, cs.RO, cs.CV, cs.CR, cs.DS, cs.SE, stat.ML

MIT License
