import { describe, it } from "node:test";
import assert from "node:assert/strict";

import sanitizeSheetCellValue from "../utils/sanitizeSheetCellValue.js";
import {
  sanitizeDriveFolderPath,
  sanitizeDriveFilePath,
} from "../utils/sanitizeDrivePath.js";
import {
  validateCellCoordinate,
  validateColLetter,
  validatePositiveInt,
  validateNonNegativeInt,
  validateNonEmptyText,
  escapeSheetTabName,
} from "../utils/validateSheetParams.js";
import { sendErrorResponse } from "../utils/sendErrorResponse.js";
import { validateDriveId } from "../middleware/validateDriveId.js";

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe("validateDriveId middleware", () => {
  it("allows valid Google Drive IDs", () => {
    const middleware = validateDriveId("folderId");
    const req = {
      params: { folderId: "1TrsDRv-aoCxPLzCp0ma6JlwamJPT13JuKuIda-5Uvdg" },
    };
    const res = createMockRes();
    let nextCalled = false;

    middleware(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
  });

  it("rejects Drive query injection attempts with 400", () => {
    const middleware = validateDriveId("folderId");
    const req = { params: { folderId: "' or '1'='1" } };
    const res = createMockRes();
    let nextCalled = false;

    middleware(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 400);
    assert.match(res.body.error, /Invalid Google Drive folderId/i);
  });

  it("rejects missing or overly long Drive IDs with 400", () => {
    const middleware = validateDriveId("fileId");

    for (const badId of [
      "",
      "a".repeat(129),
      "folder/with/slash",
      "id with spaces",
    ]) {
      const req = { params: { fileId: badId } };
      const res = createMockRes();
      let nextCalled = false;

      middleware(req, res, () => {
        nextCalled = true;
      });

      assert.equal(nextCalled, false);
      assert.equal(res.statusCode, 400);
    }
  });
});

describe("sanitizeDrivePath utilities", () => {
  it("normalizes Windows backslashes and strips dot/traversal segments", () => {
    assert.equal(
      sanitizeDriveFolderPath("SitePhotos\\Before\\..\\After\\."),
      "SitePhotos/Before/After",
    );
    assert.equal(
      sanitizeDriveFolderPath("../../OtherRegion/Folder"),
      "OtherRegion/Folder",
    );
  });

  it("strips control characters from folder and file paths", () => {
    const result = sanitizeDriveFilePath(
      "Folder\x00Name\\Sub\nDir\\photo\x7f.jpg",
    );
    assert.equal(result.dirPath, "FolderName/SubDir");
    assert.equal(result.fileName, "photo.jpg");
  });

  it("enforces the 10-level maximum folder depth", () => {
    const tenLevels = Array.from({ length: 10 }, (_, i) => `L${i + 1}`).join(
      "/",
    );
    assert.equal(sanitizeDriveFolderPath(tenLevels), tenLevels);

    const elevenLevels = Array.from({ length: 11 }, (_, i) => `L${i + 1}`).join(
      "/",
    );
    assert.throws(
      () => sanitizeDriveFolderPath(elevenLevels),
      (err) =>
        err.statusCode === 400 && /maximum depth of 10/i.test(err.message),
    );

    assert.throws(
      () => sanitizeDriveFilePath(`${elevenLevels}/photo.jpg`),
      (err) =>
        err.statusCode === 400 && /maximum depth of 10/i.test(err.message),
    );
  });

  it("falls back safely when relativePath has only dots or slashes", () => {
    const result = sanitizeDriveFilePath("../../.", "fallback.pdf");
    assert.equal(result.dirPath, "");
    assert.equal(result.fileName, "fallback.pdf");
  });
});

describe("validateSheetParams utilities", () => {
  it("validates single-cell coordinates and rejects ranges/invalid values", () => {
    assert.equal(validateCellCoordinate(" b2 "), "B2");
    assert.equal(validateCellCoordinate("AA120"), "AA120");

    for (const badCell of ["A1:Z99", "A0", "123", "AAAA1", "", null]) {
      assert.throws(
        () => validateCellCoordinate(badCell),
        (err) => err.statusCode === 400,
      );
    }
  });

  it("validates column letters and rejects coordinates or injection payloads", () => {
    assert.equal(validateColLetter(" ae "), "AE");
    for (const badCol of ["A1", "A1:Z99", "ABCD", "", 42]) {
      assert.throws(
        () => validateColLetter(badCol),
        (err) => err.statusCode === 400,
      );
    }
  });

  it("validates positive and non-negative integers", () => {
    assert.equal(validatePositiveInt("5", "sheetRowNumber"), 5);
    assert.equal(validateNonNegativeInt(0, "sheetId"), 0);

    for (const badPos of [0, -1, "abc", "", null, 1.5]) {
      assert.throws(
        () => validatePositiveInt(badPos, "sheetRowNumber"),
        (err) => err.statusCode === 400,
      );
    }

    for (const badNonNeg of [-1, "abc", "", null, 2.5]) {
      assert.throws(
        () => validateNonNegativeInt(badNonNeg, "sheetId"),
        (err) => err.statusCode === 400,
      );
    }
  });

  it("validates non-empty text and escapes single quotes in tab names", () => {
    assert.equal(validateNonEmptyText("  hello  ", "comment"), "hello");
    for (const badText of ["", "   ", null, 123]) {
      assert.throws(
        () => validateNonEmptyText(badText, "comment"),
        (err) => err.statusCode === 400,
      );
    }

    assert.equal(escapeSheetTabName("Manager's Notes"), "Manager''s Notes");
  });
});

describe("sanitizeSheetCellValue utility", () => {
  it("leaves normal text unchanged", () => {
    assert.equal(
      sanitizeSheetCellValue("Completed on site"),
      "Completed on site",
    );
  });

  it("neutralizes spreadsheet formula injection prefixes", () => {
    for (const payload of ["=SUM(A1:A10)", "+cmd|' /C calc'!A0", "@SUM(1+1)"]) {
      const sanitized = sanitizeSheetCellValue(payload);
      assert.notEqual(sanitized, payload);
    }
  });
});

describe("sendErrorResponse utility", () => {
  it("hides 500 error details in production", () => {
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      const res = createMockRes();
      sendErrorResponse(
        res,
        new Error("SECRET_INTERNAL_CRASH"),
        "Failed to fetch sheet data.",
      );
      assert.equal(res.statusCode, 500);
      assert.deepEqual(res.body, { error: "Failed to fetch sheet data." });
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });

  it("returns specific 4xx error messages even in production", () => {
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      const res = createMockRes();
      const err = new Error("Invalid cell coordinate.");
      err.statusCode = 400;
      sendErrorResponse(res, err, "Generic fallback.");
      assert.equal(res.statusCode, 400);
      assert.deepEqual(res.body, { error: "Invalid cell coordinate." });
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });

  it("exposes 500 error details in development for debugging", () => {
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "development";
    try {
      const res = createMockRes();
      sendErrorResponse(
        res,
        new Error("Detailed dev error"),
        "Generic fallback.",
      );
      assert.equal(res.statusCode, 500);
      assert.deepEqual(res.body, { error: "Detailed dev error" });
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });
});
