import express from "express";
const router = express.Router();
import materialsController from "../controllers/materialsController.js";
import { validateMaterialsSearchRequest } from "../middlewares/validationMiddleware.js";

// Test Materials Project API connection
router.get("/test", materialsController.testConnection);

// Search materials
router.get(
  "/search",
  validateMaterialsSearchRequest,
  materialsController.searchMaterials,
);

// Search by elements
router.get("/elements", materialsController.searchByElements);

// Get material details by ID
router.get("/:materialId", materialsController.getMaterialDetails);

// Get similar materials
router.get("/:materialId/similar", materialsController.getSimilarMaterials);

export default router;
