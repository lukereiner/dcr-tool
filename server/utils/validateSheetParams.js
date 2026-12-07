const CELL_COORD_REGEX = /^[A-Z]{1,3}[1-9]\d*$/;
const COL_LETTER_REGEX = /^[A-Z]{1,3}$/;

function createValidationError(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

export function validateCellCoordinate(cell) {
  if (typeof cell !== "string") {
    throw createValidationError(
      "Missing or invalid cell coordinate (e.g. B2).",
    );
  }
  const clean = cell.trim().toUpperCase();
  if (!CELL_COORD_REGEX.test(clean)) {
    throw createValidationError(
      `Invalid cell coordinate "${cell}". Expected a single cell like "B2".`,
    );
  }
  return clean;
}

export function validateColLetter(colLetter) {
  if (typeof colLetter !== "string") {
    throw createValidationError("Missing or invalid column letter.");
  }
  const clean = colLetter.trim().toUpperCase();
  if (!COL_LETTER_REGEX.test(clean)) {
    throw createValidationError(
      `Invalid column letter "${colLetter}". Expected letters only (e.g. "A", "AA").`,
    );
  }
  return clean;
}

export function validatePositiveInt(value, fieldName = "value") {
  if (value === undefined || value === null || String(value).trim() === "") {
    throw createValidationError(`Missing required ${fieldName}.`);
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1) {
    throw createValidationError(
      `Invalid ${fieldName}. Expected a positive integer.`,
    );
  }
  return num;
}

export function validateNonNegativeInt(value, fieldName = "value") {
  if (value === undefined || value === null || String(value).trim() === "") {
    throw createValidationError(`Missing required ${fieldName}.`);
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0) {
    throw createValidationError(
      `Invalid ${fieldName}. Expected a non-negative integer.`,
    );
  }
  return num;
}

export function validateNonEmptyText(value, fieldName = "text") {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw createValidationError(`Missing or empty ${fieldName}.`);
  }
  return value.trim();
}

export function escapeSheetTabName(tabName) {
  return String(tabName).replace(/'/g, "''");
}
