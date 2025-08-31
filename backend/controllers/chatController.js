import db from '../config/db.js';
import { users, chats } from '../models/schema.js';
import OpenRouterService from "../services/openRouterService.js";
import MaterialsProjectService from "../services/materialsProjectService.js";
import { MATERIALS_SYSTEM_PROMPT } from "../utils/systemPrompts.js";
import {
  extractMaterialsParams,
  isMaterialsRelated,
} from "../utils/materialsExtractor.js";
import config from "../config/config.js";

const openRouterService = new OpenRouterService();
const materialsProjectService = config.materialsProjectApiKey
  ? new MaterialsProjectService()
  : null;

// Enhanced chat function with materials integration
async function getChatResponse(
  message,
  conversationHistory,
  systemPrompt,
  temperature,
  maxTokens,
) {
  const messages = [];

  // Use materials-specific system prompt if not provided
  const finalSystemPrompt = systemPrompt || MATERIALS_SYSTEM_PROMPT;
  messages.push({ role: "system", content: finalSystemPrompt });

  // Add conversation history
  if (conversationHistory && Array.isArray(conversationHistory)) {
    messages.push(...conversationHistory);
  }

  // Enhanced materials detection and data fetching
  let materialsData = null;
  let materialsDataCount = 0;

  console.log("Checking if message is materials-related:", message);

  const isMaterialsQuery =
    materialsProjectService && isMaterialsRelated(message);

  console.log("Is materials query?", isMaterialsQuery);

  if (isMaterialsQuery) {
    try {
      const searchParams = extractMaterialsParams(message);
      console.log("Extracted materials search params:", searchParams);

      // Always try to search if any parameters are found OR if it's clearly a materials query
      if (
        searchParams.formula ||
        searchParams.elements ||
        searchParams.band_gap ||
        searchParams.density ||
        isMaterialsRelated(message)
      ) {
        // If no specific search params, do a general search based on detected elements/keywords
        if (
          !searchParams.formula &&
          !searchParams.elements &&
          !searchParams.band_gap &&
          !searchParams.density
        ) {
          // Try to search for common semiconductors if no specific params
          if (message.toLowerCase().includes("semiconductor")) {
            searchParams.elements = "Si,Ge,Ga,As";
            searchParams.limit = 15;
          } else if (message.toLowerCase().includes("solar")) {
            searchParams.band_gap = 1.4; // Good for solar cells
            searchParams.limit = 10;
          } else if (message.toLowerCase().includes("battery")) {
            searchParams.elements = "Li";
            searchParams.limit = 10;
          } else {
            // Default search for Silicon as an example
            searchParams.elements = "Si";
            searchParams.limit = 5;
          }
        }

        console.log("Final search params:", searchParams);
        materialsData =
          await materialsProjectService.searchMaterials(searchParams);
        materialsDataCount = materialsData.length;
        console.log(
          `Found ${materialsDataCount} materials from Materials Project`,
        );

        if (materialsData.length > 0) {
          const materialsContext = `\n\nMATERIALS PROJECT DATA AVAILABLE:\n${materialsData
            .slice(0, 10)
            .map(
              (mat) =>
                `• ${mat.formula_pretty} (${mat.material_id}): Formation Energy = ${mat.formation_energy_per_atom?.toFixed(3) || "N/A"} eV/atom, Band Gap = ${mat.band_gap?.toFixed(2) || "N/A"} eV, Density = ${mat.density?.toFixed(2) || "N/A"} g/cm³, Crystal System = ${mat.crystal_system || "N/A"}, Stable = ${mat.is_stable ? "Yes" : "No"}`,
            )
            .join(
              "\n",
            )}\n\nPlease use this specific Materials Project data to provide accurate, detailed recommendations with proper citations.`;

          // Add materials data to the user message
          message += materialsContext;
          console.log("Added materials context to message");
        } else {
          console.log("No materials found, but attempted search");
          materialsDataCount = 0;
        }
      }
    } catch (error) {
      console.error("Error fetching materials data:", error.message);
      // Continue without materials data but inform the user
      message += `\n\n[Note: Materials Project database lookup failed: ${error.message}]`;
      materialsDataCount = 0;
    }
  } else {
    console.log(
      "Not detected as materials query, skipping Materials Project lookup",
    );
  }

  // Add current user message
  messages.push({ role: "user", content: message });

  // Get response from OpenRouter
  const result = await openRouterService.getChatCompletion(messages, {
    temperature,
    maxTokens,
  });

  return {
    response: result.response,
    usage: result.usage,
    materialsDataUsed: materialsDataCount,
  };
}

