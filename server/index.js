// server/index.js
import express from "express";
import cors from "cors";
import axios from "axios";
import mongoose from "mongoose";
import dotenv from "dotenv";
import entriesRouter from "./routes/entries.js";

dotenv.config(); // load .env BEFORE using process.env

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || true, credentials: true }));
app.use(express.json({ limit: "1mb" }));

// --- DEV AUTH STUB (replace later) ---
const DEV_USER_ID = new mongoose.Types.ObjectId();
function authMiddleware(req, _res, next) {
  req.user = { _id: DEV_USER_ID };
  next();
}

// --- DB CONNECT ---
mongoose.set("strictQuery", true);
async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("❌ Missing MONGODB_URI in .env");
    process.exit(1);
  }
  try {
    await mongoose.connect(uri, { autoIndex: true, serverSelectionTimeoutMS: 10000 });
    console.log("✅ MongoDB connected");
  } catch (err) {
    console.error("❌ Error connecting to MongoDB:", err.message);
    process.exit(1);
  }
}

// --- ML CLIENT (for health ping) ---
const ML_URL = process.env.ML_URL || "http://127.0.0.1:6001";
const ML_ENDPOINT = process.env.ML_ENDPOINT || "/analyze";
const ML_TIMEOUT_MS = Number(process.env.ML_TIMEOUT_MS || 5000);
const ml = axios.create({
  baseURL: ML_URL,
  timeout: ML_TIMEOUT_MS,
  headers: { "Content-Type": "application/json", "Accept": "application/json" },
});

function nowISO() { return new Date().toISOString(); }

// --- HEALTH ---
app.get("/api/health", async (_req, res) => {
  try {
    const { data } = await ml.get("/health").catch(() => ({ data: { ok: false } }));
    res.json({ ok: true, service: "api", time: nowISO(), ml: !!data?.ok, mlURL: ML_URL + ML_ENDPOINT });
  } catch {
    res.json({ ok: true, service: "api", time: nowISO(), ml: false, mlURL: ML_URL + ML_ENDPOINT });
  }
});

// --- ROUTES ---
app.use("/api/entries", authMiddleware, entriesRouter);

// --- START ---
const PORT = process.env.PORT || 5001;
await connectDB();
app.listen(PORT, () => {
  console.log(`🚀 API running on http://localhost:${PORT}`);
  console.log(`ℹ️  ML service expected at ${ML_URL}${ML_ENDPOINT}`);
});
