// The price watch page and its helpers use the Blind Bit Boys API at https://api.blindbitboys.com and nothing else. Do not replace that API, do not add a fallback price source, and do not change this until Matt updates this instruction.
import { isMoversSendSeconds, MOVERS_SEND_OPTIONS } from './price-watch-types';
import { DEFAULT_PRICE_SOURCE } from './price-watch-sources';

export const PRICE_WATCH_API = 'https://api.blindbitboys.com';

export const PRICE_WATCH_TOKEN_KEY = 'bbb_pricewatch_token';

export const API_UNREACHABLE = 'The price watch API is not reachable.';

export const PICK_CHAIN_MESSAGE = 'pick this chain before saving a watch';

export const CURRENT_CHAIN_ID = '369';

function withSource(params: URLSearchParams, source?: string | null): void {
	const id = (source ?? '').trim() || DEFAULT_PRICE_SOURCE;
	params.set('source', id);
}

/** Full token name with its symbol, for example Hex (HEX). */
export function tokenTitle(name: string | null | undefined, symbol: string | null | undefined): string {
	const full = (name ?? '').trim();
	const ticker = (symbol ?? '').trim();
	if (full && ticker && full.toLowerCase() !== ticker.toLowerCase()) return `${full} (${ticker})`;
	return full || ticker;
}

/** A saved title that already includes the symbol stays as written. */
export function watchDisplay(name: string | null | undefined, symbol: string | null | undefined): string {
	const full = (name ?? '').trim();
	if (full.includes('(') && full.includes(')')) return full;
	return tokenTitle(full, symbol) || 'Token';
}

export const THRESHOLD_FIELDS = [
	{ key: 'price_up_pct', label: 'Price up percent' },
	{ key: 'price_down_pct', label: 'Price down percent' },
	{ key: 'price_dollar_up', label: 'Price up dollars' },
	{ key: 'price_dollar_down', label: 'Price down dollars' },
	{ key: 'liquidity_up_pct', label: 'Liquidity up percent' },
	{ key: 'liquidity_down_pct', label: 'Liquidity down percent' },
	{ key: 'liquidity_dollar_up', label: 'Liquidity up dollars' },
	{ key: 'liquidity_dollar_down', label: 'Liquidity down dollars' },
	{ key: 'volume_up_pct', label: 'Volume up percent' },
	{ key: 'volume_down_pct', label: 'Volume down percent' }
] as const;

export type ThresholdKey = (typeof THRESHOLD_FIELDS)[number]['key'];

export type ThresholdValues = Record<ThresholdKey, number | null>;

export const RATIO_THRESHOLD_FIELDS = [
	{
		key: 'ratio_up_pct',
		label: 'Percent up',
		hint: 'Alert when the ratio rises by this percent. Example: 3 means up 3 percent.'
	},
	{
		key: 'ratio_down_pct',
		label: 'Percent down',
		hint: 'Use a positive number. Example: 1 means the ratio falls by 1 percent.'
	},
	{
		key: 'ratio_up',
		label: 'Amount up',
		hint: 'Alert when the ratio rises by this many cheap tokens per 1 expensive token.'
	},
	{
		key: 'ratio_down',
		label: 'Amount down',
		hint: 'Use a positive number. This is how many cheap tokens the ratio must fall, not a percent.'
	}
] as const;

/** Exchange name used in ratio alerts. PulseX is spelled out the way Telegram says it. */
export function ratioExchangeLabel(source: string | null | undefined): string {
	const id = (source ?? '').trim();
	if (id === 'liberty') return 'Liberty Pools';
	if (id === 'uniswap') return 'Uniswap';
	return 'PulseX v2';
}

/** "12450 PLS to 1 HEX". A bare number is returned when the API did not name the sides. */
export function ratioSpoken(
	ratio: string | null | undefined,
	cheap: string | null | undefined,
	expensive: string | null | undefined
): string {
	const amount = (ratio ?? '').trim();
	const cheapLabel = (cheap ?? '').trim();
	const expensiveLabel = (expensive ?? '').trim();
	if (!amount) return '';
	if (!cheapLabel || !expensiveLabel) return amount;
	return `${amount} ${cheapLabel} to 1 ${expensiveLabel}`;
}

export type RatioThresholdKey = (typeof RATIO_THRESHOLD_FIELDS)[number]['key'];

export type RatioThresholdValues = Record<RatioThresholdKey, number | null>;

export const THRESHOLD_NEGATIVE_MESSAGE =
	'Enter a number zero or greater. Down means how far it falls, not a minus sign.';

export const DOWN_THRESHOLD_HINT = 'Use a positive number. Example: 1 means one percent down.';

const DOWN_THRESHOLD_KEYS = new Set<ThresholdKey>([
	'price_down_pct',
	'price_dollar_down',
	'liquidity_down_pct',
	'liquidity_dollar_down',
	'volume_down_pct'
]);

export function isDownThreshold(key: ThresholdKey): boolean {
	return DOWN_THRESHOLD_KEYS.has(key);
}

const RATIO_DOWN_KEYS = new Set<RatioThresholdKey>(['ratio_down_pct', 'ratio_down']);

export function isRatioDownThreshold(key: RatioThresholdKey): boolean {
	return RATIO_DOWN_KEYS.has(key);
}

/** Blank stays blank. A stored negative is shown as the positive magnitude. */
export function thresholdInputValue(value: number | null): string {
	if (value === null || !Number.isFinite(value)) return '';
	return String(Math.abs(value));
}

export function thresholdMagnitude(value: number | null): number | null {
	if (value === null || !Number.isFinite(value)) return null;
	return Math.abs(value);
}

export type PriceWatchUser = {
	id: string;
	telegram_id: string;
	username: string | null;
	first_name: string | null;
	movers_alert_every: number;
	board_alert_every: number;
	volume_alert_every: number;
	board_alert_window: BoardWindow;
	movers_alert_last_sent: string | null;
	board_alert_last_sent: string | null;
	volume_alert_last_sent: string | null;
};

export type PriceWatchChain = {
	chain_id: string;
	name: string;
	active: boolean;
};

export type PairResult = {
	pair_address: string;
	token0_address: string;
	token1_address: string;
	token0_symbol: string;
	token1_symbol: string;
	token0_name: string;
	token1_name: string;
	dex: string;
	price_usd: string;
	liquidity_usd: string;
	timestamp: string;
};

export type SearchTokenResult = {
	address: string;
	symbol: string;
	name: string;
};

export type PriceWatchSearchResult = {
	pairs: PairResult[];
	tokens: SearchTokenResult[];
	error: string;
};

