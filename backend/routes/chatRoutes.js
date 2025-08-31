import express from "express";
const router = express.Router();
import chatController from "../controllers/chatController.js";
import { validateChatRequest } from "../middlewares/validationMiddleware.js";

// Regular chat endpoint
router.post("/", validateChatRequest, chatController.chat);

// Streaming chat endpoint
router.post("/stream", validateChatRequest, chatController.streamChat);

export default router;
