<script lang="ts">
	import LearnArticle from '$lib/components/story/LearnArticle.svelte';
	import Blocks from '$lib/i18n/Blocks.svelte';
	import { learnProse } from '$lib/i18n/blocks';
</script>

<LearnArticle slug="wallets">
	<Blocks items={learnProse["wallets"]} />
</LearnArticle>
