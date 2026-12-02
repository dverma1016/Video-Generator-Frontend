const backend = process.env.BACKEND_URL || "http://127.0.0.1:8000";
const backendTimeout = 10 * 60 * 1000;
const requestHeaders = [
  "accept", "content-type", "range", "if-range", "if-match", "if-none-match",
  "if-modified-since", "if-unmodified-since",
];
const hopHeaders = ["connection", "keep-alive", "transfer-encoding", "upgrade", "trailer", "te"];

async function forward(request: Request): Promise<Response> {
  const incoming = new URL(request.url);
  const target = new URL(backend);
  target.pathname = incoming.pathname;
  target.search = incoming.search;

  const headers = new Headers({ "accept-encoding": "identity" });
  for (const name of requestHeaders) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  const key = process.env.API_ACCESS_KEY;
  if (key) headers.set("x-studio-key", key);
  if (["127.0.0.1", "localhost", "[::1]"].includes(target.hostname)) {
    headers.set("connection", "close");
  }

  const read = request.method === "GET" || request.method === "HEAD";
  const timeout = AbortSignal.timeout(backendTimeout);
  const options: RequestInit & { duplex?: "half" } = {
    method: request.method,
    headers,
    signal: AbortSignal.any([request.signal, timeout]),
    cache: "no-store",
    redirect: "manual",
  };
  if (!read && request.body) {
    options.body = request.body;
    options.duplex = "half";
  }

  for (let attempt = 0; attempt < (read ? 2 : 1); attempt++) {
    try {
      const upstream = await fetch(target, options);
      const responseHeaders = new Headers(upstream.headers);
      for (const name of hopHeaders) responseHeaders.delete(name);
      const encoding = responseHeaders.get("content-encoding");
      if (encoding && encoding !== "identity") {
        // Fetch decodes the stream and the upstream length refers to the encoded bytes.
        responseHeaders.delete("content-encoding");
        responseHeaders.delete("content-length");
      }
      responseHeaders.set("cache-control", "no-store");
      return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
    } catch (error) {
      if (read && attempt === 0 && !options.signal?.aborted) {
        await new Promise(resolve => setTimeout(resolve, 250));
        continue;
      }
      if (!request.signal.aborted) {
        console.warn("Studio backend request failed", request.method, incoming.pathname, error instanceof Error ? error.cause ?? error.message : error);
      }
    }
  }

  const reason = timeout.aborted
    ? "The backend took too long to respond."
    : "The studio backend could not be reached.";
  const detail = read ? reason : `${reason} Refresh the project to check whether the action completed.`;
  return Response.json({ detail }, { status: timeout.aborted ? 504 : 503, headers: { "cache-control": "no-store" } });
}

export { forward as GET, forward as HEAD, forward as POST, forward as PUT, forward as PATCH, forward as DELETE, forward as OPTIONS };
