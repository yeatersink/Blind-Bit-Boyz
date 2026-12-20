<script lang="ts">
	import { L } from '$lib/i18n/preferences.svelte';

	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import {
		API_UNREACHABLE,
		PriceWatchApiError,
		clearStoredToken,
		getMe,
		publicErrorMessage,
		readStoredToken,
		storeToken
	} from '$lib/priceWatchApi';

	let { data } = $props();

	let checking = $state(true);
	let sessionNote = $state('');
	let chatId = $state('');
	let code = $state('');
	let loginError = $state('');
	let loginStatus = $state('');
	let sending = $state(false);
	let loggingIn = $state(false);
	let createOpen = $state(false);
	let createChatId = $state('');
	let createCode = $state('');
	let createStatus = $state('');
	let createSending = $state(false);
	let creating = $state(false);
	let blockSubmit = false;

	let expiredNotice = $derived($page.url.searchParams.get('notice') === 'expired');

	async function focusId(id: string) {
		await tick();
		const node = document.getElementById(id);
		if (!(node instanceof HTMLElement)) return;
		node.focus();
		node.scrollIntoView({ block: 'nearest' });
	}

	function showError(message: string) {
		loginError = message;
		loginStatus = '';
		createStatus = '';
		return focusId('login-error');
	}

	function blockEscape(event: KeyboardEvent) {
		if (event.key !== 'Escape') return;
		event.preventDefault();
		blockSubmit = true;
		setTimeout(() => {
			blockSubmit = false;
		}, 0);
	}

	async function finishLogin(token: string) {
		if (!token.trim()) {
			await showError('Sign in did not return an account.');
			return;
		}
		const stored = storeToken(token);
		if (!stored) {
			await showError('This browser did not keep the sign-in.');
			return;
		}
		await goto('/price-watch');
	}

	async function postJson(path: string, body: unknown): Promise<unknown> {
		let response: Response;
		try {
			response = await fetch(path, {
				method: 'POST',
				headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
				body: JSON.stringify(body)
			});
		} catch {
			throw new PriceWatchApiError(API_UNREACHABLE, 0);
		}
		let json: unknown = null;
		try {
			json = await response.json();
		} catch {
			json = null;
		}
		if (!response.ok) {
			const message =
				json &&
				typeof json === 'object' &&
				!Array.isArray(json) &&
				typeof (json as { error?: unknown }).error === 'string'
					? (json as { error: string }).error
					: API_UNREACHABLE;
			throw new PriceWatchApiError(message, response.status);
		}
		return json;
	}

	function sessionToken(json: unknown): string | null {
		if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
		const token = (json as { token?: unknown }).token;
		if (typeof token !== 'string' || !token.trim()) return null;
		return token;
	}

	function digitsFrom(event: Event): string {
		const input = event.currentTarget;
		if (!(input instanceof HTMLInputElement)) return '';
		const digits = input.value.replace(/\D/g, '');
		if (input.value !== digits) input.value = digits;
		return digits;
	}

	async function sendCodeTo(chat: string, focusCodeId: string, markSent: (status: string) => void) {
		const digits = chat.replace(/\D/g, '');
		if (!/^\d{5,20}$/.test(digits)) {
			await showError('Telegram chat id must be digits only.');
			return digits;
		}
		try {
			await postJson('/price-watch/login/code', { telegram_id: digits });
			markSent('The code was sent to that Telegram chat.');
			await focusId(focusCodeId);
		} catch (error) {
			await showError(publicErrorMessage(error, null));
		}
		return digits;
	}

	function codeProblem(entered: string): string | null {
		if (!entered.trim()) return 'Enter the 6 digit code from Telegram.';
		if (!/^\d{6}$/.test(entered)) return 'That code is wrong or expired.';
		return null;
	}

	async function submitLogin(event: SubmitEvent) {
		event.preventDefault();
		if (blockSubmit) return;
		const intent = event.submitter instanceof HTMLButtonElement ? event.submitter.value : 'login';
		if (intent === 'send') {
			sending = true;
			loginError = '';
			loginStatus = '';
			try {
				const digits = await sendCodeTo(chatId, 'login-code', (status) => {
					loginStatus = status;
				});
				chatId = digits;
			} finally {
				sending = false;
			}
			return;
		}
		const digits = chatId.replace(/\D/g, '');
		const entered = code.trim();
		chatId = digits;
		code = entered;
		if (!/^\d{5,20}$/.test(digits)) {
			await showError('Telegram chat id must be digits only.');
			return;
		}
		const problem = codeProblem(entered);
		if (problem) {
			await showError(problem);
			return;
		}
		loggingIn = true;
		loginError = '';
		loginStatus = '';
		try {
			const json = await postJson('/price-watch/login/account', {
				action: 'login',
				telegram_id: digits,
				code: entered
			});
			const token = sessionToken(json);
			if (!token) throw new PriceWatchApiError('Sign in did not return an account.', 502);
			await finishLogin(token);
		} catch (error) {
			await showError(publicErrorMessage(error, null));
		} finally {
			loggingIn = false;
		}
	}

	async function toggleCreate() {
		createOpen = !createOpen;
		if (!createOpen) return;
		await focusId('create-chat-id');
	}

	async function submitCreate(event: SubmitEvent) {
		event.preventDefault();
		if (blockSubmit) return;
		const intent = event.submitter instanceof HTMLButtonElement ? event.submitter.value : 'create';
		if (intent === 'send') {
			createSending = true;
			loginError = '';
			createStatus = '';
			try {
				const digits = await sendCodeTo(createChatId, 'create-code', (status) => {
					createStatus = status;
				});
				createChatId = digits;
			} finally {
				createSending = false;
			}
			return;
		}
		const digits = createChatId.replace(/\D/g, '');
		const entered = createCode.trim();
		createChatId = digits;
		createCode = entered;
		if (!/^\d{5,20}$/.test(digits)) {
			await showError('Telegram chat id must be digits only.');
			return;
		}
		const problem = codeProblem(entered);
		if (problem) {
			await showError(problem);
			return;
		}
		creating = true;
		loginError = '';
		createStatus = '';
		try {
			const json = await postJson('/price-watch/login/account', {
				action: 'create',
				telegram_id: digits,
				code: entered
			});
			const token = sessionToken(json);
			if (!token) throw new PriceWatchApiError('Sign in did not return an account.', 502);
			await finishLogin(token);
		} catch (error) {
			await showError(publicErrorMessage(error, null));
		} finally {
			creating = false;
		}
	}

	onMount(() => {
		let cancelled = false;
		void (async () => {
			const stored = readStoredToken();
			if (stored) {
				try {
					await getMe(stored);
					if (!cancelled) await goto('/price-watch');
					return;
				} catch (error) {
					if (error instanceof PriceWatchApiError && error.status === 401) clearStoredToken();
					else sessionNote = publicErrorMessage(error, stored);
				}
			}
			if (cancelled) return;
			checking = false;
		})();
		return () => {
			cancelled = true;
		};
	});
