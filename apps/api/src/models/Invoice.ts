import mongoose, { Schema, Document } from "mongoose";

// This interface is correct
interface LineItem {
  description: string;
  unitPrice: number | null;
  quantity: number | null;
  total: number | null;
}

// This is the interface that needs to be updated
export interface IInvoice extends Document {
  documentId: mongoose.Types.ObjectId;
  vendor: {
    name: string;
    address?: string;
    taxId?: string; // <-- ADDED
  };
  invoice: {
    number: string;
    date: string;
    currency?: string; // <-- ADDED
    subtotal?: number | null; // <-- ADDED
    taxPercent?: number | null; // <-- ADDED
    total: number | null;
    poNumber?: string; // <-- ADDED
    poDate?: string; // <-- ADDED
    lineItems: LineItem[];
  };
  createdAt: Date;
  updatedAt: Date;
}

const LineItemSchema = new Schema<LineItem>({
  description: String,
  unitPrice: Number,
  quantity: Number,
  total: Number,
});

// This schema definition is correct and complete
const InvoiceSchema = new Schema<IInvoice>(
  {
    documentId: {
      type: Schema.Types.ObjectId,
      ref: "FileDocument",
      required: true,
    },
    vendor: {
      name: { type: String, required: true },
      address: String,
      taxId: String,
    },
    invoice: {
      number: { type: String, required: true },
      date: { type: String, required: true },
      currency: String,
      subtotal: Number,
      taxPercent: Number,
      total: Number,
      poNumber: String,
      poDate: String,
      lineItems: [LineItemSchema],
    },
  },
  { timestamps: true }
);

export default mongoose.model<IInvoice>("Invoice", InvoiceSchema);