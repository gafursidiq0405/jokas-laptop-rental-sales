# Frontend Guideline Document

This document outlines the frontend architecture, design principles, and technologies used in the JOKAS Web App frontend. It is written in everyday language to ensure clarity and to help anyone—technical or non-technical—understand how the frontend is structured and why certain choices were made.

## Frontend Architecture

### 1. Frameworks and Libraries
- **Next.js (App Router)**: Provides file-system based routing, server-side rendering (SSR) for public pages, and client-side interactivity for the POS and admin panels.  
- **React & TypeScript**: Ensures component-driven development and type safety across the codebase.  
- **shadcn/ui (Radix UI + Tailwind CSS)**: A collection of accessible, customizable UI primitives that speed up building forms, dialogs, data tables, charts, and more.  
- **Tailwind CSS**: A utility-first CSS framework for rapid styling and consistent design tokens.  
- **next-themes**: Manages light/dark themes easily.  
- **Zustand** (or Jotai): Lightweight libraries for global state management (shopping cart, user session, preferences).  
- **Axios / Fetch**: Wrapped in a central **`lib/api-client.ts`** service to handle all calls to the Laravel 11 API (base URL, auth tokens, error handling).  
- **Docker**: Defines a consistent local development environment.

### 2. Scalability, Maintainability, and Performance
- **Decoupled Architecture**: Frontend is entirely separate from the Laravel backend. This allows teams to work independently and scale each part as needed.  
- **Component-Based Structure**: Reusable components reduce duplication, make testing easier, and accelerate new feature development.  
- **Type Safety**: TypeScript interfaces align with API payloads, reducing runtime errors during integration.  
- **Server vs. Client Rendering**: Next.js SSR boosts SEO on public-facing pages, while client components provide interactivity for dashboards and the POS.  
- **Containerization**: Docker ensures everyone uses the same environment, reducing "works on my machine" issues.

## Design Principles

### Usability
- **Simplicity**: Each screen focuses on a single task—renting laptops, completing a sale, or managing inventory—so users never feel overwhelmed.  
- **Clarity**: Clear labels, concise messaging, and intuitive navigation guide users through their workflows.

### Accessibility
- **ARIA Compliance**: Built-in support via Radix UI and shadcn/ui ensures that interactive elements announce themselves correctly to screen readers.  
- **Keyboard Navigation**: All dialogs, forms, and buttons are fully operable by keyboard.

### Responsiveness
- **Mobile-First Design**: Utility classes in Tailwind guarantee layouts and touch targets adapt from small screens (tablet POS) to large desktop dashboards.  
- **Custom Hooks**: `use-mobile` hook detects viewport size and adapts interactions for touch vs. mouse input.

## Styling and Theming

### Styling Approach
- **Tailwind CSS Utility-First**: No custom CSS files. We compose utilities (e.g., `flex`, `p-4`, `text-gray-700`) directly in JSX for predictable and atomic styling.  
- **Component Variants**: shadcn/ui components expose configurable variants (size, color, rounded) to maintain consistency.

### Theming
- **Light & Dark Mode**: Managed by `next-themes`. Theme preference is saved in local storage and toggles styles via CSS variables.  
- **Glassmorphism Accents**: Selected modal and card backgrounds use a semi-transparent backdrop with `backdrop-blur` for a modern glass effect.

### Visual Style
- **Overall Style**: Modern flat design with subtle glassmorphism on key containers (cards, modals).  
- **Color Palette**:
  • Primary: #1E40AF (Blue-700)  
  • Secondary: #10B981 (Emerald-500)  
  • Accent: #FBBF24 (Yellow-400)  
  • Neutral Light: #F3F4F6 (Gray-100)  
  • Neutral Dark: #111827 (Gray-900)  
  • Text Dark: #1F2937 (Gray-800)  
  • Text Light: #F9FAFB (Gray-50)
- **Font**: Inter (system-sans fallback) for a clean, readable interface.

## Component Structure

