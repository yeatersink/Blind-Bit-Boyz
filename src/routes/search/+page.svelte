<script lang="ts">
	import { L } from '$lib/i18n/preferences.svelte';

	import { onMount, tick } from 'svelte';
	import AccessTabs from '$lib/components/AccessTabs.svelte';
	import Saved from '$lib/components/SavedSearches/Saved.svelte';
	import Bookmark from '$lib/components/SavedSearches/Bookmark.svelte';
	import { chainLabel, chainList } from '$lib/utils/chains';
	import { formatCryptoPrice } from '$lib/utils/formatting.svelte';
	import {
		readStoredDataSource,
		storeDataSource,
		type DataSource,
		type SearchHit,
		type SearchPayload
	} from '$lib/utils/searchResults';
	import '@awesome.me/webawesome/dist/components/input/input.js';
	import '@awesome.me/webawesome/dist/components/checkbox/checkbox.js';
	import '@awesome.me/webawesome/dist/components/details/details.js';
	import '@awesome.me/webawesome/dist/components/select/select.js';
	import '@awesome.me/webawesome/dist/components/button/button.js';
	import '@awesome.me/webawesome/dist/components/divider/divider.js';
	import '@awesome.me/webawesome/dist/components/card/card.js';
	import '@awesome.me/webawesome/dist/components/copy-button/copy-button.js';
	import '@awesome.me/webawesome/dist/components/icon/icon.js';
	let loading = $state(false);
	let section = $state('new');
	let search = $state('');
	let chain = $state('eth');
	let dataSource = $state<DataSource>('gecko');
	let limit = $state(10);
	let verified = $state(false);
	let boostVerified = $state(false);
	let sortBy = $state('volume1hDesc');
	let results = $state<SearchPayload | null>(null);
	let error = $state<string | null>(null);

	function fieldValue(event: Event): string {
		const element = (event.currentTarget ?? event.target) as { value?: string | null } | null;
		return typeof element?.value === 'string' ? element.value : '';
	}

	function fieldChecked(event: Event): boolean {
		const element = (event.currentTarget ?? event.target) as { checked?: boolean } | null;
		return !!element?.checked;
	}

	function onSourceChange(event: Event) {
		const value = (event.currentTarget as HTMLSelectElement).value;
		if (value !== 'gecko' && value !== 'moralis') return;
		dataSource = value;
		storeDataSource(value);
	}

	function priceText(price: SearchHit['priceUsd']): string {
		if (price === null || price === undefined || price === '') return 'N/A';
		const numeric = typeof price === 'number' ? price : Number(price);
		return Number.isFinite(numeric) ? formatCryptoPrice(numeric) : String(price);
	}

	function resultAddress(hit: SearchHit): string {
		return hit.type === 'pair' ? (hit.pairAddress ?? '') : (hit.tokenAddress ?? '');
	}

	function resultHref(hit: SearchHit): string | null {
		const chainKey = hit.chainKey || hit.chainId;
		if (hit.type === 'pair' && hit.pairAddress) {
			return `/pair/${hit.pairAddress}?chain=${chainKey}`;
		}
		if (hit.type === 'token' && hit.tokenAddress) {
			return `/token/${hit.tokenAddress}?chain=${chainKey}`;
		}
		return null;
	}

	function volumeText(volume: SearchHit['volumeUsd']): string {
		if (volume === null || volume === undefined || volume === '') return '';
		const numeric = typeof volume === 'number' ? volume : Number(volume);
		return Number.isFinite(numeric) ? formatCryptoPrice(numeric) : String(volume);
	}

	async function getSearchResults() {
		loading = true;
		error = null;
		results = null;
		const params = new URLSearchParams({
			source: dataSource,
			search,
			chain
		});
		if (dataSource === 'moralis') {
			params.set('limit', String(limit));
			params.set('verified', String(verified));
			params.set('boostVerified', String(boostVerified));
			params.set('sortBy', sortBy);
		}

		const response = await fetch(`/api/search?${params.toString()}`);
		let body: (SearchPayload & { error?: string }) | null = null;
		try {
			body = await response.json();
		} catch {
			body = null;
		}
		if (!response.ok) {
			error = body?.error || 'Search failed.';
			loading = false;
			return;
		}
		if (body && Array.isArray(body.result)) {
			results = body;
		} else if (body?.error) {
			error = body.error;
		} else {
			error = 'Something went wrong';
		}
		loading = false;
	}

	onMount(() => {
		dataSource = readStoredDataSource();
		storeDataSource(dataSource);
	});

	function focusIn(root: ParentNode | null, selector: string): HTMLElement | null {
		const node = root?.querySelector(selector);
		return node instanceof HTMLElement ? node : null;
	}

	async function enterSection(id: string) {
		section = id;
		await tick();
		const panel = document.getElementById(`panel-${id}`);
		panel?.focus();
		if (id === 'new') {
			document.getElementById('search-query')?.focus();
			return;
		}
		const radio = focusIn(
			panel,
			'input[name="bookmark-filter"]:checked, input[name="bookmark-filter"]'
		);
		if (radio) {
			radio.focus();
			return;
		}
		const bookmark = focusIn(panel, 'h3 a, wa-button[href]');
		if (bookmark) {
			bookmark.focus();
			return;
		}
		const empty = document.getElementById('bookmark-empty');
		if (empty) {
			empty.focus();
			return;
		}
		panel?.focus();
	}
