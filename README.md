# 🏔️ BNR - Biyahe Ni Ray Adventure Booking Platform

A modern full-stack adventure booking website built with Next.js 16, TypeScript, Tailwind CSS and PostgreSQL (Prisma 7). Users can explore adventures, book trips, view their booking history, and admins can manage everything.

## ✨ Features

### ⭐ Public Features
- 🏔️ **Adventure Discovery** - Browse and explore scheduled adventures
- 📝 **Adventure Detail Pages** - Detailed info about each adventure
- 🎯 **Booking System** - Easy booking with date and participant selection
- 👥 **User Accounts** - Sign up, login, and manage profile
- 📅 **Booking History** - View and track all bookings
- 🎨 **Responsive Design** - Works beautifully on all devices

### 👨‍💼 Admin Features
- 📊 **Dashboard Overview** - Real-time statistics and metrics
- 📦 **Adventures Management** - Create, edit, delete, and manage adventures (CRUD)
- 👥 **User Management** - Add users and coordinate access levels (RBAC)
- 📋 **Booking Management** - View all bookings and update status
- 📢 **Announcement System** - Post announcements to users
- 📈 **Performance Tracking** - Revenue and activity analytics

### 👷 Coordinator Features
- ⚙️ **Create Adventures** - Add new adventures to the platform
- 📊 **Booking Management** - View bookings under their adventures
- 📈 **Analytics** - Track adventure performance and bookings

## 🚀 Quick Start

### Prerequisites
- Node.js 20.19 or later
- A PostgreSQL database. For development, use a free Neon branch, never the production database.

### Installation

1. Install packages:
   ```bash
   cd bnr-adventure
   npm install
   ```
2. Copy `.env.example` to `.env` and set at least `DATABASE_URL`, `DIRECT_URL` and `JWT_SECRET`.
3. Create the tables and the first admin account:
   ```bash
   npx prisma migrate deploy
   npx prisma db seed
   ```
   The seed prints the admin email (`SEED_ADMIN_EMAIL`). If `SEED_ADMIN_PASSWORD` is empty, it prints a generated password once.

### Running the Application

**Development Mode:**
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

**Production Build:**
```bash
npm run build
npm start
```

## 📁 Project Structure

```
bnr-adventure/
├── prisma/
│   ├── schema.prisma        # Database models
│   ├── migrations/          # SQL migrations (npx prisma migrate deploy)
│   └── seed.mjs             # First admin, sample trips and config
├── src/
│   ├── app/                 # Next.js routes
│   │   ├── (public)/        # Landing, Explore, trip pages
│   │   ├── (auth)/          # Forgot and reset password
│   │   ├── (member)/        # Signed-in traveler pages
│   │   ├── admin/           # Admin and coordinator pages
│   │   └── api/             # Route handlers; /api/rpc serves page data
│   ├── backend/             # Server only: auth, data (Prisma), http helpers, services
│   ├── frontend/            # Components, hooks and the browser data client
│   ├── shared/              # Types, validation, config and helpers used on both sides
│   ├── generated/prisma/    # Generated Prisma client (do not edit)
│   └── proxy.ts             # Route protection (Next.js 16 proxy)
├── docs/                    # Architecture, decisions (ADRs), deployment, history
└── next.config.js
```

## 🔐 Authentication & Access Control

