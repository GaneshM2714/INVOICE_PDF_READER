import mongoose, { Schema, Document } from "mongoose";

export interface IFileDocument extends Document {
  fileId: string; // The ID from GridFS
  fileName: string;
  createdAt: Date;
  updatedAt: Date;
}

const FileDocumentSchema = new Schema<IFileDocument>(
  {
    fileId: { type: String, required: true, unique: true },
    fileName: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model<IFileDocument>("FileDocument", FileDocumentSchema);