</script>

<svelte:head>
	<title>{L("Search")}</title>
	<meta
		name="description"
		content={L("Search for a token or pool by name, symbol, or contract address")}
	/>
</svelte:head>

<h1>{L("Search")}</h1>

<AccessTabs
	label={L("New Search and Bookmarked Tokens")}
	bind:active={section}
	onEnter={enterSection}
	tabs={[
		{ id: 'new', label: 'New Search' },
		{ id: 'saved', label: 'Bookmarked Tokens' }
	]}
/>

<div
	role="tabpanel"
	id="panel-new"
	aria-labelledby="tab-new"
	tabindex="-1"
	hidden={section !== 'new'}
>
	<h2>{L("New Search")}</h2>
	<div class="search-panel">
		<form
			class="search-form"
			novalidate
			onsubmit={(event) => {
				event.preventDefault();
				void getSearchResults();
			}}
		>
			<div>
				<label for="search-source">{L("Data source")}</label>
				<select id="search-source" value={dataSource} onchange={onSourceChange}>
					<option value="gecko">{L("Gecko Terminal")}</option>
					<option value="moralis">{L("Moralis")}</option>
				</select>
			</div>

			<div>
				<label for="search-chain">{L("Chain")}</label>
				<select id="search-chain" bind:value={chain}>
					{#each chainList as chainItem}
						<option value={chainItem.value}>{L(chainItem.label)}</option>
					{/each}
				</select>
			</div>

			<div>
				<label for="search-query">{L("Name, symbol, or contract address")}</label>
				<input id="search-query" type="search" bind:value={search} />
			</div>

			{#if dataSource === 'moralis'}
				<wa-details summary={L("Advanced")}>
					<section>
						<div>
							<wa-input
								label={L("Limit Number")}
								type="number"
								hint={L("How many results to return")}
								value={String(limit)}
								min="1"
								max="50"
								step="1"
								oninput={(event: Event) => {
									const next = parseInt(fieldValue(event), 10);
									if (Number.isFinite(next)) limit = next;
								}}
							></wa-input>
						</div>
						<div>
							<wa-checkbox
								hint={L("Only show verified contracts")}
								checked={verified}
								onchange={(event: Event) => (verified = fieldChecked(event))}>{L("Verified")}</wa-checkbox
							>
						</div>
						<div>
							<wa-checkbox
								hint={L("Make verified contracts appear first")}
								checked={boostVerified}
								onchange={(event: Event) => (boostVerified = fieldChecked(event))}>{L("Boost Verified")}</wa-checkbox
							>
						</div>
						<div>
							<wa-select
								label={L("Sort By")}
								value={sortBy}
								onchange={(event: Event) => (sortBy = fieldValue(event))}>
								<wa-option value="volume1hDesc">{L("Volume 1h Desc")}</wa-option>
								<wa-option value="volume24hDesc">{L("Volume 24h Desc")}</wa-option>
								<wa-option value="liquidityDesc">{L("Liquidity Desc")}</wa-option>
								<wa-option value="marketCapDesc">{L("Market Cap Desc")}</wa-option>
							</wa-select>
						</div>
					</section>
				</wa-details>
			{:else}
				<p>{L("Verified, boost verified, sort, and limit apply to Moralis only.")}</p>
			{/if}

			<div>
				<button type="submit">{L("Search")}</button>
			</div>
		</form>
	</div>

	{#if dataSource === 'gecko' || results?.source === 'gecko'}
			<p>
				<a href="https://www.geckoterminal.com/?utm_source=blind-bit-boyz&utm_medium=referral">
					{L("On-chain data provided by GeckoTerminal")}
				</a>
			</p>
		{/if}

		{#if results}
			<wa-divider></wa-divider>
			<h2>{L("Results")}</h2>
			<p role="alert">{L("{v0} results found", { v0: L(results.total) })}</p>
			{#if results.result.length > 0}
				<ul class="search-results">
					{#each results.result as result (result.type + (result.pairAddress ?? result.tokenAddress))}
						<li>
							<wa-card>
								<div slot="header" class="flex items-center justify-between">
									<h3>
										{#if resultHref(result)}
											<a href={resultHref(result)}>
												{result.name}{result.symbol ? ` (${result.symbol})` : ''}
											</a>
										{:else}
											{result.name}{result.symbol ? ` (${result.symbol})` : ''}
										{/if}
									</h3>
									{#if resultAddress(result)}
										<Bookmark
											address={resultAddress(result)}
											name={result.name}
											chainId={result.chainKey || result.chainId}
											type={result.type}
										/>
									{/if}
								</div>
								<p>{L("Chain: {v0}", { v0: L(chainLabel(result.chainKey || result.chainId)) })}</p>
								<p>Price: {priceText(result.priceUsd)}</p>
								{#if volumeText(result.volumeUsd)}
									<p>Volume: {volumeText(result.volumeUsd)}</p>
								{/if}
								<p>{L(result.type === L("pair") ? L("Pair") : L("Token"))}</p>
								<p>{L("Address: {v0}", { v0: L(resultAddress(result)) })}</p>
								<wa-copy-button value={resultAddress(result)}></wa-copy-button>
								<p>{L("Verified contract: {v0}", { v0: L(result.verified === null || result.verified === undefined
										? 'n/a'
										: result.verified
											? L("Yes")
											: L("No")) })}</p>
								<p>{L("Security score: {v0}", { v0: L(result.securityScore === null ||
									result.securityScore === undefined
										? 'n/a'
										: `${result.securityScore}/100`) })}</p>
							</wa-card>
						</li>
					{/each}
				</ul>
			{/if}
		{:else if error}
			<wa-divider></wa-divider>
			<h2>{L("Error")}</h2>
			<p role="alert">{L("Error: {v0}", { v0: L(error) })}</p>
		{:else if loading}
			<wa-divider></wa-divider>
			<p role="alert">{L("Searching...")}</p>
		{/if}
</div>

<div
	role="tabpanel"
	id="panel-saved"
	aria-labelledby="tab-saved"
	tabindex="-1"
	hidden={section !== 'saved'}
>
	<h2>{L("Bookmarked Tokens")}</h2>
	<Saved />
</div>
