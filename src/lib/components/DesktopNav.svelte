<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { afterNavigate, beforeNavigate } from '$app/navigation';
	import { page } from '$app/stores';
	import { t } from '$lib/i18n/preferences.svelte';
	import { navItems } from '$lib/utils/navManager';

	let open = $state(false);
	let closePriceWatchMenu = false;
	let mobile = $state(false);
	let buttonEl = $state<HTMLButtonElement | null>(null);
	let panelEl = $state<HTMLUListElement | null>(null);

	let path = $derived($page.url.pathname);

	onMount(() => {
		const desktopQuery = window.matchMedia('(min-width: 64rem)');
		const sync = () => {
			mobile = !desktopQuery.matches;
			if (!mobile) open = false;
		};
		sync();
		desktopQuery.addEventListener('change', sync);
		return () => desktopQuery.removeEventListener('change', sync);
	});

	beforeNavigate((navigation) => {
		if (!closePriceWatchMenu) return;
		closePriceWatchMenu = false;
		if (navigation.to?.url.pathname !== '/price-watch') return;
		open = false;
	});

	afterNavigate(() => {
		closePriceWatchMenu = false;
		open = false;
	});

	function plainClick(event: MouseEvent) {
		return (
			event.button === 0 &&
			!event.metaKey &&
			!event.ctrlKey &&
			!event.shiftKey &&
			!event.altKey
		);
	}

	function onPriceWatchClick(event: MouseEvent) {
		if (!plainClick(event)) return;
		closePriceWatchMenu = true;
	}

	function onPriceWatchKeydown(event: KeyboardEvent) {
		if (event.repeat || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		if (event.key !== 'Enter' && event.key !== ' ') return;
		const link = event.currentTarget;
		if (!(link instanceof HTMLAnchorElement)) return;
		closePriceWatchMenu = true;
		if (event.key !== ' ') return;
		event.preventDefault();
		link.click();
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key !== 'Escape' || !open) return;
		event.preventDefault();
		open = false;
		buttonEl?.focus();
	}

	function onPointerDown(event: PointerEvent) {
		if (!open) return;
		const target = event.target;
		if (!(target instanceof Node)) return;
		if (buttonEl?.contains(target) || panelEl?.contains(target)) return;
		open = false;
	}

	async function toggle() {
		open = !open;
		if (!open) return;
		await tick();
		const first = panelEl?.querySelector('a');
		if (first instanceof HTMLAnchorElement) first.focus({ preventScroll: true });
	}
</script>

<svelte:window onkeydown={onKeydown} onpointerdown={onPointerDown} />

<nav class="site-nav" aria-label={t('nav.label')}>
	<button
		bind:this={buttonEl}
		type="button"
		class="menu-button"
		aria-expanded={open}
		aria-controls="global-nav-panel"
		onclick={toggle}
	>
		{t('nav.menu')}
	</button>
	<ul id="global-nav-panel" bind:this={panelEl} class:is-open={open} inert={mobile && !open}>
		{#each navItems as { key, url } (url)}
			<li>
				{#if url === '/price-watch'}
					<a
						href={url}
						aria-current={url === path ? 'page' : undefined}
						onclick={onPriceWatchClick}
						onkeydown={onPriceWatchKeydown}
					>
						{t(key)}
					</a>
				{:else}
					<a
						href={url}
						aria-current={url === path ? 'page' : undefined}
						onclick={() => (open = false)}
					>
						{t(key)}
					</a>
				{/if}
			</li>
		{/each}
	</ul>
</nav>

<style>
	.site-nav {
		position: static;
	}

	.menu-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 2.75rem;
		padding: 0.4rem 0.95rem;
		border: 2px solid var(--separator-strong);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--label);
		font-family: inherit;
		font-size: 0.95rem;
		font-weight: 700;
		line-height: 1.2;
		cursor: pointer;
		transition:
			background-color var(--duration) var(--ease),
			border-color var(--duration) var(--ease),
			color var(--duration) var(--ease);
	}

	.menu-button:hover {
		background: var(--surface-2);
	}

	.menu-button[aria-expanded='true'] {
		background: var(--accent-fill);
		border-color: var(--accent-fill);
		color: var(--accent-fill-text);
	}

	.menu-button:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 3px;
	}

	ul {
		display: none;
		margin: 0;
		padding: 0.35rem 0;
		list-style: none;
	}

	ul.is-open {
		position: absolute;
		z-index: 60;
		top: 100%;
		right: 0;
		left: 0;
		display: block;
		max-height: min(70dvh, 24rem);
		overflow: auto;
		border-bottom: 1px solid var(--separator);
		background: var(--header-bg);
		backdrop-filter: saturate(1.2) blur(var(--header-blur));
		-webkit-backdrop-filter: saturate(1.2) blur(var(--header-blur));
		box-shadow: var(--shadow-soft);
		animation: menu-in var(--duration) var(--ease) both;
	}

	@keyframes menu-in {
		from {
			opacity: 0;
			transform: translateY(-0.4rem);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}

	@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
		ul.is-open {
			background: var(--header-solid);
			backdrop-filter: none;
			-webkit-backdrop-filter: none;
		}
	}

	:global(html.bbb-invert) ul.is-open {
		background: var(--header-solid);
		backdrop-filter: none;
		-webkit-backdrop-filter: none;
	}

	ul a,
	ul a:visited {
		display: block;
		padding: 0.8rem 1.25rem;
		color: var(--label);
		font-weight: 700;
		text-decoration: none;
	}

	ul a:hover,
	ul a[aria-current='page'] {
		background: var(--accent-soft);
		color: var(--label);
	}

	ul a[aria-current='page'] {
		box-shadow: inset 3px 0 0 var(--accent);
	}

	ul a:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: -2px;
	}

	@media (min-width: 64rem) {
		.site-nav {
			display: flex;
			flex: 1 1 auto;
			justify-content: flex-end;
			min-width: 0;
		}

		.menu-button {
			display: none;
		}

		ul,
		ul.is-open {
			position: static;
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			justify-content: flex-end;
			gap: 0.75rem 1.25rem;
			width: 100%;
			min-width: 0;
			max-height: none;
			overflow: visible;
			padding: 0;
			border: 0;
			background: transparent;
			animation: none;
		}

		ul a,
		ul a:visited {
			padding: 0.35rem 0;
			background: transparent;
			color: var(--label);
			font-weight: 600;
			white-space: nowrap;
		}

		ul a {
			transition: color var(--duration) var(--ease);
		}

		ul a:hover,
		ul a[aria-current='page'] {
			background: transparent;
			color: var(--link);
			box-shadow: none;
		}

		ul a[aria-current='page'] {
			text-decoration: underline;
			text-underline-offset: 0.28em;
		}

		ul a:focus-visible {
			outline-offset: 3px;
		}
	}

	@media (min-width: 80rem) {
		ul,
		ul.is-open {
			gap: 1.75rem;
		}
	}
</style>
