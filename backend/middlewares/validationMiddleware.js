const validateChatRequest = (req, res, next) => {
  const { message, temperature, max_tokens } = req.body;

  // Validate message
  if (!message || typeof message !== "string") {
    return res.status(400).json({
      error: "Invalid input",
      message: "Message is required and must be a string",
    });
  }

  if (message.length > 10000) {
    return res.status(400).json({
      error: "Invalid input",
      message: "Message too long (max 10000 characters)",
    });
  }

  // Validate temperature
  if (
    temperature !== undefined &&
    (typeof temperature !== "number" || temperature < 0 || temperature > 2)
  ) {
    return res.status(400).json({
      error: "Invalid input",
      message: "Temperature must be a number between 0 and 2",
    });
  }

  // Validate max_tokens
  if (
    max_tokens !== undefined &&
    (typeof max_tokens !== "number" || max_tokens < 1 || max_tokens > 4000)
  ) {
    return res.status(400).json({
      error: "Invalid input",
      message: "max_tokens must be a number between 1 and 4000",
    });
  }

  next();
};

const validateMaterialsSearchRequest = (req, res, next) => {
  const { formula, elements, band_gap, density, limit } = req.query;

  if (!formula && !elements && !band_gap && !density) {
    return res.status(400).json({
      error: "Invalid search parameters",
      message:
        "At least one search parameter is required (formula, elements, band_gap, density)",
    });
  }

  if (limit && (isNaN(limit) || parseInt(limit) < 1 || parseInt(limit) > 100)) {
    return res.status(400).json({
      error: "Invalid limit parameter",
      message: "Limit must be a number between 1 and 100",
    });
  }

  next();
};

export { validateChatRequest, validateMaterialsSearchRequest };
