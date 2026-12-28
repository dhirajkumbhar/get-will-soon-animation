import { createClient } from "redis";

export default async function handler(req, res) {
  let {
    id,
    name = "",
    msg = "Wishing you a speedy recovery and good health!",
    agent = "SUDHAKAR KUMBHAR",
    poster = "",
    thumb = "",
  } = req.query;

  if (id) {
    const client = createClient({ url: process.env.REDIS_URL });
    try {
      await client.connect();
      const raw = await client.get(id);
      await client.quit();
      if (raw) {
        const saved = JSON.parse(raw);
        name = saved.name || name;
        msg = saved.msg || msg;
        agent = saved.agent || agent;
        poster = saved.poster || poster;
        thumb = saved.thumb || thumb;
      }
    } catch {
      if (client.isOpen) await client.quit();
    }
  }

  const previewImage = thumb || poster || "";

  const escapeHtml = (str) =>
    String(str)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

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
  const ogUrl = escapeHtml(`https://${req.headers.host}${req.url}`);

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
        <script>window.location.replace(${JSON.stringify(redirectUrl)});</script>
      </head>
      <body>
        <p>Opening your card...</p>
      </body>
    </html>`;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.status(200).send(html);
}
