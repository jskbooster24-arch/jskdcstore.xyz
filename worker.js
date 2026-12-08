const BACKEND = "http://jsktools.wispbyte.app:12446";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      try {
        const headers = new Headers(request.headers);
        headers.delete("host");

        const init = { method: request.method, headers };
        if (request.method !== "GET" && request.method !== "HEAD") {
          init.body = await request.arrayBuffer();
        }

        return await fetch(BACKEND + url.pathname + url.search, init);
      } catch (e) {
        return new Response(
          JSON.stringify({ error: "Backend unreachable", detail: String(e) }),
          { status: 502, headers: { "Content-Type": "application/json" } }
        );
      }
    }

    return env.ASSETS.fetch(request);
  },
};
