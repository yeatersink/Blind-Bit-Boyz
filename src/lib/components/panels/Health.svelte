<script lang="ts">
	import { L } from '$lib/i18n/preferences.svelte';

	import '@awesome.me/webawesome/dist/components/card/card.js';

	let {
		securityScore,
		onChainStrengthIndex
	}: {
		securityScore: number | null;
		onChainStrengthIndex: number | null;
	} = $props();
</script>

{#if securityScore || onChainStrengthIndex}
	<wa-card>
		<div slot="header">
			<h2>{L("Health Metrics")}</h2>
		</div>
		{#if securityScore}
			<p>{L("Security Score: {v0}/100", { v0: L(securityScore) })}</p>
		{/if}
		{#if onChainStrengthIndex}
			<p>{L("On-Chain Strength Index: {v0}", { v0: L(onChainStrengthIndex) })}</p>
		{/if}
	</wa-card>
{/if}
