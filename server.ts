import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import Parser from "rss-parser";
import axios from "axios";

async function startServer() {
  const app = express();
  const PORT = 3000;
  const parser = new Parser();

  app.use(express.json());

  // API Route to fetch RSS feed
  app.get("/api/search", async (req, res) => {
    const { q } = req.query;
    if (!q) {
      return res.status(400).json({ error: "Query parameter 'q' is required" });
    }

    try {
      const query = encodeURIComponent(`${q} Kenya`);
      const rssUrl = `https://news.google.com/rss/search?q=${query}&hl=en-KE&gl=KE&ceid=KE:en`;
      
      const feed = await parser.parseURL(rssUrl);
      
      const results = feed.items.map(item => ({
        title: item.title,
        link: item.link,
        pubDate: item.pubDate,
        source: item.source?.title || "Unknown Source",
        contentSnippet: item.contentSnippet
      }));

      res.json(results);
    } catch (error) {
      console.error("Error fetching RSS:", error);
      res.status(500).json({ error: "Failed to fetch news feed" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
