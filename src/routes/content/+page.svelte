<script lang="ts">
	import { L } from '$lib/i18n/preferences.svelte';

	import { formatStringList } from '$lib/utils/common';
	const { data } = $props();
</script>

<svelte:head>
	<title>{L("Content")}</title>
</svelte:head>

{#if data.content && data.content.length > 0}
	<h1>{L("Our Content")}</h1>
	<ul>
		{#each data.content as post}
			<li>
				<a href="/content/{post.slug}"><h2>{L(post.title)}</h2></a>
				<p>{L("Published: {v0}", { v0: L(new Date(post.publishedAt).toString()) })}</p>
				<p>{L("By: {v0}", { v0: formatStringList(post.authors.map((author: { name: string }) => author.name)) })}</p>
				<p>{L("In: {v0}", { v0: formatStringList(post.categories.map((category: { title: string }) => category.title)) })}</p>
			</li>
		{/each}
	</ul>
{:else}
	<h1>{L("Coming Soon!")}</h1>
	<p>{L("We are working hard to bring you the best content. Stay tuned for updates!")}</p>
{/if}
