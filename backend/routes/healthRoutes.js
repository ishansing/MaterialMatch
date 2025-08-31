import express from "express";
const router = express.Router();
import healthController from "../controllers/healthController.js";
import { clerkAuth } from "../middlewares/authMiddleware.js";

// Health check endpoint
router.get("/", healthController.getHealth);

// Auth test endpoint
router.get("/auth", clerkAuth, (req, res) => {
  res.json({
    message: "Authentication successful!",
    auth: req.auth, // Changed from req.session to req.auth
  });
});

export default router;
