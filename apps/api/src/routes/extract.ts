import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import mongoose from "mongoose";
import PDFParser from "pdf2json";
import dotenv from "dotenv"
dotenv.config();

const router = Router();

// Initialize the Google AI client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

// Helper function to convert a stream to a buffer
function streamToBuffer(stream: NodeJS.ReadableStream): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    stream.on("data", (chunk) => chunks.push(chunk));
    stream.on("error", reject);
    stream.on("end", () => resolve(Buffer.concat(chunks)));
  });
}

// ✅ CORRECTED helper for parsing PDF buffer into text
async function parsePdf(pdfBuffer: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const pdfParser = new PDFParser(null);

    pdfParser.on("pdfParser_dataError", (errData) => {
      reject(errData.parserError);
    });

    pdfParser.on("pdfParser_dataReady", (pdfData) => {
      // Manually reconstruct the text instead of relying on getRawTextContent()
      let rawText = "";
      for (const page of (pdfData as any).Pages) {
        for (const text of page.Texts) {
          for (const run of text.R) {
            // The text is in run.T and needs to be decoded
            rawText += decodeURIComponent(run.T) + " ";
          }
        }
        rawText += "\n"; // Add a newline after each page
      }
      resolve(rawText);
    });

    pdfParser.parseBuffer(pdfBuffer);
  });
}

router.post("/", async (req, res) => {
  const { fileId, model } = req.body;
  if (!fileId || !model) {
    return res.status(400).json({ error: "fileId and model are required" });
  }

  try {
    const db = mongoose.connection.db;
    if (!db) {
      console.error("Database connection is not available for file upload.");
      return res.status(500).json({ error: "Database service is not ready." });
    }

    const bucket = new mongoose.mongo.GridFSBucket(db, { bucketName: "pdfs" });
    const downloadStream = bucket.openDownloadStream(new mongoose.Types.ObjectId(fileId));
    const pdfBuffer = await streamToBuffer(downloadStream);

    const pdfText = await parsePdf(pdfBuffer);

    console.log("--- Text Sent to AI ---:\n", pdfText, "\n--- End of Text ---");

    if (!pdfText.trim()) {
      throw new Error("Extracted text is empty. The PDF might be image-based or unreadable.");
    }

    let extractedData;

    if (model === "gemini") {
      const modelName = "gemini-2.0-flash";
      const prompt = `
              You are an expert invoice data extraction AI.
              The following text is from a single invoice that may span multiple pages. Your task is to analyze the entire text and return ONE single, aggregated JSON object.

              The JSON object must have this exact structure: { "vendor": { "name": string, "address": string, "taxId": string }, "invoice": { "number": string, "date": string, "currency": string, "subtotal": number, "taxPercent": number, "total": number, "poNumber": string, "poDate": string }, "lineItems": [{ "description": string, "unitPrice": number, "quantity": number, "total": number }] }.

              Key Instructions:
              1. Treat all text as part of ONE invoice and aggregate all data.
              2. For "description", extract only the core product name, excluding taxes, serial numbers, etc.
              3. If a value for any field is not found, use an empty string "" for strings and null for numbers.
              4. Respond ONLY with the raw JSON object, without explanations or markdown.

              Text to analyze:
              ---
              ${pdfText}
              ---
            `;

      const contents = [{ role: "user", parts: [{ text: prompt }] }];
      const generationConfig = { responseMimeType: "application/json" };
      const geminiModel = genAI.getGenerativeModel({ model: modelName, generationConfig });

      const result = await geminiModel.generateContent({ contents });
      const responseText = result.response.text();
      extractedData = JSON.parse(responseText);
    } else {
      return res.status(400).json({ error: "The specified model is not implemented." });
    }

    res.json(extractedData);
  } catch (err: any) {
    console.error("AI extraction failed:", err);
    res.status(500).json({ error: "AI extraction failed", details: err.message });
  }
});

export default router;