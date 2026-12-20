<script lang="ts">
	import { L } from '$lib/i18n/preferences.svelte';

	let { children } = $props();
</script>

<div class="learn-shell">
	<nav class="learn-nav" aria-label={L("Tools")}>
		<ul>
			<li><a class="story-link" href="/">{L("Home")}</a></li>
			<li><a class="story-link" href="/tools">{L("Accessible tools")}</a></li>
			<li><a class="story-link" href="/search">{L("Search tokens")}</a></li>
			<li><a class="story-link" href="/learn">{L("Learn")}</a></li>
			<li><a class="story-link" href="/instructions">{L("Instructions")}</a></li>
			<li><a class="story-link" href="/official-links">{L("Official Links")}</a></li>
		</ul>
	</nav>
	{@render children()}
</div>
