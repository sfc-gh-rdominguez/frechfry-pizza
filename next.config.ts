import createMDX from "@next/mdx";
import type { NextConfig } from "next";

// A Next.js server (Snowflake App Runtime runs it as one process on $PORT).
// Pages are still generated ahead of time; the server adds the routes that
// can't be: on-demand scene downloads and the search index.
const config: NextConfig = {
  pageExtensions: ["ts", "tsx", "mdx"],
  trailingSlash: true,
  images: { unoptimized: true },
  // Packages that ship native binaries load from node_modules at run time; the
  // bundler can't (and shouldn't) inline them.
  serverExternalPackages: ["pagefind", "puppeteer-core", "@sparticuz/chromium", "@ffmpeg-installer/ffmpeg"],
};

export default createMDX({})(config);
