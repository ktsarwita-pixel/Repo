const ARENA_API = "https://api.arena.ai/v1";
const ALLOWED_ROUTES = new Set(["models", "chat/completions"]);

module.exports = async function handler(req, res) {
  const requestUrl = new URL(req.url, "http://vercel.local");
  const route = requestUrl.pathname.replace(/^\/api\/arena\/?/, "");

  if (!ALLOWED_ROUTES.has(route)) {
    return res.status(404).json({ error: { message: "Not found." } });
  }

  const expectedMethod = route === "models" ? "GET" : "POST";
  if (req.method !== expectedMethod) {
    res.setHeader("Allow", expectedMethod);
    return res.status(405).json({ error: { message: "Method not allowed." } });
  }

  const authorization = req.headers.authorization;
  const hasBearerToken = typeof authorization === "string"
    && authorization.slice(0, 7).toLowerCase() === "bearer "
    && authorization.slice(7).trim().length > 0;
  if (!hasBearerToken) {
    return res.status(401).json({ error: { message: "Enter a valid Arena API key." } });
  }

  const headers = {
    Authorization: authorization,
    Accept: "application/json",
  };
  const options = { method: expectedMethod, headers };

  if (expectedMethod === "POST") {
    headers["Content-Type"] = "application/json";
    const body = typeof req.body === "string" ? req.body : JSON.stringify(req.body ?? {});
    options.body = body;
  }

  try {
    const upstream = await fetch(`${ARENA_API}/${route}`, options);
    const payload = await upstream.arrayBuffer();
    res.status(upstream.status);
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", upstream.headers.get("content-type") || "application/json");
    return res.send(Buffer.from(payload));
  } catch {
    return res.status(502).json({ error: { message: "Could not reach the Arena API. Please try again." } });
  }
};
