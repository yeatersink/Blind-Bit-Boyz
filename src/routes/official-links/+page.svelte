<script lang="ts">
	import Blocks from '$lib/i18n/Blocks.svelte';
	import { pageProse } from '$lib/i18n/blocks';
	import { L } from '$lib/i18n/preferences.svelte';
</script>
<svelte:head>
	<title>{L("Official Links — Blind Bit Boys")}</title>
	<meta
		name="description"
		content={L("Verified public sites for Blind Bit Boys. Bookmark these. Blind Bit Boys does not host these services.")}
	/>
</svelte:head>

<div class="learn-shell">
	<Blocks items={pageProse["links"]} />
</div>
