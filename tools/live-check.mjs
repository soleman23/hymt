import { setTimeout as delay } from "node:timers/promises";

// Only a known transport failure can request another runner. A generic
// TypeError ("fetch failed"), certificate error or bad response cannot.
const transient = new Set([
  "EAI_AGAIN", "ECONNRESET", "ECONNREFUSED", "ETIMEDOUT", "EHOSTUNREACH",
  "ENETUNREACH", "EPIPE", "UND_ERR_CONNECT_TIMEOUT", "UND_ERR_SOCKET",
  "UND_ERR_HEADERS_TIMEOUT", "UND_ERR_BODY_TIMEOUT",
]);

class TransportError extends Error {}
class GatewayError extends Error {}

function codes(error) {
  if (error instanceof AggregateError) return error.errors.flatMap(codes);
  if (error.cause) return codes(error.cause);
  return [error.code || error.name];
}

export async function readLive(url, init, timeoutMs) {
  const signal = AbortSignal.timeout(timeoutMs);
  const label = [init.method || "GET", url, init.headers?.Accept,
    init.headers?.["mcp-method"], init.headers?.["mcp-name"]].filter(Boolean).join(" ");
  const start = Date.now();
  let response, body;
  try {
    response = await fetch(url, { ...init, signal });
    body = await response.text();
  } catch (cause) {
    const reasons = signal.aborted ? ["ETIMEDOUT"] : codes(cause);
    const retryable = reasons.length > 0 && reasons.every(code => transient.has(code));
    const Failure = retryable ? TransportError : Error;
    throw new Failure(`${label} after ${Date.now() - start}ms: ${reasons.join(", ")} (${cause.message})`, { cause });
  }
  if ([502, 503, 504].includes(response.status)) {
    throw new GatewayError(`${label}: HTTP ${response.status}`);
  }
  return { response, body };
}

// Repeat the whole phase so CDN variant checks always run in order.
// Keep assertions and malformed responses outside the retry policy.
export async function runPhase(name, verify, retry, sleep = delay, warn = console.warn) {
  const waits = retry ? [5000, 15000] : [];
  let transportOnly = true;
  for (let i = 0; ; i++) {
    try {
      const result = await verify();
      if (i) warn(`${name} recovered on attempt ${i + 1}`);
      return result;
    } catch (error) {
      if (!(error instanceof TransportError || error instanceof GatewayError)) throw error;
      transportOnly &&= error instanceof TransportError;
      warn(`${name} attempt ${i + 1}/${waits.length + 1}: ${error.message}`);
      if (i === waits.length) {
        if (transportOnly) throw new TransportError(`${name}: ${error.message}`, { cause: error });
        throw new Error(`${name}: ${error.message}`, { cause: error });
      }
      await sleep(waits[i]);
    }
  }
}

export function liveExitCode(error) {
  return error instanceof TransportError ? 75 : 1;
}
