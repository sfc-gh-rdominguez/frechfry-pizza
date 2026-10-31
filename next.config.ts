import createMDX from "@next/mdx";
import type { NextConfig } from "next";

// Static export: there is no server. Every page is built ahead of time.
const config: NextConfig = {
  output: "export",
  pageExtensions: ["ts", "tsx", "mdx"],
  trailingSlash: true,
  images: { unoptimized: true },
};

export default createMDX({})(config);
