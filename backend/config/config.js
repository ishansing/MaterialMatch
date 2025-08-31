import dotenv from "dotenv";
dotenv.config();

const config = {
  port: process.env.PORT || 3000,

  // API Keys
  openRouterApiKey: process.env.OPENROUTER_API_KEY,
  materialsProjectApiKey: process.env.MATERIALS_PROJECT_API_KEY,

  // API URLs
  openRouterBaseUrl: "https://openrouter.ai/api/v1",
  materialsProjectBaseUrl: "https://api.materialsproject.org",

  // Model Configuration
  modelName: "deepseek/deepseek-chat-v3-0324:free",

  // Rate Limiting
  rateLimitWindow: 60 * 1000, // 1 minute
  rateLimitMaxRequests: 15,

  // Request Settings
  defaultTemperature: 0.7,
  defaultMaxTokens: 1500,
  requestTimeout: 60000,

  // App Settings
  httpReferer: process.env.HTTP_REFERER || "http://localhost:3000",
  appName: process.env.APP_NAME || "Materials Science AI Assistant",

  // Materials Search Defaults
  defaultMaterialsLimit: 10,
  maxMaterialsLimit: 100,
};

// Validate required environment variables
const requiredEnvVars = ["OPENROUTER_API_KEY"];
const missingEnvVars = requiredEnvVars.filter((envVar) => !process.env[envVar]);

if (missingEnvVars.length > 0) {
  console.error(
    `Missing required environment variables: ${missingEnvVars.join(", ")}`,
  );
  process.exit(1);
}

export default config;