export type SavedWatch = {
	id: string;
	chain_id: string;
	pair_address: string;
	token_address: string | null;
	name: string;
	symbol: string;
	active: boolean;
	source: string;
} & ThresholdValues;

export type BoardWindow = '15m' | '30m' | '1h' | '6h' | '12h' | '24h';

export const FAST_MOVER_VIEWS = [
	{ value: 'live', label: 'Live' },
	{ value: '5m', label: '5 minutes' },
	{ value: '10m', label: '10 minutes' },
	{ value: '15m', label: '15 minutes' },
	{ value: '30m', label: '30 minutes' },
	{ value: '1h', label: '1 hour' },
	{ value: '3h', label: '3 hours' },
	{ value: '6h', label: '6 hours' },
	{ value: '12h', label: '12 hours' },
	{ value: '18h', label: '18 hours' },
	{ value: '24h', label: '24 hours' }
] as const;

export type FastMoverWindow = (typeof FAST_MOVER_VIEWS)[number]['value'];

export const SLOW_MOVER_VIEWS = [
	{ value: 'slow_24h', label: '24 hours' },
	{ value: 'slow_3d', label: '3 days' },
	{ value: 'slow_7d', label: '7 days' }
] as const;

export type SlowMoverWindow = (typeof SLOW_MOVER_VIEWS)[number]['value'];

export const VOLUME_VIEWS = [
	{ value: 'volume_15m', label: '15 minutes' },
	{ value: 'volume_1h', label: '1 hour' },
	{ value: 'volume_6h', label: '6 hours' },
	{ value: 'volume_24h', label: '24 hours' }
] as const;

export type VolumeWindow = (typeof VOLUME_VIEWS)[number]['value'];

export type RankingWindow =
	'movers' | '10' | BoardWindow | '7d' | FastMoverWindow | SlowMoverWindow | VolumeWindow;

export type RankingRow = {
	id: string;
	rank: number | null;
	symbol: string;
	name: string;
	quote_symbol: string;
	price_change_pct: number | null;
	price_usd: string;
	liquidity_usd: string;
	volume_usd: string;
	pair_address: string;
	token_address: string | null;
	meets_liquidity_floor: boolean | null;
	source: string;
};

/** Off is 0. The page saves off, 24 hours, 3 days, or 7 days. */
export const BOARD_ALERT_SECONDS = [
	0, 900, 1800, 3600, 21600, 43200, 86400, 259200, 604800
] as const;

export const SLOW_MOVER_INTERVALS = [
	{ value: '0', seconds: 0, label: 'Off' },
	{ value: '86400', seconds: 86400, label: 'Every 24 hours' },
	{ value: '259200', seconds: 259200, label: 'Every 3 days' },
	{ value: '604800', seconds: 604800, label: 'Every 7 days' }
] as const;

export const BOARD_WINDOW_CHOICES = [
	{ value: '15m', label: '15 minutes' },
	{ value: '30m', label: '30 minutes' },
	{ value: '1h', label: '1 hour' },
	{ value: '6h', label: '6 hours' },
	{ value: '12h', label: '12 hours' },
	{ value: '24h', label: '24 hours' }
] as const satisfies readonly { value: BoardWindow; label: string }[];

export const SLOW_HORSE_INTERVALS = [
	{ value: '0', seconds: 0, label: 'Off' },
	{ value: '900', seconds: 900, label: 'Every 15 minutes' },
	{ value: '1800', seconds: 1800, label: 'Every 30 minutes' },
	{ value: '3600', seconds: 3600, label: 'Every 1 hour' },
	{ value: '21600', seconds: 21600, label: 'Every 6 hours' },
	{ value: '43200', seconds: 43200, label: 'Every 12 hours' },
	{ value: '86400', seconds: 86400, label: 'Every 1 day' }
] as const;

export function isBoardWindow(value: string): value is BoardWindow {
	return BOARD_WINDOW_CHOICES.some((item) => item.value === value);
}

export type WatchCreateBody = {
	chain_id: string;
	pair_address: string;
	name: string;
	symbol: string;
	token_address?: string;
	source?: string;
} & ThresholdValues;

export class PriceWatchApiError extends Error {
	readonly status: number;

	constructor(message: string, status: number) {
		super(message);
		this.name = 'PriceWatchApiError';
		this.status = status;
	}
}

const RPC_KEYS = new Set(['rpc_url', 'rpc_url_fallback']);

const WIDGET_KEYS = [
	'id',
	'first_name',
	'last_name',
	'username',
	'photo_url',
	'auth_date',
	'hash'
] as const;

