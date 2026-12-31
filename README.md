# IRONFORGE FITNESS — Performance Club Digital Platform

A complete, editorial-grade full-stack gym website and management platform built with **React 19**, **Tailwind CSS v4**, **React Router**, **Lucide React**, **Recharts**, **Node.js**, **Express.js**, **MySQL** (with automatic local SQLite fallback when MySQL is unreachable locally), **bcrypt**, **express-session**, and **Multer**.

## Architecture

```
ironforge-fitness/
├── client/                      # React + Vite + Tailwind CSS v4 SPA
│   ├── src/
│   │   ├── components/          # Navbar, Footer, Reveal, Modal, StatusBadge, ProtectedRoute
│   │   ├── context/             # AuthContext & ToastContext
│   │   ├── lib/api.js           # Fetch wrapper & currency/date formatters
│   │   └── pages/
│   │       ├── HomePage.jsx     # Editorial full-bleed hero & showcase
│   │       ├── AboutPage.jsx    # Brand ethos & timeline
│   │       ├── PlansPage.jsx    # Monthly/Quarterly/Half-Yearly/Yearly + coupons
│   │       ├── ProgramsPage.jsx # 5 core training disciplines & schedule
│   │       ├── TrainersPage.jsx # Coaching staff roster
│   │       ├── ContactPage.jsx  # Validated enquiry form persisted to DB
│   │       ├── LoginPage.jsx    # Role-based sign in
│   │       ├── RegisterPage.jsx # Enrollment + optional plan & coupon
│   │       ├── MemberDashboard.jsx
│   │       ├── AdminDashboard.jsx
│   │       └── admin/           # Overview charts, Members, Plans, Coupons, Trainers, Programs, Attendance, Payments, Enquiries, Settings
│   └── dist/                    # Production build served by Express
├── database/
│   └── schema.sql               # MySQL 8.0+ relational schema (14 tables)
├── public/
│   ├── images/                  # Editorial photography
│   └── uploads/                 # Multer uploaded member avatars & trainer photos
└── src/
    ├── config/db.js             # MySQL2 pool + local SQLite fallback
    ├── controllers/             # Auth, Public, Member, Admin controllers
    ├── middleware/              # Role auth & Multer upload middleware
    ├── routes/                  # Express API routes
    ├── services/                # Coupon engine, membership expiry & payment gateway architecture
    ├── utils/                   # Validators, DB session store & seed data
    └── server.js                # Express entry point + SPA serving
```

## Quick Start

```bash
# Install backend and frontend dependencies
npm install
npm --prefix client install

# Build the React frontend into client/dist
npm run build

# Start the full-stack server (http://localhost:3000)
npm start
```

For frontend hot-reload during development, run `npm run dev` in the root folder and `npm --prefix client run dev` in a second terminal (Vite proxies `/api`, `/images`, and `/uploads` to port 3000).

## Database Configuration

Set `DB_DRIVER=mysql` and your MySQL credentials in `.env` (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`). When `DB_DRIVER=auto` (default), the server connects to MySQL if available and otherwise falls back seamlessly to the local SQLite database at `data/ironforge.db`.

## Payment Gateway Architecture

`src/services/paymentGatewayService.js` provides the integration layer for **Stripe** and **Razorpay**. When live API credentials are not configured, self-service membership orders are never falsely marked paid — they are logged transparently with status `pending` awaiting gateway webhook verification or front-desk confirmation in the Admin Payments console.

## Local Demo Credentials

- **Admin Dashboard (`/admin`):** `admin@ironforge.fit` / `Admin@1234`
- **Member Dashboard (`/member`):** `arjun.verma@ironforge.fit` / `Member@1234`
- **Active Coupon Codes:** `IRON20` (20% off orders ≥ ₹2,000), `FORGE500` (₹500 off orders ≥ ₹2,000), `ELITE30` (30% off orders ≥ ₹10,000)
