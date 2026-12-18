# 🏔️ BNR - Biyahe Ni Ray Adventure Booking Platform

A modern full-stack adventure booking website built with Next.js 14, TypeScript, and Tailwind CSS. Users can explore adventures, book trips, view their booking history, and admins can manage everything.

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
- Node.js 18.17 or later
- npm or yarn

### Installation

1. Navigate to the project directory:
   ```bash
   cd bnr-adventure
   npm install
   ```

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
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/          # Authentication endpoints
│   │   │   ├── adventures/     # Adventure APIs
│   │   │   ├── bookings/       # Booking APIs
│   │   │   ├── admin/          # Admin-only APIs
│   │   │   │   ├── adventures/
│   │   │   │   └── users/
│   │   │   └── route.ts        # Root APIs
│   │   ├── adventures/         # Public adventure pages
│   │   ├── bookings/           # User booking pages
│   │   ├── admin/              # Admin dashboard
│   │   ├── login/              # Login page
│   │   ├── register/           # Registration page
│   │   ├── layout.tsx          # Root layout with Navbar
│   │   ├── page.tsx            # Home page
│   │   └── globals.css         # Global styles
│   ├── components/
│   │   ├── Navbar.tsx          # Main navigation
│   │   ├── AdventureCard.tsx   # Adventure card component
│   │   ├── ui/                 # UI components
│   │   ├── admin/              # Admin-only components
│   │   └── auth/               # Auth-related components
│   ├── lib/
│   │   ├── auth.ts             # Authentication utilities
│   │   ├── db.ts               # Database functions (localStorage)
│   │   └── adventures.ts       # Adventure data
│   ├── types/
│   │   └── index.ts            # TypeScript type definitions
│   └── src/app/(public)/page.tsx            # Home page (server component)
├── types/                       # Shared types
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── next.config.js
```

## 🔐 Authentication & Access Control

### Demo Credentials
For testing purposes, use these credentials:

**Admin:**
- **Email:** `admin@bnr.ph`
- **Password:** `admin123`

**Coordinator:**
- **Email:** `maria@bnr.ph`
- **Password:** `maria123`

**User:**
- **Email:** `john@example.com`
- **Password:** `john123`

### Role-Based Access Control (RBAC)
The system supports three roles:
- **USER** - Regular customers who can browse, book, and view their bookings
- **COORDINATOR** - Adventure coordinators who can create adventures and manage bookings
- **ADMIN** - Full system access including user management and announcements

## 🗄️ LocalStorage Database

For development, this project uses **LocalStorage** to simulate a database. Data persists in your browser but is not shared across different browsers or devices.

### Available Datasets
- `bnr-users` - User accounts and coordinators
- `bnr-adventures` - Adventure listings
- `bnr-bookings` - User bookings
- `bnr-announcements` - Admin announcements
- `bnr-current-user` - Currently logged-in user

## 🎯 Current Demo Adventures

1. **Mountain Hiking Adventure** (₱2,500) - Mount Pinatubo
2. **Beach Cleanup** (₱500) - Manila Bay (Community)
3. **Cave Exploring** (₱1,800) - Rio Tuba, Palawan (Hard mode)

## 📊 Sample Data Pre-loaded

The application includes sample users and adventures for testing:

**Users (2):**
- John Doe (USER)
- Maria Santos (COORDINATOR)

**Coordinators (2):**
- Maria Santos (maria@bnr.ph)
- Juan Rivera (juan@bnr.ph)

## 🛠️ Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **Forms:** Built-in HTML5 with responsive design
- **Database:** LocalStorage (simulated)
- **Authentication:** JWT (simulated via localStorage)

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

1. **Password Hashing** - Currently using plaintext comparison
2. **Real Database** - Using localStorage instead of PostgreSQL/MySQL
3. **Email Verification** - No email confirmation system
4. **Image Uploads** - Manual image URL input only
5. **File Validation** - Limited input validation
6. **Error Boundary** - Basic error handling only
7. **Loading States** - Some pages lack proper loading indicators
8. **Search & Filtering** - Adventure filtering not fully implemented
9. **Pagination** - Adventure listing not paginated
10. **SEO Optimization** - Basic metadata only
11. **PWA Support** - Not set up
12. **CI/CD Pipeline** - Not configured
13. **Deployment Config** - Docker not set up
14. **Logging System** - Basic console logs only
15. **Analytics** - Statistics displayed but not tracked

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
- ✅ LocalStorage database (development)
- ✅ Tab-based admin navigation
- ✅ Demo credentials provided

**Quick Access Demo Credentials:**
- 👨‍💼 **Admin:** admin@bnr.ph / admin123
- 👷 **Coordinator:** maria@bnr.ph / maria123
- 👥 **User:** john@example.com / john123