<script lang="ts">
	import '@fortawesome/fontawesome-free/css/all.css';
	import '@awesome.me/webawesome/dist/components/button/button.js';
	import '@awesome.me/webawesome/dist/components/icon/icon.js';
	import '../app.css';
	import { onMount } from 'svelte';
	import { onNavigate } from '$app/navigation';
	import DesktopNav from '$lib/components/DesktopNav.svelte';
	import SiteToolbar from '$lib/components/SiteToolbar.svelte';
	import { initPreferences, t } from '$lib/i18n/preferences.svelte';
	import { page } from '$app/stores';

	let { children } = $props();
	let isStory = $derived($page.url.pathname === '/');
	let scrolled = $state(false);
	let progress = $state(0);

	onMount(() => {
		void initPreferences();
		const update = () => {
			const root = document.documentElement;
			const max = root.scrollHeight - root.clientHeight;
			progress = max > 0 ? Math.min(100, (root.scrollTop / max) * 100) : 0;
			scrolled = root.scrollTop > 8;
		};
		update();
		window.addEventListener('scroll', update, { passive: true });
		window.addEventListener('resize', update);
		return () => {
			window.removeEventListener('scroll', update);
			window.removeEventListener('resize', update);
		};
	});

	onNavigate((navigation) => {
		if (!document.startViewTransition) return;
		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});
</script>

<a class="skip-link" href={isStory ? '#story' : '#main'}>
	{isStory ? t('skip.story') : t('skip.main')}
</a>
<header class="site-header-bar" class:is-scrolled={scrolled}>
	<div class="site-header">
		<a class="site-brand" href="/">
			<img src="/bbb-logo.png" class="site-logo" alt="" />
			<span class="site-brand-name">{t('home.title')}</span>
		</a>
		<div class="site-header-end">
			<DesktopNav />
			<SiteToolbar />
		</div>
	</div>
	<div class="read-progress" aria-hidden="true">
		<span style:width="{progress}%"></span>
	</div>
</header>

<div class="relative z-10 flex min-h-0 flex-grow flex-col">
	{#if isStory}
		{@render children()}
	{:else}
		<main id="main" class="site-main" tabindex="-1">
			<div class="page-shell">
				{@render children()}
			</div>
		</main>
	{/if}
</div>

<footer class="site-footer">
	<div class="mx-auto max-w-5xl px-6">
		<div>
			<h2 class="text-xl font-semibold">{t('footer.social')}</h2>
			<ul class="mt-4 list-none space-y-3 pl-0">
				<li>
					<a
						class="story-link"
						href="https://x.com/yeatersink"
						target="_blank"
						rel="noopener noreferrer"
					>
						<i class="fa-brands fa-x-twitter mr-2" aria-hidden="true"></i>
						{t('footer.xBbb')}
						<span class="sr-only">{t('footer.newTab')}</span>
					</a>
				</li>
				<li>
					<a
						class="story-link"
						href="https://x.com/LibertySwapFi"
						target="_blank"
						rel="noopener noreferrer"
					>
						<i class="fa-brands fa-x-twitter mr-2" aria-hidden="true"></i>
						{t('footer.xLiberty')}
						<span class="sr-only">{t('footer.newTab')}</span>
					</a>
				</li>
				<li>
					<a
						class="story-link"
						href="https://x.com/zkxwallet"
						target="_blank"
						rel="noopener noreferrer"
					>
						<i class="fa-brands fa-x-twitter mr-2" aria-hidden="true"></i>
						{t('footer.xZkx')}
						<span class="sr-only">{t('footer.newTab')}</span>
					</a>
				</li>
				<li>
					<a
						class="story-link"
						href="https://github.com/yeatersink"
						target="_blank"
						rel="noopener noreferrer"
					>
						<i class="fa-brands fa-github mr-2" aria-hidden="true"></i>
						{t('footer.github')}
						<span class="sr-only">{t('footer.newTab')}</span>
					</a>
				</li>
			</ul>
			<p class="mt-6">{t('footer.disclaimer')}</p>
		</div>
	</div>
</footer>
{#if !isStory}
	<a class="skip-link" href="#main">{t('skip.back')}</a>
{/if}
