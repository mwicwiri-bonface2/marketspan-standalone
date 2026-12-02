import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { siteConfig } from "./src/config/site";

// Makes dist/index.html work when double-clicked (file:// URL, no web server).
// Browsers refuse `<script type="module">` and `crossorigin` resources on file://, so the
// built script and stylesheet tags are rewritten to plain, relative, non-CORS tags.
function fileProtocolHtml(): Plugin {
  return {
    name: "file-protocol-html",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        return html.replace(/<(script|link)\b[^>]*\bassets\/[^>]*>/g, (tag) => {
          let out = tag.replace(/\s+crossorigin(="[^"]*")?/, "").replace(/\s+type="module"/, "");
          if (out.startsWith("<script") && !/\sdefer\b/.test(out)) {
            out = out.replace("<script", "<script defer");
          }
          return out;
        });
      },
    },
  };
}

// SEO: fills %SITE_URL% in index.html and emits robots.txt and sitemap.xml from
// siteConfig.siteUrl, so every absolute URL follows one setting.
function seoFiles(): Plugin {
  const url = siteConfig.siteUrl.replace(/\/+$/, "");
  const robots = `User-agent: *\nAllow: /\n\nSitemap: ${url}/sitemap.xml\n`;
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${url}/</loc>
  </url>
</urlset>
`;
  return {
    name: "seo-files",
    transformIndexHtml: (html) => html.replaceAll("%SITE_URL%", url),
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const body =
          req.url === "/robots.txt" ? robots : req.url === "/sitemap.xml" ? sitemap : null;
        if (body === null) return next();
        res.setHeader("Content-Type", req.url?.endsWith(".xml") ? "application/xml" : "text/plain");
        res.end(body);
      });
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "robots.txt", source: robots });
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemap });
    },
  };
}

// Standard Vite + React single-page app. `vite build` writes index.html plus JavaScript,
// CSS and asset files to dist/. Everything uses relative paths and one classic script, so
// dist/ works from any folder, a static host, or straight from the file system.
export default defineConfig({
  base: "./",
  plugins: [
    // Must run before the React plugin. Generates src/routeTree.gen.ts from src/routes.
    tanstackRouter({ target: "react" }),
    react(),
    tailwindcss(),
    fileProtocolHtml(),
    seoFiles(),
  ],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  experimental: {
    // Assets referenced from JavaScript (logos, hero image) resolve against the page's
    // location rather than import.meta.url, which is unreliable in a classic script.
    renderBuiltUrl(filename, { hostType }) {
      if (hostType === "js") {
        return { runtime: `new URL(${JSON.stringify(`./${filename}`)}, document.baseURI).href` };
      }
      return undefined;
    },
  },
  build: {
    modulePreload: false,
    cssCodeSplit: false,
    rolldownOptions: {
      // One self-contained script (IIFE) instead of ES modules, which file:// cannot load.
      output: { format: "iife", codeSplitting: false },
    },
  },
});
