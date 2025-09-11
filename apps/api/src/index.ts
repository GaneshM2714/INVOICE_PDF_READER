import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";

import uploadRoutes from "./routes/upload.js";
import extractRoutes from "./routes/extract.js";
import invoiceRoutes from "./routes/invoices.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.use("/upload", uploadRoutes);
app.use("/extract", extractRoutes);
app.use("/invoices", invoiceRoutes);

const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGODB_URI || "";

mongoose
  .connect(MONGO_URI)
  .then(() => {
    app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
  })
  .catch((err) => console.error("MongoDB connection error:", err));
