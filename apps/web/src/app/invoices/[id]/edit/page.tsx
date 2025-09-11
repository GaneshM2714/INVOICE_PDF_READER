"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type InvoiceData = {
    vendor: { name?: string; address?: string; taxId?: string };
    invoice: { number?: string; date?: string; total: number | null; [key: string]: any };
    [key: string]: any;
};

export default function EditInvoicePage() {
    const router = useRouter();
    const params = useParams();
    const { id } = params;

    const [invoice, setInvoice] = useState<InvoiceData | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (id) {
            setIsLoading(true);
            fetch(`http://localhost:4000/invoices/${id}`)
                .then(res => res.json())
                .then(data => {
                    if (data.error) throw new Error(data.error);
                    setInvoice(data);
                })
                .catch((err) => toast.error(`Failed to fetch invoice: ${err.message}`))
                .finally(() => setIsLoading(false));
        }
    }, [id]);

    const handleInputChange = (field: string, value: string) => {
        if (!invoice) return;
        const keys = field.split('.');
        const newInvoice = JSON.parse(JSON.stringify(invoice));
        
        if (keys.length === 2) {
            (newInvoice[keys[0]] as any)[keys[1]] = value;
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
            router.push("/invoices");
        } catch (err: any) {
            toast.error(err.message);
        }
    };
    
    if (isLoading) return <div className="p-8 text-center">Loading invoice data...</div>;
    if (!invoice) return <div className="p-8 text-center">Invoice not found.</div>;

    return (
        <main className="container mx-auto p-8 max-w-2xl">
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-3xl font-bold">Edit Invoice</h1>
                <Button variant="outline" asChild>
                    <Link href="/invoices">← Cancel</Link>
                </Button>
            </div>
            <div className="space-y-6">
                <div>
                    <h3 className="text-lg font-medium">Vendor</h3>
                    <div className="mt-2 space-y-2">
                        {/* ✅ FIX: Added htmlFor and id */}
                        <Label htmlFor="vendorName">Name</Label>
                        <Input id="vendorName" value={invoice.vendor?.name || ""} onChange={(e) => handleInputChange('vendor.name', e.target.value)} />
                        
                        <Label htmlFor="vendorAddress">Address</Label>
                        <Input id="vendorAddress" value={invoice.vendor?.address || ""} onChange={(e) => handleInputChange('vendor.address', e.target.value)} />
                    </div>
                </div>
                <div>
                    <h3 className="text-lg font-medium">Invoice Details</h3>
                    <div className="mt-2 grid grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="invoiceNumber">Number</Label>
                            <Input id="invoiceNumber" value={invoice.invoice?.number || ""} onChange={(e) => handleInputChange('invoice.number', e.target.value)} />
                        </div>
                        <div>
                            <Label htmlFor="invoiceDate">Date</Label>
                            <Input id="invoiceDate" value={invoice.invoice?.date || ""} onChange={(e) => handleInputChange('invoice.date', e.target.value)} />
                        </div>
                        <div>
                            <Label htmlFor="invoiceTotal">Total</Label>
                            <Input id="invoiceTotal" type="number" value={invoice.invoice?.total ?? ""} onChange={(e) => handleInputChange('invoice.total', e.target.value)} />
                        </div>
                    </div>
                </div>
                <Button onClick={handleUpdate} className="w-full">Save Changes</Button>
            </div>
        </main>
    );
}