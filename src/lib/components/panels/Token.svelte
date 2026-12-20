<script lang="ts">
	import { L } from '$lib/i18n/preferences.svelte';

	import '@awesome.me/webawesome/dist/components/card/card.js';
	import '@awesome.me/webawesome/dist/components/copy-button/copy-button.js';
	import { chainLabel } from '$lib/utils/chains';

	let {
		address,
		symbol,
		chainHexId,
		ageInDays
	}: { address: string; symbol: string; chainHexId: string; ageInDays: number } = $props();
</script>

{#if address || symbol || chainHexId || ageInDays}
	<wa-card>
		<div slot="header">
			<h2>{L("Token Info")}</h2>
		</div>
		{#if address}
			<p>{L("Address: {v0}", { v0: L(address) })}</p>
			<wa-copy-button value={address}></wa-copy-button>
		{/if}
		{#if symbol}
			<p>{L("Symbol: {v0}", { v0: L(symbol) })}</p>
		{/if}
		{#if chainHexId}
			<p>{L("Chain: {v0}", { v0: L(chainLabel(chainHexId)) })}</p>
		{/if}
		{#if ageInDays}
			<p>{L("Age: {v0} days", { v0: L(ageInDays) })}</p>
		{/if}
	</wa-card>
{/if}
