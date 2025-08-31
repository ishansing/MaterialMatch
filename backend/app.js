import express from "express";
import cors from "cors";
import dotenv from "dotenv";
dotenv.config();



// Import routes
import chatRoutes from "./routes/chatRoutes.js";
import materialsRoutes from "./routes/materialsRoutes.js";
import healthRoutes from "./routes/healthRoutes.js";

// Import middlewares
import {
  errorHandler,
  notFoundHandler,
} from "./middlewares/errorMiddleware.js";
import { rateLimitMiddleware } from "./middlewares/rateLimitMiddleware.js";
import { clerkAuth } from "./middlewares/authMiddleware.js";

const app = express();
const PORT = process.env.PORT || 3000;

// Global Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));

// Apply rate limiting to all routes
app.use(rateLimitMiddleware);

// Apply auth middleware to protected routes
app.use("/api/chat", clerkAuth);
app.use("/api/materials", clerkAuth);

// Routes
app.use("/health", healthRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/materials", materialsRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);



// Start server

// Start server
app.listen(PORT, () => {
  console.log(`Materials Science AI Assistant running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Chat endpoint: http://localhost:${PORT}/api/chat`);
  console.log(`Materials API: http://localhost:${PORT}/api/materials`);
});

export default app;

