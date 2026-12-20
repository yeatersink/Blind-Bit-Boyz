<script lang="ts">
	import { chapterText, t } from '$lib/i18n/preferences.svelte';
	import { storyChapters } from '$lib/story/chapters';
</script>

<svelte:head>
	<title>{t('learn.title')}</title>
	<meta name="description" content={t('learn.description')} />
</svelte:head>

<h1>{t('learn.heading')}</h1>
<p>{t('learn.intro')}</p>
<ul class="learn-index">
	{#each storyChapters as chapter (chapter.slug)}
		<li>
			<h2>
				<a class="story-link" href="/learn/{chapter.slug}"
					>{chapterText(chapter.id, 'label')}. {chapterText(chapter.id, 'title')}</a
				>
			</h2>
		</li>
	{/each}
</ul>
<p>{t('learn.note')}</p>
