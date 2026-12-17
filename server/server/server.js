const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const admin = require("firebase-admin");
const { AccessToken } = require("livekit-server-sdk");

dotenv.config();

const app = express();

// Sirf tuhadi site nu allow karo. Render > Environment ch ALLOWED_ORIGINS paa ke badal sakde ho
// (comma naal alag karo), jivein: https://akaluser123.github.io,https://tuhada-domain.com
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "https://akaluser123.github.io")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: function (origin, cb) {
      // origin nahi hunda jad request browser ton nahi aundi (curl, health check). Token bina login kamm nahi karda.
      if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
      return cb(null, false);
    },
  })
);
app.use(express.json({ limit: "10kb" }));

const PORT = process.env.PORT || 3000;

// Firebase Admin connection
if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
  console.error("FIREBASE_SERVICE_ACCOUNT_JSON missing in environment");
  process.exit(1);
}
if (!admin.apps.length) {
  let serviceAccount;
  try {
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  } catch (e) {
    console.error("FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON");
    process.exit(1);
  }
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

async function verifyUser(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.substring(7) : "";

    if (!token) {
      return res.status(401).json({ error: "Login required" });
    }

    // true = deleted / disabled / revoked accounts da token vi reject hunda hai
    req.user = await admin.auth().verifyIdToken(token, true);
    next();
  } catch (error) {
    return res.status(401).json({ error: "Invalid login" });
  }
}

// Chhota rate limit (har user lai): 30 token / 10 minute. Kharcha te misuse rokda hai.
const hits = new Map();
function rateLimit(req, res, next) {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const max = 30;
  const key = req.user.uid;
  let h = hits.get(key);
  if (!h || now > h.reset) {
    h = { count: 0, reset: now + windowMs };
    hits.set(key, h);
  }
  h.count += 1;
  if (h.count > max) {
    return res.status(429).json({ error: "Too many requests, try later" });
  }
  next();
}
setInterval(function () {
  const now = Date.now();
  for (const [k, v] of hits) if (now > v.reset) hits.delete(k);
}, 10 * 60 * 1000).unref();

app.get("/", (req, res) => {
  res.json({ status: "AKAL CHAT server running" });
});

app.post("/api/livekit/token", verifyUser, rateLimit, async (req, res) => {
  try {
    const { roomName } = req.body || {};

    if (
      typeof roomName !== "string" ||
      !/^[a-zA-Z0-9_-]{1,60}$/.test(roomName)
    ) {
      return res.status(400).json({ error: "Invalid room name" });
    }

    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;

    if (!apiKey || !apiSecret || !process.env.LIVEKIT_URL) {
      return res.status(500).json({ error: "LiveKit configuration missing" });
    }

    const accessToken = new AccessToken(apiKey, apiSecret, {
      identity: req.user.uid,
      ttl: "1h",
    });

    accessToken.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    const jwt = await accessToken.toJwt();

    res.json({
      token: jwt,
      serverUrl: process.env.LIVEKIT_URL,
      roomName,
      identity: req.user.uid,
    });
  } catch (error) {
    console.error("Token error:", error.message);
    res.status(500).json({ error: "Could not create room token" });
  }
});

app.listen(PORT, () => {
  console.log(`AKAL CHAT server running on port ${PORT}`);
});
