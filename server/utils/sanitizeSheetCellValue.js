const NEGATIVE_NUMBER_REGEX = /^-(\d{1,3}(,\d{3})*|\d+)(\.\d+)?$|^-\.\d+$/;
const FORMULA_TRIGGER_REGEX = /^[=+@\-]/;

export default function sanitizeSheetCellValue(value) {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return value;
  }

  if (typeof value !== "string") {
    const err = new Error(
      "Invalid cell value type. Expected text, number, or boolean.",
    );
    err.statusCode = 400;
    throw err;
  }

  // Normalize \r\n and stray \r to \n (preserving multiline notes) and strip leading tabs
  const normalized = value.replace(/\r\n?/g, "\n").replace(/^\t+/, "");

  // Check after ignoring leading spaces so "  =SUM(A1)" can't bypass the check
  const trimmedStart = normalized.replace(/^ +/, "");

  if (trimmedStart === "") {
    return "";
  }

  // Allow valid negative numbers (e.g., -5, -12.50, -1,000, -.5)
  if (NEGATIVE_NUMBER_REGEX.test(trimmedStart)) {
    return trimmedStart;
  }

  // Neutralize formula-triggering leading characters (=, +, -, @)
  if (FORMULA_TRIGGER_REGEX.test(trimmedStart)) {
    return `'${trimmedStart}`;
  }

  return normalized;
}