const { timingSafeEqual } = require("node:crypto");

// Change ACCESS_CODE in Vercel Project Settings > Environment Variables before each live.
const ACCESS_CODE = process.env.ACCESS_CODE;
const LIVE_STREAM_URL = process.env.LIVE_STREAM_URL;

function codesMatch(submittedCode, configuredCode) {
  const submitted = Buffer.from(submittedCode, "utf8");
  const configured = Buffer.from(configuredCode, "utf8");
  return submitted.length === configured.length && timingSafeEqual(submitted, configured);
}

module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  if (!ACCESS_CODE || !LIVE_STREAM_URL) {
    return res.status(503).json({ error: "Livestream access is not configured." });
  }

  let livestreamUrl;
  try {
    livestreamUrl = new URL(LIVE_STREAM_URL);
  } catch {
    return res.status(503).json({ error: "Livestream access is not configured." });
  }

  if (livestreamUrl.protocol !== "https:" && livestreamUrl.protocol !== "http:") {
    return res.status(503).json({ error: "Livestream access is not configured." });
  }

  let requestBody = req.body;
  if (typeof requestBody === "string") {
    try {
      requestBody = JSON.parse(requestBody);
    } catch {
      return res.status(400).json({ error: "Invalid request body." });
    }
  }
  const submittedCode = requestBody && typeof requestBody.code === "string"
    ? requestBody.code
    : "";

  if (!codesMatch(submittedCode, ACCESS_CODE)) {
    return res.status(401).json({ error: "Invalid code, try again" });
  }

  return res.status(200).json({ url: livestreamUrl.toString() });
};
