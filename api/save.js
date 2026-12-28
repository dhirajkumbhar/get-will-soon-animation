import { createClient } from "redis";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const id = Math.random().toString(36).slice(2, 8); // e.g. "a7x9k2"
  const client = createClient({ url: process.env.REDIS_URL });

  try {
    await client.connect();
    // Save for 90 days (7776000 seconds)
    await client.set(id, JSON.stringify(req.body), { EX: 7776000 });
    await client.quit();
    return res.status(200).json({ id });
  } catch (err) {
    if (client.isOpen) await client.quit();
    return res.status(500).json({ error: "Failed to save card" });
  }
}