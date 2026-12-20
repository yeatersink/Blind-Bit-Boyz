<script lang="ts">
	import { onMount } from 'svelte';
	import Blocks from '$lib/i18n/Blocks.svelte';
	import { homeProse } from '$lib/i18n/blocks';
	import { chapterText, t } from '$lib/i18n/preferences.svelte';
	import { storyChapters } from '$lib/story/chapters';

	let current = $state('');
	let chaptersOpen = $state(false);
	let mobile = $state(false);
	let chapterButton = $state<HTMLButtonElement | null>(null);
	let storyNavEl = $state<HTMLElement | null>(null);

	onMount(() => {
		const nodes = document.querySelectorAll<HTMLElement>('main#story section[id]');
		const observer = new IntersectionObserver(
			(entries) => {
				const visible = entries
					.filter((entry) => entry.isIntersecting)
					.sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
				if (visible?.target.id) current = visible.target.id;
			},
			{ rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.25, 0.5] }
		);
		nodes.forEach((node) => observer.observe(node));

		const desktopQuery = window.matchMedia('(min-width: 64rem)');
		const sync = () => {
			mobile = !desktopQuery.matches;
			if (!mobile) chaptersOpen = false;
		};
		sync();
		desktopQuery.addEventListener('change', sync);

		return () => {
			observer.disconnect();
			desktopQuery.removeEventListener('change', sync);
		};
	});

	function onKeydown(event: KeyboardEvent) {
		if (event.key !== 'Escape' || !chaptersOpen) return;
		event.preventDefault();
		chaptersOpen = false;
		chapterButton?.focus();
	}

	function onPointerDown(event: PointerEvent) {
		if (!chaptersOpen) return;
		const target = event.target;
		if (!(target instanceof Node)) return;
		if (storyNavEl?.contains(target)) return;
		chaptersOpen = false;
	}

	function chooseChapter(event: MouseEvent) {
		if (!chaptersOpen) return;
		if (
			event.metaKey ||
			event.ctrlKey ||
			event.shiftKey ||
			event.altKey ||
			event.button !== 0
		) {
			return;
		}
		const link = event.currentTarget;
		if (!(link instanceof HTMLAnchorElement)) return;
		event.preventDefault();
		const id = link.hash.slice(1);
		const target = document.getElementById(id);
		const root = document.documentElement;
		const previous = root.style.scrollBehavior;
		root.style.scrollBehavior = 'auto';
		target?.scrollIntoView({ block: 'start' });
		if (location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);
		root.style.scrollBehavior = previous;
		chaptersOpen = false;
		chapterButton?.focus({ preventScroll: true });
	}
</script>

<svelte:window onkeydown={onKeydown} onpointerdown={onPointerDown} />

<svelte:head>
	<title>{t('home.title')}</title>
	<meta name="description" content={t('home.description')} />
</svelte:head>

