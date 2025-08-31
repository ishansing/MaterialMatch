import config from "../config/config.js";

const healthController = {
  // Basic health check
  async getHealth(req, res) {
    res.json({
      status: "healthy",
      timestamp: new Date().toISOString(),
      materialsProjectConnected: !!config.materialsProjectApiKey,
      materialsProjectBaseUrl: config.materialsProjectBaseUrl,
      openRouterConnected: !!config.openRouterApiKey,
      model: config.modelName,
      version: "1.0.0",
    });
  },
};

export default healthController;
