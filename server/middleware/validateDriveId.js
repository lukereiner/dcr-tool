const DRIVE_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;


export function validateDriveId(paramName) {
  return (req, res, next) => {
    const id = req.params?.[paramName];
    if (typeof id !== "string" || !DRIVE_ID_REGEX.test(id)) {
      return res.status(400).json({
        error: `Invalid Google Drive ${paramName}.`,
      });
    }
    return next();
  };
}