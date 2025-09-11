import { Router } from "express";
import Invoice from "../models/Invoice.js"; // Remember the .js extension
import FileDocument from "../models/FileDocument.js"; // <-- Import new model

const router = Router();

// GET /invoices?q=search
router.get("/", async (req, res) => {
  const q = req.query.q as string;
  const filter = q
    ? { $or: [{ "vendor.name": new RegExp(q, "i") }, { "invoice.number": new RegExp(q, "i") }] }
    : {};
  const invoices = await Invoice.find(filter).sort({ createdAt: -1 });
  res.json(invoices);
});

// GET /invoices/:id
router.get("/:id", async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) return res.status(404).json({ error: "Invoice not found" });
  res.json(invoice);
});

// POST /invoices
router.post("/", async (req, res) => {
  try {
    const { fileId, fileName, invoices } = req.body;

    if (!fileId || !fileName || !invoices || !Array.isArray(invoices)) {
      return res.status(400).json({ error: "Missing required fields: fileId, fileName, and an array of invoices." });
    }

    // 1. Create the parent FileDocument record
    // We use findOneAndUpdate with 'upsert' to avoid creating duplicate documents for the same file
    const parentDocument = await FileDocument.findOneAndUpdate(
      { fileId: fileId },
      { fileName: fileName },
      { new: true, upsert: true } // Upsert: create if it doesn't exist, update if it does
    );

    // 2. Prepare all invoice records with the parent document's ID
    const invoicesToSave = invoices.map((invoice: any) => ({
      ...invoice,
      documentId: parentDocument._id, // Link each invoice to the parent
    }));

    // 3. Save all new invoices to the database in one go
    const savedInvoices = await Invoice.insertMany(invoicesToSave);

    res.status(201).json({
      message: `${savedInvoices.length} invoices saved successfully.`,
      document: parentDocument,
      invoices: savedInvoices,
    });
  } catch (error) {
    console.error("Failed to save invoices:", error);
    res.status(500).json({ error: "Failed to save invoices." });
  }
});

// PUT /invoices/:id
router.put("/:id", async (req, res) => {
  const invoice = await Invoice.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!invoice) return res.status(404).json({ error: "Invoice not found" });
  res.json(invoice);
});

// DELETE /invoices/:id
router.delete("/:id", async (req, res) => {
  const invoice = await Invoice.findByIdAndDelete(req.params.id);
  if (!invoice) return res.status(404).json({ error: "Invoice not found" });
  res.json({ success: true, message: "Invoice deleted successfully." });
});

export default router;