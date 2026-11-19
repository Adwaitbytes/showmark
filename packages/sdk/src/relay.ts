import { isAddress, isHex, type Address, type Hex } from "viem";
import { ShowmarkConfigError, ShowmarkInputError, ShowmarkNetworkError, ShowmarkRelayError } from "./errors";
import type { ProofMode } from "./status";

// HTTP client for the Showmark relayer (docs/INTERFACES.md section 3). The relayer pays gas, simulates every
// call before sending it, and answers errors as { error: { code, message, action } }.

/** The slice of fetch the SDK uses. The global fetch, undici and most test doubles satisfy it. */
export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface RelayOptions {
  /** Base URL of a Showmark deployment, for example https://showmark.app. Requests go to {baseUrl}/api/... */
  baseUrl: string;
  /** Defaults to the global fetch. Pass one to add auth headers, retries or a test double. */
  fetch?: FetchLike;
  /** Per-request timeout. Defaults to 20 seconds. */
  timeoutMs?: number;
}

/**
 * One check-in as the registry receives it. `doorTime` is issuedAt for mode 1 and attestedAt for mode 2.
 * `ticket` and `ticketSig` carry the mode 1 ticket proof; mode 2 uses the zero address and "0x".
 */
export interface CheckInData {
  eventId: bigint;
  attendee: Address;
  mode: ProofMode;
  doorTime: bigint;
  ticket: Address;
  attendeeSig: Hex;
  doorSig: Hex;
  ticketSig: Hex;
}

export interface LinkWalletRequest {
  pass: Address;
  wallet: Address;
  deadline: bigint;
  passSig: Hex;
  walletSig: Hex;
  /** Events whose stamps move from the pass to the wallet in the same transaction. */
  relocateEventIds: readonly bigint[];
}

export interface WithdrawRequest {
  /** Zero address for native QIE, otherwise the ERC-20 address (QUSDC). */
  token: Address;
  account: Address;
}

export interface RelaySubmitted {
  txHash: Hex;
  status: "submitted";
}

export interface RelayBatchRejection {
  /** Position of the item in the batch you sent. */
  index: number;
  /** Check-in status name from the registry, for example "AlreadyPresent". */
  code: string;
  message: string;
  action: string;
}

export interface RelayBatchSubmitted {
  /** The checkInBatch transaction, or null when no item needed sending. */
  txHash: Hex | null;
  accepted: number;
  /** Items the registry would reject, with copy. They were not sent. */
  rejected: RelayBatchRejection[];
}

export interface RelayTx {
  txHash: Hex;
}

export type TxState = "pending" | "success" | "reverted";

/** One attendee's own result inside a mined checkInBatch, when the status was asked for that attendee. */
export interface CheckInOutcome {
  recorded: boolean;
  /** On-chain check-in status code, 0 when recorded. */
  status: number;
  /** Copy for a rejected item: what happened and what to do next. */
  error: { code: string; message: string; action: string } | null;
}

export interface TxStatus {
  status: TxState;
  blockNumber: bigint | null;
  /** Set when asked with `checkIn: { eventId, attendee }` and the transaction is mined. */
  checkIn: CheckInOutcome | null;
}

/** Scopes a transaction status to one attendee's item, so a batch that rejected them reads "reverted". */
export interface CheckInItem {
  eventId: bigint;
  attendee: Address;
}

/** The relayer may queue a check-in under load; these bound the wait for it to be broadcast. */
export interface QueueWaitOptions {
  /** Poll interval for a queued check-in. Defaults to 700 ms. */
  intervalMs?: number;
  /** Give up after this long. Defaults to 60 seconds; the relayer keeps results for 10 minutes. */
  timeoutMs?: number;
  signal?: AbortSignal;
}

const DEFAULT_TIMEOUT_MS = 20_000;
export const MAX_RELAY_BATCH = 50;

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

