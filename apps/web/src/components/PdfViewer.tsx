"use client";

import { useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { Button } from '@/components/ui/button';


// 1. CORRECTED: Point to the required pdf.js worker file
pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;

// 2. CORRECTED: Use the recommended CSS import paths for the text and annotation layers
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

type PdfViewerProps = {
  fileId: string;
};

export default function PdfViewer({ fileId }: PdfViewerProps) {
  // 1. NEW STATE: for tracking page number and scale (zoom)
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.5);

  function onDocumentLoadSuccess({ numPages }: { numPages: number }): void {
    setNumPages(numPages);
    setPageNumber(1); // Reset to the first page on new document load
  }

  // 2. NEW FUNCTIONS: to handle navigation and zoom
  function goToPrevPage() {
    setPageNumber((prevPageNumber) => Math.max(prevPageNumber - 1, 1));
  }

  function goToNextPage() {
    setPageNumber((prevPageNumber) => 
      numPages ? Math.min(prevPageNumber + 1, numPages) : prevPageNumber
    );
  }

  function zoomIn() {
    setScale((prevScale) => prevScale + 0.1);
  }
  
  function zoomOut() {
    setScale((prevScale) => Math.max(prevScale - 0.1, 0.5));
  }

  const pdfUrl = `http://localhost:4000/upload/${fileId}`;

  return (
    <div className="h-full w-full flex flex-col items-center bg-gray-100">
      {/* 3. NEW UI: The control bar */}
      <div className="flex items-center justify-center gap-2 p-2 bg-white border-b w-full sticky top-0 z-10">
        <Button onClick={goToPrevPage} disabled={pageNumber <= 1}>
          Previous
        </Button>
        <span className="text-sm font-medium">
          Page {pageNumber} of {numPages || '--'}
        </span>
        <Button onClick={goToNextPage} disabled={pageNumber >= (numPages || 0)}>
          Next
        </Button>
        <div className="w-px h-6 bg-gray-300 mx-2"></div>
        <Button onClick={zoomOut}>Zoom -</Button>
        <Button onClick={zoomIn}>Zoom +</Button>
        <span className="text-sm font-medium">{(scale * 100).toFixed(0)}%</span>
      </div>

      {/* The PDF Document Viewer */}
      <div className="flex-grow w-full overflow-auto flex justify-center p-4">
        <Document
          file={pdfUrl}
          onLoadSuccess={onDocumentLoadSuccess}
          onLoadError={(error) => console.error("PDF Load Error:", error)}
          loading={<p className="text-gray-500">Loading PDF...</p>}
        >
          {/* 4. UPDATED: Render only the current page and pass the scale prop */}
          <Page pageNumber={pageNumber} scale={scale} />
        </Document>
      </div>
    </div>
  );
}