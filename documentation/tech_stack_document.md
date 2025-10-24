# Tech Stack Document

This document explains the technology choices for the JOKAS Web App in clear, everyday language. It covers the tools we use on the frontend and backend, how we host and deploy the app, the outside services we connect to, and the steps we’ve taken to keep things fast and secure.

## 1. Frontend Technologies

Our user-facing side of the application (the part people click and type into) uses modern tools to give a smooth, attractive experience:

• **Next.js (App Router)**  
  A framework built on React that makes it easy to create both public pages (like the store) and private areas (like the dashboard). It handles page loading, routing, and server-side rendering for better performance and SEO.

• **React & TypeScript**  
  React gives us reusable pieces of UI (buttons, forms, tables), and TypeScript adds just enough typing to catch mistakes early, making the code more reliable.

• **shadcn/ui + Radix UI + Tailwind CSS**  
  A set of prebuilt, accessible components (modals, dialogs, tables) styled with Tailwind’s utility classes. This lets us build complex screens quickly while keeping the look consistent.

• **Tailwind CSS & next-themes**  
  Tailwind gives us a fast way to style things without writing custom CSS, and next-themes makes it simple to add dark mode and let users switch themes.

• **State Management (Zustand or Jotai)**  
  A lightweight library for holding shared data—like the current user’s info or the items in the POS cart—so different parts of the UI stay in sync.

• **Custom Hooks & Utilities**  
  - A `use-mobile` hook that helps us adjust layouts and interactions for phones and tablets  
  - An API client (using `axios` or `fetch`) that centralizes calls to our backend, handling base URLs and authentication tokens in one place

• **Docker (for Development)**  
  We use Docker to give every developer the same setup, avoiding the “works on my machine” problem.

## 2. Backend Technologies

All the data handling, business logic, and secure operations happen on our server. Here’s what we chose:

• **Laravel 11 (PHP Framework)**  
  A popular, well-documented framework that helps us build clean, organized backends with features like routing, validation, and built-in tools for things like emailing and queues.

• **Eloquent ORM (Database Layer)**  
  Lets us work with database records as if they were PHP objects, making queries and updates more intuitive. Supports MySQL or PostgreSQL.

• **Authentication: Laravel Sanctum or Passport**  
  - **Sanctum** for handling login tokens in Single Page Apps (stored in secure, HTTP-only cookies)  
  - **Passport** if we need a more traditional OAuth2 style token system  
  Both keep user sessions secure and let us control who sees what based on roles (Owner, Cashier, Super Admin).

• **File Storage & Processing**  
  - **AWS S3 or Cloudflare R2** for storing uploaded images (like user ID photos)  
  - Built-in Laravel tools (and libraries like Intervention/Image) to handle resizing or compressing images after upload

## 3. Infrastructure and Deployment

Getting our code from a developer’s computer into the hands of real users has its own set of tools:

• **Version Control: GitHub**  
  All code lives in a GitHub repository, so we have change history and can collaborate easily.

• **CI/CD: GitHub Actions**  
  Automated workflows that:
  - Run tests and linters on every code change  
  - Build and deploy the frontend to **Vercel**  
  - Build and deploy the Laravel backend (to a platform like DigitalOcean, AWS, or Laravel Vapor)

• **Hosting Platforms**  
  - **Frontend (Next.js)** on Vercel for fast global delivery and automatic previews  
  - **Backend (Laravel)** on a VPS or serverless platform with automatic scaling options

• **Environment Management**  
  We keep secrets (API keys, database passwords) in environment files or GitHub Secrets, never in the public code.

## 4. Third-Party Integrations

To extend functionality without reinventing the wheel, we connect to a few outside services:

• **WhatsApp Click-to-Chat**  
  A simple link that pre-fills an order message in WhatsApp, letting customers check out by sending you a message.

• **File Upload Services**  
  By using S3 or R2 pre-signed URLs, we let the frontend upload images directly to the storage service, speeding up uploads and reducing server load.

*(If in future you need payment processing or analytics, we can add services like Stripe or Google Analytics here.)*

## 5. Security and Performance Considerations

We’ve built in protections and optimizations so the app stays safe and runs smoothly:

• **Authentication & Authorization**  
  - Secure tokens via Sanctum/Passport  
  - Role-based access control on both backend and frontend to hide or show features based on user role

• **Data Validation & Sanitization**  
  Every form input is checked on the server to prevent bad or malicious data.

• **HTTPS Everywhere**  
  All traffic is encrypted in transit to protect user data.

• **Performance Optimizations**  
  - **Next.js Image Component** for automatic image sizing and lazy loading  
  - Code splitting and lazy loading to keep initial page loads small  
  - Caching strategies (browser and server) for API responses where data doesn’t change often

• **Accessibility**  
  Using Radix UI’s ARIA-friendly components and testing on real devices to ensure keyboard and screen reader support.

• **Testing**  
  - **Unit & Integration Tests** with React Testing Library and Vitest/Jest  
  - **End-to-End Tests** with Playwright or Cypress  
  These run automatically in CI before any deployment.

## 6. Conclusion and Overall Tech Stack Summary

We’ve assembled a modern, decoupled stack that balances ease of development with a polished, reliable user experience:

• **Frontend:** Next.js + React + TypeScript + Tailwind CSS + shadcn/ui  
• **Backend:** Laravel 11 + Eloquent ORM + Sanctum/Passport + S3/R2 storage  
• **Hosting & Deployment:** GitHub, GitHub Actions, Vercel (frontend), DigitalOcean/AWS (backend)  
• **Integrations:** WhatsApp checkout links and direct-to-cloud file uploads  
• **Security & Performance:** HTTPS, token-based auth, image optimization, code splitting, automated testing  

This combination ensures that the JOKAS Web App is:

- **Scalable:** Frontend and backend can grow independently  
- **Maintainable:** Clear separation of concerns and consistent coding patterns  
- **User-Centric:** Fast page loads, responsive design, and accessible UI components  
- **Secure:** Robust authentication, data validation, and encrypted connections

With these technologies in place, the team can focus on building the core business features—rental booking, POS workflows, and accounting—while relying on a solid, future-proof foundation.