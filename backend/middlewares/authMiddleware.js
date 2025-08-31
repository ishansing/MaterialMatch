import { verifyToken } from "@clerk/backend";
import dotenv from "dotenv";

dotenv.config();

export const clerkAuth = async (req, res, next) => {
  try {
    const { authorization } = req.headers;

    if (!authorization?.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const token = authorization.slice(7).trim(); // Strip "Bearer "

    // Use verifyToken directly with secret key
    const payload = await verifyToken(token, {
      secretKey: process.env.CLERK_SECRET_KEY,
    });

    if (!payload) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Attach the verified session/user data to the request
    req.auth = payload;
    next();
  } catch (error) {
    console.error("Auth verification error:", error);
    res.status(401).json({ error: "Unauthorized" });
  }
};
