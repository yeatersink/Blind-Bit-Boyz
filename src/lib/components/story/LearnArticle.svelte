<script lang="ts">
	import type { Snippet } from 'svelte';
	import { chapterText, t } from '$lib/i18n/preferences.svelte';
	import { chapterNeighbors, type StorySlug } from '$lib/story/chapters';

	let { slug, children }: { slug: StorySlug; children: Snippet } = $props();

	const neighbors = $derived(chapterNeighbors(slug));
</script>

<svelte:head>
	<title>{t('learn.pageTitle', { title: chapterText(neighbors.current.id, 'title') })}</title>
	<meta
		name="description"
		content={t('learn.pageDescription', { title: chapterText(neighbors.current.id, 'title') })}
	/>
</svelte:head>

<article>
	<p class="chapter-kicker">{chapterText(neighbors.current.id, 'label')}</p>
	<h1>{chapterText(neighbors.current.id, 'title')}</h1>
	{@render children()}
	<nav class="chapter-nav" aria-label={t('learn.thisChapter')}>
		<p>
			<a class="story-link" href="/#{neighbors.current.id}"
				>{t('learn.back', { label: chapterText(neighbors.current.id, 'label') })}</a
			>
		</p>
		<ul>
			{#if neighbors.prev}
				<li>
					<a class="story-link" href="/learn/{neighbors.prev.slug}"
						>{t('learn.prev', { title: chapterText(neighbors.prev.id, 'title') })}</a
					>
				</li>
			{/if}
			{#if neighbors.next}
				<li>
					<a class="story-link" href="/learn/{neighbors.next.slug}"
						>{t('learn.next', { title: chapterText(neighbors.next.id, 'title') })}</a
					>
				</li>
			{/if}
		</ul>
		<p>
			<a class="story-cta" href="/search">{t('learn.searchTokens')}</a>
		</p>
	</nav>
	<p>{t('learn.disclaimer')}</p>
</article>
