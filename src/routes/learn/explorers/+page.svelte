<script lang="ts">
	import LearnArticle from '$lib/components/story/LearnArticle.svelte';
	import Blocks from '$lib/i18n/Blocks.svelte';
	import { learnProse } from '$lib/i18n/blocks';
</script>

<LearnArticle slug="explorers">
	<Blocks items={learnProse["explorers"]} />
</LearnArticle>