### First admin account
`npx prisma db seed` creates one admin account from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`. Travelers sign up on the site. There are no built-in demo accounts.

### Role-Based Access Control (RBAC)
The system supports three roles:
- **USER** - Regular customers who can browse, book, and view their bookings
- **COORDINATOR** - Adventure coordinators who can create adventures and manage bookings
- **ADMIN** - Full system access including user management and announcements

## 🗄️ Database

All data lives in PostgreSQL, through Prisma (`prisma/schema.prisma`, client generated to `src/generated/prisma`). The old browser-storage mode was removed (ADR-032). Migrations are in `prisma/migrations`; apply them with `npx prisma migrate deploy`.

## 🛠️ Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **Forms:** Built-in HTML5 with responsive design
- **Database:** PostgreSQL (Neon) with Prisma 7
- **Data fetching:** SWR in the browser; the Next.js data cache on the server for public reads
- **Authentication:** signed JWT in an httpOnly cookie, checked on the server

## 🚦 Pages Overview

### Public Pages
- `/` - Landing page with featured adventures
- `/adventures` - Full adventure listing
- `/adventures/[id]` - Individual adventure details
- `/book/[id]` - Booking confirmation form
- `/login` - User authentication
- `/register` - New user registration

### User Pages
- `/bookings/[id]` - User's booking history

### Admin Pages
- `/admin` - Dashboard with navigation tabs
  - `overview` - System statistics
  - `adventures` - Adventure management
  - `bookings` - All bookings
  - `users` - User and coordinator management
  - `announcements` - Announcements system

## 🎨 Design Features
- Clean, modern UI with green color scheme
- Responsive design for mobile, tablet, and desktop
- Smooth transitions and hover effects
- Card-based layout for adventures
- Status badges for different booking states

## 🔧 API Endpoints

### Public APIs
- `GET /api/adventures` - Get all adventures
- `GET /api/adventures/[id]` - Get specific adventure
- `POST /api/bookings` - Create booking
- `GET /api/bookings?userId=[id]` - Get user bookings

### Auth APIs
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login

### Admin APIs
- `GET /api/admin/adventures` - List all adventures
- `POST /api/admin/adventures` - Create adventure
- `PUT /api/admin/adventures/[id]` - Update adventure
- `DELETE /api/admin/adventures/[id]` - Delete adventure
- `GET /api/admin/users` - List all users
- `POST /api/admin/users` - Create coordinator
- `PUT /api/admin/users/[id]` - Update user role

## 📝 Known Limitations (Development Version)

These features are missing and will be added in production:

1. **Email Verification** - No email confirmation system
2. **Image Uploads** - Manual image URL input only
3. **File Validation** - Limited input validation
4. **Error Boundary** - Basic error handling only
5. **Loading States** - Some pages lack proper loading indicators
6. **Search & Filtering** - Adventure filtering not fully implemented
7. **SEO Optimization** - Basic metadata only
8. **PWA Support** - Not set up
9. **CI/CD Pipeline** - Not configured
10. **Deployment Config** - Docker not set up
11. **Logging System** - Basic console logs only
12. **Analytics** - Statistics displayed but not tracked

## 🚀 Next Steps for Production

To expand this into a production-ready platform:

- [ ] Implement proper password hashing (bcrypt)
- [ ] Set up PostgreSQL or MongoDB database
- [ ] Add email verification system
- [ ] Implement Stripe/PayPal payment integration
- [ ] Add file upload system for adventure images
- [ ] Implement proper form validation (Zod)
- [ ] Add error boundaries and better error handling
- [ ] Implement search and advanced filtering
- [ ] Add pagination to listings
- [ ] Optimize images and implement CDN
- [ ] Add PWA capabilities
- [ ] Set up CI/CD (GitHub Actions)
- [ ] Create Docker setup
- [ ] Add comprehensive test coverage
- [ ] Implement real-time notifications
- [ ] Add analytics and tracking
- [ ] Create comprehensive API documentation
- [ ] Add email notifications (SMTP)
- [ ] Implement order management system
- [ ] Add payment gateway integration
- [ ] Set up real database migrations
- [ ] Implement role-based access control middleware
- [ ] Add data backup and recovery

## 📄 License

This is a demo project for educational purposes.

---

Built with ❤️ using **Next.js** and **Claude Code**

**Key Features Delivered:**
- ✅ Adventure booking platform
- ✅ User accounts and authentication
- ✅ Admin dashboard with RBAC
- ✅ Coordinator management
- ✅ Adventure CRUD operations
- ✅ Booking management
- ✅ User and coordinator stats
- ✅ Responsive design
- ✅ Tailwind CSS styling
- ✅ PostgreSQL database (Prisma)
- ✅ Tab-based admin navigation