- **Directory Layout**:
  • `/app/` – Next.js routes organized by dynamic segments (`[business-slug]`).  
  • `/components/` – Reusable UI components and business-specific pieces.  
  • `/components/ui/` – Low-level shadcn/ui wrappers (Button, Input, Dialog, Card).  
  • `/hooks/` – Custom React hooks (e.g., `useMobile`).  
  • `/lib/` – Utility functions and the API client.

- **Atomic, Reusable Components**:
  • DataTable.tsx for listings (rentals, inventory, accounting).  
  • ChartAreaInteractive.tsx for dashboard graphs.  
  • Form primitives to build booking, stock, and POS forms.

- **Benefits**:
  • **Maintainability**: One change in a core component (e.g., Button) propagates everywhere.  
  • **Consistency**: Shared styling and behavior.  
  • **Testability**: Small, isolated components are easier to unit-test.

## State Management

- **Global Store (Zustand or Jotai)**:
  • **User Session**: Holds auth token, user role (Owner, Cashier, Super Admin), and tenant info.  
  • **Shopping Cart**: Tracks POS items, quantities, discounts, and totals.  
  • **UI Preferences**: Stores theme, pagination settings, and filter states.

- **Local Component State**:
  • For form inputs, modal visibility, and transient UI states.

- **Data Fetching Hooks**:
  • Custom hooks wrap API client calls (e.g., `useFetchRentals`, `useCreateInvoice`) to centralize error handling and loading states.

## Routing and Navigation

- **Next.js App Router**:
  • **Public Routes**: `/sign-in`, `/sign-up`, `/[business-slug]/` (storefront).  
  • **Protected Routes**: `/[business-slug]/dashboard`, `/[business-slug]/pos`, `/[business-slug]/settings`, guarded by auth checks.  
  • **Dynamic Segments**: `[business-slug]` drives multi-tenant isolation.

- **Layout Components**:
  • **RootLayout** handles global styles, theme provider, and shared header/footer.  
  • **DashboardLayout** provides a sidebar and top nav, rendering child pages based on user role.

- **Navigation Patterns**:
  • Sidebar links for quick access to Dashboard, POS, Inventory, Accounting.  
  • Breadcrumbs on inner pages for context.

## Performance Optimization

- **Code Splitting & Dynamic Imports**: Load non-critical components (e.g., complex charts) only when needed.  
- **Next/Image**: Optimizes images with lazy loading, responsive resizing, and WebP support.  
- **Lazy Loading**: Defers off-screen components (e.g., modals, rarely used widgets).  
- **Tree Shaking**: Eliminates dead code via ES modules.  
- **Caching & ISR**: Statically generate public pages where possible and revalidate on a schedule for fast load times.

## Testing and Quality Assurance

- **Unit & Integration Tests**:
  • **Vitest** + **React Testing Library** for UI logic and component behavior.  
  • Mock API responses to verify data-driven components.

- **End-to-End Tests**:
  • **Cypress** or **Playwright** to simulate real user flows: sign-in, booking a rental, completing a sale, generating an invoice.

- **Linters & Formatters**:
  • **ESLint** (with TypeScript rules) and **Prettier** enforce code style and catch common errors early.

- **Continuous Integration**:
  • **GitHub Actions** to run tests, linting, and build on every pull request.  
  • Green builds required before merging to `main`.

## Conclusion and Overall Frontend Summary

This guideline covers how the JOKAS frontend is built to be modular, scalable, and user-friendly. By leveraging Next.js, React, shadcn/ui, Tailwind CSS, and TypeScript, we ensure a high-performance, accessible, and maintainable codebase. Key points:

- **Decoupled Frontend** that cleanly consumes a Laravel 11 API.  
- **Component-Driven Architecture** for quick feature rollout and consistent UI.  
- **Modern Styling & Theming**, with light/dark modes and a cohesive color palette.  
- **Robust State Management** for session, cart, and UI preferences.  
- **Dynamic, Multi-Tenant Routing** that isolates each business under its own slug.  
- **Performance & Testing Strategies** to deliver fast, reliable user experiences.

Together, these guidelines ensure our frontend meets business goals: a polished storefront, an intuitive POS system, and a comprehensive admin panel for every tenant. Any developer can pick up this document and understand exactly how to extend, maintain, and scale the JOKAS Web App frontend.