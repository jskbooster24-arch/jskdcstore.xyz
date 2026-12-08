const BACKEND = "http://jsktools.wispbyte.app:12446";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (!url.pathname.startsWith("/api/")) {
      return env.ASSETS.fetch(request);
    }

    try {
      const headers = new Headers(request.headers);
      headers.delete("host");

      const hasBody = request.method !== "GET" && request.method !== "HEAD";
      const body = hasBody ? await request.arrayBuffer() : undefined;

      let target = BACKEND + url.pathname + url.search;
      let res;

      // Follow redirects manually, keeping the same method + body
      for (let i = 0; i < 5; i++) {
        res = await fetch(target, {
          method: request.method,
          headers,
          body,
          redirect: "manual",
        });
        const loc = res.headers.get("Location");
        if (res.status >= 300 && res.status < 400 && loc) {
          target = new URL(loc, target).toString();
          continue;
        }
        break;
      }

      const out = new Response(res.body, res);
      out.headers.set("x-proxy-final-url", target);
      return out;
    } catch (e) {
      return new Response(
        JSON.stringify({ error: "Backend unreachable", detail: String(e) }),
        { status: 502, headers: { "Content-Type": "application/json" } }
      );
    }
  },
};
