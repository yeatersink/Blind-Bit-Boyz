<script lang="ts">
	import { L } from '$lib/i18n/preferences.svelte';

	import '@awesome.me/webawesome/dist/components/card/card.js';
	import '@awesome.me/webawesome/dist/components/copy-button/copy-button.js';
	import { chainLabel } from '$lib/utils/chains';

	let {
		baseTokenAddress,
		symbol,
		label,
		pairAddress,
		chainHexId,
		createdAt
	}: {
		baseTokenAddress: string;
		symbol: string;
		label: string;
		pairAddress: string;
		chainHexId: string | null;
		createdAt: string;
	} = $props();

	let ageInDays: number = $derived.by(() => {
		if (createdAt) {
			const createdDate = new Date(createdAt);
			const currentDate = new Date();
			const diffTime = Math.abs(currentDate.getTime() - createdDate.getTime());
			return Math.ceil(diffTime / (1000 * 60 * 60 * 24)); // Convert milliseconds to days
		}
		return 0;
	});
</script>

{#if baseTokenAddress || symbol || label || pairAddress || chainHexId || ageInDays}
	<wa-card>
		<div slot="header">
			<h2>{L("Pair Info")}</h2>
		</div>
		{#if baseTokenAddress}
			<p>{L("Base Token Address: {v0}", { v0: L(baseTokenAddress) })}</p>
			<wa-copy-button value={baseTokenAddress}></wa-copy-button>
		{/if}
		{#if symbol}
			<p>{L("Base Token Symbol: {v0}", { v0: L(symbol) })}</p>
		{/if}
		{#if label}
			<p>{L("Label: {v0}", { v0: L(label) })}</p>
		{/if}
		{#if pairAddress}
			<p>{L("Pair Address: {v0}", { v0: L(pairAddress) })}</p>
			<wa-copy-button value={pairAddress}></wa-copy-button>
		{/if}
		{#if chainHexId}
			<p>{L("Chain: {v0}", { v0: L(chainLabel(chainHexId)) })}</p>
		{/if}
		{#if ageInDays}
			<p>{L("Age: {v0} days", { v0: L(ageInDays) })}</p>
		{/if}
	</wa-card>
{/if}
