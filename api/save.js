import crypto from "crypto";
import { createClient } from "redis";

const TTL_SECONDS = 7776000; // 90 days

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return res.status(400).json({ error: "Invalid request body" });
  }

  if (!process.env.REDIS_URL) {
    return res.status(500).json({ error: "REDIS_URL is not configured" });
  }

  const client = createClient({ url: process.env.REDIS_URL });
  client.on("error", (err) => {
    console.error("Redis client error:", err);
  });

  try {
    await client.connect();
    const payload = JSON.stringify(req.body);

    for (let attempt = 0; attempt < 5; attempt++) {
      const id = crypto.randomBytes(4).toString("hex");
      const saved = await client.set(id, payload, {
        NX: true,
        EX: TTL_SECONDS,
      });
      if (saved === "OK") {
        return res.status(200).json({ id });
      }
    }

    return res.status(500).json({ error: "Could not allocate unique card ID" });
  } catch (err) {
    console.error("Failed to save card:", err);
    return res.status(500).json({ error: "Failed to save card" });
  } finally {
    if (client.isOpen) {
      await client.quit().catch(() => {});
    }
  }
}
