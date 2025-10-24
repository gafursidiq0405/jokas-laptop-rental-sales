# JOKAS Web App Security Guideline Document

This document outlines security best practices and requirements for the JOKAS Web App—a decoupled Next.js frontend and Laravel 11 backend serving a multitenant laptop rental and sales platform. It covers authentication, data protection, API security, web application hygiene, infrastructure hardening, and dependency management. All recommendations adhere to Security by Design, Least Privilege, Defense in Depth, and Secure Defaults.

---

## 1. Authentication & Access Control

1. **Strong Authentication**
   - Use Laravel Sanctum for SPA token-based authentication or Passport for OAuth2 workflows.  
   - Enforce strong password policies on registration: minimum length 12, mixed case, digits, symbols.  
   - Store passwords using Argon2id or bcrypt with a unique per-user salt.

2. **Session & Token Management**  
   - Issue short-lived access tokens (e.g., 15 min) and refresh tokens with rotation.  
   - Store tokens in HTTP-only, Secure, SameSite=strict cookies or in-memory if using Authorization headers.  
   - Protect against session fixation by issuing new session identifiers on login.

3. **Role-Based Access Control (RBAC)**  
   - Define roles: `super_admin`, `owner`, `cashier`.  
   - Implement server-side authorization checks in Laravel for every API endpoint.  
   - On the frontend, store role in global state (Zustand) and conditionally render UI—never rely solely on client-side checks.

4. **Multi-Factor Authentication (MFA)**  
   - Offer TOTP-based MFA for owners and super_admin accounts.  
   - Enforce MFA enrollment for privileged roles.

5. **Brute Force & Rate Limiting**  
   - Throttle authentication endpoints with Laravel’s `throttle` middleware (e.g., max 5 attempts per minute).  
   - Use CAPTCHA on repeated failures.

---

## 2. Input Handling & Processing

1. **Server-Side Validation**  
   - Validate all incoming data with Laravel Form Requests and `validate()` rules.  
   - Enforce strict typing in TypeScript models on the frontend.

2. **Prevent Injection Attacks**  
   - Use Eloquent ORM or parameterized queries—never interpolate variables into SQL.  
   - Sanitize file upload paths to prevent directory traversal.

3. **Mitigate XSS**  
   - Encode user-generated content in React (`dangerouslySetInnerHTML` only with sanitized HTML via DOMPurify).  
   - Set a robust Content Security Policy (CSP) header to limit script sources.

4. **CSRF Protection**  
   - Enable Laravel’s CSRF middleware for state-changing (POST/PUT/DELETE) requests.  
   - On the frontend, include the `X-XSRF-TOKEN` header with each request.

5. **Secure File Uploads**  
   - Allow only specific MIME types (e.g., `image/jpeg`, `image/png`) and size limits.  
   - Store uploads outside `public` or use signed URLs (S3/R2) with time-limited access.

---

## 3. Data Protection & Privacy

1. **Encryption in Transit & At Rest**  
   - Enforce HTTPS (TLS 1.2+); disable weak ciphers and protocols.  
   - Enable database encryption for sensitive columns (e.g., PII) using AES-256.

2. **Secrets Management**  
   - Store API keys and database credentials in a vault (e.g., AWS Secrets Manager or Laravel Env Vault).  
   - Do not commit `.env` files or secrets to source control.

3. **Logging & Error Handling**  
   - Log at `info` level for normal operations; use `error` for exceptions—avoid PII in logs.  
   - Customize exception handler to return generic messages (`“An unexpected error occurred”`) in production.

4. **Privacy Compliance**  
   - Provide data deletion endpoints for GDPR Right to Erasure.  
   - Mask or hash PII in logs and backups.

---

## 4. API & Service Security

1. **HTTPS Enforcement**  
   - Redirect all HTTP traffic to HTTPS at the load balancer or web server (NGINX/Apache).

2. **CORS Configuration**  
   - Use strict CORS policy in Laravel (`config/cors.php`), whitelisting only the frontend origin(s).

3. **Rate Limiting & Throttling**  
   - Apply Laravel’s `throttle` middleware to sensitive endpoints (e.g., login, file upload, invoice generation).

4. **Minimal Data Exposure**  
   - Return only required fields in JSON responses; use API Resource transformers to shape responses.

5. **API Versioning**  
   - Prefix endpoints with `/api/v1/…` to allow safe evolution.

---

## 5. Web Application Security Hygiene

1. **Security Headers**  
   - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`  
   - `X-Content-Type-Options: nosniff`  
   - `X-Frame-Options: DENY`  
   - `Referrer-Policy: no-referrer-when-downgrade`  
   - `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';`  
   - Implement these in `next.config.js` and Laravel’s middleware.

2. **Secure Cookies**  
   - Set `Secure`, `HttpOnly`, `SameSite=Strict` for session and CSRF cookies.

3. **Client-Side Storage**  
   - Avoid storing sensitive tokens in `localStorage` or `sessionStorage`—use cookies.

4. **Subresource Integrity (SRI)**  
   - Add SRI hashes for CDN-served scripts (e.g., analytics, third-party widgets).

---

## 6. Infrastructure & Configuration Management

1. **Server Hardening**  
   - Disable unused services and ports.  
   - Enforce SSH key-based access and disable root login.

2. **TLS/SSL Configuration**  
   - Use Let’s Encrypt or managed certificates.  
   - Prefer cipher suites with forward secrecy (e.g., ECDHE).

3. **Environment Configuration**  
   - Use separate environments (dev, staging, production).  
   - Ensure `APP_DEBUG=false` in production.

4. **File & Directory Permissions**  
   - Set `755` for directories and `644` for files; private keys and `.env` use `600`.

5. **Disable Debug in Production**  
   - Remove X-debug extensions; disable detailed error pages.

---

## 7. Dependency Management

1. **Secure Dependencies**  
   - Vet npm, Composer packages before adoption—check npm advisories, Packagist stats.

2. **Regular Vulnerability Scanning**  
   - Integrate Snyk or GitHub Dependabot for both npm and Composer.  
   - Address high and critical CVEs promptly.

3. **Lockfiles & Pinning**  
   - Commit `package-lock.json`, `yarn.lock`, `composer.lock` to ensure reproducible builds.

4. **Minimize Footprint**  
   - Remove unused modules and Composer packages.  
   - Use tools like `npm prune` and `composer unused` to identify orphans.

---

**By following these guidelines, the JOKAS Web App will achieve a robust, defense-in-depth security posture, safeguarding both tenant data and infrastructure.**