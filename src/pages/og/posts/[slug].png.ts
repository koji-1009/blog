import type { APIRoute, GetStaticPaths } from "astro";
import { renderOgImage } from "../../../features/og/data/ogImage";
import { getPosts, type Post } from "../../../features/posts/data/posts";
import { formatDate } from "../../../shared/lib/dates";
import { requireSite } from "../../../shared/lib/site";

export const getStaticPaths = (async () => {
	const posts = await getPosts();
	return posts.map((post) => ({ params: { slug: post.id }, props: { post } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ post: Post }> = async ({
	props: { post },
	site,
}) => {
	const png = await renderOgImage({
		kind: "post",
		title: post.data.title,
		date: formatDate(post.data.pubDate),
		host: requireSite(site).host,
	});
	return new Response(new Uint8Array(png), {
		headers: { "Content-Type": "image/png" },
	});
};
