<script lang="ts">
	import { L } from '$lib/i18n/preferences.svelte';

	let {
		liquidityLockedInPercent,
		liquidityChangeUsd
	}: {
		liquidityLockedInPercent: number | null;
		liquidityChangeUsd: Record<string, number> | null;
	} = $props();
</script>

{#if liquidityLockedInPercent || liquidityChangeUsd}
	<wa-card>
		<div slot="header">
			<h2>{L("Liquidity")}</h2>
		</div>
		{#if liquidityLockedInPercent}
			<p>{L("Liquidity locked in: ${v0}%", { v0: L(liquidityLockedInPercent) })}</p>
		{/if}
		{#if liquidityChangeUsd}
			<h3>{L("Liquidity Change")}</h3>
			{#each Object.keys(liquidityChangeUsd) as interval}
				{#if liquidityChangeUsd[interval]}
					<p>{interval}: {liquidityChangeUsd[interval]}%</p>
				{/if}
			{/each}
		{/if}
	</wa-card>
{/if}
