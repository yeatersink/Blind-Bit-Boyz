<script lang="ts">
	import { L } from '$lib/i18n/preferences.svelte';

	import { onMount } from 'svelte';
	import {
		API_UNREACHABLE,
		checkHealth,
		getChains,
		getMe,
		listWatches,
		watchDisplay,
		PriceWatchApiError,
		publicErrorMessage,
		readStoredToken,
		type PriceWatchChain,
		type SavedWatch
	} from '$lib/priceWatchApi';

	let watches = $state<SavedWatch[] | null>(null);
	let chains = $state<PriceWatchChain[]>([]);
	let loading = $state(true);
	let signedIn = $state(false);
	let error = $state('');

	function chainLabel(chainId: string): string {
		const chain = chains.find((item) => item.chain_id === chainId);
		if (chain) return chain.name;
		return `Chain ${chainId}`;
	}

	onMount(() => {
		void (async () => {
			try {
				await checkHealth();
			} catch {
				error = API_UNREACHABLE;
				loading = false;
				return;
			}
			const token = readStoredToken();
			if (!token) {
				loading = false;
				return;
			}
			try {
				const me = await getMe(token);
				signedIn = true;
				const [catalog, saved] = await Promise.all([
					getChains().catch(() => [] as PriceWatchChain[]),
					listWatches(token, me.user.telegram_id)
				]);
				chains = catalog;
				watches = saved;
			} catch (caught) {
				if (caught instanceof PriceWatchApiError && caught.status === 401) {
					signedIn = false;
					watches = null;
					return;
				}
				error = publicErrorMessage(caught, token);
			} finally {
				loading = false;
			}
		})();
	});
</script>

<svelte:head>
	<title>{L("Saved price watches — Blind Bit Boys")}</title>
	<meta
		name="description"
		content={L("Saved price-watch tokens, listed alphabetically by symbol.")}
	/>
</svelte:head>

<h1>{L("Saved price watches")}</h1>
<p>
	{L("Saved tokens are listed alphabetically by symbol. Alerts and watch settings stay on the")}
	<a class="story-link" href="/price-watch">{L("Blind Bit Boys Price Watch Bot")}</a>.
</p>
<noscript>
	<p>{L("This page needs JavaScript to load saved watches.")}</p>
</noscript>

{#if loading}
	<p role="status">{L("Loading saved watches.")}</p>
{:else if error}
	<p role="alert">{L(error)}</p>
{:else if !signedIn}
	<p>{L("Sign in to load your saved watches.")}</p>
	<p>
		<a class="story-link" href="/price-watch/login">{L("Log in to Blind Bit Boys Price Watch Bot")}</a>
	</p>
{:else if watches && watches.length === 0}
	<p>{L("You have no saved watches yet.")}</p>
{:else if watches}
	<ul>
		{#each watches as watch (watch.id)}
			<li>
				<h2>{L(watchDisplay(watch.name, watch.symbol))}</h2>
				<p>{L("Name: {v0}", { v0: L(watchDisplay(watch.name, watch.symbol)) })}</p>
				<p>{L("Chain: {v0}", { v0: L(chainLabel(watch.chain_id)) })}</p>
				<p class="pair">{L("Pair address: {v0}", { v0: L(watch.pair_address) })}</p>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.pair {
		overflow-wrap: anywhere;
	}
</style>
