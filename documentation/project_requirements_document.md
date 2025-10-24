# Project Requirements Document (PRD)

## 1. Project Overview
The JOKAS Web App (`jokas-laptop-rental-sales`) is a multi-tenant web application that serves as both a storefront and back-office system for businesses renting and selling laptops. It lets end users browse and book laptop rentals or buy devices, while giving business owners and cashiers a secure dashboard and POS interface to manage inventory, transactions, and accounting in real time.

We’re building this platform to streamline operations for small-to-medium rental businesses. By decoupling the frontend (Next.js) from the backend (Laravel 11 API), we achieve a flexible, maintainable architecture. Key success criteria include: rapid storefront performance (TTI under 3 seconds), secure authentication flows, real-time inventory updates, and clear role-based interfaces for owners versus cashiers.

## 2. In-Scope vs. Out-of-Scope

### In-Scope (v1.0)
- Public-facing storefront with product listing, search, and rental booking forms
- Multi-tenant routing (`/[business-slug]`) to isolate each business’s data and UI
- Secure authentication using Laravel Sanctum or Passport (sign-up, sign-in, token storage)
- Role-based dashboards:
  - **Owner Dashboard**: interactive charts (sales, rentals, expenses), inventory overview, accounting ledger
  - **Cashier POS**: add items to cart, apply discounts, process sales, handle rental checkouts and returns
- Inventory management screens: add/edit stock, update quantities, track rental status
- Invoicing modal and WhatsApp checkout link generation
- Centralized API client in the Next.js app (`lib/api-client.ts`) using Axios or Fetch
- State management for sessions, shopping cart, and user roles (Zustand or Jotai)
- Responsive design with dark mode support (Tailwind CSS, next-themes)
- Basic unit and integration tests (React Testing Library, Vitest)
- CI/CD pipeline for frontend deployment (GitHub Actions → Vercel)

### Out-of-Scope (Phase 2+)
- Native mobile apps (iOS/Android)
- Advanced analytics / machine learning insights
- Payment gateway integrations beyond WhatsApp link (e.g., Stripe, PayPal)
- Multi-currency support
- In-depth accounting features (tax calculations, multi-ledger consolidation)
- Admin role beyond Owner and Cashier (e.g., regional managers)

## 3. User Flow
A new user lands on the storefront via `https://app.example.com/acme-laptops`. They browse products, view laptop details, choose rental dates or purchase options, fill out the booking form (including ID upload), and proceed. The “Checkout via WhatsApp” button opens a pre-filled message in the user’s WhatsApp app with order details.

Authenticated business users visit `https://app.example.com/sign-in` to log in. Once authenticated, they’re redirected to `https://app.example.com/acme-laptops/dashboard`. Owners see a sidebar (Dashboard, Inventory, Accounting, Settings) and a main content area with interactive charts. Cashiers see a streamlined POS view showing product lookup, cart, and payment actions. Every action (adding stock, finalizing a sale, returning a rental) makes an API call to the Laravel backend and instantly updates the UI.

## 4. Core Features
- **Authentication & RBAC**: Sign-up/sign-in, token management, session storage, role-based UI (Owner vs. Cashier)
- **Multi-Tenant Routing**: File-system routes under `/app/[business-slug]`, isolating storefront and admin panels
- **Owner Dashboard**: Charts (`ChartAreaInteractive.tsx`), data tables (`DataTable.tsx`), key metrics
- **Cashier POS Interface**: Search/select inventory, shopping cart state, discount application, transaction finalization
- **Inventory Management**: Add/edit products, quantity updates, rental status tracking
- **Booking & Returns**: Rental booking form with image upload (user ID), rental workflow (booking → checkout → return)
- **Invoicing & WhatsApp Checkout**: Modal to generate invoices, `whatsapp://send?phone=…&text=…` link
- **API Client Service**: Centralized Axios/Fetch adapter (`lib/api-client.ts`) handling base URL, auth headers, error handling
- **State Management**: Global store for session, roles, cart (Zustand or Jotai)
- **Theming & Responsiveness**: Tailwind CSS, next-themes for dark mode, `use-mobile` hook for touch-friendly layout
- **Testing**: Unit/integration tests (React Testing Library, Vitest), E2E tests (Playwright or Cypress)
- **CI/CD**: GitHub Actions workflows for testing, building, and deploying the frontend to Vercel

## 5. Tech Stack & Tools
- **Frontend**
  - Next.js (App Router) with TypeScript
  - UI Library: shadcn/ui (Radix UI + Tailwind CSS)
  - CSS & Theming: Tailwind CSS, next-themes
  - State Management: Zustand or Jotai
  - HTTP Client: Axios or native Fetch
  - Testing: React Testing Library, Vitest, Playwright or Cypress
  - Containerization: Docker (node:18 image)
  - Deployment: Vercel
- **Backend**
  - Laravel 11 API (PHP 8.x)
  - Authentication: Laravel Sanctum or Passport
  - ORM: Eloquent (MySQL or PostgreSQL)
  - File Storage: S3/R2 signed URLs for uploads
  - CI/CD: GitHub Actions for backend build and deploy
- **Dev Tools**
  - IDE: VS Code + GitLens
  - Extensions: ESLint, Prettier, Tailwind CSS IntelliSense
  - API Client Testing: Postman or Insomnia

## 6. Non-Functional Requirements
- **Performance**: Time to interactive < 3 s on 3G simulated network; API response < 200 ms for typical endpoints
- **Security**: HTTPS enforcement, HTTP-only cookies or secure storage for tokens, CSRF protection, input validation, XSS mitigation
- **Accessibility**: ARIA-compliant components (WCAG 2.1 AA), keyboard navigable, high-contrast support
- **Scalability**: Support 100 tenants, 10k daily transactions without front-end degradation
- **Reliability**: 99.9% uptime for the storefront; graceful offline handling for POS (basic retry logic)
- **Maintainability**: Type-safe code (TypeScript), modular component-driven architecture, clear folder structure

## 7. Constraints & Assumptions
- **Laravel API** is fully implemented and available at a known base URL with documented endpoints
- **Multitenancy** uses slug-based routing; slugs are unique and URL-safe
- **Browser Support**: Modern evergreen browsers (Chrome, Firefox, Edge, Safari)
- **Environment Variables**: Properly configured for API base URL, S3 credentials, JWT secrets
- **3rd-Party Services**: S3/R2 for file uploads; WhatsApp URI scheme available on client devices
- **Hosting**: Frontend on Vercel; backend on a PHP-friendly host (e.g., Laravel Forge)

## 8. Known Issues & Potential Pitfalls
- **API Rate Limits**: Backend may throttle requests—implement exponential backoff or debounce search calls.
- **CORS Configuration**: Ensure Laravel CORS allows requests from the Next.js domain.
- **Token Expiry**: Handle token refresh flows or force re-login on 401 responses.
- **File Upload Size**: Large image uploads can hang—implement client-side compression or limit file size.
- **Dynamic Route Collisions**: Slugs matching reserved paths (e.g., `api`, `dashboard`)—maintain a blacklist of reserved slugs.
- **Error Handling**: Use React Error Boundaries and standardized error UI to surface API or network failures gracefully.

---

This PRD is the single source of truth for the frontend and backend AI–driven docs that follow (Tech Stack Doc, Frontend Guidelines, Backend Structure, App Flow, File Structure, IDE Rules). It leaves no ambiguity on scope, flow, features, or technology choices.