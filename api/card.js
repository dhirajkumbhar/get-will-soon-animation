import { createClient } from "redis";

const DEFAULT_MSG = "Wishing you a speedy recovery and good health!";
const DEFAULT_AGENT = "SUDHAKAR KUMBHAR";

const expandImgBB = (val) =>
  val ? (val.startsWith("http") ? val : `https://i.ibb.co/${val}`) : "";

const isSafeHttpUrl = (val) => {
  try {
    const parsed = new URL(val);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
};

const escapeHtml = (str) =>
  String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

export default async function handler(req, res) {
  const query = req.query || {};
  const id = query.id;

  // Support both long params (name/msg/agent/poster/thumb) and short fallback params (n/m/a/p/t)
  let name = query.n || query.name || "";
  let msg = query.m || query.msg || DEFAULT_MSG;
  let agent = query.a || query.agent || DEFAULT_AGENT;
  let poster = expandImgBB(query.p || query.poster || "");
  let thumb = expandImgBB(query.t || query.thumb || "");

  if (id && process.env.REDIS_URL) {
    const client = createClient({ url: process.env.REDIS_URL });
    client.on("error", (err) => {
      console.error("Redis client error:", err);
    });

    try {
      await client.connect();
      const raw = await client.get(String(id));
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved && typeof saved === "object") {
          name = saved.name || name;
          msg = saved.msg || msg;
          agent = saved.agent || agent;
          poster = expandImgBB(saved.poster || poster);
          thumb = expandImgBB(saved.thumb || thumb);
        }
      }
    } catch (err) {
      console.error("Failed to load card from Redis:", err);
    } finally {
      if (client.isOpen) {
        await client.quit().catch(() => {});
      }
    }
  }

  const candidateImage = thumb || poster || "";
  const previewImage = isSafeHttpUrl(candidateImage) ? candidateImage : "";

  const title = escapeHtml(
    name
      ? `Dear, ${name}, Get Well Soon From ${agent}`
      : `Get Well Soon From ${agent}`,
  );

  const safeImage = escapeHtml(previewImage);

  const params = new URLSearchParams();
  if (name) params.set("name", name);
  if (msg) params.set("msg", msg);
  if (agent) params.set("agent", agent);
  if (poster) params.set("poster", poster);
  if (thumb) params.set("thumb", thumb);
  const redirectUrl = `/?${params.toString()}`;
  const proto = req.headers["x-forwarded-proto"] || "https";
  const ogUrl = escapeHtml(`${proto}://${req.headers.host || ""}${req.url || ""}`);
  const safeScriptRedirect = JSON.stringify(redirectUrl).replace(/</g, "\\u003c");

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>${title}</title>

    <!-- Open Graph / WhatsApp Link Preview Tags -->
    <meta property="og:url" content="${ogUrl}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${title}" />
    ${safeImage ? `<meta property="og:image" content="${safeImage}" />` : ""}
    ${safeImage ? `<meta property="og:image:secure_url" content="${safeImage}" />` : ""}
    ${safeImage ? `<meta property="og:image:width" content="1200" />` : ""}
    ${safeImage ? `<meta property="og:image:height" content="630" />` : ""}

    <!-- Twitter / Extra preview fallback -->
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    ${safeImage ? `<meta name="twitter:image" content="${safeImage}" />` : ""}

    <!-- Immediately send real users to the animated card -->
    <meta http-equiv="refresh" content="0; url=${escapeHtml(redirectUrl)}" />
    <script>window.location.replace(${safeScriptRedirect});</script>
  </head>
  <body>
    <p>Opening your card...</p>
  </body>
</html>`;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.status(200).send(html);
}
