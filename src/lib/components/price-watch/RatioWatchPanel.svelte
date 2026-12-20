<script lang="ts">
	import { L } from '$lib/i18n/preferences.svelte';

	import { onMount, tick } from 'svelte';
	import { formatCryptoPrice } from '$lib/utils/formatting.svelte';
	import { groupBySource, priceSourceLabel, sourcesForChain } from '$lib/price-watch-sources';
	import {
		PICK_CHAIN_MESSAGE,
		THRESHOLD_NEGATIVE_MESSAGE,
		PriceWatchApiError,
		RATIO_THRESHOLD_FIELDS,
		createRatioWatch,
		deleteRatioWatch,
		emptyRatioThresholds,
		getBestPair,
		getPairByAddress,
		listRatioWatches,
		parseRatioThresholds,
		publicErrorMessage,
		ratioExchangeLabel,
		ratioSpoken,
		ratioWatchesBySymbol,
		thresholdInputValue,
		tokenTitle,
		updateRatioWatch,
		watchDisplay,
		type BestPair,
		type RatioThresholdKey,
		type SavedRatioWatch
	} from '$lib/priceWatchApi';

	type Props = {
		chainId: string;
		source: string;
		token: string;
		chainLabel: (chainId: string) => string;
		onUnauthorized: () => void;
		onChainRequired: () => void;
	};

	let { chainId, source, token, chainLabel, onUnauthorized, onChainRequired }: Props = $props();

	let tokenA = $state('');
	let tokenB = $state('');
	let pairAddress = $state('');
	let ratioSource = $state<'tokens' | 'pair'>('tokens');
	let pairA = $state<BestPair | null>(null);
	let pairB = $state<BestPair | null>(null);
	let ratioResult = $state<BestPair | null>(null);
	let finding: 'a' | 'b' | 'ratio' | 'pair' | null = $state(null);
	let findError = $state('');
	let findStatus = $state('');

	let editing = $state<SavedRatioWatch | null>(null);
	let thresholdValues = $state(emptyRatioThresholds());
	let thresholdErrors = $state<Partial<Record<RatioThresholdKey, string>>>({});
	let formError = $state('');
	let formStatus = $state('');
	let saving = $state(false);

	let watches = $state<SavedRatioWatch[] | null>(null);
	let watchesLoading = $state(false);
	let watchesError = $state('');
	let listOpen = $state(false);
	let sourceOpen = $state<Record<string, boolean>>({});
	let pendingRemove = $state<{ id: string; name: string; triggerId: string } | null>(null);
	let removeError = $state('');
	let removing = $state(false);
	let listSeq = 0;

	onMount(() => {
		void loadWatches(token, chainId);
	});

	function clearResolved() {
		tokenA = '';
		tokenB = '';
		pairAddress = '';
		ratioSource = 'tokens';
		pairA = null;
		pairB = null;
		ratioResult = null;
		finding = null;
		findError = '';
		findStatus = '';
		editing = null;
		thresholdValues = emptyRatioThresholds();
		thresholdErrors = {};
		formError = '';
		formStatus = '';
		pendingRemove = null;
		removeError = '';
	}

	async function focusId(id: string) {
		await tick();
		const node = document.getElementById(id);
		if (!(node instanceof HTMLElement)) return;
		node.focus();
		node.scrollIntoView({ block: 'nearest' });
	}

	function isLoginError(error: unknown): boolean {
		return error instanceof PriceWatchApiError && error.status === 401;
	}

	function usdText(value: string): string {
		if (!value) return 'not available';
		const numeric = Number(value);
		if (!Number.isFinite(numeric)) return 'not available';
		return formatCryptoPrice(numeric);
	}

	function symbolFor(address: string, pair: BestPair | null): string {
		if (!pair) return 'Token';
		const key = address.trim().toLowerCase();
		if (pair.base_token_address.toLowerCase() === key && pair.base_symbol.trim()) {
			return pair.base_symbol.trim();
		}
		if (pair.quote_token_address.toLowerCase() === key && pair.quote_symbol.trim()) {
			return pair.quote_symbol.trim();
		}
		return pair.base_symbol.trim() || pair.quote_symbol.trim() || 'Token';
	}

	function describedBy(key: RatioThresholdKey): string {
		const ids = ['ratio-limit-hint', `ratio-limit-${key}-hint`, 'ratio-alert-preview'];
		if (thresholdErrors[key]) ids.push(`ratio-limit-${key}-error`);
		return ids.join(' ');
	}

	function setThreshold(key: RatioThresholdKey, value: string) {
		thresholdValues[key] = value;
		const raw = value.trim();
		const negative = raw.startsWith('-') || (/^-?\d+(\.\d+)?$/.test(raw) && Number(raw) < 0);
		if (negative) {
			thresholdErrors = { ...thresholdErrors, [key]: THRESHOLD_NEGATIVE_MESSAGE };
			return;
		}
		if (!thresholdErrors[key]) return;
		if (raw === '' || (/^\d+(\.\d+)?$/.test(raw) && Number(raw) >= 0)) {
			const next = { ...thresholdErrors };
			delete next[key];
			thresholdErrors = next;
		}
	}

	function rejectMinus(event: KeyboardEvent, key: RatioThresholdKey) {
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		if (event.key !== '-' && event.code !== 'Minus' && event.code !== 'NumpadSubtract') return;
		event.preventDefault();
		thresholdErrors = { ...thresholdErrors, [key]: THRESHOLD_NEGATIVE_MESSAGE };
	}

	function limitsFor(watch: SavedRatioWatch): { label: string; value: string }[] {
		return RATIO_THRESHOLD_FIELDS.flatMap((field) => {
			const value = watch[field.key];
			if (value === null || value === 0) return [];
			return [{ label: field.label, value: thresholdInputValue(value) }];
		});
	}

	function sideTitle(pair: BestPair, side: 'base' | 'quote'): string {
		const name = side === 'base' ? pair.base_name : pair.quote_name;
		const symbol = side === 'base' ? pair.base_symbol : pair.quote_symbol;
		return tokenTitle(name, symbol) || 'Token';
	}

	function pricedInText(pair: BestPair): string {
		const lead = 'This number is how many of the cheaper token equal 1 of the more expensive token.';
		if (pair.priced_in === 'quote' && ratioSource === 'pair') {
			return `${lead} It uses the pair contract you entered.`;
		}
		if (pair.priced_in === 'quote') {
			return `${lead} It uses their shared pool.`;
		}
		if (pair.priced_in === 'usd') {
			return `${lead} It divides the higher USD price by the lower USD price.`;
		}
		if (pair.priced_in) return `${lead} Priced in ${pair.priced_in}.`;
		return lead;
	}

	let alertPreview = $derived.by(() => {
		const live = ratioResult
			? {
					ratio: ratioResult.ratio,
					cheap: ratioResult.cheap_symbol,
					expensive: ratioResult.expensive_symbol,
					exchange: ratioResult.exchange || ratioExchangeLabel(ratioResult.source || source)
				}
			: editing
				? {
						ratio: editing.ratio,
						cheap: editing.cheap_symbol,
						expensive: editing.expensive_symbol,
						exchange: editing.exchange || ratioExchangeLabel(editing.source || source)
					}
				: null;
		if (!live?.ratio) return null;
		const spoken = ratioSpoken(live.ratio, live.cheap, live.expensive);
		if (!spoken) return null;
		const up = thresholdValues.ratio_up_pct.trim();
		const down = thresholdValues.ratio_down_pct.trim();
		if (up) return { spoken, exchange: live.exchange, direction: 'Up', percent: up };
		if (down) return { spoken, exchange: live.exchange, direction: 'Down', percent: down };
		return { spoken, exchange: live.exchange, direction: '', percent: '' };
	});

	async function loadWatches(auth: string, chain: string) {
		const seq = ++listSeq;
		if (!auth || !chain) {
			watches = [];
			return;
		}
		watchesError = '';
		watchesLoading = true;
		try {
			const lists = await Promise.all(
				sourcesForChain(chain).map((item) => listRatioWatches(auth, chain, item.id))
			);
			const next = ratioWatchesBySymbol(lists.flat());
			if (seq !== listSeq) return;
			watches = next;
		} catch (error) {
			if (seq !== listSeq) return;
			watches = null;
			if (isLoginError(error)) {
				onUnauthorized();
				return;
			}
			watchesError = publicErrorMessage(error, auth);
		} finally {
			if (seq === listSeq) watchesLoading = false;
		}
	}

	async function findSide(side: 'a' | 'b') {
		findError = '';
		findStatus = '';
		formError = '';
		const address = (side === 'a' ? tokenA : tokenB).trim();
		if (!chainId.trim()) {
			findError = 'Choose a chain before you search.';
			await focusId('ratio-find-error');
			return;
		}
		if (!address) {
			findError = 'Enter a token contract address.';
			await focusId(side === 'a' ? 'ratio-token-a' : 'ratio-token-b');
			return;
		}
		finding = side;
		try {
			const pair = await getBestPair(chainId, { token: address }, source);
			if (side === 'a') pairA = pair;
			else pairB = pair;
			ratioResult = null;
			ratioSource = 'tokens';
			findStatus = `Found the highest-liquidity pair for token ${side === 'a' ? 'A' : 'B'}.`;
			await focusId(side === 'a' ? 'ratio-pair-a-heading' : 'ratio-pair-b-heading');
			if (pairA && pairB) await loadRatio();
		} catch (error) {
			if (side === 'a') pairA = null;
			else pairB = null;
			ratioResult = null;
			if (isLoginError(error)) {
				onUnauthorized();
				return;
			}
			findError = publicErrorMessage(error, token);
			await focusId('ratio-find-error');
		} finally {
			finding = null;
		}
	}

	async function loadRatio() {
		const base = tokenA.trim();
		const quote = tokenB.trim();
		if (!base || !quote || !pairA || !pairB) return;
		if (base.toLowerCase() === quote.toLowerCase()) {
			ratioResult = null;
			findError = 'Enter two different token contract addresses.';
			await focusId('ratio-find-error');
			return;
		}
		finding = 'ratio';
		findError = '';
		try {
			ratioResult = await getBestPair(chainId, { base, quote }, source);
			ratioSource = 'tokens';
			findStatus = 'Loaded the current ratio.';
			await focusId('ratio-current-heading');
		} catch (error) {
			ratioResult = null;
			if (isLoginError(error)) {
				onUnauthorized();
				return;
			}
			findError = publicErrorMessage(error, token);
			await focusId('ratio-find-error');
		} finally {
			finding = null;
		}
	}

	async function findPair() {
		findError = '';
		findStatus = '';
		formError = '';
		const address = pairAddress.trim();
		if (!chainId.trim()) {
			findError = 'Choose a chain before you search.';
			await focusId('ratio-find-error');
			return;
		}
		if (!address) {
			findError = 'Enter a pair contract address.';
			await focusId('ratio-pair-address');
			return;
		}
		finding = 'pair';
		try {
			const pair = await getPairByAddress(chainId, address, source);
			tokenA = pair.base_token_address;
			tokenB = pair.quote_token_address;
			pairA = null;
			pairB = null;
			ratioResult = pair;
			ratioSource = 'pair';
			findStatus = `Loaded ${sideTitle(pair, 'base')} and ${sideTitle(pair, 'quote')} from that pair.`;
			await focusId('ratio-current-heading');
		} catch (error) {
			ratioResult = null;
			if (isLoginError(error)) {
				onUnauthorized();
				return;
			}
			findError = publicErrorMessage(error, token);
			await focusId('ratio-find-error');
		} finally {
			finding = null;
		}
	}

	function editWatch(watch: SavedRatioWatch) {
		editing = watch;
		tokenA = watch.base_token_address;
		tokenB = watch.quote_token_address;
		pairAddress = watch.pair_address ?? '';
		ratioSource = watch.pair_address ? 'pair' : 'tokens';
		pairA = null;
		pairB = null;
		ratioResult = null;
		const next = emptyRatioThresholds();
		for (const field of RATIO_THRESHOLD_FIELDS) {
			next[field.key] = thresholdInputValue(watch[field.key]);
		}
		thresholdValues = next;
		thresholdErrors = {};
		formError = '';
		formStatus = '';
		pendingRemove = null;
		removeError = '';
		void focusId('ratio-form-heading');
	}

	function closeEdit() {
		const id = editing?.id;
		editing = null;
		thresholdValues = emptyRatioThresholds();
		thresholdErrors = {};
		formError = '';
		formStatus = '';
		if (id) void focusId(`ratio-watch-${id}`);
	}

	async function saveWatch(event: SubmitEvent) {
		event.preventDefault();
		formError = '';
		formStatus = '';
		if (!token) {
			onUnauthorized();
			return;
		}
		if (!chainId.trim()) {
			formError = 'Choose a chain before you save a ratio watch.';
			onChainRequired();
			return;
		}
		const parsed = parseRatioThresholds(thresholdValues);
		if (!parsed.ok) {
			const next: Partial<Record<RatioThresholdKey, string>> = {};
			for (const error of parsed.errors) next[error.key] = error.message;
			thresholdErrors = next;
			await focusId(`ratio-limit-${parsed.errors[0].key}`);
			return;
		}
		thresholdErrors = {};
		saving = true;
		try {
			if (editing) {
				const saved = await updateRatioWatch(token, editing.id, parsed.body);
				const current = watches ? [...watches] : [];
				watches = ratioWatchesBySymbol([saved, ...current.filter((item) => item.id !== saved.id)]);
				formStatus = `Updated ${saved.name} on ${chainLabel(saved.chain_id)}.`;
				editing = null;
				thresholdValues = emptyRatioThresholds();
				listOpen = true;
				await focusId('ratio-form-status');
				void loadWatches(token, chainId);
				return;
			}
			if (!ratioResult) {
				formError = 'Find both tokens and load the ratio before you save.';
				await focusId('ratio-form-error');
				return;
			}
			const base = tokenA.trim();
			const quote = tokenB.trim();
			const baseSymbol = ratioResult.base_symbol.trim() || symbolFor(base, pairA);
			const quoteSymbol = ratioResult.quote_symbol.trim() || symbolFor(quote, pairB);
			const saved = await createRatioWatch(token, {
				chain_id: chainId,
				source,
				base_token_address: base,
				quote_token_address: quote,
				name: `${sideTitle(ratioResult, 'base')} / ${sideTitle(ratioResult, 'quote')}`,
				symbol: `${baseSymbol}/${quoteSymbol}`,
				...(ratioSource === 'pair' && ratioResult.pair_address
					? { pair_address: ratioResult.pair_address }
					: {}),
				...parsed.body
			});
			const current = watches ? [...watches] : [];
			watches = ratioWatchesBySymbol([saved, ...current.filter((item) => item.id !== saved.id)]);
			const notice = `Added ${saved.name} on ${chainLabel(saved.chain_id)}.`;
			clearResolved();
			formStatus = notice;
			listOpen = true;
			await focusId('ratio-form-status');
			void loadWatches(token, chainId);
		} catch (error) {
			const message = publicErrorMessage(error, token);
			if (message === PICK_CHAIN_MESSAGE) {
				formError = message;
				onChainRequired();
				return;
			}
			if (isLoginError(error)) {
				onUnauthorized();
				return;
			}
			formError = message;
			await focusId('ratio-form-error');
		} finally {
			saving = false;
		}
	}

	function askRemove(watch: SavedRatioWatch) {
		pendingRemove = {
			id: watch.id,
			name: watchDisplay(watch.name, watch.symbol),
			triggerId: `ratio-remove-${watch.id}`
		};
		removeError = '';
		void focusId('ratio-remove-confirm');
	}

	function cancelRemove() {
		const triggerId = pendingRemove?.triggerId ?? '';
		pendingRemove = null;
		removeError = '';
		if (triggerId) void focusId(triggerId);
	}

	async function confirmRemove() {
		if (!pendingRemove) return;
		if (!token) {
			onUnauthorized();
			return;
		}
		removing = true;
		removeError = '';
		const target = pendingRemove;
		try {
			await deleteRatioWatch(token, target.id);
			watches = ratioWatchesBySymbol((watches ?? []).filter((item) => item.id !== target.id));
			if (editing?.id === target.id) closeEdit();
			pendingRemove = null;
			formStatus = `Removed ${target.name} from the ratio watch list.`;
			await focusId('ratio-form-status');
			void loadWatches(token, chainId);
		} catch (error) {
			if (isLoginError(error)) {
				onUnauthorized();
				return;
			}
			removeError = publicErrorMessage(error, token);
			await focusId('ratio-remove-error');
		} finally {
			removing = false;
		}
	}

	function onTokenInput(side: 'a' | 'b', value: string) {
		if (side === 'a') {
			tokenA = value;
			pairA = null;
		} else {
			tokenB = value;
			pairB = null;
		}
		ratioResult = null;
		ratioSource = 'tokens';
		findStatus = '';
	}
