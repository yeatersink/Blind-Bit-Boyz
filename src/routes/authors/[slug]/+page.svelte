<script lang="ts">
	import { L } from '$lib/i18n/preferences.svelte';

	import { PortableText } from '@portabletext/svelte';
	const { data } = $props();
</script>

<svelte:head>
	<title>{L(data.author ? data.author.name : L("Author not found"))}</title>
</svelte:head>

{#if data.author}
	<h1>{L(data.author.name)}</h1>
	<PortableText value={data.author.bio} />
	<h2>{L("Contact")}</h2>
	{#if data.author.email}
		<p>{L("Email:")} <a href={`mailto:${data.author.email}`}>{L(data.author.email)}</a></p>
	{/if}
	{#if data.author.socials && data.author.socials.length > 0}
		{#each data.author.socials as social}
			<a href={social.url} target="_blank" rel="noopener noreferrer">{L(social.platform)}</a>
		{/each}
	{/if}
{:else}
	<h1>{L("Author Not Found")}</h1>
	<p>{L("This author does not exist or has been removed.")}</p>
{/if}
