# SoftGenz - POS & Billing

An open-source, full-stack Point of Sale (POS), inventory, and GST billing web application built with React, Node.js, Express, and MongoDB.

## Demo Login

Try the live web app or local setup with the built-in demo admin account (pre-filled on the login screen):

- **Email**: `demo@softgenz.com`
- **Password**: `demo123`

## Features

- **POS & Quick Billing**: Fast invoice creation with keyboard shortcuts, item search, and barcode/SKU camera scanning (`html5-qrcode`).
- **Inventory Management**: Track products, cost/sell prices, stock levels, low-stock alerts, and expiry date alerts.
- **GST & Tax Calculation**: Automatic item-level and invoice-level GST calculation with subtotal, tax, and grand total breakdowns.
- **PDF Invoices & Thermal Printing**: Generate downloadable PDF invoices on the server using PDFKit, plus print-ready layouts.
- **Customer Management**: Maintain customer profiles, billing history, and contact details.
- **Sales Dashboard & Analytics**: Revenue charts and business insights powered by Recharts.
- **Offline-Ready PWA**: Installable desktop/mobile Progressive Web App (`vite-plugin-pwa`) for reliable store operations.
- **CSV Export & Label Printing**: Export data to CSV and print barcode/product labels.
- **Idle Screensaver**: Automatic full-screen poster screensaver after 2 minutes of inactivity.
- **Authentication**: Secure JWT-based login and password hashing with `bcryptjs`.

## Screenshots

### Dashboard
![SoftGenz Dashboard](docs/screenshots/dashboard.png)

### POS & Quick Billing
![SoftGenz Create Invoice POS](docs/screenshots/pos.png)

### Inventory & Products
![SoftGenz Inventory](docs/screenshots/inventory.png)

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS, React Router, Axios, Lucide Icons, Recharts, `html5-qrcode`, `vite-plugin-pwa`
- **Backend**: Node.js, Express, MongoDB, Mongoose, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, PDFKit

## Project Structure

```text
billing/
├── billing-backend/        # Express API, Mongoose models, controllers, PDFKit utils
├── billing-frontend/       # React + Vite + Tailwind CSS POS & billing client
├── CONTRIBUTING.md
├── LICENSE
└── README.md
```

## Getting Started

### Prerequisites

- Node.js (v18 or later recommended)
- MongoDB (local instance or MongoDB Atlas)

### 1. Clone the repository

```bash
git clone https://github.com/Rosi8870/billing.git
cd billing
```

### 2. Configure environment variables

Backend (`billing-backend/.env`):

```bash
cp billing-backend/.env.example billing-backend/.env
```

Frontend (`billing-frontend/.env`):

```bash
cp billing-frontend/.env.example billing-frontend/.env
```

Update the values in both `.env` files:

| File | Variable | Description |
| :--- | :--- | :--- |
| `billing-backend/.env` | `PORT` | Backend server port (default: `5000`) |
| `billing-backend/.env` | `MONGO_URI` | MongoDB connection string |
| `billing-backend/.env` | `JWT_SECRET` | Secret key used to sign JWT tokens |
| `billing-backend/.env` | `CLIENT_URL` | Allowed frontend origin for CORS |
| `billing-frontend/.env` | `VITE_API_URL` | Backend API base URL (e.g. `http://localhost:5000/api`) |

### 3. Install dependencies & run

**Backend:**

```bash
cd billing-backend
npm install
npm run dev
```

**Frontend:**

```bash
cd billing-frontend
npm install
npm run dev
```

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
