const MAX_DRIVE_FOLDER_DEPTH = 10;
const CONTROL_CHARS_REGEX = /[\x00-\x1f\x7f]/g;

function createPathError(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

function splitAndCleanSegments(rawPath) {
  return String(rawPath || "")
    .replace(/\\/g, "/")
    .replace(CONTROL_CHARS_REGEX, "")
    .split("/")
    .map((segment) => segment.trim())
    .filter((segment) => segment && segment !== "." && segment !== "..");
}

export function sanitizeDriveFolderPath(dirPath) {
  const segments = splitAndCleanSegments(dirPath);

  if (segments.length > MAX_DRIVE_FOLDER_DEPTH) {
    throw createPathError(
      `Folder nesting exceeds the maximum depth of ${MAX_DRIVE_FOLDER_DEPTH} levels.`,
    );
  }

  return segments.join("/");
}

export function sanitizeDriveFilePath(relativePath, fallbackName = "untitled") {
  const raw =
    typeof relativePath === "string" && relativePath.trim()
      ? relativePath
      : fallbackName;

  const segments = splitAndCleanSegments(raw);

  if (segments.length === 0) {
    const fallbackSegments = splitAndCleanSegments(fallbackName);
    return {
      dirPath: "",
      fileName: fallbackSegments[fallbackSegments.length - 1] || "untitled",
    };
  }

  const fileName = segments[segments.length - 1];
  const dirSegments = segments.slice(0, -1);

  if (dirSegments.length > MAX_DRIVE_FOLDER_DEPTH) {
    throw createPathError(
      `Folder nesting exceeds the maximum depth of ${MAX_DRIVE_FOLDER_DEPTH} levels.`,
    );
  }

  return {
    dirPath: dirSegments.join("/"),
    fileName,
  };
}