</script>

<svelte:head>
	<title>{L("Log in — Blind Bit Boys Price Watch Bot")}</title>
	<meta
		name="description"
		content={L("Log in to the Blind Bit Boys Price Watch Bot with your Telegram account.")}
	/>
</svelte:head>

<div class="learn-shell pw">
	<h1>{L("Log in")}</h1>
	<p>{L("An account is your Telegram identity. Notifications will not arrive until you open the Blind Bit Boys bot and press Start.")}</p>

	<h2>{L("How to sign in")}</h2>
	<ol>
		<li>
			{#if data.botUsername}
				Open Telegram and search for @{data.botUsername}. That is the Blind Bit Boys bot. Press Start
				once you open it.
			{:else}
				Open Telegram and search for Blind Bit Boys. Press Start once you open the bot.
			{/if}
		</li>
		<li>{L("Get your Telegram chat ID. Message @userinfobot, or any bot that replies with your numeric ID. Copy the number it sends you. That number is your chat ID. It is digits only.")}</li>
		<li>{L("Use the Log in form below. Enter your chat ID, choose Send code, then enter the 6-digit code Telegram sends to that chat. If you do not have an account yet, use Create account the same way.")}</li>
	</ol>
	<p>{L("This entire process uses ordinary form fields and works with screen readers, including JAWS, NVDA, VoiceOver, and others.")}</p>

	<h2>{L("Accessible Telegram clients")}</h2>
	<ul>
		<li>{L("On Windows, Unigram is an accessible version of Telegram.")}</li>
		<li>{L("On iOS, the official Telegram app is relatively accessible and works great with VoiceOver for this method of monitoring prices.")}</li>
	</ul>

	<noscript>
		<p>{L("This page needs JavaScript to sign in.")}</p>
	</noscript>

	{#if checking}
		<p role="status">{L("Checking your session.")}</p>
	{/if}
	{#if expiredNotice && !checking}
		<p role="status">{L("Your session ended. Sign in again.")}</p>
	{/if}
	{#if sessionNote && !checking}
		<p role="status">{L(sessionNote)}</p>
	{/if}

	<div id="screen-reader-login" hidden={checking}>
		<h2>{L("Log in with your chat ID")}</h2>
		<p id="reader-start">{L("Open the Blind Bit Boys bot and press Start before you request a code.")}</p>
		<form id="login-form" novalidate onsubmit={submitLogin} onkeydown={blockEscape}>
			<div class="field">
				<label for="login-chat-id">{L("Telegram chat id")}</label>
				<input
					id="login-chat-id"
					type="text"
					inputmode="numeric"
					autocomplete="off"
					spellcheck="false"
					value={chatId}
					aria-describedby={loginError ? 'reader-start login-error' : 'reader-start'}
					aria-invalid={loginError ? 'true' : undefined}
					oninput={(event) => {
						chatId = digitsFrom(event);
					}}
				/>
			</div>
			<button type="submit" value="send" disabled={sending}>{L("Send code.")}</button>
			<div class="field">
				<label for="login-code">{L("6-digit code")}</label>
				<input
					id="login-code"
					type="text"
					inputmode="numeric"
					autocomplete="one-time-code"
					spellcheck="false"
					value={code}
					aria-describedby={loginError ? 'login-error' : undefined}
					aria-invalid={loginError ? 'true' : undefined}
					oninput={(event) => {
						code = digitsFrom(event);
					}}
				/>
			</div>
			<button type="submit" value="login" disabled={loggingIn}>{L("Log in.")}</button>
		</form>
		{#if loginStatus}
			<p id="login-status" role="status" tabindex="-1">{L(loginStatus)}</p>
		{/if}
		<button
			type="button"
			aria-expanded={createOpen ? 'true' : 'false'}
			aria-controls="create-account"
			onclick={toggleCreate}
		>
			{L("Create account")}
		</button>
		<form
			id="create-account"
			hidden={!createOpen}
			novalidate
			onsubmit={submitCreate}
			onkeydown={blockEscape}
		>
			<div class="field">
				<label for="create-chat-id">{L("Telegram chat id")}</label>
				<input
					id="create-chat-id"
					type="text"
					inputmode="numeric"
					autocomplete="off"
					spellcheck="false"
					value={createChatId}
					aria-describedby={loginError ? 'login-error' : undefined}
					aria-invalid={loginError ? 'true' : undefined}
					oninput={(event) => {
						createChatId = digitsFrom(event);
					}}
				/>
			</div>
			<button type="submit" value="send" disabled={createSending}>{L("Send code.")}</button>
			<div class="field">
				<label for="create-code">{L("6-digit code")}</label>
				<input
					id="create-code"
					type="text"
					inputmode="numeric"
					autocomplete="one-time-code"
					spellcheck="false"
					value={createCode}
					aria-describedby={loginError ? 'login-error' : undefined}
					aria-invalid={loginError ? 'true' : undefined}
					oninput={(event) => {
						createCode = digitsFrom(event);
					}}
				/>
			</div>
			<button type="submit" value="create" disabled={creating}>{L("Create account")}</button>
		</form>
		{#if createStatus}
			<p id="create-status" role="status" tabindex="-1">{L(createStatus)}</p>
		{/if}
	</div>

	{#if loginError}
		<p id="login-error" role="alert" tabindex="-1">{L(loginError)}</p>
	{/if}
</div>

<style>
	.pw .field {
		margin-top: 1rem;
	}

	.pw label {
		font-weight: 700;
	}

	.pw input[type='text'] {
		display: block;
		width: 100%;
		max-width: 40rem;
		min-height: 2.75rem;
		margin-top: 0.35rem;
		padding: 0.55rem 0.75rem;
		border-radius: 0.375rem;
	}

	.pw button {
		min-height: 2.75rem;
		margin: 1rem 0.75rem 0 0;
		padding: 0.55rem 1.1rem;
		border-radius: 0.375rem;
		font-weight: 700;
		cursor: pointer;
	}

	.pw button:disabled {
		cursor: not-allowed;
	}

	.pw button:focus-visible,
	.pw input:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 3px;
	}

	.pw #login-error,
	.pw #login-status,
	.pw #create-status,
	.pw #reader-start {
		max-width: 40rem;
	}
</style>
