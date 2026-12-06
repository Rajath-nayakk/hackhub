require("dotenv").config();

const express = require("express");
const cors = require("cors");
const profileRoutes = require("./routes/profileRoutes");
const hackathonRoutes = require("./routes/hackathonRoutes");
const aiRoutes = require("./routes/aiRoutes");
const winnerAnalyzerRoutes = require("./routes/winnerAnalyzerRoutes");
const projectRoutes = require("./routes/projectRoutes");
const teamRoutes = require("./routes/teamRoutes");
const pptRoutes = require("./routes/pptRoutes");
const discoveryRoutes = require("./routes/discoveryRoutes");
const discoveryEngine = require("./engine/discoveryEngine");

const app = express();
const PORT = process.env.PORT || 5000;

// Production CORS Configuration
const allowedOrigins = [
  process.env.FRONTEND_URL,
  "http://localhost:3000",
  "http://localhost:3001",
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server, health checks)
      if (!origin) return callback(null, true);

      // Check if origin matches allowed list or vercel.app domains
      const isAllowed =
        allowedOrigins.includes(origin) ||
        /\.vercel\.app$/.test(origin) ||
        process.env.NODE_ENV !== "production";

      if (isAllowed) {
        return callback(null, true);
      }
      return callback(new Error(`CORS error: Origin ${origin} not allowed by policy`), false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());

// Health Check & Root Endpoints
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "hackhub-backend",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

app.get("/", (req, res) => {
  res.json({
    message: "HackHub API is running 🚀",
    status: "healthy",
    documentation: "/api",
  });
});

// Application Routes
app.use("/api/hackathons", hackathonRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/winner-analyzer", winnerAnalyzerRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/teams", teamRoutes);
app.use("/api/profiles", profileRoutes);
app.use("/api/ppt", pptRoutes);
app.use("/api/discovery", discoveryRoutes);

// 404 Handler for undefined routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `Cannot ${req.method} ${req.path}`,
  });
});

// Centralized Error Handling Middleware
app.use((err, req, res, next) => {
  console.error("[ServerError]", err.message || err);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || "Internal Server Error",
  });
});

let server = null;

// Graceful Shutdown handling for Render
const handleShutdown = (signal) => {
  console.log(`[Process] Received ${signal}. Initiating graceful shutdown...`);
  discoveryEngine.stopScheduler();

  if (!server) {
    process.exit(0);
    return;
  }

  server.close(() => {
    console.log("[Process] HTTP server closed successfully.");
    process.exit(0);
  });

  // Force shutdown after 10 seconds if connections refuse to close
  setTimeout(() => {
    console.error("[Process] Forced shutdown after timeout.");
    process.exit(1);
  }, 10000);
};

if (require.main === module) {
  server = app.listen(PORT, () => {
    console.log(`HackHub API running on port ${PORT}`);
    // Start automated background hackathon discovery engine (6-hour refresh interval)
    discoveryEngine.startScheduler(6);
  });

  process.on("SIGTERM", () => handleShutdown("SIGTERM"));
  process.on("SIGINT", () => handleShutdown("SIGINT"));
}

module.exports = { app };