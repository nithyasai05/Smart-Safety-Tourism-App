import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import { createServer } from "http";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

// Import database connection and routes
import connectDB from "./config/database.js";
import authRoutes from "./routes/auth.js";
import verificationRoutes from "./routes/verification.js";
import panicButtonRoutes from "./routes/panicButton.js";
import alertsRoutes from "./routes/alerts.js";
import SocketHandler from "./socket/socketHandler.js";

// Configure dotenv
dotenv.config();

// ES module equivalent of __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Allow configured deployments and local preview/dev servers on any port.
const allowedOrigins = [
  "https://sweet-stroopwafel-0adab3.netlify.app",
  ...(process.env.FRONTEND_ORIGIN
    ?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean) || []),
];

const isLocalOrigin = (origin) => {
  try {
    const url = new URL(origin);
    return (
      ["localhost", "127.0.0.1", "::1"].includes(url.hostname) ||
      (process.env.NODE_ENV !== "production" &&
        /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(url.hostname))
    );
  } catch {
    return false;
  }
};

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true); // allow tools/curl
      return allowedOrigins.includes(origin) || isLocalOrigin(origin)
        ? callback(null, true)
        : callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
    optionsSuccessStatus: 200,
  }),
);

// Create HTTP server for Socket.IO
const server = createServer(app);

// Initialize Socket.IO
const socketHandler = new SocketHandler(server);

// Make the socket handler available to express routes (so routes can broadcast events)
app.locals.socketHandler = socketHandler;

// Middleware - Configure helmet to allow Socket.IO CDN
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          "'unsafe-inline'",
          "https://cdn.socket.io",
          "https://unpkg.com",
        ],
        styleSrc: ["'self'", "'unsafe-inline'", "https:"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: [
          "'self'",
          "http://localhost:*",
          "ws://localhost:*",
          "http://127.0.0.1:*",
          "ws://127.0.0.1:*",
          "ws://10.5.120.254:5000",
          "wss://10.5.120.254:5000",
          "http://10.5.120.254:5000",
        ],
      },
    },
  }),
);
app.use(morgan("combined"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files (for monitoring dashboard)
app.use(express.static(path.join(__dirname, "public")));

// Basic route
app.get("/", (req, res) => {
  res.json({
    message: "Smart Tourist Safety System API",
    version: "1.0.0",
    status: "running",
  });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api", verificationRoutes);
app.use("/api", panicButtonRoutes);
app.use("/api", alertsRoutes);

// Socket.IO stats endpoint
app.get("/api/socket/stats", (req, res) => {
  res.json(socketHandler.getStats());
});

// Alert statistics endpoint
app.get("/api/alerts/stats", (req, res) => {
  const stats = socketHandler.getAlertStats();
  res.json({
    success: true,
    stats: {
      totalAlerts: stats.totalAlerts || 0,
      activeAlerts: stats.activeAlerts || 0,
      resolvedAlerts: stats.resolvedAlerts || 0,
      lastAlert: stats.lastAlert || null,
    },
  });
});

// Get all emergency alerts (for admin)
app.get("/api/alerts/emergency", (req, res) => {
  const alerts = socketHandler.getEmergencyAlerts();
  res.json({
    success: true,
    alerts: alerts || [],
  });
});

// Resolve an alert (for admin)
app.post("/api/alerts/:alertId/resolve", (req, res) => {
  const { alertId } = req.params;
  const resolved = socketHandler.resolveAlert(alertId);

  if (resolved) {
    res.json({
      success: true,
      message: "Alert resolved successfully",
    });
  } else {
    res.status(404).json({
      success: false,
      message: "Alert not found",
    });
  }
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    socketStats: socketHandler.getStats(),
  });
});

// Legacy routes (remove these once new auth routes are working)
app.post("/api/auth/register", (req, res) => {
  res.json({ message: "Use POST /api/auth/register instead" });
});

app.post("/api/auth/login", (req, res) => {
  res.json({ message: "Use POST /api/auth/login instead" });
});

// Tourist routes (placeholder)
app.get("/api/tourist/profile", (req, res) => {
  // TODO: Get tourist profile
  res.json({ message: "Tourist profile endpoint - Coming soon!" });
});

// Emergency routes (placeholder)
app.post("/api/emergency/panic", (req, res) => {
  // TODO: Handle panic button
  res.json({ message: "Panic button endpoint - Coming soon!" });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: "Something went wrong!",
    message: err.message,
  });
});

// 404 handler
app.use("*", (req, res) => {
  res.status(404).json({
    error: "Route not found",
    path: req.originalUrl,
  });
});

const startServer = async () => {
  try {
    await connectDB();
  } catch (error) {
    console.error("❌ Database initialization failed:", error);
    process.exitCode = 1;
    return;
  }

  server.listen(PORT, () => {
    console.log(`🚀 Server with Socket.IO running on port ${PORT}`);
    console.log(`📱 Smart Tourist Safety System API`);
    console.log(`🌐 http://localhost:${PORT}`);
    console.log(`🔌 WebSocket server ready for real-time connections`);
  });
};

startServer();

export default app;
