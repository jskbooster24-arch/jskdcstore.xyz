const BACKEND = "http://jsktools.wispbyte.app:12446";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try {
        return await fetch(BACKEND + url.pathname + url.search, request);
      } catch (e) {
        return new Response(JSON.stringify({ error: "Backend unreachable" }), {
          status: 502,
          headers: { "Content-Type": "application/json" },
        });
      }
    }
    return env.ASSETS.fetch(request);
  },
};
