import express from "express";
import path from "path";
import fs from "fs";
import multer from "multer";
import sharp from "sharp";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;

// Enable JSON parser for potential JSON posts
app.use(express.json());

// Set up direct storage or local path for history database simulation
const HISTORY_FILE = path.join(process.cwd(), "conversion_history.json");

// Helper to read history
function readHistory() {
  try {
    if (!fs.existsSync(HISTORY_FILE)) {
      fs.writeFileSync(HISTORY_FILE, JSON.stringify([], null, 2));
      return [];
    }
    const data = fs.readFileSync(HISTORY_FILE, "utf-8");
    return JSON.parse(data || "[]");
  } catch (error) {
    console.error("Error reading history file:", error);
    return [];
  }
}

// Helper to write history
function writeHistory(history: any[]) {
  try {
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2));
  } catch (error) {
    console.error("Error writing to history file:", error);
  }
}

// Use multer in memory to handle file buffer safely without disk bottlenecks
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024, // Limit to 20MB files
  },
});

// Primary converter endpoint
app.post("/api/convert", upload.single("image"), async (req: any, res) => {
  const file = req.file;
  if (!file) {
    return res.status(400).json({ error: "No image file provided" });
  }

  const quality = parseInt(req.body.quality || "80", 10);
  const lossless = req.body.lossless === "true";
  const keepMetadata = req.body.keepMetadata === "true";
  const resizeWidth = req.body.resizeWidth ? parseInt(req.body.resizeWidth, 10) : undefined;
  const resizeHeight = req.body.resizeHeight ? parseInt(req.body.resizeHeight, 10) : undefined;

  const originalSize = file.size;
  const fileName = file.originalname;
  const fileType = path.extname(fileName).toLowerCase().replace(".", "") || "png";

  const historyId = Math.random().toString(36).substring(2, 11);
  const startTime = Date.now();

  try {
    let pipeline = sharp(file.buffer);

    // Apply resizing if requested
    if (resizeWidth || resizeHeight) {
      pipeline = pipeline.resize({
        width: resizeWidth,
        height: resizeHeight,
        fit: "inside",
        withoutEnlargement: true,
      });
    }

    // Set WebP formatting
    let sharpWebpOptions: sharp.WebpOptions = {
      quality,
      lossless,
      effort: 4, // 0-6 effort speed scale. 4 is balanced
    };

    pipeline = pipeline.webp(sharpWebpOptions);

    // Keep metadata (EXIF/ICC) if toggled
    if (keepMetadata) {
      pipeline = pipeline.withMetadata();
    }

    const convertedBuffer = await pipeline.toBuffer();
    const convertedSize = convertedBuffer.length;

    // Calculate savings
    const savedPercentage = Math.max(0, Math.round(((originalSize - convertedSize) / originalSize) * 100));

    // Append to local database history
    const history = readHistory();
    const historyRecord = {
      id: historyId,
      fileName,
      fileType,
      originalSize,
      convertedSize,
      savedPercentage,
      timestamp: new Date().toISOString(),
      quality,
      lossless,
      status: "completed",
    };
    history.unshift(historyRecord);
    // Maintain a reasonable log size in local simulation (e.g., last 1000 items)
    if (history.length > 1000) {
      history.pop();
    }
    writeHistory(history);

    // Set response headers
    res.setHeader("Content-Type", "image/webp");
    res.setHeader("X-Original-Size", originalSize.toString());
    res.setHeader("X-Converted-Size", convertedSize.toString());
    res.setHeader("X-Saved-Percentage", savedPercentage.toString());
    res.setHeader("X-History-Id", historyId);
    res.setHeader("Content-Disposition", `attachment; filename="${path.parse(fileName).name}.webp"`);

    return res.status(200).send(convertedBuffer);
  } catch (error: any) {
    console.error("Sharp conversion error for file:", fileName, error);

    // Log failure record to history
    const history = readHistory();
    const historyRecord = {
      id: historyId,
      fileName,
      fileType,
      originalSize,
      convertedSize: 0,
      savedPercentage: 0,
      timestamp: new Date().toISOString(),
      quality,
      lossless,
      status: "failed",
    };
    history.unshift(historyRecord);
    writeHistory(history);

    return res.status(500).json({ error: error.message || "Failed to convert image to WebP format." });
  }
});

// Fetch full conversion history logs
app.get("/api/history", (req, res) => {
  const history = readHistory();
  res.json(history);
});

// Delete specific history log or clear all logs
app.delete("/api/history", (req, res) => {
  const { id } = req.query;
  let history = readHistory();

  if (id) {
    history = history.filter((item: any) => item.id !== id);
  } else {
    history = [];
  }

  writeHistory(history);
  res.json({ success: true, message: id ? "Log deleted successfully." : "All logs cleared successfully." });
});

// Fetch detailed aggregated conversion stats (for dashboard metrics)
app.get("/api/stats", (req, res) => {
  const history = readHistory();
  const completed = history.filter((item: any) => item.status === "completed");

  const totalProcessed = history.length;
  const totalOriginalSize = completed.reduce((acc: number, item: any) => acc + item.originalSize, 0);
  const totalConvertedSize = completed.reduce((acc: number, item: any) => acc + item.convertedSize, 0);
  const totalSavedBytes = Math.max(0, totalOriginalSize - totalConvertedSize);

  let averageCompressionRatio = 0;
  if (totalOriginalSize > 0) {
    averageCompressionRatio = Math.round((totalSavedBytes / totalOriginalSize) * 100);
  }

  let successRate = 0;
  if (totalProcessed > 0) {
    successRate = Math.round((completed.length / totalProcessed) * 100);
  }

  res.json({
    totalProcessed,
    totalOriginalSize,
    totalConvertedSize,
    totalSavedBytes,
    averageCompressionRatio,
    successRate,
  });
});

// Dev & Production Setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`WebP Studio Server running on http://localhost:${PORT}`);
  });
}

startServer();
