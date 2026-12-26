export const SITE_TITLE = "Koji Wakamiya";
export const SITE_DESCRIPTION =
	"I work on Flutter — the framework, the packages around it, and the apps built on it — and write about what I learn along the way.";
export const JAPANESE_BLOG_URL = "https://blog.dr1009.com/";
export const GITHUB_URL = "https://github.com/koji-1009";
export const X_URL = "https://x.com/D_R_1009";
export const ZENN_URL = "https://zenn.dev/koji_1009";

/** The endpoint context's `site`, which Astro types as optional. Fails the build when it is not set. */
export function requireSite(site: URL | undefined): URL {
	if (!site) throw new Error("`site` is not set in astro.config.mjs");
	return site;
}
