````markdown
# 📘 API Documentation (apps/api)

This document provides instructions for testing the API endpoints.

**Base URL (local):**
`http://localhost:4000`

**Base URL (production):**
`https://<project-name>-api.vercel.app`

---

## Endpoints

### 1. Upload PDF 📤

Uploads a PDF file (maximum 25 MB) to be processed.

- **Endpoint:** `POST /upload`
- **Content-Type:** `multipart/form-data`

<details>
<summary>Request Body</summary>

-   `file`: The PDF file to be uploaded.

</details>

<details>
<summary>Success Response (200 OK)</summary>

```json
{
  "fileId": "650ab12c9b5c2f1a4a89b2d1",
  "fileName": "invoice123.pdf"
}
````

\</details\>

-----

### 2\. Extract with AI 🤖

Extracts structured invoice data from a previously uploaded PDF using either Gemini or Groq.

  - **Endpoint:** `POST /extract`
  - **Content-Type:** `application/json`

\<details\>
\<summary\>Request Body\</summary\>

```json
{
  "fileId": "650ab12c9b5c2f1a4a89b2d1",
  "model": "gemini"
}
```

\</details\>

\<details\>
\<summary\>Success Response (200 OK)\</summary\>

```json
{
  "fileId": "650ab12c9b5c2f1a4a89b2d1",
  "fileName": "invoice123.pdf",
  "vendor": {
    "name": "Acme Corp",
    "address": "123 Main St, NY",
    "taxId": "TAX12345"
  },
  "invoice": {
    "number": "INV-2023-001",
    "date": "2023-09-10",
    "currency": "USD",
    "subtotal": 1000,
    "taxPercent": 10,
    "total": 1100,
    "poNumber": "PO-88",
    "poDate": "2023-09-01",
    "lineItems": [
      { "description": "Product A", "unitPrice": 500, "quantity": 1, "total": 500 },
      { "description": "Product B", "unitPrice": 250, "quantity": 2, "total": 500 }
    ]
  },
  "createdAt": "2023-09-10T10:30:00.000Z"
}
```

\</details\>

-----

### 3\. List Invoices 📄

Retrieves a list of all saved invoices, sorted with the newest first. Supports a basic text search via a query parameter.

  - **Endpoint:** `GET /invoices`
  - **Query Parameter:** `?q=<search_term>` (optional)

\<details\>
\<summary\>Example Request\</summary\>

`GET /invoices?q=Acme`

\</details\>

\<details\>
\<summary\>Success Response (200 OK)\</summary\>

```json
[
  {
    "_id": "650ab23d9b5c2f1a4a89b2d3",
    "fileId": "650ab12c9b5c2f1a4a89b2d1",
    "fileName": "invoice123.pdf",
    "vendor": { "name": "Acme Corp", "address": "123 Main St", "taxId": "TAX12345" },
    "invoice": {
      "number": "INV-2023-001",
      "date": "2023-09-10",
      "currency": "USD",
      "total": 1100,
      "lineItems": [...]
    },
    "createdAt": "2023-09-10T10:30:00.000Z"
  }
]
```

\</details\>

-----

### 4\. Get Single Invoice 📄

Retrieves a single invoice by its unique ID.

  - **Endpoint:** `GET /invoices/:id`

\<details\>
\<summary\>Example Request\</summary\>

`GET /invoices/650ab23d9b5c2f1a4a89b2d3`

\</details\>

\<details\>
\<summary\>Success Response (200 OK)\</summary\>

```json
{
  "_id": "650ab23d9b5c2f1a4a89b2d3",
  "fileId": "650ab12c9b5c2f1a4a89b2d1",
  "fileName": "invoice123.pdf",
  "vendor": { "name": "Acme Corp", "address": "123 Main St", "taxId": "TAX12345" },
  "invoice": {
    "number": "INV-2023-001",
    "date": "2023-09-10",
    "currency": "USD",
    "total": 1100,
    "lineItems": [...]
  },
  "createdAt": "2023-09-10T10:30:00.000Z"
}
```

\</details\>

-----

### 5\. Create Invoice ✅

Saves a new invoice record to the database. This can be from data extracted by AI or entered manually.

  - **Endpoint:** `POST /invoices`
  - **Content-Type:** `application/json`

\<details\>
\<summary\>Request Body\</summary\>

```json
{
  "fileId": "650ab12c9b5c2f1a4a89b2d1",
  "fileName": "invoice123.pdf",
  "vendor": { "name": "Acme Corp", "address": "123 Main St", "taxId": "TAX12345" },
  "invoice": {
    "number": "INV-2023-001",
    "date": "2023-09-10",
    "currency": "USD",
    "subtotal": 1000,
    "taxPercent": 10,
    "total": 1100,
    "poNumber": "PO-88",
    "poDate": "2023-09-01",
    "lineItems": [
      { "description": "Product A", "unitPrice": 500, "quantity": 1, "total": 500 }
    ]
  }
}
```

\</details\>

\<details\>
\<summary\>Success Response (201 Created)\</summary\>

```json
{
  "_id": "650ab23d9b5c2f1a4a89b2d3",
  "fileId": "650ab12c9b5c2f1a4a89b2d1",
  "fileName": "invoice123.pdf",
  "vendor": { "name": "Acme Corp", "address": "123 Main St", "taxId": "TAX12345" },
  "invoice": {
    "number": "INV-2023-001",
    "date": "2023-09-10",
    "currency": "USD",
    "total": 1100,
    "lineItems": [...]
  },
  "createdAt": "2023-09-10T10:30:00.000Z",
  "updatedAt": "2023-09-10T10:30:00.000Z"
}
```

\</details\>

-----

### 6\. Update Invoice ✏️

Updates an existing invoice record by its ID.

  - **Endpoint:** `PUT /invoices/:id`
  - **Content-Type:** `application/json`

\<details\>
\<summary\>Request Body\</summary\>

```json
{
  "vendor": { "name": "Acme Corporation", "address": "456 Park Ave" },
  "invoice": { "total": 1200 }
}
```

\</details\>

\<details\>
\<summary\>Success Response (200 OK)\</summary\>

```json
{
  "_id": "650ab23d9b5c2f1a4a89b2d3",
  "fileId": "650ab12c9b5c2f1a4a89b2d1",
  "fileName": "invoice123.pdf",
  "vendor": { "name": "Acme Corporation", "address": "456 Park Ave", "taxId": "TAX12345" },
  "invoice": {
    "number": "INV-2023-001",
    "date": "2023-09-10",
    "currency": "USD",
    "total": 1200,
    "lineItems": [...]
  },
  "createdAt": "2023-09-10T10:30:00.000Z",
  "updatedAt": "2023-09-10T11:00:00.000Z"
}
```

\</details\>

-----

### 7\. Delete Invoice 🗑️

Deletes an invoice record by its ID.

  - **Endpoint:** `DELETE /invoices/:id`

\<details\>
\<summary\>Example Request\</summary\>

`DELETE /invoices/650ab23d9b5c2f1a4a89b2d3`

\</details\>

\<details\>
\<summary\>Success Response (200 OK)\</summary\>

```json
{ "success": true }
```

\</details\>

```
```