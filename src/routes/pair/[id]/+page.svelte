<script lang="ts">
	import { L } from '$lib/i18n/preferences.svelte';

	import AccessTabs from '$lib/components/AccessTabs.svelte';
	import type { PageOverview } from '$lib/utils/overview';

	const { data } = $props();
	let tab = $state('overview');

	const overview = $derived(data.overview as PageOverview | null);
	const name = $derived(overview?.name || '');
	const pairAddress = $derived(overview?.pairAddress || data.pairAddress || '');

	function copy(value: string) {
		void navigator.clipboard.writeText(value);
	}
</script>

<svelte:head>
	<title>{L(name || L("Data not available"))}</title>
</svelte:head>

{#if overview && name}
	<h1>{L(name)}</h1>
	<p role="status">{L("{v0} overview loaded.", { v0: L(name) })}</p>
{:else}
	<h1>{L("Data not available")}</h1>
	<p role="alert">{L(data.error || L("Data not available"))}</p>
{/if}

<AccessTabs
	label={L("Pair sections")}
	bind:active={tab}
	tabs={[
		{ id: 'overview', label: 'Overview' },
		{ id: 'technical-analysis', label: 'Technical Analysis' }
	]}
/>

<div role="tabpanel" id="panel-overview" aria-labelledby="tab-overview" hidden={tab !== 'overview'}>
	{#if overview}
		<table>
			<tbody>
				{#each overview.rows as item (item.label)}
					<tr>
						<th scope="row">{L(item.label)}</th>
						<td>{L(item.value)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
		{#if overview.tokenAddress}
			<button type="button" onclick={() => copy(overview.tokenAddress || '')}>{L("Copy contract address")}</button>
		{/if}
		{#if pairAddress}
			<button type="button" onclick={() => copy(pairAddress)}>{L("Copy pair address")}</button>
		{/if}
	{/if}
</div>

<div
	role="tabpanel"
	id="panel-technical-analysis"
	aria-labelledby="tab-technical-analysis"
	hidden={tab !== 'technical-analysis'}
>
	<h2>{L("Technical Analysis")}</h2>
	<p>{L("You can change any of the below options to change the data displayed in the charts.")}</p>
	{#if tab === 'technical-analysis' && pairAddress}
		{#await import('$lib/components/charts/Chart.svelte') then module}
			<module.default
				address={pairAddress}
				name={name || pairAddress}
				symbol={overview?.symbol || 'Pair'}
				createdAt={overview?.createdAt ?? null}
			/>
		{/await}
	{/if}
</div>
