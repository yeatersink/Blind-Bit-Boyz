<script lang="ts">
	import { t } from '$lib/i18n/preferences.svelte';

	let { children } = $props();
</script>

<div class="learn-stage">
	<div class="learn-shell">
		<nav class="learn-nav" aria-label={t('learn.nav')}>
			<ul>
				<li><a class="story-link" href="/">{t('learn.home')}</a></li>
				<li><a class="story-link" href="/learn">{t('learn.nav')}</a></li>
				<li><a class="story-link" href="/search">{t('learn.search')}</a></li>
			</ul>
		</nav>
		{@render children()}
	</div>
</div>