export function normalizeBaseUrl(baseUrl: string): string {
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch (cause) {
    throw new ShowmarkConfigError(`Relay base URL is not a valid URL: ${baseUrl}`, { cause });
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new ShowmarkConfigError(`Relay base URL must use http or https, got ${url.protocol}`);
  }
  return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTxHash(value: unknown): value is Hex {
  return typeof value === "string" && isHex(value) && value.length === 66;
}

async function readJson(response: Response, url: string): Promise<unknown> {
  const text = await response.text();
  if (text.length === 0) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch (cause) {
    if (response.ok) throw new ShowmarkNetworkError(`The relayer at ${url} answered with a body that is not JSON`, { cause });
    return null;
  }
}

function relayErrorFrom(status: number, body: unknown): ShowmarkRelayError {
  if (isRecord(body) && isRecord(body.error)) {
    const { code, message, action } = body.error;
    if (typeof code === "string" && typeof message === "string" && typeof action === "string") {
      return new ShowmarkRelayError({ status, apiCode: code, message, action });
    }
  }
  return new ShowmarkRelayError({
    status,
    apiCode: `HTTP_${status}`,
    message: `The relayer answered with HTTP ${status}.`,
    action: status >= 500 ? "Try again in a few seconds." : "Check the request and try again.",
  });
}

async function request(options: RelayOptions, path: string, init: { method: "GET" | "POST"; body?: Json }): Promise<unknown> {
  const url = `${normalizeBaseUrl(options.baseUrl)}${path}`;
  const doFetch: FetchLike | undefined = options.fetch ?? globalThis.fetch;
  if (typeof doFetch !== "function") throw new ShowmarkConfigError("No fetch implementation is available; pass one in RelayOptions.fetch");
  let response: Response;
  try {
    response = await doFetch(url, {
      method: init.method,
      headers: init.body === undefined ? { accept: "application/json" } : { accept: "application/json", "content-type": "application/json" },
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
      signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
  } catch (cause) {
    throw new ShowmarkNetworkError(`Could not reach the relayer at ${url}`, { cause });
  }
  const body = await readJson(response, url);
  if (!response.ok) throw relayErrorFrom(response.status, body);
  return body;
}

function malformed(path: string): ShowmarkNetworkError {
  return new ShowmarkNetworkError(`The relayer answered ${path} with an unexpected shape`);
}

function serializeCheckIn(d: CheckInData): Json {
  if (d.mode !== 1 && d.mode !== 2) throw new ShowmarkInputError(`mode must be 1 or 2, got ${String(d.mode)}`);
  if (!isAddress(d.attendee)) throw new ShowmarkInputError(`attendee is not a valid address or its checksum is wrong: ${d.attendee}`);
  if (!isAddress(d.ticket)) throw new ShowmarkInputError(`ticket is not a valid address or its checksum is wrong: ${d.ticket}`);
  if (!isHex(d.attendeeSig) || !isHex(d.doorSig) || !isHex(d.ticketSig)) {
    throw new ShowmarkInputError("attendeeSig, doorSig and ticketSig must be 0x-prefixed hex");
  }
  if (d.eventId < 0n || d.doorTime < 0n) throw new ShowmarkInputError("eventId and doorTime must not be negative");
  return {
    eventId: d.eventId.toString(),
    attendee: d.attendee,
    mode: d.mode,
    doorTime: d.doorTime.toString(),
    ticket: d.ticket,
    attendeeSig: d.attendeeSig,
    doorSig: d.doorSig,
    ticketSig: d.ticketSig,
  };
}

function parseSubmitted(body: unknown, path: string): RelayTx {
  if (isRecord(body) && isTxHash(body.txHash)) return { txHash: body.txHash };
  throw malformed(path);
}

const QUEUE_ID = /^[A-Za-z0-9_-]{1,128}$/;

function queuedId(body: unknown): string | null {
  return isRecord(body) && body.status === "queued" && typeof body.id === "string" ? body.id : null;
}

/**
 * POST /api/relay/check-in. Resolves once the relayer has simulated and sent the transaction. Under load the
 * relayer answers 202 queued with an id; this then polls GET /api/relay/check-in/{id} until it is broadcast,
 * rejected (ShowmarkRelayError with the API's copy) or the deadline passes (ShowmarkNetworkError).
 */
export async function relayCheckIn(options: RelayOptions, data: CheckInData, wait: QueueWaitOptions = {}): Promise<RelaySubmitted> {
  const path = "/api/relay/check-in";
  const body = await request(options, path, { method: "POST", body: serializeCheckIn(data) });
  const id = queuedId(body);
  if (id === null) return { txHash: parseSubmitted(body, path).txHash, status: "submitted" };
  if (!QUEUE_ID.test(id)) throw malformed(path);

  const interval = wait.intervalMs ?? 700;
  const timeoutMs = wait.timeoutMs ?? 60_000;
  const deadline = Date.now() + timeoutMs;
  const statusPath = `${path}/${id}`;
  for (;;) {
    if (Date.now() + interval > deadline) {
      throw new ShowmarkNetworkError(`The check-in was still queued at the relayer after ${timeoutMs} ms`);
    }
    await delay(interval, wait.signal);
    const result = await request(options, statusPath, { method: "GET" });
    if (queuedId(result) !== null || (isRecord(result) && result.status === "queued")) continue;
    return { txHash: parseSubmitted(result, statusPath).txHash, status: "submitted" };
  }
}

/** POST /api/relay/check-in/batch, for the door-scans-you offline queue. At most 50 items per call. */
export async function relayCheckInBatch(options: RelayOptions, items: readonly CheckInData[]): Promise<RelayBatchSubmitted> {
  if (items.length === 0 || items.length > MAX_RELAY_BATCH) {
    throw new ShowmarkInputError(`A batch holds 1 to ${MAX_RELAY_BATCH} check-ins, got ${items.length}`);
  }
  const path = "/api/relay/check-in/batch";
  const body = await request(options, path, { method: "POST", body: { items: items.map(serializeCheckIn) } });
  if (!isRecord(body) || !(body.txHash === null || isTxHash(body.txHash)) || typeof body.accepted !== "number") throw malformed(path);
  const rejected: RelayBatchRejection[] = [];
  for (const entry of Array.isArray(body.rejected) ? body.rejected : []) {
    if (!isRecord(entry) || typeof entry.index !== "number") throw malformed(path);
    const { index, code, message, action } = entry;
    if (typeof code !== "string" || typeof message !== "string" || typeof action !== "string") throw malformed(path);
    rejected.push({ index, code, message, action });
  }
  return { txHash: body.txHash, accepted: body.accepted, rejected };
}

/** POST /api/relay/link-wallet. Needs the LinkWallet signature from both the pass key and the wallet. */
export async function relayLinkWallet(options: RelayOptions, req: LinkWalletRequest): Promise<RelayTx> {
  for (const [name, value] of [["pass", req.pass], ["wallet", req.wallet]] as const) {
    if (!isAddress(value)) throw new ShowmarkInputError(`${name} is not a valid address or its checksum is wrong: ${value}`);
  }
  if (!isHex(req.passSig) || !isHex(req.walletSig)) throw new ShowmarkInputError("passSig and walletSig must be 0x-prefixed hex");
  const path = "/api/relay/link-wallet";
  const body = await request(options, path, {
    method: "POST",
    body: {
      pass: req.pass,
      wallet: req.wallet,
      deadline: req.deadline.toString(),
      passSig: req.passSig,
      walletSig: req.walletSig,
      relocateEventIds: req.relocateEventIds.map((id) => id.toString()),
    },
  });
  return parseSubmitted(body, path);
}

/** POST /api/relay/withdraw. Pays the account's claimable balance to its linked wallet, or to the account itself. */
export async function relayWithdraw(options: RelayOptions, req: WithdrawRequest): Promise<RelayTx> {
  for (const [name, value] of [["token", req.token], ["account", req.account]] as const) {
    if (!isAddress(value)) throw new ShowmarkInputError(`${name} is not a valid address or its checksum is wrong: ${value}`);
  }
  const path = "/api/relay/withdraw";
  const body = await request(options, path, { method: "POST", body: { token: req.token, account: req.account } });
  return parseSubmitted(body, path);
}

function parseOutcome(raw: unknown, path: string): CheckInOutcome | null {
  if (raw === undefined || raw === null) return null;
  if (!isRecord(raw) || typeof raw.recorded !== "boolean" || typeof raw.status !== "number") throw malformed(path);
  let error: CheckInOutcome["error"] = null;
  if (raw.error !== undefined) {
    const e = raw.error;
    if (!isRecord(e) || typeof e.code !== "string" || typeof e.message !== "string" || typeof e.action !== "string") throw malformed(path);
    error = { code: e.code, message: e.message, action: e.action };
  }
  return { recorded: raw.recorded, status: raw.status, error };
}

/** GET /api/tx/{hash}, optionally scoped to one attendee's item in a batch. */
export async function getTxStatus(options: RelayOptions, hash: Hex, item?: CheckInItem): Promise<TxStatus> {
  if (!isTxHash(hash)) throw new ShowmarkInputError(`Not a transaction hash: ${hash}`);
  if (item && !isAddress(item.attendee)) throw new ShowmarkInputError(`attendee is not a valid address: ${item.attendee}`);
  const query = item ? `?event=${item.eventId.toString()}&attendee=${item.attendee}` : "";
  const path = `/api/tx/${hash}${query}`;
  const body = await request(options, path, { method: "GET" });
  if (isRecord(body) && (body.status === "pending" || body.status === "success" || body.status === "reverted")) {
    const raw = body.blockNumber;
    const blockNumber = typeof raw === "string" && /^[0-9]+$/.test(raw) ? BigInt(raw) : null;
    return { status: body.status, blockNumber, checkIn: parseOutcome(body.checkIn, path) };
  }
  throw malformed(path);
}

export interface WaitForTxOptions {
  /** Ask about one attendee's item, so a mined batch that rejected them resolves "reverted" with copy. */
  checkIn?: CheckInItem;
  /** Poll interval. Defaults to 1.5 seconds. */
  intervalMs?: number;
  /** Give up after this long. Defaults to 60 seconds. */
  timeoutMs?: number;
  signal?: AbortSignal;
}

function delay(ms: number, signal: AbortSignal | undefined): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = (): void => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/** Polls GET /api/tx/{hash} until the transaction is mined. Resolves with "success" or "reverted". */
export async function waitForTx(options: RelayOptions, hash: Hex, wait: WaitForTxOptions = {}): Promise<TxStatus> {
  const interval = wait.intervalMs ?? 1_500;
  const deadline = Date.now() + (wait.timeoutMs ?? 60_000);
  for (;;) {
    const status = await getTxStatus(options, hash, wait.checkIn);
    if (status.status !== "pending") return status;
    if (Date.now() + interval > deadline) {
      throw new ShowmarkNetworkError(`Transaction ${hash} was still pending after ${wait.timeoutMs ?? 60_000} ms`);
    }
    await delay(interval, wait.signal);
  }
}
