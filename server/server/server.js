
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const admin = require("firebase-admin");
const { AccessToken } = require("livekit-server-sdk");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Firebase Admin connection
if (!admin.apps.length) {
  const serviceAccount = JSON.parse(
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  );

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

async function verifyUser(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ")
      ? header.substring(7)
      : "";

    if (!token) {
      return res.status(401).json({ error: "Login required" });
    }

    req.user = await admin.auth().verifyIdToken(token);
    next();
  } catch (error) {
    return res.status(401).json({ error: "Invalid login" });
  }
}

app.get("/", (req, res) => {
  res.json({ status: "AKAL CHAT server running" });
});

app.post("/api/livekit/token", verifyUser, async (req, res) => {
  try {
    const { roomName } = req.body;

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
      ttl: "1h"
    });

    accessToken.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true
    });

    const jwt = await accessToken.toJwt();

    res.json({
      token: jwt,
      serverUrl: process.env.LIVEKIT_URL,
      roomName,
      identity: req.user.uid
    });
  } catch (error) {
    console.error("Token error:", error.message);
    res.status(500).json({ error: "Could not create room token" });
  }
});

app.listen(PORT, () => {
  console.log(`AKAL CHAT server running on port ${PORT}`);
});
