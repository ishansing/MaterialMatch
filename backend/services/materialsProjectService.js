import config from "../config/config.js";

// Add fetch polyfill for Node.js (if Node version < 18)
let fetch;
if (typeof globalThis.fetch === "undefined") {
  fetch = require("node-fetch");
} else {
  fetch = globalThis.fetch;
}

class MaterialsProjectService {
  constructor() {
    this.apiKey = config.materialsProjectApiKey;
    this.baseUrl = config.materialsProjectBaseUrl;
  }

  async searchMaterials(params) {
    try {
      const queryParams = new URLSearchParams();

      // Handle different search parameters using the correct Materials Project API format
      if (params.formula) {
        queryParams.append("formula", params.formula);
      }
      if (params.elements) {
        queryParams.append("elements", params.elements);
      }
      if (params.band_gap) {
        queryParams.append("band_gap_min", Math.max(0, params.band_gap - 0.5));
        queryParams.append("band_gap_max", params.band_gap + 0.5);
      }
      if (params.density) {
        queryParams.append("density_min", Math.max(0, params.density - 1));
        queryParams.append("density_max", params.density + 1);
      }
      if (params.formation_energy) {
        queryParams.append(
          "formation_energy_per_atom_min",
          params.formation_energy - 0.5,
        );
        queryParams.append(
          "formation_energy_per_atom_max",
          params.formation_energy + 0.5,
        );
      }
      if (params.crystal_system) {
        queryParams.append("crystal_system", params.crystal_system);
      }

      // Set limit
      const limit = params.limit || config.defaultMaterialsLimit;
      queryParams.append("_limit", Math.min(limit, config.maxMaterialsLimit));

      // Use the correct fields parameter format
      queryParams.append(
        "_fields",
        "material_id,formula_pretty,formation_energy_per_atom,band_gap,density,crystal_system,spacegroup,volume,energy_per_atom,is_stable",
      );

      const url = `${this.baseUrl}/materials/summary?${queryParams}`;
      console.log("Materials Project API request URL:", url);

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "X-API-KEY": this.apiKey,
          Accept: "application/json",
        },
      });

      console.log("Materials Project API response status:", response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Materials Project API error response:", errorText);

        if (response.status === 403) {
          throw new Error(
            `Materials Project API authentication failed. Please check your API key. Status: 403 Forbidden. Response: ${errorText}`,
          );
        } else if (response.status === 401) {
          throw new Error(
            `Materials Project API key is invalid. Please verify your API key. Status: 401 Unauthorized. Response: ${errorText}`,
          );
        } else if (response.status === 429) {
          throw new Error(
            `Materials Project API rate limit exceeded. Please try again later. Status: 429. Response: ${errorText}`,
          );
        } else {
          throw new Error(
            `Materials Project API error: Status ${response.status}. Response: ${errorText}`,
          );
        }
      }

      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error("Materials Project API error details:", error.message);
      throw error;
    }
  }

  async getMaterialDetails(materialId) {
    try {
      const queryParams = new URLSearchParams({
        material_ids: materialId,
        _fields:
          "material_id,formula_pretty,formation_energy_per_atom,band_gap,density,crystal_system,spacegroup,volume,energy_per_atom,is_stable",
      });

      const response = await fetch(
        `${this.baseUrl}/materials/summary/?${queryParams}`,
        {
          headers: {
            "X-API-KEY": this.apiKey,
            Accept: "application/json",
          },
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Materials Project API error: Status ${response.status}. Response: ${errorText}`,
        );
      }

      const data = await response.json();
      return data.data?.[0] || {};
    } catch (error) {
      console.error("Materials Project API error:", error.message);
      throw new Error(`Materials Project API error: ${error.message}`);
    }
  }

  async getSimilarMaterials(materialId, limit = 5) {
    try {
      const queryParams = new URLSearchParams({
        similar_to: materialId,
        _limit: limit,
        _fields:
          "material_id,formula_pretty,formation_energy_per_atom,band_gap,density,crystal_system,spacegroup,is_stable",
      });

      const response = await fetch(
        `${this.baseUrl}/materials/summary/?${queryParams}`,
        {
          headers: {
            "X-API-KEY": this.apiKey,
            Accept: "application/json",
          },
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Materials Project API error: Status ${response.status}. Response: ${errorText}`,
        );
      }

      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error("Materials Project API error:", error.message);
      throw new Error(`Materials Project API error: ${error.message}`);
    }
  }

  async searchByElements(elements, limit = 10) {
    try {
      const elementsStr = Array.isArray(elements)
        ? elements.join(",")
        : elements;
      const queryParams = new URLSearchParams({
        elements: elementsStr,
        _limit: limit,
        _fields:
          "material_id,formula_pretty,formation_energy_per_atom,band_gap,density,crystal_system,spacegroup,is_stable",
      });

      const response = await fetch(
        `${this.baseUrl}/materials/summary/?${queryParams}`,
        {
          headers: {
            "X-API-KEY": this.apiKey,
            Accept: "application/json",
          },
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Materials Project API error: Status ${response.status}. Response: ${errorText}`,
        );
      }

      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error("Materials Project API error:", error.message);
      throw new Error(`Materials Project API error: ${error.message}`);
    }
  }

  async testConnection() {
    try {
      const queryParams = new URLSearchParams({
        material_ids: "mp-149",
        _fields: "material_id,formula_pretty,band_gap",
      });

      const url = `${this.baseUrl}/materials/summary?${queryParams}`;

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "X-API-KEY": this.apiKey,
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `HTTP error! Status: ${response.status}, Body: ${errorText}`,
        );
      }

      const data = await response.json();
      return {
        success: true,
        testMaterial: data.data?.[0],
        responseStatus: response.status,
      };
    } catch (error) {
      throw new Error(`Materials Project API test failed: ${error.message}`);
    }
  }
}

export default MaterialsProjectService;
