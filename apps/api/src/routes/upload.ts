import { Router } from "express";
import multer from "multer";
import mongoose from "mongoose";
import crypto from "crypto";

const router = Router();

// Multer config: keep file in memory, max size 25 MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

// POST /upload
router.post("/", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file was uploaded." });
  }

  const db = mongoose.connection.db;
  if (!db) {
    console.error("Database connection is not available for file upload.");
    return res.status(500).json({ error: "Database service is not ready." });
  }

  try {
    // 1. Compute SHA-256 hash of the file content
    const hash = crypto
      .createHash("sha256")
      .update(req.file.buffer)
      .digest("hex");

    // 2. Check if a file with the same hash already exists
    const existing = await db.collection("pdfs.files").findOne({
      "metadata.hash": hash,
    });

    if (existing) {
      return res.status(200).json({
        message: "File already exists (duplicate skipped).",
        fileId: existing._id,
        fileName: existing.filename,
      });
    }

    // 3. Upload to GridFS if not a duplicate
    const bucket = new mongoose.mongo.GridFSBucket(db, {
      bucketName: "pdfs",
    });

    const uploadStream = bucket.openUploadStream(req.file.originalname, {
      contentType: req.file.mimetype,
      metadata: { hash }, // Store the hash in metadata for future checks
    });

    await new Promise((resolve, reject) => {
      uploadStream.on("finish", resolve);
      uploadStream.on("error", (err) => reject(err));
      uploadStream.end(req.file?.buffer);
    });

    // 4. Respond with new file details
    res.status(201).json({
      message: "File uploaded successfully.",
      fileId: uploadStream.id,
      fileName: req.file.originalname,
    });
  } catch (err) {
    console.error("GridFS upload failed:", err);
    res.status(500).json({ error: "File upload failed due to a server error." });
  }
});

//
// ... your other imports and POST route should be above this ...
//

// GET /upload/:id -> streams a file from GridFS for viewing
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: "Invalid file ID format." });
    }

    const db = mongoose.connection.db;
    if (!db) {
      return res.status(500).json({ error: "Database service is not ready." });
    }

    const bucket = new mongoose.mongo.GridFSBucket(db, {
      bucketName: "pdfs",
    });

    const fileId = new mongoose.Types.ObjectId(req.params.id);

    const file = await db.collection("pdfs.files").findOne({ _id: fileId });
    if (!file) {
      return res.status(404).json({ error: "File not found." });
    }

    // ✅ CORRECT: Only set the Content-Type header.
    // This tells the browser what kind of file it is but lets it decide how to handle it.
    res.setHeader("Content-Type", file.contentType || "application/pdf");

    // ❌ REMOVED: Do NOT set the Content-Disposition header.
    // The line below is what forces the download.
    // res.setHeader("Content-Disposition", `attachment; filename="${file.filename}"`);

    const downloadStream = bucket.openDownloadStream(fileId);
    downloadStream.pipe(res);

  } catch (err) {
    console.error("File download failed:", err);
    res.status(500).json({ error: "Failed to download file." });
  }
});


export default router;