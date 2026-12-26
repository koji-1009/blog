// @ts-check

import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";

// https://astro.build/config
export default defineConfig({
	site: "https://blog.koji-1009.com",
	// Every internal link ends with "/"; the dev server warns about any that do not.
	trailingSlash: "always",
	integrations: [mdx(), sitemap()],
	markdown: {
		shikiConfig: {
			theme: "github-dark-default",
		},
	},
});
