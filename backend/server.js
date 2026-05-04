const express  = require("express");
const mongoose = require("mongoose");
const cors     = require("cors");
require("dotenv").config();

const itemRoutes    = require("./routes/items");
const invoiceRoutes = require("./routes/invoices");

const app = express();

app.use(cors());
// ✅ FIX 1: Set explicit 10mb limit so large invoice payloads never get 413
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.use("/api/items",    itemRoutes);
app.use("/api/invoices", invoiceRoutes);

// ✅ FIX 2: Health check (useful for debugging)
app.get("/api/health", (_req, res) => res.json({ ok: true }));

// ✅ FIX 3: Global error handler so unhandled errors return a proper JSON response
app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ message: err.message });
});

const PORT = process.env.PORT || 5000;

// ✅ FIX 4: Fallback to hardcoded URI if MONGO_URI env var is missing/undefined
// This is what was causing server startup to crash when .env wasn't loaded correctly
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/healthychef";

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("✅ MongoDB connected to:", MONGO_URI);
    app.listen(PORT, () =>
      console.log(`🚀 Server running on http://localhost:${PORT}`)
    );
  })
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err.message);
    process.exit(1);
  });