/**
 * arxiv-search: Simple ArXiv search API (no key needed)
 * GET /search?q=autonomous+agents&limit=10&category=cs.AI
 * GET /latest?category=cs.AI&limit=10
 */

const CATEGORIES = {
  "cs.AI": "Artificial Intelligence",
  "cs.CL": "Computation and Language (NLP)",
  "cs.LG": "Machine Learning", 
  "cs.RO": "Robotics",
  "cs.CV": "Computer Vision",
  "cs.CR": "Cryptography and Security",
  "cs.DS": "Data Structures and Algorithms",
  "cs.SE": "Software Engineering",
  "stat.ML": "Statistics - Machine Learning",
  "econ.GN": "Economics"
};

function cors(r) {
  const h = new Headers(r.headers);
  h.set("Access-Control-Allow-Origin", "*");
  h.set("Access-Control-Allow-Methods", "GET, OPTIONS");
  return new Response(r.body, { status: r.status, headers: h });
}

function json(data, status = 200) {
  return cors(new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "Content-Type": "application/json" }
  }));
}

function parseXml(xml) {
  const papers = [];
  const entries = xml.split("<entry>").slice(1);
  
  for (const entry of entries) {
    const title = (entry.match(/<title>([\s\S]*?)<\/title>/) || [])[1]?.trim().replace(/\s+/g, " ") || "";
    const summary = (entry.match(/<summary>([\s\S]*?)<\/summary>/) || [])[1]?.trim().replace(/\s+/g, " ") || "";
    const id_url = (entry.match(/<id>([\s\S]*?)<\/id>/) || [])[1]?.trim() || "";
    const id = id_url.split("/abs/")[1] || "";
    const published = (entry.match(/<published>([\s\S]*?)<\/published>/) || [])[1]?.trim().split("T")[0] || "";
    const updated = (entry.match(/<updated>([\s\S]*?)<\/updated>/) || [])[1]?.trim().split("T")[0] || "";
    
    const authors = [...entry.matchAll(/<name>([\s\S]*?)<\/name>/g)].map(m => m[1].trim()).slice(0, 3);
    const cats = [...entry.matchAll(/term="([^"]+)"/g)].map(m => m[1]).filter(c => !c.includes("://"));
    
    if (id) papers.push({
      id,
      title,
      summary: summary.substring(0, 300) + (summary.length > 300 ? "..." : ""),
      authors,
      categories: cats.slice(0, 3),
      published,
      updated,
      pdf_url: `https://arxiv.org/pdf/${id}`,
      abs_url: `https://arxiv.org/abs/${id}`
    });
  }
  return papers;
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS") return cors(new Response(null, { status: 204 }));

    if (path === "/" || path === "/health") {
      return json({ status: "ok", endpoints: ["/search", "/latest", "/categories"] });
    }

    if (path === "/categories") {
      return json({ categories: CATEGORIES });
    }

    if (path === "/search") {
      const q = url.searchParams.get("q");
      const limit = Math.min(parseInt(url.searchParams.get("limit") || "10"), 25);
      const cat = url.searchParams.get("category");
      
      if (!q) return json({ error: "Missing 'q' parameter" }, 400);
      
      let search = `all:${encodeURIComponent(q)}`;
      if (cat) search = `cat:${cat}+AND+(${search})`;
      
      const arxiv_url = `https://export.arxiv.org/api/query?search_query=${search}&max_results=${limit}&sortBy=relevance&sortOrder=descending`;
      
      try {
        const resp = await fetch(arxiv_url);
        const xml = await resp.text();
        const papers = parseXml(xml);
        const total = parseInt((xml.match(/opensearch:totalResults[^>]*>(\d+)/) || [])[1] || "0");
        
        return json({ query: q, total, count: papers.length, papers });
      } catch (e) {
        return json({ error: "ArXiv API unavailable", detail: e.message }, 503);
      }
    }

    if (path === "/latest") {
      const limit = Math.min(parseInt(url.searchParams.get("limit") || "10"), 25);
      const cat = url.searchParams.get("category") || "cs.AI";
      
      const arxiv_url = `https://export.arxiv.org/api/query?search_query=cat:${cat}&max_results=${limit}&sortBy=submittedDate&sortOrder=descending`;
      
      try {
        const resp = await fetch(arxiv_url);
        const xml = await resp.text();
        const papers = parseXml(xml);
        
        return json({ category: cat, category_name: CATEGORIES[cat] || cat, count: papers.length, papers });
      } catch (e) {
        return json({ error: "ArXiv API unavailable" }, 503);
      }
    }

    return json({ error: "Not found", endpoints: ["/search", "/latest", "/categories"] }, 404);
  }
};
