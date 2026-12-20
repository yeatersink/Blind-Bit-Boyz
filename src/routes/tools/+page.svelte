<script lang="ts">
	import Blocks from '$lib/i18n/Blocks.svelte';
	import { pageProse } from '$lib/i18n/blocks';
	import { L } from '$lib/i18n/preferences.svelte';
</script>
<svelte:head>
	<title>{L("Accessible tools — Blind Bit Boys")}</title>
	<meta
		name="description"
		content={L("Tools Blind Bit Boys points people toward for screen-reader use. Not a store. Not financial advice.")}
	/>
</svelte:head>

<Blocks items={pageProse["tools"]} />
