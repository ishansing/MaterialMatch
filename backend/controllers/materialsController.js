import MaterialsProjectService from "../services/materialsProjectService.js";
import config from "../config/config.js";

const materialsProjectService = config.materialsProjectApiKey
  ? new MaterialsProjectService()
  : null;

const materialsController = {
  // Search materials
  async searchMaterials(req, res) {
    try {
      if (!materialsProjectService) {
        return res.status(503).json({
          error: "Materials Project API not configured",
          message: "Materials Project API key is required",
        });
      }

      const { formula, elements, band_gap, density, limit = 10 } = req.query;

      const searchParams = {
        formula,
        elements,
        band_gap: band_gap ? parseFloat(band_gap) : undefined,
        density: density ? parseFloat(density) : undefined,
        limit: parseInt(limit),
      };

      const materials =
        await materialsProjectService.searchMaterials(searchParams);

      res.json({
        success: true,
        count: materials.length,
        materials: materials,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Materials search error:", error.message);
      res.status(500).json({
        error: "Materials search failed",
        message: error.message,
      });
    }
  },

  // Get material details
  async getMaterialDetails(req, res) {
    try {
      if (!materialsProjectService) {
        return res.status(503).json({
          error: "Materials Project API not configured",
          message: "Materials Project API key is required",
        });
      }

      const { materialId } = req.params;
      const material =
        await materialsProjectService.getMaterialDetails(materialId);

      if (!material.material_id) {
        return res.status(404).json({
          error: "Material not found",
          message: `Material with ID ${materialId} not found`,
        });
      }

      res.json({
        success: true,
        material: material,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Material details error:", error.message);
      res.status(404).json({
        error: "Material not found",
        message: error.message,
      });
    }
  },

  // Get similar materials
  async getSimilarMaterials(req, res) {
    try {
      if (!materialsProjectService) {
        return res.status(503).json({
          error: "Materials Project API not configured",
          message: "Materials Project API key is required",
        });
      }

      const { materialId } = req.params;
      const { limit = 5 } = req.query;

      const materials = await materialsProjectService.getSimilarMaterials(
        materialId,
        parseInt(limit),
      );

      res.json({
        success: true,
        count: materials.length,
        materials: materials,
        similarTo: materialId,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Similar materials error:", error.message);
      res.status(500).json({
        error: "Similar materials search failed",
        message: error.message,
      });
    }
  },

  // Search by elements
  async searchByElements(req, res) {
    try {
      if (!materialsProjectService) {
        return res.status(503).json({
          error: "Materials Project API not configured",
          message: "Materials Project API key is required",
        });
      }

      const { elements, limit = 10 } = req.query;

      if (!elements) {
        return res.status(400).json({
          error: "Missing elements parameter",
          message: "Elements parameter is required",
        });
      }

      const materials = await materialsProjectService.searchByElements(
        elements,
        parseInt(limit),
      );

      res.json({
        success: true,
        count: materials.length,
        materials: materials,
        searchElements: elements,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Elements search error:", error.message);
      res.status(500).json({
        error: "Elements search failed",
        message: error.message,
      });
    }
  },

  // Test Materials Project API connection
  async testConnection(req, res) {
    try {
      if (!materialsProjectService) {
        return res.status(503).json({
          success: false,
          error: "Materials Project API not configured",
          message: "MATERIALS_PROJECT_API_KEY environment variable is required",
          apiKeyProvided: false,
          timestamp: new Date().toISOString(),
        });
      }

      console.log("Testing Materials Project API connection...");
      console.log("API Key present:", !!config.materialsProjectApiKey);
      console.log(
        "API Key (first 10 chars):",
        config.materialsProjectApiKey.substring(0, 10),
      );
      console.log("Base URL:", config.materialsProjectBaseUrl);

      const result = await materialsProjectService.testConnection();

      res.json({
        success: true,
        message: "Materials Project API connection successful",
        testMaterial: result.testMaterial,
        apiKeyValid: true,
        responseStatus: result.responseStatus,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Materials Project API test failed:", error.message);

      res.status(500).json({
        success: false,
        error: "Materials Project API test failed",
        message: error.message,
        apiKeyProvided: !!config.materialsProjectApiKey,
        timestamp: new Date().toISOString(),
      });
    }
  },
};

export default materialsController;
