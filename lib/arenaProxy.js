const ARENA_API = "https://api.arena.ai/v1";
const ALLOWED_ROUTES = new Set(["models", "chat/completions"]);

function createArenaProxy(route, method) {
  if (!ALLOWED_ROUTES.has(route)) {
    throw new Error("Unsupported Arena API route");
  }

  return async function arenaProxy(req, res) {
    if (req.method !== method) {
      res.setHeader("Allow", method);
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
    const options = { method, headers };

    if (method === "POST") {
      headers["Content-Type"] = "application/json";
      options.body = typeof req.body === "string"
        ? req.body
        : JSON.stringify(req.body ?? {});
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
}

module.exports = createArenaProxy;
