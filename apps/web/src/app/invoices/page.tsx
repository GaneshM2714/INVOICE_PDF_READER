"use client";

import { useState, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// ... (Invoice type definition is the same)
type Invoice = {
  _id: string;
  vendor: { name: string };
  invoice: { number: string; date: string; total: number };
  createdAt: string;
};

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // 1. NEW STATE: To manage the confirmation dialog
  const [invoiceToDelete, setInvoiceToDelete] = useState<Invoice | null>(null);

  const fetchInvoices = async (query: string) => {
    // ... (This function remains the same)
    setIsLoading(true);
    try {
      const url = query ? `http://localhost:4000/invoices?q=${query}` : "http://localhost:4000/invoices";
      const response = await fetch(url);
      const data = await response.json();
      if (!response.ok) throw new Error("Failed to fetch invoices.");
      setInvoices(data);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => { fetchInvoices(searchQuery); }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => { fetchInvoices(""); }, []);

  // 2. NEW FUNCTION: To handle the actual deletion
  const handleDelete = async () => {
    if (!invoiceToDelete) return;

    try {
      const response = await fetch(`http://localhost:4000/invoices/${invoiceToDelete._id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to delete invoice.");

      // Update the UI instantly by removing the deleted invoice from the state
      setInvoices(invoices.filter((inv) => inv._id !== invoiceToDelete._id));
      toast.success("Invoice deleted successfully.");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setInvoiceToDelete(null); // Close the dialog
    }
  };

  return (
    <>
      <main className="container mx-auto p-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold">All Invoices</h1>
          <Button asChild><Link href="/">← Back to Upload</Link></Button>
        </div>
        <div className="mb-4">
          <Input placeholder="Search..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="max-w-sm" />
        </div>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vendor</TableHead>
                <TableHead>Invoice #</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (<TableRow><TableCell colSpan={5} className="text-center">Loading...</TableCell></TableRow>)
                : invoices.length > 0 ? (
                  invoices.map((invoice) => (
                    <TableRow key={invoice._id}>
                      <TableCell className="font-medium">{invoice.vendor.name}</TableCell>
                      <TableCell>{invoice.invoice.number}</TableCell>
                      <TableCell>{new Date(invoice.invoice.date).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">${invoice.invoice.total?.toFixed(2)}</TableCell>
                      <TableCell className="text-center space-x-2">
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/invoices/${invoice._id}/edit`}>Edit</Link>
                        </Button>                      
                        <Button variant="destructive" size="sm" onClick={() => setInvoiceToDelete(invoice)}>Delete</Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (<TableRow><TableCell colSpan={5} className="text-center">No invoices found.</TableCell></TableRow>)}
            </TableBody>
          </Table>
        </div>
      </main>

      {/* 4. NEW: The confirmation dialog component */}
      <AlertDialog open={!!invoiceToDelete} onOpenChange={() => setInvoiceToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the invoice
              for <span className="font-medium">{invoiceToDelete?.vendor.name}</span> (Invoice #{invoiceToDelete?.invoice.number}).
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Continue</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}