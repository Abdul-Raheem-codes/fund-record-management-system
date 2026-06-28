# Fund Record Management System

A full-stack web application for managing group fund records, loans, and installments.

---

## 🚀 Setup Instructions

### Step 1 — Install Node.js
Download and install Node.js from: https://nodejs.org (version 18 or above)

---

### Step 2 — Setup Firebase

1. Go to https://console.firebase.google.com
2. Click **"Add Project"** → Enter project name → Create
3. After project is created, click **"Web"** icon (`</>`) to add a web app
4. Register your app → Copy the `firebaseConfig` object
5. Go to **Firestore Database** → Click **"Create Database"**
6. Choose **"Start in test mode"** → Select your region → Done

---

### Step 3 — Add Firebase Config

Open this file:
```
src/firebase/config.js
```

Replace the placeholder values with your actual Firebase config:

```js
const firebaseConfig = {
  apiKey:            "YOUR_ACTUAL_API_KEY",
  authDomain:        "your-project-id.firebaseapp.com",
  projectId:         "your-project-id",
  storageBucket:     "your-project-id.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId:             "YOUR_APP_ID",
}
```

---

### Step 4 — Install Dependencies

Open terminal in the project folder and run:

```bash
npm install
```

---

### Step 5 — Run the App

```bash
npm run dev
```

Open your browser at: **http://localhost:5173**

---

### Step 6 — First Login

On first launch, the app automatically seeds default credentials to Firestore.

| Role  | Username | Password  |
|-------|----------|-----------|
| Admin | admin    | admin123  |
| User  | user     | user123   |

> ⚠️ Change these from Admin → Settings after first login!

---

## 📁 Project Structure

```
fund-app/
├── src/
│   ├── firebase/
│   │   ├── config.js        ← Firebase config (edit this!)
│   │   └── seed.js          ← Seeds default settings on first run
│   ├── context/
│   │   └── AuthContext.jsx  ← Auth state management
│   ├── components/
│   │   ├── AdminLayout.jsx  ← Admin sidebar layout
│   │   ├── UserLayout.jsx   ← User top navbar layout
│   │   ├── Modal.jsx        ← Reusable modal
│   │   └── StatCard.jsx     ← Stat display card
│   ├── pages/
│   │   ├── LoginPage.jsx
│   │   ├── admin/
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── AdminMembers.jsx
│   │   │   ├── AdminRecords.jsx
│   │   │   ├── AdminLoans.jsx
│   │   │   └── AdminSettings.jsx
│   │   └── user/
│   │       ├── UserDashboard.jsx
│   │       └── MemberDetail.jsx
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
└── postcss.config.js
```

---

## 🗄️ Firebase Firestore Collections

| Collection    | Purpose                                      |
|---------------|----------------------------------------------|
| `settings`    | Credentials + regular fund amount            |
| `members`     | Fund member names                            |
| `records`     | Monthly entries (any month, any year)        |
| `loanRequests`| Loan requests submitted by members           |

---

## 💡 Key Features

### Admin Portal
- ✅ Full CRUD for members
- ✅ Full CRUD for monthly records (any month, any year)
- ✅ Filter records by member, month, year
- ✅ Loan requests management
- ✅ Change regular fund amount
- ✅ Change admin & user credentials

### User Portal
- ✅ View all member cards
- ✅ Click card → see member's full detail & history
- ✅ Overall fund stats + Net Cash formula
- ✅ Donut chart for fund overview
- ✅ Download PDF report
- ✅ Submit loan requests
- ✅ View loan notice board

---

## 🔧 Build for Production

```bash
npm run build
```

Then deploy the `dist/` folder to Firebase Hosting, Vercel, or Netlify.

---

## 📞 Default Credentials (Change After First Login!)

- **Admin:** admin / admin123
- **User:** user / user123
