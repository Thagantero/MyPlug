# Tukusanye - Technician Marketplace Platform

## Overview

Tukusanye is a full-stack marketplace web application that connects skilled technicians and handy-job professionals (plumbers, electricians, mechanics, tutors, etc.) with customers who need their services. The platform enables service providers to create profiles showcasing their skills, experience, and pricing, while customers can search, discover, and contact verified professionals.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight alternative to React Router)
- **State Management**: TanStack React Query for server state caching and synchronization
- **Styling**: Tailwind CSS with custom design system variables
- **UI Components**: shadcn/ui component library (Radix UI primitives)
- **Forms**: React Hook Form with Zod validation
- **Build Tool**: Vite with hot module replacement

The frontend follows a component-based architecture with:
- `pages/` - Route-level components (HomePage, SearchPage, DashboardPage, etc.)
- `components/layout/` - Shared layout components (Header, Footer, Layout wrapper)
- `components/shared/` - Reusable business components (TechnicianCard, JobCard, StarRating)
- `components/ui/` - Base UI primitives from shadcn/ui
- `contexts/` - React contexts for auth and theming
- `hooks/` - Custom React hooks
- `lib/` - Utilities, constants, and API client

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ESM modules
- **API Style**: RESTful JSON API
- **Authentication**: Session-based with express-session and PostgreSQL session store
- **Password Security**: scrypt hashing with timing-safe comparison

Key backend files:
- `server/index.ts` - Express app setup and middleware
- `server/routes.ts` - API route definitions with auth middleware
- `server/storage.ts` - Data access layer with typed interfaces
- `server/db.ts` - Database connection pool

### Data Storage
- **Database**: PostgreSQL with Drizzle ORM
- **Schema Location**: `shared/schema.ts` (shared between frontend and backend)
- **Migrations**: Drizzle Kit with `db:push` command

Core data models:
- **Users** - Customer and technician accounts with role-based access
- **TechnicianProfiles** - Extended profile data (skills, experience, pricing, location, verification status)
- **Jobs** - Customer job postings with status tracking
- **JobApplications** - Technician applications to jobs
- **Reviews** - Customer reviews and ratings for technicians
- **Messages** - Communication between users

### Authentication & Authorization
- Session-based authentication stored in PostgreSQL via connect-pg-simple
- Role-based access control: customer, technician, admin
- Protected routes use `requireAuth` and `requireAdmin` middleware
- Password hashing with scrypt and secure comparison

### Design System
The application uses a custom design system defined in:
- `client/src/index.css` - CSS variables for colors, spacing, typography
- `tailwind.config.ts` - Extended Tailwind configuration
- `design_guidelines.md` - Design principles inspired by Upwork/Fiverr

Typography uses Inter (body) and Poppins (headings) from Google Fonts. The color system supports light/dark mode with HSL-based CSS variables.

## External Dependencies

### Database
- PostgreSQL database (required - connection via `DATABASE_URL` environment variable)
- Drizzle ORM for type-safe database queries
- connect-pg-simple for session storage

### Frontend Libraries
- @tanstack/react-query - Server state management
- @radix-ui/* - Accessible UI primitives (dialog, dropdown, tabs, etc.)
- react-hook-form + @hookform/resolvers - Form handling
- zod + drizzle-zod - Schema validation
- lucide-react - Icon library
- date-fns - Date formatting
- embla-carousel-react - Carousel component
- vaul - Drawer component
- cmdk - Command palette

### Backend Libraries
- express + express-session - HTTP server and sessions
- pg - PostgreSQL client
- drizzle-orm - Database ORM
- zod - Request validation

### Build & Development
- Vite - Frontend bundler with React plugin
- esbuild - Backend bundling for production
- tsx - TypeScript execution for development
- Replit-specific plugins for development tooling