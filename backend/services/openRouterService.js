import axios from "axios";
import config from "../config/config.js";

class OpenRouterService {
  constructor() {
    this.apiKey = config.openRouterApiKey;
    this.baseUrl = config.openRouterBaseUrl;
    this.modelName = config.modelName;
  }

  async getChatCompletion(messages, options = {}) {
    const {
      temperature = config.defaultTemperature,
      maxTokens = config.defaultMaxTokens,
      stream = false,
    } = options;

    const openRouterRequest = {
      model: this.modelName,
      messages: messages,
      temperature: Math.max(0, Math.min(2, temperature)),
      max_tokens: Math.max(1, Math.min(4000, maxTokens)),
      stream: stream,
    };

    try {
      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        openRouterRequest,
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": config.httpReferer,
            "X-Title": config.appName,
          },
          timeout: config.requestTimeout,
          responseType: stream ? "stream" : "json",
        },
      );

      if (stream) {
        return response;
      } else {
        return {
          response: response.data.choices[0].message.content,
          usage: response.data.usage,
        };
      }
    } catch (error) {
      this.handleError(error);
    }
  }

  handleError(error) {
    if (error.response) {
      const status = error.response.status;
      const errorData = error.response.data;

      if (status === 401) {
        throw new Error("Authentication failed: Invalid OpenRouter API key");
      } else if (status === 429) {
        throw new Error(
          "Rate limit exceeded: OpenRouter rate limit exceeded. Please try again later.",
        );
      } else if (status === 400) {
        throw new Error(
          `Bad request: ${errorData.error?.message || "Invalid request to OpenRouter"}`,
        );
      } else {
        throw new Error(
          `OpenRouter API error: ${errorData.error?.message || "Unknown error from OpenRouter"}`,
        );
      }
    } else if (error.code === "ECONNABORTED") {
      throw new Error("Request timeout: The request took too long to complete");
    } else {
      throw new Error(`Unexpected error: ${error.message}`);
    }
  }
}

export default OpenRouterService;

