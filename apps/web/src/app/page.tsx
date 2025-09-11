"use client";

import { useState, useRef, ChangeEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { toast } from "sonner";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const PdfViewer = dynamic(() => import("@/components/PdfViewer"), {
  ssr: false,
  loading: () => <p className="font-semibold">Loading PDF Viewer...</p>,
});

// Type Definitions
type LineItem = {
  description: string;
  unitPrice: number | null;
  quantity: number | null;
  total: number | null;
};

type InvoiceData = {
  vendor: { name: string; address?: string; taxId?: string };
  invoice: {
    number: string;
    date: string;
    currency?: string;
    subtotal?: number | null;
    taxPercent?: number | null;
    total: number | null;
    poNumber?: string;
    poDate?: string;
  };
  lineItems: LineItem[];
};

type UploadResponse = { message: string; fileId: string; fileName: string };

export default function HomePage() {
  // State Management
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadResponse, setUploadResponse] = useState<UploadResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractedInvoices, setExtractedInvoices] = useState<InvoiceData[]>([]);
  const [selectedInvoiceIndex, setSelectedInvoiceIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Event Handlers
  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setUploadResponse(null);
      setExtractedInvoices([]);
      setSelectedInvoiceIndex(null);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setIsLoading(true);
    setExtractedInvoices([]);
    setSelectedInvoiceIndex(null);
    const formData = new FormData();
    formData.append("file", selectedFile);
    try {
      const response = await fetch("http://localhost:4000/upload", {
        method: "POST",
        body: formData,
      });
      const data: UploadResponse = await response.json();
      if (!response.ok) throw new Error(data.message || "Upload failed");
      setUploadResponse(data);
      toast.success(data.message);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExtract = async (model: 'gemini' | 'groq') => {
    if (!uploadResponse?.fileId) return;
    setIsExtracting(true);
    setExtractedInvoices([]);
    setSelectedInvoiceIndex(null);
    try {
      const response = await fetch("http://localhost:4000/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileId: uploadResponse.fileId, model: model }),
      });
      const data: InvoiceData[] = await response.json();
      if (!response.ok) throw new Error((data as any).error || "Extraction failed");
      const invoicesArray = Array.isArray(data) ? data : [data];
      setExtractedInvoices(invoicesArray);
      // setExtractedInvoices(data);
      toast.success(`Successfully extracted ${invoicesArray.length} invoice(s) using ${model}.`);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleSaveAll = async () => {
    if (!uploadResponse || extractedInvoices.length === 0) return;
    try {
      const response = await fetch("http://localhost:4000/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileId: uploadResponse.fileId,
          fileName: uploadResponse.fileName,
          invoices: extractedInvoices,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to save.");
      toast.success(data.message);
      setExtractedInvoices([]);
      setSelectedInvoiceIndex(null);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleInvoiceChange = (field: string, value: string | number) => {
    if (selectedInvoiceIndex === null) return;

    const updatedInvoices = JSON.parse(JSON.stringify(extractedInvoices));
    const invoiceToUpdate = updatedInvoices[selectedInvoiceIndex];
    const keys = field.split('.');

    if (keys.length === 2) {
      let finalValue: string | number | null = value;
      if (typeof (invoiceToUpdate[keys[0]] as any)[keys[1]] === 'number') {
        finalValue = value === '' ? null : parseFloat(value as string);
      }
      (invoiceToUpdate[keys[0]] as any)[keys[1]] = finalValue;
    }
    
    setExtractedInvoices(updatedInvoices);
  };

  const selectedInvoice = selectedInvoiceIndex !== null ? extractedInvoices[selectedInvoiceIndex] : null;

  return (
    <main className="h-screen w-screen p-4">
      <ResizablePanelGroup direction="horizontal" className="h-full w-full rounded-lg border">
        
        {/* Left Panel: PDF Viewer */}
        <ResizablePanel defaultSize={50}>
          {uploadResponse?.fileId ? (
            <PdfViewer fileId={uploadResponse.fileId} />
          ) : (
            <div className="flex h-full items-center justify-center p-2">
              <span className="font-semibold">Upload a PDF to view it here</span>
            </div>
          )}
        </ResizablePanel>

        <ResizableHandle withHandle />

        {/* Right Panel: Invoice Form & Actions */}
        <ResizablePanel defaultSize={50}>
          <div className="flex h-full flex-col gap-4 p-6 overflow-y-auto">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-semibold">Invoice Processor</h2>
              <Button variant="outline" asChild>
                <Link href="/invoices">View All Invoices</Link>
              </Button>
            </div>

            <div className="flex items-center gap-4">
              <Input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".pdf" />
              <Button onClick={() => fileInputRef.current?.click()}>Choose PDF</Button>
              {selectedFile && <p className="text-sm text-gray-500 truncate">{selectedFile.name}</p>}
            </div>
            
            <Button onClick={handleUpload} disabled={!selectedFile || isLoading} className="w-full">
              {isLoading ? "Uploading..." : "1. Upload PDF"}
            </Button>
            
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => handleExtract('gemini')} disabled={!uploadResponse?.fileId || isExtracting}>
                {isExtracting ? "Extracting..." : "Extract with Gemini"}
              </Button>
              <Button onClick={() => handleExtract('groq')} disabled={!uploadResponse?.fileId || isExtracting}>
                {isExtracting ? "Extracting..." : "Extract with Groq"}
              </Button>
            </div>

            <hr className="my-2" />
            
            {extractedInvoices.length > 0 && (
              <>
                {selectedInvoice ? (
                  // Detail View: Editable Form
                  <div>
                    <Button variant="outline" onClick={() => setSelectedInvoiceIndex(null)} className="mb-4">
                      ← Back to Summary
                    </Button>
                    <div className="space-y-6 mt-4">
                      <div>
                        <h3 className="text-lg font-medium">Vendor</h3>
                        <div className="mt-2 space-y-2">
                          <Label>Name</Label>
                          <Input value={selectedInvoice.vendor.name || ""} onChange={(e) => handleInvoiceChange('vendor.name', e.target.value)} />
                          <Label>Address</Label>
                          <Input value={selectedInvoice.vendor.address || ""} onChange={(e) => handleInvoiceChange('vendor.address', e.target.value)} />
                          <Label>Tax ID</Label>
                          <Input value={selectedInvoice.vendor.taxId || ""} onChange={(e) => handleInvoiceChange('vendor.taxId', e.target.value)} />
                        </div>
                      </div>
                      <div>
                        <h3 className="text-lg font-medium">Invoice</h3>
                        <div className="mt-2 grid grid-cols-2 gap-4">
                          <div><Label>Number</Label><Input value={selectedInvoice.invoice.number || ""} onChange={(e) => handleInvoiceChange('invoice.number', e.target.value)} /></div>
                          <div><Label>Date</Label><Input value={selectedInvoice.invoice.date || ""} onChange={(e) => handleInvoiceChange('invoice.date', e.target.value)} /></div>
                          <div><Label>PO Number</Label><Input value={selectedInvoice.invoice.poNumber || ""} onChange={(e) => handleInvoiceChange('invoice.poNumber', e.target.value)} /></div>
                          <div><Label>Currency</Label><Input value={selectedInvoice.invoice.currency || ""} onChange={(e) => handleInvoiceChange('invoice.currency', e.target.value)} /></div>
                          <div><Label>Subtotal</Label><Input type="number" value={selectedInvoice.invoice.subtotal ?? ''} onChange={(e) => handleInvoiceChange('invoice.subtotal', e.target.value)} /></div>
                          <div><Label>Tax Percent (%)</Label><Input type="number" value={selectedInvoice.invoice.taxPercent ?? ''} onChange={(e) => handleInvoiceChange('invoice.taxPercent', e.target.value)} /></div>
                          <div><Label>Total</Label><Input type="number" value={selectedInvoice.invoice.total ?? ''} onChange={(e) => handleInvoiceChange('invoice.total', e.target.value)} /></div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  // Summary View: Table of Invoices
                  <div>
                    <h3 className="text-lg font-medium">Extracted Invoices ({extractedInvoices.length})</h3>
                    <Table className="mt-2">
                      <TableHeader>
                        <TableRow>
                          <TableHead>Vendor</TableHead>
                          <TableHead>Invoice #</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {extractedInvoices.map((invoice, index) => (
                          <TableRow key={index} onClick={() => setSelectedInvoiceIndex(index)} className="cursor-pointer hover:bg-gray-100">
                            <TableCell>{invoice.vendor.name}</TableCell>
                            <TableCell>{invoice.invoice.number}</TableCell>
                            <TableCell className="text-right">{invoice.invoice.total}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    <Button onClick={handleSaveAll} className="w-full mt-4">Save All Invoices</Button>
                  </div>
                )}
              </>
            )}
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </main>
  );
} 