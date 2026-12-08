export function sendErrorResponse(
  res,
  error,
  fallbackMessage = "An unexpected server error occurred.",
) {
  const status = error?.statusCode || error?.response?.status || 500;
  const isProduction = process.env.NODE_ENV === "production";

  if (isProduction && status >= 500) {
    return res.status(status).json({ error: fallbackMessage });
  }

  return res.status(status).json({
    error:
      error?.response?.data?.error?.message ||
      error?.message ||
      fallbackMessage,
  });
}
