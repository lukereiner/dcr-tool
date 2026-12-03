import multer from "multer";

const MAX_UPLOAD_FILE_SIZE_MB = 50;
const MAX_UPLOAD_FILES = 25;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_FILE_SIZE_MB * 1024 * 1024,
    files: MAX_UPLOAD_FILES,
  },
});

export function handleDriveUploadMiddleware(req, res, next) {
  upload.array("files", MAX_UPLOAD_FILES)(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({
          error: `One or more files exceed the ${MAX_UPLOAD_FILE_SIZE_MB} MB per-file limit. Please reduce the file size and try again.`,
        });
      }
      if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE") {
        return res.status(400).json({
          error: `You can upload a maximum of ${MAX_UPLOAD_FILES} files per batch. Please split your upload into smaller batches.`,
        });
      }
      return res.status(400).json({ error: `Upload error: ${err.message}` });
    }

    return res.status(400).json({
      error: err.message || "Invalid file upload.",
    });
  });
}