</script>

<section id="ratio-watch" class="ratio" aria-labelledby="ratio-watch-heading">
	<h2 id="ratio-watch-heading" tabindex="-1">{L("Ratio Watch")}</h2>
	<p>{L("Enter two token contracts on {v0} from {v1}, or one pair contract. A token search asks the Blind Bit Boys API for that token’s highest-liquidity pair. A pair address loads both tokens in that contract. Either way, the API returns the current ratio.", { v0: L(chainLabel(chainId)), v1: L(priceSourceLabel(source)) })}</p>

	{#if findError}
		<p id="ratio-find-error" role="alert" tabindex="-1">{L(findError)}</p>
	{/if}
	{#if findStatus}
		<p id="ratio-find-status" role="status" tabindex="-1">{L(findStatus)}</p>
	{/if}

	{#if !editing}
	<form novalidate onsubmit={(event) => event.preventDefault()}>
		<div class="field">
			<label for="ratio-token-a">{L("Token A contract address")}</label>
			<input
				id="ratio-token-a"
				type="text"
				autocomplete="off"
				spellcheck="false"
				value={tokenA}
				oninput={(event) => {
					const input = event.currentTarget;
					if (input instanceof HTMLInputElement) onTokenInput('a', input.value);
				}}
			/>
		</div>
		<button type="button" disabled={finding !== null} onclick={() => findSide('a')}>
			{L("Find highest-liquidity pair")}<span class="sr-only"> {L("for token A")}</span>
		</button>

		{#if pairA}
			<h3 id="ratio-pair-a-heading" tabindex="-1">{L("Highest-liquidity pair for token A")}</h3>
			<p>
				{sideTitle(pairA, 'base')} / {sideTitle(pairA, 'quote')}
			</p>
			<p>{L("DEX: {v0}", { v0: L(pairA.dex || L("not available")) })}</p>
			<p>{L("Liquidity USD: {v0}", { v0: pairA.liquidity_usd ? usdText(pairA.liquidity_usd) : L("not available") })}</p>
			<p>{L("Price USD: {v0}", { v0: pairA.price_usd ? usdText(pairA.price_usd) : L("not available") })}</p>
			<p class="wrap">{L("Pair address: {v0}", { v0: L(pairA.pair_address || L("not available")) })}</p>
		{/if}

		<div class="field">
			<label for="ratio-token-b">{L("Token B contract address")}</label>
			<input
				id="ratio-token-b"
				type="text"
				autocomplete="off"
				spellcheck="false"
				value={tokenB}
				oninput={(event) => {
					const input = event.currentTarget;
					if (input instanceof HTMLInputElement) onTokenInput('b', input.value);
				}}
			/>
		</div>
		<button type="button" disabled={finding !== null} onclick={() => findSide('b')}>
			{L("Find highest-liquidity pair")}<span class="sr-only"> {L("for token B")}</span>
		</button>

		{#if pairB}
			<h3 id="ratio-pair-b-heading" tabindex="-1">{L("Highest-liquidity pair for token B")}</h3>
			<p>
				{sideTitle(pairB, 'base')} / {sideTitle(pairB, 'quote')}
			</p>
			<p>{L("DEX: {v0}", { v0: L(pairB.dex || L("not available")) })}</p>
			<p>{L("Liquidity USD: {v0}", { v0: pairB.liquidity_usd ? usdText(pairB.liquidity_usd) : L("not available") })}</p>
			<p>{L("Price USD: {v0}", { v0: pairB.price_usd ? usdText(pairB.price_usd) : L("not available") })}</p>
			<p class="wrap">{L("Pair address: {v0}", { v0: L(pairB.pair_address || L("not available")) })}</p>
		{/if}

		<h3>{L("Or use a pair contract")}</h3>
		<div class="field">
			<label for="ratio-pair-address">{L("Pair contract address")}</label>
			<input
				id="ratio-pair-address"
				type="text"
				autocomplete="off"
				spellcheck="false"
				value={pairAddress}
				oninput={(event) => {
					const input = event.currentTarget;
					if (input instanceof HTMLInputElement) pairAddress = input.value;
				}}
			/>
		</div>
		<button type="button" disabled={finding !== null} onclick={() => findPair()}>
			{L("Use this pair")}<span class="sr-only"> {L("contract to load both tokens and the current ratio")}</span>
		</button>
	</form>
	{/if}

	{#if ratioResult}
		<h3 id="ratio-current-heading" tabindex="-1">{L("Current ratio for {v0} / {v1}", { v0: L(sideTitle(ratioResult, 'base')), v1: L(sideTitle(ratioResult, 'quote')) })}</h3>
		<p>
			{sideTitle(ratioResult, 'base')} / {sideTitle(ratioResult, 'quote')}
		</p>
		<p>
			{#if ratioResult.ratio && ratioResult.cheap_symbol && ratioResult.expensive_symbol}
				{L("{v0} to 1 {v1}", {
					v0: `${ratioResult.ratio} ${ratioResult.cheap_symbol}`,
					v1: ratioResult.expensive_symbol
				})}
			{:else}
				{L("Ratio: {v0}", { v0: L(ratioResult.ratio || L("not available")) })}
			{/if}
		</p>
		<p>{L("Exchange: {v0}", { v0: L(ratioResult.exchange || ratioExchangeLabel(ratioResult.source)) })}</p>
		<p>{L(pricedInText(ratioResult))}</p>
		{#if ratioResult.pair_address}
			<p class="wrap">{L("Pair address: {v0}", { v0: L(ratioResult.pair_address) })}</p>
		{/if}
		{#if ratioResult.base_pair_address}
			<p class="wrap">{L("Token A pool: {v0}", { v0: L(ratioResult.base_pair_address) })}</p>
		{/if}
		{#if ratioResult.quote_pair_address}
			<p class="wrap">{L("Token B pool: {v0}", { v0: L(ratioResult.quote_pair_address) })}</p>
		{/if}
	{/if}

	<form novalidate onsubmit={saveWatch}>
		<h3 id="ratio-form-heading" tabindex="-1">{L(editing ? `Edit ${watchDisplay(editing.name, editing.symbol)}` : L("Ratio alert limits"))}</h3>
		{#if editing}
			<p>{L("Chain: {v0}", { v0: L(chainLabel(editing.chain_id)) })}</p>
			<p>{L("Exchange: {v0}", { v0: L(editing.exchange || ratioExchangeLabel(editing.source)) })}</p>
			<p class="wrap">{L("Token A: {v0}", { v0: L(editing.base_token_address) })}</p>
			<p class="wrap">{L("Token B: {v0}", { v0: L(editing.quote_token_address) })}</p>
			{#if editing.pair_address}
				<p class="wrap">{L("Pair address: {v0}", { v0: L(editing.pair_address) })}</p>
			{/if}
			{#if editing.ratio && editing.cheap_symbol && editing.expensive_symbol}
				<p>
					{L("{v0} to 1 {v1}", {
						v0: `${editing.ratio} ${editing.cheap_symbol}`,
						v1: editing.expensive_symbol
					})}
				</p>
			{/if}
		{/if}
		<fieldset aria-describedby="ratio-limit-hint ratio-alert-preview">
			<legend>{L("Alert limits")}</legend>
			<p id="ratio-limit-hint">{L("Leave a limit blank to turn that alert off.")}</p>
			<h4 id="ratio-preview-heading">{L("Alert message preview")}</h4>
			<p id="ratio-alert-preview" aria-labelledby="ratio-preview-heading">
				{#if alertPreview?.percent}
					{L("Ratio has changed, now {v0}. {v1}. {v2} {v3}%.", {
						v0: alertPreview.spoken,
						v1: alertPreview.exchange,
						v2: L(alertPreview.direction),
						v3: alertPreview.percent
					})}
				{:else if alertPreview}
					{L("Ratio has changed, now {v0}. {v1}.", {
						v0: alertPreview.spoken,
						v1: alertPreview.exchange
					})}
				{:else}
					{L("Load a ratio to preview the alert message.")}
				{/if}
			</p>
			{#each RATIO_THRESHOLD_FIELDS as field (field.key)}
				<div class="field">
					<label for="ratio-limit-{field.key}">{L(field.label)}</label>
					<input
						id="ratio-limit-{field.key}"
						type="number"
						inputmode="decimal"
						min="0"
						step="any"
						autocomplete="off"
						aria-describedby={describedBy(field.key)}
						aria-invalid={thresholdErrors[field.key] ? 'true' : undefined}
						value={thresholdValues[field.key]}
						onkeydown={(event) => rejectMinus(event, field.key)}
						oninput={(event) => {
							const input = event.currentTarget;
							if (!(input instanceof HTMLInputElement)) return;
							setThreshold(field.key, input.value);
						}}
					/>
					<p id="ratio-limit-{field.key}-hint">{L(field.hint)}</p>
					{#if thresholdErrors[field.key]}
						<p id="ratio-limit-{field.key}-error" role="alert">{L(thresholdErrors[field.key])}</p>
					{/if}
				</div>
			{/each}
		</fieldset>
		{#if formError}
			<p id="ratio-form-error" role="alert" tabindex="-1">{L(formError)}</p>
		{/if}
		{#if formStatus}
			<p id="ratio-form-status" role="status" tabindex="-1">{L(formStatus)}</p>
		{/if}
		<div class="actions">
			<button type="submit" disabled={saving || removing || finding !== null}>{L(editing ? L("Update ratio watch") : L("Save ratio watch"))}</button>
			{#if editing}
				<button type="button" onclick={closeEdit}>{L("Close ratio watch form")}</button>
			{/if}
		</div>
	</form>

	<h3>
		<button
			type="button"
			id="ratio-list-button"
			class="disclosure"
			aria-expanded={listOpen}
			aria-controls="ratio-list-panel"
			onclick={() => (listOpen = !listOpen)}
		>
			{L("Ratio watch list")}
		</button>
	</h3>
	<div
		id="ratio-list-panel"
		role="region"
		aria-labelledby="ratio-list-button"
		hidden={!listOpen}
	>
		<p>{L("Alphabetical by symbol, grouped by source. The source selector above is used when you create a watch.")}</p>
		{#if watchesError}
			<p id="ratio-watches-error" role="alert" tabindex="-1">{L(watchesError)}</p>
		{/if}
		{#if watchesLoading && !watches}
			<p role="status">{L("Loading your ratio watches.")}</p>
		{:else if watches && watches.length === 0}
			<p>{L("You have no saved ratio watches on this chain yet.")}</p>
		{:else if watches}
			{#each groupBySource(watches) as group (group.id)}
				<section aria-labelledby="ratio-source-{group.id}-button">
					<h4>
						<button
							type="button"
							id="ratio-source-{group.id}-button"
							class="disclosure"
							aria-expanded={sourceOpen[group.id] ? 'true' : 'false'}
							aria-controls="ratio-source-{group.id}-panel"
							onclick={() => (sourceOpen = { ...sourceOpen, [group.id]: !sourceOpen[group.id] })}
						>
							{L(group.label)}
						</button>
					</h4>
					<div
						id="ratio-source-{group.id}-panel"
						role="region"
						aria-labelledby="ratio-source-{group.id}-button"
						hidden={!sourceOpen[group.id]}
					>
			<ul class="plain">
				{#each group.items as watch (watch.id)}
					<li>
						<h5 id="ratio-watch-{watch.id}" tabindex="-1">{L(watchDisplay(watch.name, watch.symbol))}</h5>
						<p>{L("Symbol: {v0}", { v0: L(watch.symbol) })}</p>
						<p>{L("Chain: {v0}", { v0: L(chainLabel(watch.chain_id)) })}</p>
						<p>{L("Source: {v0}", { v0: L(priceSourceLabel(watch.source)) })}</p>
						<p>{L("Exchange: {v0}", { v0: L(watch.exchange || ratioExchangeLabel(watch.source)) })}</p>
						<p class="wrap">{L("Token A: {v0}", { v0: L(watch.base_token_address) })}</p>
						<p class="wrap">{L("Token B: {v0}", { v0: L(watch.quote_token_address) })}</p>
						{#if watch.ratio && watch.cheap_symbol && watch.expensive_symbol}
							<p>
								{L("{v0} to 1 {v1}", {
									v0: `${watch.ratio} ${watch.cheap_symbol}`,
									v1: watch.expensive_symbol
								})}
							</p>
						{:else if watch.ratio}
							<p>{L("Last ratio: {v0}", { v0: L(watch.ratio) })}</p>
						{/if}
						{#if watch.pair_address}
							<p class="wrap">{L("Pair address: {v0}", { v0: L(watch.pair_address) })}</p>
						{/if}
						{#if watch.base_pair_address}
							<p class="wrap">{L("Token A pool: {v0}", { v0: L(watch.base_pair_address) })}</p>
						{/if}
						{#if watch.quote_pair_address}
							<p class="wrap">{L("Token B pool: {v0}", { v0: L(watch.quote_pair_address) })}</p>
						{/if}
						{#if !watch.active}<p>{L("This watch is off.")}</p>{/if}
						{#if limitsFor(watch).length === 0}
							<p>{L("No limits are set.")}</p>
						{:else}
							<ul>
								{#each limitsFor(watch) as limit (limit.label)}
									<li>{L(limit.label)}: {limit.value}</li>
								{/each}
							</ul>
						{/if}
						<div class="actions">
							<button type="button" onclick={() => editWatch(watch)}>
								{L("Edit")}<span class="sr-only"> {L(watchDisplay(watch.name, watch.symbol))}</span>
							</button>
							{#if pendingRemove?.id === watch.id}
								<div role="group" aria-labelledby="ratio-remove-confirm">
									<p id="ratio-remove-confirm" tabindex="-1">{L("Remove the ratio watch for {v0}?", { v0: L(watchDisplay(watch.name, watch.symbol)) })}</p>
									{#if removeError}
										<p id="ratio-remove-error" role="alert" tabindex="-1">{L(removeError)}</p>
									{/if}
									<button type="button" disabled={removing} onclick={confirmRemove}>{L("Remove")}</button>
									<button type="button" disabled={removing} onclick={cancelRemove}>{L("Cancel")}</button>
								</div>
							{:else}
								<button
									type="button"
									id="ratio-remove-{watch.id}"
									onclick={() => askRemove(watch)}
								>
									{L("Remove")}<span class="sr-only"> {L(watchDisplay(watch.name, watch.symbol))}</span>
								</button>
							{/if}
						</div>
					</li>
				{/each}
			</ul>
					</div>
				</section>
			{/each}
		{/if}
	</div>
</section>

<style>
	.ratio {
		margin-top: 1.5rem;
	}

	h2,
	h3,
	h4 {
		scroll-margin-top: calc(var(--site-header-offset) + 0.75rem);
	}

	h4,
	h5 {
		font-size: 1rem;
		margin: 0.75rem 0 0.25rem;
	}

	.field {
		margin-top: 1rem;
	}

	label,
	legend {
		font-weight: 700;
	}

	fieldset {
		margin-top: 1.25rem;
		padding: 0.75rem 1rem 1rem;
		border: 1px solid var(--separator-strong);
		border-radius: 0.375rem;
	}

	input[type='text'],
	input[type='number'] {
		display: block;
		width: 100%;
		max-width: 40rem;
		min-height: 2.75rem;
		margin-top: 0.35rem;
		padding: 0.55rem 0.75rem;
		border-radius: 0.375rem;
	}

	button {
		min-height: 2.75rem;
		margin: 1rem 0.75rem 0 0;
		padding: 0.55rem 1.1rem;
		border-radius: 0.375rem;
		font-weight: 700;
		cursor: pointer;
	}

	.disclosure {
		display: block;
		width: min(100%, 40rem);
		margin: 0.75rem 0 0;
		text-align: left;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		align-items: center;
		margin-top: 1rem;
	}

	.actions button {
		margin: 0;
	}

	button:disabled {
		cursor: not-allowed;
	}

	button:focus-visible,
	input:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 3px;
	}

	.wrap {
		overflow-wrap: anywhere;
	}

	.plain {
		padding-left: 1.25rem;
	}

	[hidden] {
		display: none;
	}
</style>