<div class="story-layout">
	<nav class="story-nav" aria-label={t('home.onPage')} bind:this={storyNavEl}>
		<button
			bind:this={chapterButton}
			class="story-nav-toggle"
			type="button"
			aria-expanded={chaptersOpen}
			aria-controls="story-chapter-list"
			onclick={() => (chaptersOpen = !chaptersOpen)}
		>
			{t('home.onPage')}
			<span class="story-nav-chevron" aria-hidden="true"></span>
		</button>
		<p class="story-nav-label">{t('home.onPage')}</p>
		<ul id="story-chapter-list" class:is-open={chaptersOpen} inert={mobile && !chaptersOpen}>
			{#each storyChapters as chapter (chapter.id)}
				<li>
					<a
						href="#{chapter.id}"
						aria-current={current === chapter.id ? 'location' : undefined}
						onclick={chooseChapter}
					>
						<span class="chapter-nav-kicker">{chapterText(chapter.id, 'label')}</span>
						<span class="chapter-nav-title">{chapterText(chapter.id, 'title')}</span>
					</a>
				</li>
			{/each}
		</ul>
	</nav>

	<main id="story" tabindex="-1">
		<header class="story-hero">
			<div class="year-row">
				<p class="year-mark">2008–2026</p>
				<span class="chapter-rule" aria-hidden="true"></span>
			</div>
			<h1>{t('home.title')}</h1>
			<p class="lede">{t('home.lede')}</p>
			<p class="mt-10">
				<a class="story-cta" href="#chapter-01">{t('home.start')}</a>
			</p>
		</header>

		<section id="chapter-01" class="story-chapter" aria-labelledby="chapter-01-title">
			<div class="year-row">
				<p class="giant" aria-hidden="true">01</p>
				<p class="year-mark">2008</p>
				<span class="chapter-rule" aria-hidden="true"></span>
			</div>
			<h2 id="chapter-01-title">
				<span class="kicker">{t('ch.1.label')}.</span>
				<span class="title">{t('ch.1.title')}</span>
			</h2>
			<div class="prose">
				<Blocks items={homeProse["chapter-01"]} />
			</div>
		</section>

		<section id="chapter-02" class="story-chapter" aria-labelledby="chapter-02-title">
			<div class="year-row">
				<p class="giant" aria-hidden="true">02</p>
				<p class="year-mark">2015</p>
				<span class="chapter-rule" aria-hidden="true"></span>
			</div>
			<h2 id="chapter-02-title">
				<span class="kicker">{t('ch.2.label')}.</span>
				<span class="title">{t('ch.2.title')}</span>
			</h2>
			<div class="prose">
				<Blocks items={homeProse["chapter-02"]} />
			</div>
		</section>

		<section id="chapter-03" class="story-chapter" aria-labelledby="chapter-03-title">
			<div class="year-row">
				<p class="giant" aria-hidden="true">03</p>
				<span class="chapter-rule" aria-hidden="true"></span>
			</div>
			<h2 id="chapter-03-title">
				<span class="kicker">{t('ch.3.label')}.</span>
				<span class="title">{t('ch.3.title')}</span>
			</h2>
			<div class="prose">
				<Blocks items={homeProse["chapter-03"]} />
			</div>
		</section>

		<section id="chapter-04" class="story-chapter" aria-labelledby="chapter-04-title">
			<div class="year-row">
				<p class="giant" aria-hidden="true">04</p>
				<span class="chapter-rule" aria-hidden="true"></span>
			</div>
			<h2 id="chapter-04-title">
				<span class="kicker">{t('ch.4.label')}.</span>
				<span class="title">{t('ch.4.title')}</span>
			</h2>
			<div class="prose">
				<Blocks items={homeProse["chapter-04"]} />
			</div>
		</section>

		<section id="chapter-05" class="story-chapter" aria-labelledby="chapter-05-title">
			<div class="year-row">
				<p class="giant" aria-hidden="true">05</p>
				<span class="chapter-rule" aria-hidden="true"></span>
			</div>
			<h2 id="chapter-05-title">
				<span class="kicker">{t('ch.5.label')}.</span>
				<span class="title">{t('ch.5.title')}</span>
			</h2>
			<div class="prose">
				<Blocks items={homeProse["chapter-05"]} />
			</div>
		</section>

		<section id="chapter-06" class="story-chapter" aria-labelledby="chapter-06-title">
			<div class="year-row">
				<p class="giant" aria-hidden="true">06</p>
				<span class="chapter-rule" aria-hidden="true"></span>
			</div>
			<h2 id="chapter-06-title">
				<span class="kicker">{t('ch.6.label')}.</span>
				<span class="title">{t('ch.6.title')}</span>
			</h2>
			<div class="prose">
				<Blocks items={homeProse["chapter-06"]} />
			</div>
		</section>

		<section id="chapter-07" class="story-chapter" aria-labelledby="chapter-07-title">
			<div class="year-row">
				<p class="giant" aria-hidden="true">07</p>
				<span class="chapter-rule" aria-hidden="true"></span>
			</div>
			<h2 id="chapter-07-title">
				<span class="kicker">{t('ch.7.label')}.</span>
				<span class="title">{t('ch.7.title')}</span>
			</h2>
			<div class="prose">
				<Blocks items={homeProse["chapter-07"]} />
			</div>
		</section>

		<section id="chapter-08" class="story-chapter" aria-labelledby="chapter-08-title">
			<div class="year-row">
				<p class="giant" aria-hidden="true">08</p>
				<span class="chapter-rule" aria-hidden="true"></span>
			</div>
			<h2 id="chapter-08-title">
				<span class="kicker">{t('ch.8.label')}.</span>
				<span class="title">{t('ch.8.title')}</span>
			</h2>
			<div class="prose">
				<Blocks items={homeProse["chapter-08"]} />
			</div>
		</section>

		<section id="chapter-09" class="story-chapter" aria-labelledby="chapter-09-title">
			<div class="year-row">
				<p class="giant" aria-hidden="true">09</p>
				<span class="chapter-rule" aria-hidden="true"></span>
			</div>
			<h2 id="chapter-09-title">
				<span class="kicker">{t('ch.9.label')}.</span>
				<span class="title">{t('ch.9.title')}</span>
			</h2>
			<div class="prose">
				<Blocks items={homeProse["chapter-09"]} />
			</div>
		</section>

		<section id="chapter-10" class="story-chapter" aria-labelledby="chapter-10-title">
			<div class="year-row">
				<p class="giant" aria-hidden="true">10</p>
				<span class="chapter-rule" aria-hidden="true"></span>
			</div>
			<h2 id="chapter-10-title">
				<span class="kicker">{t('ch.10.label')}.</span>
				<span class="title">{t('ch.10.title')}</span>
			</h2>
			<div class="prose">
				<Blocks items={homeProse["chapter-10"]} />
			</div>
		</section>

		<section id="chapter-11" class="story-chapter" aria-labelledby="chapter-11-title">
			<div class="year-row">
				<p class="giant" aria-hidden="true">11</p>
				<span class="chapter-rule" aria-hidden="true"></span>
			</div>
			<h2 id="chapter-11-title">
				<span class="kicker">{t('ch.11.label')}.</span>
				<span class="title">{t('ch.11.title')}</span>
			</h2>
			<div class="prose">
				<Blocks items={homeProse["chapter-11"]} />
			</div>
		</section>

		<section id="chapter-12" class="story-chapter" aria-labelledby="chapter-12-title">
			<div class="year-row">
				<p class="giant" aria-hidden="true">12</p>
				<span class="chapter-rule" aria-hidden="true"></span>
			</div>
			<h2 id="chapter-12-title">
				<span class="kicker">{t('ch.12.label')}.</span>
				<span class="title">{t('ch.12.title')}</span>
			</h2>
			<div class="prose">
				<Blocks items={homeProse["chapter-12"]} />
			</div>
		</section>

		<section id="chapter-13" class="story-chapter" aria-labelledby="chapter-13-title">
			<div class="year-row">
				<p class="giant" aria-hidden="true">13</p>
				<span class="chapter-rule" aria-hidden="true"></span>
			</div>
			<h2 id="chapter-13-title">
				<span class="kicker">{t('ch.13.label')}.</span>
				<span class="title">{t('ch.13.title')}</span>
			</h2>
			<div class="prose">
				<Blocks items={homeProse["chapter-13"]} />
			</div>
		</section>

		<section id="chapter-14" class="story-chapter" aria-labelledby="chapter-14-title">
			<div class="year-row">
				<p class="giant" aria-hidden="true">14</p>
				<p class="year-mark">2025</p>
				<span class="chapter-rule" aria-hidden="true"></span>
			</div>
			<h2 id="chapter-14-title">
				<span class="kicker">{t('ch.14.label')}.</span>
				<span class="title">{t('ch.14.title')}</span>
			</h2>
			<div class="prose">
				<Blocks items={homeProse["chapter-14"]} />
			</div>
		</section>

		<section id="chapter-15" class="story-chapter" aria-labelledby="chapter-15-title">
			<div class="year-row">
				<p class="giant" aria-hidden="true">15</p>
				<span class="chapter-rule" aria-hidden="true"></span>
			</div>
			<h2 id="chapter-15-title">
				<span class="kicker">{t('ch.15.label')}.</span>
				<span class="title">{t('ch.15.title')}</span>
			</h2>
			<div class="prose">
				<Blocks items={homeProse["chapter-15"]} />
			</div>
		</section>
	</main>
</div>

<style>
	.story-layout {
		display: flex;
		flex-grow: 1;
		flex-direction: column;
		background: transparent;
		color: var(--label);
	}

	.story-nav {
		position: sticky;
		top: var(--site-header-offset);
		z-index: 40;
		align-self: start;
		width: 100%;
		background: var(--header-bg);
		border-bottom: 1px solid var(--separator);
		backdrop-filter: saturate(1.15) blur(var(--header-blur));
		-webkit-backdrop-filter: saturate(1.15) blur(var(--header-blur));
	}

	.story-nav-toggle {
		display: flex;
		width: 100%;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		min-height: 2.75rem;
		margin: 0;
		padding: 0.55rem 1rem;
		border: 0;
		background: transparent;
		color: var(--label);
		font-family: inherit;
		font-size: 0.95rem;
		font-weight: 700;
		letter-spacing: 0.04em;
		line-height: 1.2;
		text-align: left;
		cursor: pointer;
	}

	.story-nav-toggle:hover {
		color: var(--link);
	}

	.story-nav-toggle:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: -2px;
	}

	.story-nav-chevron {
		width: 0.5rem;
		height: 0.5rem;
		flex: 0 0 auto;
		border-right: 2px solid currentColor;
		border-bottom: 2px solid currentColor;
		transform: translateY(-0.15rem) rotate(45deg);
		transition: transform var(--duration) var(--ease);
	}

	.story-nav-toggle[aria-expanded='true'] .story-nav-chevron {
		transform: translateY(0.15rem) rotate(225deg);
	}

	.story-nav-label {
		display: none;
		margin: 0;
		color: var(--label-2);
		font-size: 0.8rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.story-nav ul {
		display: none;
		margin: 0;
		padding: 0.25rem 0 0.5rem;
		list-style: none;
	}

	.story-nav ul.is-open {
		position: absolute;
		z-index: 30;
		top: 100%;
		right: 0;
		left: 0;
		display: block;
		max-height: min(60dvh, 26rem);
		overflow: auto;
		border-bottom: 1px solid var(--separator);
		background: var(--header-bg);
		backdrop-filter: saturate(1.2) blur(var(--header-blur));
		-webkit-backdrop-filter: saturate(1.2) blur(var(--header-blur));
		box-shadow: var(--shadow-soft);
	}

	.chapter-nav-kicker {
		display: block;
		color: var(--label-2);
		font-size: 0.8rem;
		font-weight: 700;
		letter-spacing: 0.06em;
	}

	.chapter-nav-title {
		display: block;
		margin-top: 0.15rem;
		color: var(--label);
		font-size: 0.95rem;
		font-weight: 500;
		line-height: 1.35;
	}

	.story-nav a,
	.story-nav a:visited {
		position: relative;
		display: block;
		border-inline-start: 3px solid transparent;
		padding: 0.65rem 1rem;
		color: var(--label);
		text-decoration: none;
		transition:
			background-color var(--duration) var(--ease),
			border-color var(--duration) var(--ease);
	}

	.story-nav a:hover {
		border-inline-start-color: var(--accent);
		background: var(--accent-soft);
	}

	.story-nav a:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: -2px;
	}

	.story-nav a[aria-current='location'] {
		border-inline-start-color: var(--accent);
		background: var(--accent-soft);
		font-weight: 700;
	}

	main#story {
		scroll-margin-top: calc(var(--story-nav-toggle) + 0.5rem);
	}

	.story-hero,
	.story-chapter {
		position: relative;
		padding: 2.5rem 1.25rem 3.5rem;
		scroll-margin-top: calc(var(--story-nav-toggle) + 0.5rem);
	}

	.story-hero {
		display: flex;
		max-width: var(--measure);
		flex-direction: column;
		justify-content: flex-start;
		margin-inline: auto;
		padding-top: 3.25rem;
		padding-bottom: 4.25rem;
	}

	h1 {
		margin-top: 1.35rem;
		font-family: var(--font-display);
		font-size: clamp(2.75rem, 7.2vw, 4.75rem);
		font-weight: 600;
		line-height: 1.02;
		letter-spacing: -0.035em;
		color: var(--label);
	}

	.lede {
		margin-top: 1.6rem;
		max-width: 38rem;
		font-size: 1.28rem;
		line-height: 1.62;
		color: var(--label);
	}

	.story-chapter {
		border-top: 1px solid var(--separator);
	}

	.giant {
		margin: 0;
		flex-shrink: 0;
		font-family: var(--font-display);
		font-size: clamp(2.1rem, 4.6vw, 3.1rem);
		line-height: 1;
		color: var(--accent);
		user-select: none;
	}

	.year-row {
		display: flex;
		max-width: 46rem;
		align-items: center;
		gap: 1rem;
		margin-inline: auto;
		margin-bottom: 1.25rem;
	}

	.prose :global(.year-row-inline) {
		margin-top: 2rem;
		margin-bottom: 0.5rem;
	}

	.prose :global(.year-mark) {
		margin: 0;
		flex-shrink: 0;
		font-family: var(--font-display);
		font-size: 1.35rem;
		font-weight: 700;
		color: var(--label-2);
	}

	.prose :global(.chapter-rule) {
		height: 1px;
		flex: 1 1 auto;
		background: linear-gradient(to right, var(--accent), var(--separator-strong));
		transform-origin: left center;
	}

	:global([dir='rtl']) .chapter-rule,
	.prose :global([dir='rtl'] .chapter-rule) {
		background: linear-gradient(to left, var(--accent), var(--separator-strong));
		transform-origin: right center;
	}

	.prose :global(.year-row) {
		display: flex;
		max-width: 46rem;
		align-items: center;
		gap: 1rem;
	}

	.year-mark {
		margin: 0;
		flex-shrink: 0;
		font-family: var(--font-display);
		font-size: 1.35rem;
		font-weight: 700;
		letter-spacing: 0.04em;
		color: var(--accent);
	}

	.story-hero .year-row {
		width: 100%;
		margin-inline: 0;
	}

	h2 {
		max-width: 46rem;
		margin-inline: auto;
	}

	.kicker {
		display: block;
		font-family: var(--font-ui);
		font-size: 0.9rem;
		font-weight: 700;
		letter-spacing: 0.06em;
		color: var(--label-2);
	}

	.title {
		display: block;
		margin-top: 0.45rem;
		font-family: var(--font-display);
		font-size: clamp(1.85rem, 4.4vw, 2.75rem);
		font-weight: 600;
		line-height: 1.12;
		letter-spacing: -0.02em;
		color: var(--label);
	}

	.prose {
		max-width: 46rem;
		margin-inline: auto;
		margin-top: 1.75rem;
	}

	.prose :global(p),
	.prose :global(li) {
		font-size: var(--text-body);
		line-height: 1.7;
		color: var(--label);
	}

	.prose :global(p + p),
	.prose :global(ul),
	.prose :global(p + ul),
	.prose :global(ul + p) {
		margin-top: 1.15rem;
	}

	.prose :global(ul) {
		padding-left: 1.25rem;
		list-style: disc;
	}

	.prose :global(li + li) {
		margin-top: 0.65rem;
	}

	.story-hero .chapter-rule {
		animation: rule-draw var(--duration-slow) var(--ease) both;
	}

	@supports (animation-timeline: view()) {
		.giant {
			animation: giant-drift linear both;
			animation-timeline: view();
			animation-range: entry 0% exit 100%;
		}

		.chapter-rule,
		.prose :global(.chapter-rule) {
			animation: rule-draw linear both;
			animation-timeline: view();
			animation-range: entry 0% cover 35%;
		}
	}

	@keyframes giant-drift {
		from {
			transform: translateY(0.55rem);
			opacity: 0.7;
		}
		to {
			transform: translateY(-0.45rem);
			opacity: 1;
		}
	}

	@keyframes rule-draw {
		from {
			transform: scaleX(0.18);
			opacity: 0.45;
		}
		to {
			transform: scaleX(1);
			opacity: 1;
		}
	}

	@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
		.story-nav,
		.story-nav-toggle,
		.story-nav ul.is-open {
			background: var(--header-solid);
			backdrop-filter: none;
			-webkit-backdrop-filter: none;
		}
	}

	:global(html.bbb-invert) .story-nav,
	:global(html.bbb-invert) .story-nav ul.is-open {
		background: var(--header-solid);
		backdrop-filter: none;
		-webkit-backdrop-filter: none;
	}

	@media (min-width: 64rem) {
		.story-nav-toggle {
			display: none;
		}

		.story-nav-label {
			display: block;
			padding: 3rem 1.25rem 0.35rem;
		}

		.story-layout {
			flex-direction: row;
		}

		.story-nav {
			width: 18rem;
			max-height: calc(100dvh - var(--site-header-offset));
			overflow: auto;
			border-inline-end: 1px solid var(--separator);
			border-bottom: 0;
			background: var(--bg-2);
			backdrop-filter: none;
			-webkit-backdrop-filter: none;
		}

		.story-nav ul,
		.story-nav ul.is-open {
			position: static;
			display: block;
			max-height: none;
			overflow: visible;
			border: 0;
			background: transparent;
		}

		main#story {
			scroll-margin-top: 0.75rem;
		}

		.story-hero,
		.story-chapter {
			padding: 3rem 3rem 4rem;
			scroll-margin-top: 0.75rem;
		}

		.story-hero {
			padding-top: 3.5rem;
		}
	}
</style>
