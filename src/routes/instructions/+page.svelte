<script lang="ts">
	import Blocks from '$lib/i18n/Blocks.svelte';
	import { pageProse } from '$lib/i18n/blocks';
	import { L } from '$lib/i18n/preferences.svelte';
</script>
<svelte:head>
	<title>{L("Instructions — Blind Bit Boys")}</title>
	<meta
		name="description"
		content={L("How to use Search and the Technical Analysis tab. Educational. Not financial advice.")}
	/>
</svelte:head>

<div class="learn-shell">
	<Blocks items={pageProse["instructions"]} />
</div>
