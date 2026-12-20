import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, type Plugin } from 'vite';

function stripReducedMotionQueries(code: string): string {
	const media = /@media\s*\(\s*prefers-reduced-motion(?:\s*:\s*(reduce|no-preference))?\s*\)\s*\{/g;
	let output = '';
	let lastIndex = 0;
	let match: RegExpExecArray | null;

	while ((match = media.exec(code))) {
		const start = match.index;
		const openBrace = start + match[0].length - 1;
		let depth = 0;
		let end = openBrace;

		for (; end < code.length; end += 1) {
			if (code[end] === '{') depth += 1;
			else if (code[end] === '}') {
				depth -= 1;
				if (depth === 0) {
					end += 1;
					break;
				}
			}
		}

		output += code.slice(lastIndex, start);
		if (match[1] === 'no-preference') {
			output += code.slice(openBrace + 1, end - 1);
		}
		lastIndex = end;
		media.lastIndex = end;
	}

	output += code.slice(lastIndex);

	return output
		.replace(
			/matchMedia\(\s*(['"])\(prefers-reduced-motion:\s*reduce\)\1\s*\)\.matches/g,
			'false'
		)
		.replace(
			/function prefersReducedMotion\(\)\s*\{[\s\S]*?return query\.matches;\s*\}/,
			'function prefersReducedMotion() {\n  return false;\n}'
		);
}

function alwaysMotion(): Plugin {
	return {
		name: 'always-motion',
		enforce: 'pre',
		transform(code, id) {
			if (!/\.(css|js|mjs|cjs|ts|svelte)(\?|$)/.test(id)) return null;
			if (!code.includes('prefers-reduced-motion') && !code.includes('prefersReducedMotion')) {
				return null;
			}
			const next = stripReducedMotionQueries(code);
			return next === code ? null : next;
		}
	};
}

export default defineConfig({
	plugins: [alwaysMotion(), tailwindcss(), sveltekit()]
});
