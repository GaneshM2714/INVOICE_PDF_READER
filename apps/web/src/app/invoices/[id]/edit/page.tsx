"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import Link from "next/link";

// Using a partial type because we don't need everything for the form
type InvoiceData = {
    vendor: { name: string; address?: string; taxId?: string };
    invoice: { number: string; date: string; total: number | null };
};

export default function EditInvoicePage() {
    const router = useRouter();
    const params = useParams();
    const { id } = params;

    const [invoice, setInvoice] = useState<InvoiceData | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (id) {
            fetch(`http://localhost:4000/invoices/${id}`)
                .then(res => res.json())
                .then(data => {
                    setInvoice(data);
                    setIsLoading(false);
                })
                .catch(err => {
                    toast.error("Failed to fetch invoice data.");
                    setIsLoading(false);
                });
        }
    }, [id]);

    const handleInputChange = (field: string, value: string) => {
        if (!invoice) return;
        const keys = field.split('.');
        // A simple deep copy for state update
        const newInvoice = JSON.parse(JSON.stringify(invoice)); 
        if (keys.length === 2) {
            (newInvoice[keys[0] as keyof InvoiceData] as any)[keys[1]] = value;
        }
        setInvoice(newInvoice);
    };

    const handleUpdate = async () => {
        if (!id || !invoice) return;
        try {
            const response = await fetch(`http://localhost:4000/invoices/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(invoice),
            });
            const data = await response.json();
            if(!response.ok) throw new Error(data.error || "Failed to update.");
            
            toast.success("Invoice updated successfully!");
            router.push("/invoices"); // Navigate back to the list
        } catch (err: any) {
            toast.error(err.message);
        }
    };
    
    if (isLoading) return <div className="p-8">Loading...</div>;
    if (!invoice) return <div className="p-8">Invoice not found.</div>;

    return (
        <main className="container mx-auto p-8 max-w-2xl">
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-3xl font-bold">Edit Invoice</h1>
                <Button variant="outline" asChild>
                    <Link href="/invoices">← Back to List</Link>
                </Button>
            </div>
            <div className="space-y-4">
                <div>
                    <Label>Vendor Name</Label>
                    <Input value={invoice.vendor.name || ""} onChange={(e) => handleInputChange('vendor.name', e.target.value)} />
                </div>
                <div>
                    <Label>Invoice Number</Label>
                    <Input value={invoice.invoice.number || ""} onChange={(e) => handleInputChange('invoice.number', e.target.value)} />
                </div>
                <div>
                    <Label>Total</Label>
                    <Input type="number" value={invoice.invoice.total || ""} onChange={(e) => handleInputChange('invoice.total', e.target.value)} />
                </div>
                <Button onClick={handleUpdate} className="w-full">Save Changes</Button>
            </div>
        </main>
    );
}