const chatController = {
  // Regular chat endpoint
  async chat(req, res) {
    try {
      const {
        message,
        conversation_history = [],
        system_prompt,
        temperature = config.defaultTemperature,
        max_tokens = config.defaultMaxTokens,
      } = req.body;

      console.log(
        `[${new Date().toISOString()}] Processing materials science query: ${message.substring(0, 100)}...`,
      );

      // Get enhanced response with materials data
      const result = await getChatResponse(
        message,
        conversation_history,
        system_prompt,
        temperature,
        max_tokens,
      );

      // Save chat to database
      const { userId } = req.session;
      await db.insert(users).values({ id: userId, email: req.session.email_address }).onConflictDoNothing();
      await db.insert(chats).values({ userId, message, response: result.response });

      // Return response
      res.json({
        success: true,
        response: result.response,
        model: config.modelName,
        usage: result.usage,
        materials_data_used: result.materialsDataUsed,
        materials_project_available: !!materialsProjectService,
        timestamp: new Date().toISOString(),
      });

      console.log(
        `[${new Date().toISOString()}] Generated materials science response (${result.materialsDataUsed} materials referenced)`,
      );
    } catch (error) {
      console.error("Error in chat endpoint:", error.message);

      if (error.message.includes("Authentication failed")) {
        return res.status(401).json({
          error: "Authentication failed",
          message: error.message,
        });
      } else if (error.message.includes("Rate limit exceeded")) {
        return res.status(429).json({
          error: "Rate limit exceeded",
          message: error.message,
        });
      } else if (error.message.includes("Bad request")) {
        return res.status(400).json({
          error: "Bad request",
          message: error.message,
        });
      } else if (error.message.includes("Request timeout")) {
        return res.status(504).json({
          error: "Request timeout",
          message: error.message,
        });
      } else {
        return res.status(500).json({
          error: "Internal server error",
          message: "An unexpected error occurred",
        });
      }
    }
  },

  // Streaming chat endpoint
  async streamChat(req, res) {
    try {
      const {
        message,
        conversation_history = [],
        system_prompt,
        temperature = config.defaultTemperature,
        max_tokens = config.defaultMaxTokens,
      } = req.body;

      // Set headers for streaming
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("Access-Control-Allow-Origin", "*");

      // Process message with materials data
      const messages = [];
      const finalSystemPrompt = system_prompt || MATERIALS_SYSTEM_PROMPT;
      messages.push({ role: "system", content: finalSystemPrompt });

      if (conversation_history && Array.isArray(conversation_history)) {
        messages.push(...conversation_history);
      }

      // Fetch materials data if relevant
      let enhancedMessage = message;
      if (materialsProjectService && isMaterialsRelated(message)) {
        try {
          const searchParams = extractMaterialsParams(message);
          if (
            searchParams.formula ||
            searchParams.elements ||
            searchParams.band_gap ||
            searchParams.density
          ) {
            const materialsData =
              await materialsProjectService.searchMaterials(searchParams);
            if (materialsData.length > 0) {
              const materialsContext = `\n\nMATERIALS PROJECT DATA AVAILABLE:\n${materialsData
                .slice(0, 10)
                .map(
                  (mat) =>
                    `• ${mat.formula_pretty} (${mat.material_id}): Formation Energy = ${mat.formation_energy_per_atom?.toFixed(3) || "N/A"} eV/atom, Band Gap = ${mat.band_gap?.toFixed(2) || "N/A"} eV, Density = ${mat.density?.toFixed(2) || "N/A"} g/cm³, Crystal System = ${mat.crystal_system || "N/A"}, Stable = ${mat.is_stable ? "Yes" : "No"}`,
                )
                .join(
                  "\n",
                )}\n\nPlease use this data to provide specific, accurate recommendations.`;
              enhancedMessage += materialsContext;
            }
          }
        } catch (error) {
          enhancedMessage += `\n\n[Note: Materials Project database is temporarily unavailable]`;
        }
      }

      messages.push({ role: "user", content: enhancedMessage });

      // Get streaming response
      const streamResponse = await openRouterService.getChatCompletion(
        messages,
        {
          temperature,
          maxTokens: max_tokens,
          stream: true,
        },
      );

      streamResponse.data.on("data", (chunk) => {
        const lines = chunk.toString().split("\n");
        for (const line of lines) {
          if (line.startsWith("data: ") && line !== "data: [DONE]") {
            try {
              const data = JSON.parse(line.slice(6));
              if (
                data.choices &&
                data.choices[0].delta &&
                data.choices[0].delta.content
              ) {
                res.write(
                  `data: ${JSON.stringify({ content: data.choices[0].delta.content })}\n\n`,
                );
              }
            } catch (e) {
              // Skip invalid JSON
            }
          }
        }
      });

      streamResponse.data.on("end", () => {
        res.write("data: [DONE]\n\n");
        res.end();
      });
    } catch (error) {
      console.error("Error in streaming chat endpoint:", error.message);
      res.write(
        `data: ${JSON.stringify({ error: "Stream error occurred" })}\n\n`,
      );
      res.end();
    }
  },
};

export default chatController;