export type TelegramWidgetAuth = Partial<Record<(typeof WIDGET_KEYS)[number], string | number>> & {
	hash: string;
	id: string | number;
	auth_date: string | number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function omitRpc(value: unknown): unknown {
	if (Array.isArray(value)) return value.map((item) => omitRpc(item));
	if (!isRecord(value)) return value;
	const next: Record<string, unknown> = {};
	for (const [key, child] of Object.entries(value)) {
		if (RPC_KEYS.has(key)) continue;
		next[key] = omitRpc(child);
	}
	return next;
}

export function emptyThresholds(): Record<ThresholdKey, string> {
	return {
		price_up_pct: '',
		price_down_pct: '',
		price_dollar_up: '',
		price_dollar_down: '',
		liquidity_up_pct: '',
		liquidity_down_pct: '',
		liquidity_dollar_up: '',
		liquidity_dollar_down: '',
		volume_up_pct: '',
		volume_down_pct: ''
	};
}

export function emptyRatioThresholds(): Record<RatioThresholdKey, string> {
	return {
		ratio_up_pct: '',
		ratio_down_pct: '',
		ratio_up: '',
		ratio_down: ''
	};
}

export type ThresholdParseError = {
	key: ThresholdKey;
	message: string;
};

function parseNamedThresholds<K extends string>(
	fields: readonly { key: K; label: string }[],
	values: Record<K, string>
):
	| { ok: true; body: Record<K, number | null> }
	| { ok: false; errors: { key: K; message: string }[] } {
	const body = {} as Record<K, number | null>;
	const errors: { key: K; message: string }[] = [];
	for (const field of fields) {
		const raw = String(values[field.key] ?? '').trim();
		if (raw === '') {
			body[field.key] = null;
			continue;
		}
		if (!/^-?\d+(\.\d+)?$/.test(raw)) {
			errors.push({
				key: field.key,
				message: `${field.label} must be a number, or leave it blank to turn that alert off.`
			});
			continue;
		}
		const numeric = Number(raw);
		if (!Number.isFinite(numeric)) {
			errors.push({
				key: field.key,
				message: `${field.label} must be a number, or leave it blank to turn that alert off.`
			});
			continue;
		}
		if (numeric < 0) {
			errors.push({ key: field.key, message: THRESHOLD_NEGATIVE_MESSAGE });
			continue;
		}
		body[field.key] = numeric;
	}
	if (errors.length > 0) return { ok: false, errors };
	return { ok: true, body };
}

export function parseThresholds(
	values: Record<ThresholdKey, string>
): { ok: true; body: ThresholdValues } | { ok: false; errors: ThresholdParseError[] } {
	return parseNamedThresholds(THRESHOLD_FIELDS, values);
}

export function parseRatioThresholds(
	values: Record<RatioThresholdKey, string>
):
	| { ok: true; body: RatioThresholdValues }
	| { ok: false; errors: { key: RatioThresholdKey; message: string }[] } {
	return parseNamedThresholds(RATIO_THRESHOLD_FIELDS, values);
}

function thresholdPayload(values: ThresholdValues): ThresholdValues {
	const body = {} as ThresholdValues;
	for (const field of THRESHOLD_FIELDS) body[field.key] = thresholdMagnitude(values[field.key]);
	return body;
}

function ratioThresholdPayload(values: RatioThresholdValues): RatioThresholdValues {
	const body = {} as RatioThresholdValues;
	for (const field of RATIO_THRESHOLD_FIELDS)
		body[field.key] = thresholdMagnitude(values[field.key]);
	return body;
}

function asNumberOrNull(value: unknown): number | null {
	if (value === null || value === undefined || value === '') return null;
	if (typeof value === 'number' && Number.isFinite(value)) return value;
	if (typeof value === 'string' && /^-?\d+(\.\d+)?$/.test(value.trim()))
		return Number(value.trim());
	return null;
}

function asText(value: unknown): string {
	if (typeof value === 'string') return value;
	if (typeof value === 'number' && Number.isFinite(value)) return String(value);
	return '';
}

function alertSeconds(value: unknown, allowed: readonly number[]): number {
	const number = asNumberOrNull(value);
	if (number === null) return 0;
	const seconds = Math.trunc(number);
	return allowed.includes(seconds) ? seconds : 0;
}

function asBoardWindow(value: unknown): BoardWindow {
	if (typeof value === 'string' && isBoardWindow(value)) return value;
	return '15m';
}

function asTimestamp(value: unknown): string | null {
	if (typeof value !== 'string' || !value.trim()) return null;
	const time = Date.parse(value);
	if (!Number.isFinite(time)) return null;
	return new Date(time).toISOString();
}

function errorText(json: unknown, status: number): string {
	if (isRecord(json) && typeof json.error === 'string' && json.error.trim())
		return json.error.trim();
	return `Request failed (${status}).`;
}

function dataList(json: unknown): unknown[] {
	if (!isRecord(json) || !Array.isArray(json.data)) {
		throw new PriceWatchApiError('The price watch API returned an unexpected response.', 200);
	}
	return json.data;
}

async function request(
	path: string,
	method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
	token: string | null,
	body?: unknown
): Promise<unknown> {
	let response: Response;
	try {
		response = await fetch(`${PRICE_WATCH_API}${path}`, {
			method,
			cache: 'no-store',
			headers: {
				Accept: 'application/json',
				...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
				...(token ? { Authorization: `Bearer ${token}` } : {})
			},
			body: body !== undefined ? JSON.stringify(body) : undefined
		});
	} catch {
		throw new PriceWatchApiError(API_UNREACHABLE, 0);
	}

	const text = await response.text();
	let json: unknown = null;
	if (text) {
		try {
			json = omitRpc(JSON.parse(text));
		} catch {
			json = null;
		}
	}

	if (!response.ok) throw new PriceWatchApiError(errorText(json, response.status), response.status);
	return json;
}

export async function checkHealth(): Promise<void> {
	let response: Response;
	try {
		response = await fetch(`${PRICE_WATCH_API}/health`, {
			headers: { Accept: 'application/json' },
			cache: 'no-store'
		});
	} catch {
		throw new PriceWatchApiError(API_UNREACHABLE, 0);
	}
	if (!response.ok) throw new PriceWatchApiError(API_UNREACHABLE, response.status);
	let payload: unknown;
	try {
		payload = JSON.parse(await response.text());
	} catch {
		throw new PriceWatchApiError(API_UNREACHABLE, response.status);
	}
	if (isRecord(payload) && payload.ok === false) {
		throw new PriceWatchApiError(API_UNREACHABLE, response.status);
	}
}

export function readStoredToken(): string | null {
	try {
		const value = localStorage.getItem(PRICE_WATCH_TOKEN_KEY);
		if (!value || !value.trim()) return null;
		return value;
	} catch {
		return null;
	}
}

export function storeToken(token: string): boolean {
	try {
		localStorage.setItem(PRICE_WATCH_TOKEN_KEY, token);
		return true;
	} catch {
		return false;
	}
}

export function clearStoredToken(): void {
	try {
		localStorage.removeItem(PRICE_WATCH_TOKEN_KEY);
	} catch {
		// Storage can be blocked. The in-memory token is cleared by the caller.
	}
}

function asUser(value: unknown): PriceWatchUser | null {
	if (!isRecord(value)) return null;
	const telegramId = value.telegram_id;
	if (typeof value.id !== 'string') return null;
	if (typeof telegramId !== 'string' && typeof telegramId !== 'number') return null;
	return {
		id: value.id,
		telegram_id: String(telegramId),
		username: typeof value.username === 'string' ? value.username : null,
		first_name: typeof value.first_name === 'string' ? value.first_name : null,
		movers_alert_every: alertSeconds(
			value.movers_alert_every,
			MOVERS_SEND_OPTIONS.map((item) => item.seconds)
		),
		board_alert_every: alertSeconds(value.board_alert_every, BOARD_ALERT_SECONDS),
		volume_alert_every: alertSeconds(
			value.volume_alert_every,
			MOVERS_SEND_OPTIONS.map((item) => item.seconds)
		),
		board_alert_window: asBoardWindow(value.board_alert_window),
		movers_alert_last_sent: asTimestamp(value.movers_alert_last_sent),
		board_alert_last_sent: asTimestamp(value.board_alert_last_sent),
		volume_alert_last_sent: asTimestamp(value.volume_alert_last_sent)
	};
}

function authResult(json: unknown): { token: string; user: PriceWatchUser } {
	if (!isRecord(json) || typeof json.token !== 'string' || json.token.trim() === '') {
		throw new PriceWatchApiError('Sign in did not return a token.', 200);
	}
	const user = asUser(json.user);
	if (!user) throw new PriceWatchApiError('Sign in did not return an account.', 200);
	return { token: json.token, user };
}

export async function signInWithTelegramId(
	telegramId: string
): Promise<{ token: string; user: PriceWatchUser }> {
	const json = await request('/auth/telegram', 'POST', null, { telegram_id: telegramId });
	return authResult(json);
}

export async function signInWithTelegramWidget(
	widget: TelegramWidgetAuth
): Promise<{ token: string; user: PriceWatchUser }> {
	const body: Record<string, string | number> = {};
	for (const key of WIDGET_KEYS) {
		const value = widget[key];
		if (typeof value === 'string' || typeof value === 'number') body[key] = value;
	}
	if (typeof body.hash !== 'string' || body.hash.trim() === '') {
		throw new PriceWatchApiError('Telegram login did not include a hash.', 0);
	}
	const json = await request('/auth/telegram', 'POST', null, body);
	return authResult(json);
}

export function asChain(value: unknown): PriceWatchChain | null {
	if (!isRecord(value)) return null;
	const chainId = value.chain_id;
	if (
		(typeof chainId !== 'string' && typeof chainId !== 'number') ||
		typeof value.name !== 'string'
	) {
		return null;
	}
	return {
		chain_id: String(chainId),
		name: value.name,
		active: value.active === true
	};
}

export async function getChains(): Promise<PriceWatchChain[]> {
	const json = await request('/chains', 'GET', null);
	return dataList(json)
		.map((item) => asChain(item))
		.filter((item): item is PriceWatchChain => item !== null);
}

export async function getMe(
	token: string
): Promise<{ user: PriceWatchUser; chains: PriceWatchChain[] }> {
	const json = await request('/me', 'GET', token);
	if (!isRecord(json)) {
		throw new PriceWatchApiError('The price watch API returned an unexpected response.', 200);
	}
	const user = asUser(json.user);
	if (!user)
		throw new PriceWatchApiError('The price watch API returned an unexpected response.', 200);
	const chains = Array.isArray(json.chains)
		? json.chains
				.map((item) => asChain(item))
				.filter((item): item is PriceWatchChain => item !== null)
		: [];
	return { user, chains };
}

export async function saveChains(token: string, chainIds: string[]): Promise<PriceWatchChain[]> {
	const json = await request('/me/chains', 'PUT', token, { chain_ids: chainIds });
	return dataList(json)
		.map((item) => asChain(item))
		.filter((item): item is PriceWatchChain => item !== null);
}

function asPair(value: unknown): PairResult | null {
	if (!isRecord(value)) return null;
	const pairAddress = asText(value.pair_address);
	const token0Address = asText(value.token0_address);
	const token1Address = asText(value.token1_address);
	if (!pairAddress || (!token0Address && !token1Address)) return null;
	return {
		pair_address: pairAddress,
		token0_address: token0Address,
		token1_address: token1Address,
		token0_symbol: asText(value.token0_symbol),
		token1_symbol: asText(value.token1_symbol),
		token0_name: asText(value.token0_name),
		token1_name: asText(value.token1_name),
		dex: asText(value.dex),
		price_usd: asText(value.price_usd),
		liquidity_usd: asText(value.liquidity_usd),
		timestamp: asText(value.timestamp)
	};
}

function asSearchToken(value: unknown): SearchTokenResult | null {
	if (!isRecord(value)) return null;
	const address = asText(value.address).trim();
	if (!address) return null;
	return {
		address,
		symbol: asText(value.symbol).trim(),
		name: asText(value.name).trim()
	};
}

function rememberSearchToken(
	tokens: Map<string, SearchTokenResult>,
	address: string,
	symbol: string,
	name: string
) {
	const trimmed = address.trim();
	if (!trimmed) return;
	const key = trimmed.toLowerCase();
	const existing = tokens.get(key);
	if (!existing) {
		tokens.set(key, { address: trimmed, symbol: symbol.trim(), name: name.trim() });
		return;
	}
	if (!existing.symbol && symbol.trim()) existing.symbol = symbol.trim();
	if (!existing.name && name.trim()) existing.name = name.trim();
}

function tokensFromPairs(pairs: PairResult[]): SearchTokenResult[] {
	const tokens = new Map<string, SearchTokenResult>();
	for (const pair of pairs) {
		rememberSearchToken(tokens, pair.token0_address, pair.token0_symbol, pair.token0_name);
		rememberSearchToken(tokens, pair.token1_address, pair.token1_symbol, pair.token1_name);
	}
	return [...tokens.values()];
}

function tokensFromList(value: unknown[]): SearchTokenResult[] {
	const tokens = new Map<string, SearchTokenResult>();
	for (const item of value) {
		const token = asSearchToken(item);
		if (!token) continue;
		rememberSearchToken(tokens, token.address, token.symbol, token.name);
	}
	return [...tokens.values()];
}

export async function searchPairs(
	query: string,
	chainId: string = CURRENT_CHAIN_ID,
	source?: string | null
): Promise<PriceWatchSearchResult> {
	const q = query.trim();
	const chain = chainId.trim() || CURRENT_CHAIN_ID;
	const params = new URLSearchParams();
	params.set('q', q);
	params.set('chain_id', chain);
	withSource(params, source);
	const json = await request(`/search?${params.toString()}`, 'GET', null);
	if (!isRecord(json)) {
		throw new PriceWatchApiError('The price watch API returned an unexpected response.', 200);
	}
	const error = typeof json.error === 'string' ? json.error.trim() : '';
	const pairs = (Array.isArray(json.data) ? json.data : [])
		.map((item) => asPair(item))
		.filter((item): item is PairResult => item !== null);
	const tokens = Array.isArray(json.tokens) ? tokensFromList(json.tokens) : tokensFromPairs(pairs);
	if (error && pairs.length === 0 && tokens.length === 0) {
		throw new PriceWatchApiError(error, 200);
	}
	return { pairs, tokens, error };
}

function asWatch(value: unknown): SavedWatch | null {
	if (!isRecord(value)) return null;
	if (
		typeof value.id !== 'string' ||
		typeof value.name !== 'string' ||
		typeof value.symbol !== 'string'
	) {
		return null;
	}
	const chainId = value.chain_id;
	const pairAddress = asText(value.pair_address);
	if ((typeof chainId !== 'string' && typeof chainId !== 'number') || !pairAddress) return null;
	const thresholds = {} as ThresholdValues;
	for (const field of THRESHOLD_FIELDS) {
		thresholds[field.key] = asNumberOrNull(value[field.key]);
	}
	const tokenAddress = asText(value.token_address);
	return {
		id: value.id,
		chain_id: String(chainId),
		pair_address: pairAddress,
		token_address: tokenAddress || null,
		name: value.name,
		symbol: value.symbol,
		active: value.active !== false,
		source: asText(value.source).trim() || DEFAULT_PRICE_SOURCE,
		...thresholds
	};
}

/** A to Z by symbol. Equal symbols keep the order returned by the API. */
export function watchesBySymbol(items: SavedWatch[]): SavedWatch[] {
	return [...items].sort((left, right) =>
		left.symbol.trim().localeCompare(right.symbol.trim(), 'en', { sensitivity: 'base' })
	);
}

export async function listWatches(
	token: string,
	telegramId?: string | null,
	chainId?: string | null,
	source?: string | null
): Promise<SavedWatch[]> {
	const params = new URLSearchParams();
	params.set('sort', 'symbol');
	const id = telegramId?.trim() ?? '';
	if (id) params.set('filter[telegram_id][_eq]', id);
	const chain = chainId?.trim() ?? '';
	if (chain) params.set('chain_id', chain);
	withSource(params, source);
	const json = await request(`/me/watches?${params.toString()}`, 'GET', token);
	return watchesBySymbol(
		dataList(json)
			.map((item) => asWatch(item))
			.filter((item): item is SavedWatch => item !== null)
	);
}

export async function createWatch(token: string, body: WatchCreateBody): Promise<SavedWatch> {
	const payload: Record<string, string | number | null> = {
		chain_id: body.chain_id,
		pair_address: body.pair_address,
		name: body.name,
		symbol: body.symbol,
		source: body.source?.trim() || DEFAULT_PRICE_SOURCE
	};
	if (body.token_address) payload.token_address = body.token_address;
	const magnitudes = thresholdPayload(body);
	for (const field of THRESHOLD_FIELDS) payload[field.key] = magnitudes[field.key];
	const json = await request('/me/watches', 'POST', token, payload);
	if (!isRecord(json)) {
		throw new PriceWatchApiError('The price watch API returned an unexpected response.', 200);
	}
	const watch = asWatch(json.data);
	if (!watch)
		throw new PriceWatchApiError('The price watch API returned an unexpected response.', 200);
	return watch;
}

export async function updateWatch(
	token: string,
	id: string,
	thresholds: ThresholdValues
): Promise<SavedWatch> {
	const json = await request(
		`/me/watches/${encodeURIComponent(id)}`,
		'PATCH',
		token,
		thresholdPayload(thresholds)
	);
	if (!isRecord(json)) {
		throw new PriceWatchApiError('The price watch API returned an unexpected response.', 200);
	}
	const watch = asWatch(json.data);
	if (!watch)
		throw new PriceWatchApiError('The price watch API returned an unexpected response.', 200);
	return watch;
}

export async function deleteWatch(token: string, id: string): Promise<void> {
	await request(`/me/watches/${encodeURIComponent(id)}`, 'DELETE', token);
}

export type BestPair = {
	chain_id: string;
	pair_address: string;
	dex: string;
	liquidity_usd: string;
	price_usd: string;
	base_token_address: string;
	quote_token_address: string;
	base_symbol: string;
	quote_symbol: string;
	base_name: string;
	quote_name: string;
	ratio: string | null;
	priced_in: string;
	source: string;
	base_pair_address: string | null;
	quote_pair_address: string | null;
	cheap_symbol: string;
	expensive_symbol: string;
	cheap_token_address: string;
	ratio_unit_address: string;
	exchange: string;
};

export type SavedRatioWatch = {
	id: string;
	chain_id: string;
	base_token_address: string;
	quote_token_address: string;
	name: string;
	symbol: string;
	active: boolean;
	ratio: string | null;
	priced_in: string;
	source: string;
	pair_address: string | null;
	base_pair_address: string | null;
	quote_pair_address: string | null;
	cheap_symbol: string;
	expensive_symbol: string;
	cheap_token_address: string;
	ratio_unit_address: string;
	exchange: string;
} & RatioThresholdValues;

export type RatioWatchCreateBody = {
	chain_id: string;
	base_token_address: string;
	quote_token_address: string;
	name: string;
	symbol: string;
	source?: string;
	pair_address?: string;
} & RatioThresholdValues;

function asBestPair(value: unknown, chainId: string): BestPair | null {
	if (!isRecord(value)) return null;
	const base =
		asText(value.base_token_address) || asText(value.token_address) || asText(value.token0_address);
	const quote = asText(value.quote_token_address) || asText(value.token1_address);
	const pairAddress = asText(value.pair_address);
	const ratio = asText(value.ratio).trim();
	if (!pairAddress && !base && !ratio) return null;
	return {
		chain_id: asText(value.chain_id) || chainId,
		pair_address: pairAddress,
		dex: asText(value.dex),
		liquidity_usd: asText(value.liquidity_usd),
		price_usd: asText(value.price_usd),
		base_token_address: base,
		quote_token_address: quote,
		base_symbol: asText(value.base_symbol) || asText(value.token0_symbol) || asText(value.symbol),
		quote_symbol: asText(value.quote_symbol) || asText(value.token1_symbol),
		base_name: asText(value.base_name) || asText(value.token0_name) || asText(value.name),
		quote_name: asText(value.quote_name) || asText(value.token1_name),
		ratio: ratio || null,
		priced_in: asText(value.priced_in).trim(),
		source: asText(value.source).trim() || DEFAULT_PRICE_SOURCE,
		base_pair_address: asText(value.base_pair_address).trim() || null,
		quote_pair_address: asText(value.quote_pair_address).trim() || null,
		cheap_symbol: asText(value.cheap_symbol).trim(),
		expensive_symbol: asText(value.expensive_symbol).trim(),
		cheap_token_address: asText(value.cheap_token_address).trim(),
		ratio_unit_address: asText(value.ratio_unit_address).trim(),
		exchange: asText(value.exchange).trim() || ratioExchangeLabel(asText(value.source))
	};
}

export async function getBestPair(
	chainId: string,
	query: { token: string } | { base: string; quote: string },
	source?: string | null
): Promise<BestPair> {
	const chain = chainId.trim();
	if (!chain) throw new PriceWatchApiError('Choose a chain before you search.', 0);
	const params = new URLSearchParams();
	params.set('chain_id', chain);
	withSource(params, source);
	if ('token' in query) {
		const tokenAddress = query.token.trim();
		if (!tokenAddress) throw new PriceWatchApiError('Enter a token contract address.', 0);
		params.set('token', tokenAddress);
	} else {
		const base = query.base.trim();
		const quote = query.quote.trim();
		if (!base || !quote) throw new PriceWatchApiError('Enter both token contract addresses.', 0);
		params.set('base', base);
		params.set('quote', quote);
	}
	const json = await request(`/pairs/best?${params.toString()}`, 'GET', null);
	if (!isRecord(json)) {
		throw new PriceWatchApiError('The price watch API returned an unexpected response.', 200);
	}
	const error = typeof json.error === 'string' ? json.error.trim() : '';
	if (!isRecord(json.data)) {
		throw new PriceWatchApiError(
			error || 'The price watch API returned an unexpected response.',
			200
		);
	}
	const pair = asBestPair(json.data, chain);
	if (!pair) {
		throw new PriceWatchApiError(
			error || 'The price watch API returned an unexpected response.',
			200
		);
	}
	return pair;
}

export async function getPairByAddress(
	chainId: string,
	pairAddress: string,
	source?: string | null
): Promise<BestPair> {
	const chain = chainId.trim();
	const pairAddressText = pairAddress.trim();
	if (!chain) throw new PriceWatchApiError('Choose a chain before you search.', 0);
	if (!pairAddressText) throw new PriceWatchApiError('Enter a pair contract address.', 0);
	const params = new URLSearchParams();
	params.set('chain_id', chain);
	withSource(params, source);
	const json = await request(
		`/pairs/${encodeURIComponent(pairAddressText)}?${params.toString()}`,
		'GET',
		null
	);
	if (!isRecord(json)) {
		throw new PriceWatchApiError('The price watch API returned an unexpected response.', 200);
	}
	const error = typeof json.error === 'string' ? json.error.trim() : '';
	if (!isRecord(json.data)) {
		throw new PriceWatchApiError(
			error || 'The price watch API returned an unexpected response.',
			200
		);
	}
	const pair = asBestPair(json.data, chain);
	if (!pair) {
		throw new PriceWatchApiError(
			error || 'The price watch API returned an unexpected response.',
			200
		);
	}
	return pair;
}

function asRatioWatch(value: unknown): SavedRatioWatch | null {
	if (!isRecord(value)) return null;
	if (
		typeof value.id !== 'string' ||
		typeof value.name !== 'string' ||
		typeof value.symbol !== 'string'
	) {
		return null;
	}
	const chainId = value.chain_id;
	const base = asText(value.base_token_address);
	const quote = asText(value.quote_token_address);
	if ((typeof chainId !== 'string' && typeof chainId !== 'number') || !base || !quote) return null;
	const thresholds = {} as RatioThresholdValues;
	for (const field of RATIO_THRESHOLD_FIELDS) {
		thresholds[field.key] = asNumberOrNull(value[field.key]);
	}
	const ratio = asText(value.ratio).trim();
	return {
		id: value.id,
		chain_id: String(chainId),
		base_token_address: base,
		quote_token_address: quote,
		name: value.name,
		symbol: value.symbol,
		active: value.active !== false,
		ratio: ratio || null,
		priced_in: asText(value.priced_in).trim(),
		source: asText(value.source).trim() || DEFAULT_PRICE_SOURCE,
		pair_address: asText(value.pair_address).trim() || null,
		base_pair_address: asText(value.base_pair_address).trim() || null,
		quote_pair_address: asText(value.quote_pair_address).trim() || null,
		cheap_symbol: asText(value.cheap_symbol).trim(),
		expensive_symbol: asText(value.expensive_symbol).trim(),
		cheap_token_address: asText(value.cheap_token_address).trim(),
		ratio_unit_address: asText(value.ratio_unit_address).trim(),
		exchange: asText(value.exchange).trim() || ratioExchangeLabel(asText(value.source)),
		...thresholds
	};
}

export function ratioWatchesBySymbol(items: SavedRatioWatch[]): SavedRatioWatch[] {
	return [...items].sort((left, right) =>
		left.symbol.trim().localeCompare(right.symbol.trim(), 'en', { sensitivity: 'base' })
	);
}

export async function listRatioWatches(
	token: string,
	chainId?: string | null,
	source?: string | null
): Promise<SavedRatioWatch[]> {
	const params = new URLSearchParams();
	params.set('sort', 'symbol');
	const chain = chainId?.trim() ?? '';
	if (chain) params.set('chain_id', chain);
	withSource(params, source);
	const json = await request(`/me/ratio-watches?${params.toString()}`, 'GET', token);
	return ratioWatchesBySymbol(
		dataList(json)
			.map((item) => asRatioWatch(item))
			.filter((item): item is SavedRatioWatch => item !== null)
	);
}

export async function createRatioWatch(
	token: string,
	body: RatioWatchCreateBody
): Promise<SavedRatioWatch> {
	const payload: Record<string, string | number | null> = {
		chain_id: body.chain_id,
		base_token_address: body.base_token_address,
		quote_token_address: body.quote_token_address,
		name: body.name,
		symbol: body.symbol,
		source: body.source?.trim() || DEFAULT_PRICE_SOURCE
	};
	const pinned = body.pair_address?.trim() ?? '';
	if (pinned) payload.pair_address = pinned;
	const magnitudes = ratioThresholdPayload(body);
	for (const field of RATIO_THRESHOLD_FIELDS) payload[field.key] = magnitudes[field.key];
	const json = await request('/me/ratio-watches', 'POST', token, payload);
	if (!isRecord(json)) {
		throw new PriceWatchApiError('The price watch API returned an unexpected response.', 200);
	}
	const watch = asRatioWatch(json.data);
	if (!watch) {
		throw new PriceWatchApiError('The price watch API returned an unexpected response.', 200);
	}
	return watch;
}

export async function updateRatioWatch(
	token: string,
	id: string,
	thresholds: RatioThresholdValues
): Promise<SavedRatioWatch> {
	const json = await request(
		`/me/ratio-watches/${encodeURIComponent(id)}`,
		'PATCH',
		token,
		ratioThresholdPayload(thresholds)
	);
	if (!isRecord(json)) {
		throw new PriceWatchApiError('The price watch API returned an unexpected response.', 200);
	}
	const watch = asRatioWatch(json.data);
	if (!watch) {
		throw new PriceWatchApiError('The price watch API returned an unexpected response.', 200);
	}
	return watch;
}

export async function deleteRatioWatch(token: string, id: string): Promise<void> {
	await request(`/me/ratio-watches/${encodeURIComponent(id)}`, 'DELETE', token);
}

function tokenAddressFrom(value: Record<string, unknown>): string | null {
	for (const key of ['token_address', 'token_contract', 'contract_address', 'base_token_address']) {
		const text = asText(value[key]).trim();
		if (text) return text;
	}
	return null;
}

function asRanking(value: unknown, index: number): RankingRow | null {
	if (!isRecord(value)) return null;
	const symbol = asText(value.symbol).trim();
	const name = asText(value.name).trim();
	const rank = asNumberOrNull(value.rank);
	const pairAddress = asText(value.pair_address);
	const floor = value.meets_liquidity_floor;
	return {
		id: pairAddress || `row-${index}`,
		rank: rank === null ? null : rank,
		symbol,
		name,
		quote_symbol: asText(value.quote_symbol).trim(),
		price_change_pct: asNumberOrNull(value.price_change_pct),
		price_usd: asText(value.price_usd),
		liquidity_usd: asText(value.liquidity_usd),
		volume_usd: asText(value.volume_usd),
		pair_address: pairAddress,
		token_address: tokenAddressFrom(value),
		meets_liquidity_floor: floor === true ? true : floor === false ? false : null,
		source: asText(value.source).trim() || DEFAULT_PRICE_SOURCE
	};
}

export async function getRankings(
	window: RankingWindow,
	chainId: string = CURRENT_CHAIN_ID,
	source?: string | null
): Promise<RankingRow[]> {
	const chain = chainId.trim() || CURRENT_CHAIN_ID;
	const params = new URLSearchParams();
	params.set('window', window);
	params.set('chain_id', chain);
	withSource(params, source);
	const json = await request(`/rankings?${params.toString()}`, 'GET', null);
	return dataList(json)
		.map((item, index) => asRanking(item, index))
		.filter((item): item is RankingRow => item !== null);
}

const TOP_POOLS = 20;

function compareRank(left: RankingRow, right: RankingRow): number {
	if (left.rank === null && right.rank === null) return 0;
	if (left.rank === null) return 1;
	if (right.rank === null) return -1;
	return left.rank - right.rank;
}

/**
 * One row per pair_address. Lowest numeric rank wins.
 * Equal ranks keep the earlier row. A blank pair address stays as its own row.
 */
function dedupeByPairAddress(rows: RankingRow[]): RankingRow[] {
	const best = new Map<string, { row: RankingRow; index: number }>();
	const ordered: { row: RankingRow; index: number }[] = [];
	rows.forEach((row, index) => {
		const key = row.pair_address.trim();
		if (!key) {
			ordered.push({ row, index });
			return;
		}
		const current = best.get(key);
		if (!current) {
			const entry = { row, index };
			best.set(key, entry);
			ordered.push(entry);
			return;
		}
		const byRank = compareRank(row, current.row);
		if (byRank < 0 || (byRank === 0 && index < current.index)) {
			current.row = row;
			current.index = index;
		}
	});
	return ordered.sort((left, right) => left.index - right.index).map((entry) => entry.row);
}

function sortByRank(rows: RankingRow[]): RankingRow[] {
	return rows
		.map((row, index) => ({ row, index }))
		.sort((left, right) => {
			const difference = compareRank(left.row, right.row);
			return difference !== 0 ? difference : left.index - right.index;
		})
		.map((item) => item.row);
}

/** Live rankings from window 10. Window 1h is a separate board, used only when 10 is empty. */
export async function getBestBoard(chainId: string = CURRENT_CHAIN_ID): Promise<RankingRow[]> {
	const live = await getRankings('10', chainId);
	const rows = live.length > 0 ? live : await getRankings('1h', chainId);
	return topPools(rows);
}

function topPools(rows: RankingRow[]): RankingRow[] {
	return sortByRank(dedupeByPairAddress(rows)).slice(0, TOP_POOLS);
}

/** One rankings window, up to 20 unique pairs. No fallback to another window. */
export async function getMoverBoard(
	window: RankingWindow,
	chainId: string = CURRENT_CHAIN_ID,
	source?: string | null
): Promise<RankingRow[]> {
	return topPools(await getRankings(window, chainId, source));
}

/** GET /rankings?window=movers. An API error is returned to that list. */
export async function getFastHorses(chainId: string = CURRENT_CHAIN_ID): Promise<RankingRow[]> {
	return topPools(await getRankings('movers', chainId));
}

/** GET /rankings?window= for 15m, 30m, 1h, 6h, 12h, or 24h. */
export async function getSlowHorses(
	window: BoardWindow,
	chainId: string = CURRENT_CHAIN_ID
): Promise<RankingRow[]> {
	return topPools(await getRankings(window, chainId));
}

export type ScheduleSave = {
	user: PriceWatchUser;
	record: Record<string, unknown>;
};

function userFromResponse(json: unknown): ScheduleSave {
	if (!isRecord(json) || !isRecord(json.user)) {
		throw new PriceWatchApiError('The price watch API returned an unexpected response.', 200);
	}
	const user = asUser(json.user);
	if (!user)
		throw new PriceWatchApiError('The price watch API returned an unexpected response.', 200);
	return { user, record: json.user };
}

/** Keeps a schedule field when a partial /me response omits it, so one list cannot clear the other. */
export function mergeScheduleUser(
	previous: PriceWatchUser,
	next: PriceWatchUser,
	record: Record<string, unknown>
): PriceWatchUser {
	return {
		...next,
		movers_alert_every:
			'movers_alert_every' in record ? next.movers_alert_every : previous.movers_alert_every,
		board_alert_every:
			'board_alert_every' in record ? next.board_alert_every : previous.board_alert_every,
		board_alert_window:
			'board_alert_window' in record ? next.board_alert_window : previous.board_alert_window,
		movers_alert_last_sent:
			'movers_alert_last_sent' in record
				? next.movers_alert_last_sent
				: previous.movers_alert_last_sent,
		board_alert_last_sent:
			'board_alert_last_sent' in record
				? next.board_alert_last_sent
				: previous.board_alert_last_sent,
		volume_alert_every:
			'volume_alert_every' in record ? next.volume_alert_every : previous.volume_alert_every,
		volume_alert_last_sent:
			'volume_alert_last_sent' in record
				? next.volume_alert_last_sent
				: previous.volume_alert_last_sent
	};
}

/** Writes movers_alert_every only. It does not send board fields or last-sent fields. */
export async function saveMoversAlertEvery(token: string, seconds: number): Promise<ScheduleSave> {
	if (!isMoversSendSeconds(seconds)) {
		throw new PriceWatchApiError('Choose a schedule from the list.', 0);
	}
	const json = await request('/me', 'PATCH', token, { movers_alert_every: seconds });
	const saved = userFromResponse(json);
	if (!('movers_alert_every' in saved.record)) {
		saved.user.movers_alert_every = seconds;
		saved.record.movers_alert_every = seconds;
	}
	return saved;
}

/** Writes board_alert_window and board_alert_every together. It does not send movers fields. */
export async function saveBoardAlert(
	token: string,
	window: BoardWindow,
	seconds: number
): Promise<ScheduleSave> {
	if (!isBoardWindow(window)) {
		throw new PriceWatchApiError('Choose a time frame from the list.', 0);
	}
	if (!BOARD_ALERT_SECONDS.includes(seconds as (typeof BOARD_ALERT_SECONDS)[number])) {
		throw new PriceWatchApiError('Choose a schedule from the list.', 0);
	}
	const json = await request('/me', 'PATCH', token, {
		board_alert_window: window,
		board_alert_every: seconds
	});
	const saved = userFromResponse(json);
	if (!('board_alert_window' in saved.record)) {
		saved.user.board_alert_window = window;
		saved.record.board_alert_window = window;
	}
	if (!('board_alert_every' in saved.record)) {
		saved.user.board_alert_every = seconds;
		saved.record.board_alert_every = seconds;
	}
	return saved;
}

/** Writes board_alert_every only. It does not send the fast interval or a view window. */
export async function saveSlowMoverInterval(token: string, seconds: number): Promise<ScheduleSave> {
	if (!SLOW_MOVER_INTERVALS.some((item) => item.seconds === seconds)) {
		throw new PriceWatchApiError('Choose a schedule from the list.', 0);
	}
	const json = await request('/me', 'PATCH', token, { board_alert_every: seconds });
	const saved = userFromResponse(json);
	if (!('board_alert_every' in saved.record)) {
		saved.user.board_alert_every = seconds;
		saved.record.board_alert_every = seconds;
	}
	return saved;
}

/** Writes volume_alert_every only. It does not send movers or slow-board fields. */
export async function saveVolumeAlertEvery(token: string, seconds: number): Promise<ScheduleSave> {
	if (!isMoversSendSeconds(seconds)) {
		throw new PriceWatchApiError('Choose a schedule from the list.', 0);
	}
	const json = await request('/me', 'PATCH', token, { volume_alert_every: seconds });
	const saved = userFromResponse(json);
	if (!('volume_alert_every' in saved.record)) {
		saved.user.volume_alert_every = seconds;
		saved.record.volume_alert_every = seconds;
	}
	return saved;
}

export const MESSAGE_TIMER_STORAGE_KEY = 'bbb_pricewatch_message_timer';

export const MESSAGE_TIMER_CHOICES = [
	{ value: '', label: 'Off', seconds: null },
	{ value: '15', label: 'Every 15 seconds', seconds: 15 },
	{ value: '30', label: 'Every 30 seconds', seconds: 30 },
	{ value: '45', label: 'Every 45 seconds', seconds: 45 },
	{ value: '60', label: 'Every 1 minute', seconds: 60 },
	{ value: '120', label: 'Every 2 minutes', seconds: 120 },
	{ value: '180', label: 'Every 3 minutes', seconds: 180 },
	{ value: '300', label: 'Every 5 minutes', seconds: 300 },
	{ value: '600', label: 'Every 10 minutes', seconds: 600 },
	{ value: '900', label: 'Every 15 minutes', seconds: 900 },
	{ value: '1800', label: 'Every 30 minutes', seconds: 1800 },
	{ value: '2700', label: 'Every 45 minutes', seconds: 2700 },
	{ value: '3600', label: 'Every 1 hour', seconds: 3600 },
	{ value: '10800', label: 'Every 3 hours', seconds: 10800 },
	{ value: '21600', label: 'Every 6 hours', seconds: 21600 },
	{ value: '43200', label: 'Every 12 hours', seconds: 43200 },
	{ value: '86400', label: 'Every 1 day', seconds: 86400 },
	{ value: '172800', label: 'Every 2 days', seconds: 172800 },
	{ value: '259200', label: 'Every 3 days', seconds: 259200 },
	{ value: '604800', label: 'Every 7 days', seconds: 604800 }
] as const;

export type MessageTimer = {
	interval_seconds: number | null;
	next_message_at: string | null;
};

const MESSAGE_TIMER_SECONDS = new Set<number>(
	MESSAGE_TIMER_CHOICES.flatMap((choice) => (choice.seconds === null ? [] : [choice.seconds]))
);

function readMessageTimerMap(): Record<string, MessageTimer> {
	try {
		const raw = localStorage.getItem(MESSAGE_TIMER_STORAGE_KEY);
		if (!raw) return {};
		const parsed = JSON.parse(raw) as unknown;
		if (!isRecord(parsed)) return {};
		const next: Record<string, MessageTimer> = {};
		for (const [userId, value] of Object.entries(parsed)) {
			if (!isRecord(value)) continue;
			const seconds = asNumberOrNull(value.interval_seconds);
			const at = asText(value.next_message_at);
			if (seconds === null || !MESSAGE_TIMER_SECONDS.has(seconds) || !at) continue;
			next[userId] = { interval_seconds: seconds, next_message_at: at };
		}
		return next;
	} catch {
		return {};
	}
}

export function readMessageTimer(userId: string): MessageTimer {
	const id = userId.trim();
	if (!id) return { interval_seconds: null, next_message_at: null };
	return readMessageTimerMap()[id] ?? { interval_seconds: null, next_message_at: null };
}

/** Off clears the saved interval. Any other choice waits one full interval before the first message. */
export function writeMessageTimer(
	userId: string,
	intervalSeconds: number | null,
	now = Date.now()
): MessageTimer {
	const id = userId.trim();
	if (!id) throw new PriceWatchApiError('Sign in before you save this schedule.', 0);
	const stored = readMessageTimerMap();
	if (intervalSeconds !== null && !MESSAGE_TIMER_SECONDS.has(intervalSeconds)) {
		throw new PriceWatchApiError('Choose a schedule from the list.', 0);
	}
	if (intervalSeconds === null) delete stored[id];
	else {
		stored[id] = {
			interval_seconds: intervalSeconds,
			next_message_at: new Date(now + intervalSeconds * 1000).toISOString()
		};
	}
	try {
		localStorage.setItem(MESSAGE_TIMER_STORAGE_KEY, JSON.stringify(stored));
	} catch {
		throw new PriceWatchApiError('This browser did not keep the schedule.', 0);
	}
	return stored[id] ?? { interval_seconds: null, next_message_at: null };
}

export function publicErrorMessage(error: unknown, token: string | null): string {
	let message = error instanceof PriceWatchApiError ? error.message : API_UNREACHABLE;
	if (token && message.includes(token)) message = message.split(token).join('').trim();
	return message || API_UNREACHABLE;
}
