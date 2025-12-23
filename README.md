# BEZA UnifiedAPP - Smart Farming Companion

A comprehensive web application designed to be a smart companion for modern farmers and agricultural professionals. It provides a suite of tools to manage farm operations, identify pests, consult with experts, engage with the community, learn through courses, and shop for agricultural products.

---

## ✨ Key Features

### 🏠 Dashboard & Analytics
- Central hub with at-a-glance metrics
- User statistics, content engagement, and system health
- Real-time activity tracking and analytics

### 🌿 AI-Powered Pest Identification
- Utilizes Google's Genkit AI to identify agricultural pests
- Upload images or provide text descriptions
- Comprehensive pest database with types and categories

### 💬 Community Hub
- Create and share posts with the community
- Topic-based discussions with hierarchical organization
- Reactions, comments, and resharing
- Trending posts sidebar
- User profiles with follow/unfollow

### 🎓 Academy
- Curated video courses for agricultural education
- Progress tracking with lesson completion
- Course enrollment and certificates
- Course Studio for content creators
- YouTube embed support with progress tracking

### 🛒 Shop
- E-commerce platform for agricultural products
- Product categories, filtering, and search
- Shopping cart with persistent state
- Checkout with Stripe and NMI payment gateways
- Order history and tracking
- Favorites and wishlists

### 💳 Subscriptions
- Tiered subscription plans (Seed, Sprout, Harvest, Orchard)
- Feature gating based on subscription level
- Subscription management and billing
- Promotional codes and discounts

### 💬 Real-time Chat
- Private messaging between users
- Group conversations
- Message reactions and read receipts
- Media attachments and previews
- Typing indicators

### 🆘 Support System
- **Floating Support Menu** with glassmorphism design
- Guided tour with `driver.js` (page-specific steps)
- Contact form with email notifications
- Live chat agent status indicator
- Admin panel for support request management
- Keyboard navigation and accessibility

### 🔔 Notifications
- Real-time notification system
- In-app notification center
- Push notification support

### 👥 User Management
- Role-based access control (Admin, Advisor, Farmer, Moderator, Regular)
- User directory with filtering
- Profile customization with themes

### 📚 Content Management
- Hierarchical Topics (Main, Sub, Sub-Sub)
- Content library with rich media
- Consultations management for advisors
- Moon phase tracking

---

## 🛠 Technology Stack

| Category | Technology |
|----------|------------|
| **Framework** | [Next.js 16](https://nextjs.org/) (App Router) |
| **Language** | [TypeScript](https://www.typescriptlang.org/) |
| **Styling** | [Tailwind CSS](https://tailwindcss.com/) |
| **UI Components** | [Shadcn/ui](https://ui.shadcn.com/) |
| **Animations** | [Framer Motion](https://www.framer.com/motion/) |
| **AI** | [Firebase Genkit](https://firebase.google.com/docs/genkit) + Gemini |
| **Backend** | [Firebase](https://firebase.google.com/) (Auth, Firestore, Storage, RTDB) |
| **Payments** | [Stripe](https://stripe.com/) + [NMI](https://www.nmi.com/) |
| **Email** | [Resend](https://resend.com/) |
| **Tours** | [Driver.js](https://driverjs.com/) |
| **Forms** | [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) |
| **State** | [Zustand](https://zustand-demo.pmnd.rs/) |

---

## 🚀 Getting Started

### Prerequisites

- Node.js v18+ 
- npm or yarn
- Firebase project

### Installation

```bash
# Clone the repository
git clone <your-repository-url>
cd UnifiedApp

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
```

### Environment Variables

```env
# Firebase Admin SDK
FIREBASE_PROJECT_ID="your-project-id"
FIREBASE_CLIENT_EMAIL="your-client-email"
FIREBASE_PRIVATE_KEY="your-private-key"
FIREBASE_STORAGE_BUCKET="your-bucket.appspot.com"

# Firebase Client (for frontend)
NEXT_PUBLIC_FIREBASE_API_KEY="your-api-key"
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="your-auth-domain"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="your-project-id"

# AI
GEMINI_API_KEY="your-gemini-api-key"

# Payments
STRIPE_SECRET_KEY="sk_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_..."
NMI_SECURITY_KEY="your-nmi-key"

# Email (Resend)
RESEND_API_KEY="re_..."
RESEND_FROM_EMAIL="Support <support@yourdomain.com>"
SUPPORT_ADMIN_EMAIL="admin@yourdomain.com"

# App URL
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### Running the App

```bash
# Start development server
npm run dev

# In a separate terminal, start Genkit (for AI features)
npm run genkit:dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

---

## 📁 Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── (dashboard)/        # Protected dashboard routes
│   │   ├── academy/        # Learning platform
│   │   ├── community/      # Social features
│   │   ├── admin/          # Admin panels
│   │   └── ...
│   ├── shop/               # E-commerce routes
│   └── actions/            # Server actions
├── components/             # React components
│   ├── ui/                 # Shadcn/ui components
│   ├── chat/               # Chat & support components
│   ├── community/          # Community components
│   ├── academy/            # Academy components
│   └── shop/               # Shop components
├── hooks/                  # Custom React hooks
├── lib/                    # Utilities and helpers
├── context/                # React context providers
├── firebase/               # Firebase configuration
└── types/                  # TypeScript types
```

---

## 🔐 Security

- Firebase Authentication with multiple providers
- Role-based access control with permission system
- Firestore security rules for data protection
- Server-side validation with Zod
- Environment variable protection

---

## 📜 License

This project is proprietary software. All rights reserved.

---

## 👨‍💻 Author

**Zabdiel** - Creator and Lead Developer

---

*Built with ❤️ for the agricultural community*

