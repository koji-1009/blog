import { defineConfig } from "cf/config";

// Assets-only Worker: no entrypoint. `cf build` finds the directory from the Astro config;
// it is not a setting here.
export default defineConfig({
	worker: {
		name: "blog",
		compatibilityDate: "2026-12-26",
		assets: {
			notFoundHandling: "404-page",
		},
	},
});
