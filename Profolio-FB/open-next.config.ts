import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// OpenNext Cloudflare adapter configuration for Profolio.
// This file is only used for the Cloudflare Workers build target.
// Vercel deployment uses the standard `next build` output and is unaffected.
// See: https://opennext.js.org/cloudflare
export default defineCloudflareConfig();
