# 🥗 HealthyChef — Premium Invoice System v3.0

A production-grade MERN stack invoice application for a healthy food business.
Designed to impress — with smooth UX, visual food cards, auto Unsplash images, and clean PDF generation.

---

## 🚀 Quick Start

### 1. Backend
```bash
cd backend
npm install
# Edit .env if needed (default: mongodb://localhost:27017/healthychef)
node server.js
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

Open: **http://localhost:5173**

---

## ✨ Features

### Items Module
- **Card Grid** with auto-mapped Unsplash food images (no upload needed)
- 🔥 Calorie & 💪 Protein badges on every card
- 🌱 Veg / 🍗 Non-veg indicator
- **Visual Diet Filters** with food photos: All · General · Weight Loss · High Protein · Diabetic · Vegan · Keto
- **Veg/Non-veg toggle** (instant filter)
- **🔍 Search bar** with instant filtering
- ⚡ Recommended strip (smart suggestions)
- Hover animations, scale effects, smooth transitions
- Add / Edit / Delete with toast notifications

### Invoice Module
- **Split-screen layout**: Left = form + item picker, Right = live preview
- Visual item cards with "+Add" button (no dropdowns)
- 🛒 Cart with quantity stepper (+ / −)
- Per-item GST % selector, discount (% or ₹ absolute)
- Live invoice preview updates instantly
- Health Summary in preview (calories, protein)
- Save → auto-downloads PDF

### Dashboard
- Animated count-up stat cards
- Revenue area chart (Recharts, smooth + tooltip)
- Clickable invoice rows → modal preview
- Quick action buttons
- PDF download + email teaser

### PDF
- Clean Helvetica-only layout (no encoding issues)
- HealthyChef branding (LEFT) + INVOICE (RIGHT)
- Proper alignment, bold GRAND TOTAL
- Health Summary section (Calories, Protein, Diet Type)
- Terms & Conditions + footer

### UX Extras
- 💬 Help Bot (floating, bottom-right) with quick suggestions
- Toast notifications on all actions
- Loading states + spinners
- Empty states with friendly UI
- Fully responsive

---

## 🗂️ Folder Structure

```
healthychef-premium/
├── backend/
│   ├── models/
│   │   ├── Item.js
│   │   └── Invoice.js
│   ├── routes/
│   │   ├── items.js
│   │   └── invoices.js
│   ├── server.js
│   ├── .env
│   └── package.json
└── frontend/
    ├── src/
    │   ├── api/axios.js
    │   ├── components/
    │   │   ├── Button.jsx
    │   │   ├── DietBadge.jsx
    │   │   ├── HelpBot.jsx
    │   │   ├── imageMap.js
    │   │   ├── LiveInvoicePreview.jsx
    │   │   ├── Navbar.jsx
    │   │   ├── QuantityStepper.jsx
    │   │   └── StatCard.jsx
    │   ├── pages/
    │   │   ├── Dashboard.jsx
    │   │   ├── Items.jsx
    │   │   └── NewInvoice.jsx
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── index.html
    ├── package.json
    └── vite.config.js
```

---

## 🔧 Environment Variables

**backend/.env**
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/healthychef
```

---

## 📦 Dependencies

**Backend**: express, mongoose, cors, dotenv, pdfkit, nodemon  
**Frontend**: react, react-dom, react-router-dom, axios, recharts, react-hot-toast, framer-motion, vite

---

## 💡 Notes
- No image uploads — all item images are auto-mapped from Unsplash based on item name/diet type
- MongoDB must be running locally (or update MONGO_URI in .env for cloud)
- PDF uses Helvetica only for cross-platform compatibility
