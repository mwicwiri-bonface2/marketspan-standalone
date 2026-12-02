// Central business config. Swap values here; no component changes needed.
export const siteConfig = {
  name: "Marketspan",
  tagline: "What's beyond borders?",
  // Public address of the live site, no trailing slash. Used for canonical links, social
  // previews, structured data, sitemap.xml and robots.txt at build time.
  siteUrl: "https://marketspan.tech",
  whatsappNumber: "971586883019", // E.164 digits, no "+"
  whatsappDisplay: "+971 58 688 3019",
  // The site is served by the same server as the backend, so API calls use relative URLs.
  apiBaseUrl: "/api/v1",
  // The enquiry form posts to POST /api/v1/enquiries/ (path is relative to apiBaseUrl).
  enquiry: { path: "/enquiries/" },
} as const;
