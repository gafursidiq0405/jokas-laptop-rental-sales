# Backend Structure Document for JOKAS Web App

This document describes the backend setup for the JOKAS laptop rental and sales application. It explains how the system is designed, hosted, secured, and maintained, using clear, everyday language.

## 1. Backend Architecture

### Overall Design
- **Laravel Monolith**: A single Laravel 11 application organized in modules (Authentication, Tenants, Products, Rentals, Sales, Accounting).
- **MVC Pattern**: Uses Laravel’s Model-View-Controller structure: 
  - Controllers handle HTTP requests and return JSON responses.
  - Models (Eloquent) map directly to database tables.
  - Services and Repositories encapsulate business logic and database queries for cleaner controllers.
- **Service Container & Dependency Injection**: Services and repositories are injected into controllers, promoting testability and separation of concerns.
- **Event-Driven Jobs**: Uses Laravel Events and Queues (powered by Redis/SQS) for tasks like sending emails, generating invoices, and image processing.

### Scalability, Maintainability, and Performance
- **Scalability**
  - Stateless API servers behind a load balancer allow horizontal scaling (add more instances as traffic grows).
  - Queues decouple slow tasks (mail, file conversions) from user requests.
- **Maintainability**
  - Clear module boundaries (e.g., `App/Http/Controllers/Rental`, `App/Services/Accounting`) make it easy to find and update code.
  - Database migrations and seeders ensure consistent schema across environments.
- **Performance**
  - In-memory caching (Redis) for frequent lookups (tenant settings, product catalogs).
  - Database indexing on common filters (e.g., `tenant_id`, `status`, `created_at`).
  - API pagination to limit payload sizes.

## 2. Database Management

### Technology Choices
- **Type**: Relational SQL database for structured data.
- **System**: PostgreSQL (managed by AWS RDS) or MySQL (popular alternative).
- **ORM**: Laravel Eloquent for object-to-table mapping.

### Data Structure and Access
- **Migrations**: Define tables, columns, indexes, and foreign keys in code. Tracked in version control.
- **Seeders & Factories**: Populate test and development databases with dummy data.
- **Eloquent Relationships**: Models declare `hasMany`, `belongsTo`, and `morphMany` relationships for intuitive data queries.
- **Query Builder**: For complex joins and aggregate queries, ensuring performance through optimized SQL.

## 3. Database Schema

Below is a human-readable overview of the main tables, followed by SQL definitions for PostgreSQL.

### Human-Readable Schema
- **users**: Stores all user accounts (business owners, cashiers, super admins).
- **roles**: Defines user roles (Owner, Cashier, Super Admin).
- **tenants**: Business-specific settings (name, slug, contact info).
- **products**: Items available for sale or rental (pricing, stock levels).
- **rentals**: Tracks each rental transaction (user, product, dates, status).
- **rental_items**: Details of products within a rental (quantity, unit price).
- **sales**: Records sales orders (user, total amount, status).
- **sale_items**: Line items for each sale (product, quantity, unit price).
- **invoices**: Generated invoices for rentals or sales.
- **payments**: Payment records against invoices (method, amount, date).
- **ledgers**: Accounting entries (date, type, description, amount).
- **uploads**: File uploads (e.g., user ID images), stored on S3 with metadata.

### PostgreSQL Schema (SQL)
```sql
-- Roles
CREATE TABLE roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) UNIQUE NOT NULL
);

-- Tenants
CREATE TABLE tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  phone VARCHAR(20),
  address TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Users
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  role_id INT REFERENCES roles(id),
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Products
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  name VARCHAR(150) NOT NULL,
  description TEXT,
  price_sale NUMERIC(10,2),
  price_rental_per_day NUMERIC(10,2),
  quantity_available INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Rentals & Items
CREATE TABLE rentals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  tenant_id UUID REFERENCES tenants(id),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status VARCHAR(50) DEFAULT 'pending',
  total_price NUMERIC(10,2),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE rental_items (
  id SERIAL PRIMARY KEY,
  rental_id UUID REFERENCES rentals(id),
  product_id UUID REFERENCES products(id),
  quantity INT NOT NULL,
  unit_price NUMERIC(10,2) NOT NULL
);

-- Sales & Items
CREATE TABLE sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  tenant_id UUID REFERENCES tenants(id),
  total_amount NUMERIC(10,2),
  status VARCHAR(50) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE sale_items (
  id SERIAL PRIMARY KEY,
  sale_id UUID REFERENCES sales(id),
  product_id UUID REFERENCES products(id),
  quantity INT NOT NULL,
  unit_price NUMERIC(10,2) NOT NULL
);

-- Invoices & Payments
CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  order_type VARCHAR(20) NOT NULL, -- 'rental' or 'sale'
  order_id UUID NOT NULL,
  total_amount NUMERIC(10,2) NOT NULL,
  issued_date DATE DEFAULT CURRENT_DATE,
  due_date DATE,
  status VARCHAR(50) DEFAULT 'unpaid'
);
CREATE TABLE payments (
  id SERIAL PRIMARY KEY,
  invoice_id UUID REFERENCES invoices(id),
  amount NUMERIC(10,2) NOT NULL,
  method VARCHAR(50),
  payment_date TIMESTAMP DEFAULT NOW()
);

-- Accounting Ledger
CREATE TABLE ledgers (
  id SERIAL PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  entry_date DATE NOT NULL,
  type VARCHAR(20) NOT NULL, -- 'revenue', 'expense'
  description TEXT,
  amount NUMERIC(10,2) NOT NULL
);

-- File Uploads
CREATE TABLE uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  user_id UUID REFERENCES users(id),
  file_path TEXT NOT NULL,
  uploaded_at TIMESTAMP DEFAULT NOW()
);
```  

## 4. API Design and Endpoints

### RESTful Approach
- All endpoints are under `/api/v1` (versioning for future changes).
- JSON input/output by default.
- HTTP status codes communicate success or specific errors.

### Key Endpoints

Authentication
- `POST /api/v1/register` — Create a new user account under a tenant.
- `POST /api/v1/login` — Authenticate and receive a session token (stored as HTTP-only cookie).
- `POST /api/v1/logout` — Invalidate the current session.

Tenants & Users
- `GET /api/v1/tenants/{slug}` — Fetch tenant settings.
- `GET /api/v1/users` — List users (Owner-only).
- `POST /api/v1/users` — Invite or create a new user.

Products
- `GET /api/v1/tenants/{slug}/products` — List available products.
- `POST /api/v1/tenants/{slug}/products` — Create a new product.
- `PUT /api/v1/products/{id}` — Update product details.
- `DELETE /api/v1/products/{id}` — Remove a product.

Rentals
- `GET /api/v1/tenants/{slug}/rentals` — List rentals.
- `POST /api/v1/rentals` — Start a new rental.
- `PUT /api/v1/rentals/{id}` — Update rental (e.g., return date).

Sales
- `GET /api/v1/tenants/{slug}/sales` — List sales orders.
- `POST /api/v1/sales` — Create a new sale.

Accounting & Invoicing
- `GET /api/v1/ledgers` — Retrieve ledger entries.
- `GET /api/v1/invoices` — List invoices.
- `POST /api/v1/invoices/{id}/pay` — Record a payment.

File Uploads
- `POST /api/v1/uploads/id` — Upload user ID image; returns a signed S3 URL.

## 5. Hosting Solutions

### Cloud Provider: AWS
- **Compute**: Elastic Beanstalk or ECS (Fargate) running Dockerized Laravel app.
- **Database**: Amazon RDS (PostgreSQL) in Multi-AZ for high availability.
- **File Storage**: S3 buckets for uploads, with lifecycle rules for archive.
- **CDN**: CloudFront in front of S3 for static assets and images.

Benefits:
- Automatic scaling of web servers based on load.
- Managed databases with automated backups and snapshots.
- Global CDN for fast content delivery.
- Pay-as-you-go pricing keeps costs aligned with usage.

## 6. Infrastructure Components

- **Load Balancer (ALB)**: Distributes incoming traffic across multiple app instances.
- **Cache (Redis / ElastiCache)**: Speeds up common lookups (product lists, tenant configs).
- **Queue (SQS + Laravel Queue)**: Handles background jobs (emails, image processing).
- **CDN (CloudFront)**: Accelerates delivery of assets and images to users worldwide.
- **Docker & CI/CD**: Containers built by GitHub Actions; deployed automatically to Elastic Beanstalk/ECS.
- **Environment Variables**: All secrets (DB credentials, API keys) stored securely in AWS Parameter Store or Secrets Manager.

## 7. Security Measures

- **Authentication & Authorization**
  - Laravel Sanctum for SPA token management (HTTP-only cookies).
  - Role-based middleware ensures only permitted roles access specific routes.
- **Data Protection**
  - HTTPS/TLS enforced for all traffic.
  - Database encrypted at rest (RDS encryption).
  - Uploaded files on S3 use private permissions and signed URLs.
- **Input Validation & Sanitization**
  - Laravel Form Requests validate and sanitize all inputs.
  - Output escaped by default in Blade views; JSON sanitized before sending.
- **Rate Limiting**
  - API throttling (e.g., 60 requests/minute) to prevent abuse.
- **Vulnerability Scanning**
  - Dependabot or GitHub security alerts for composer packages.
  - Regular code audits and penetration testing.

## 8. Monitoring and Maintenance

- **Logging & Metrics**
  - CloudWatch for server and application logs.
  - Laravel Telescope (development) and Sentry (production) for exception tracking.
  - Custom CloudWatch metrics for queue depth, error rates, and latency.
- **Alerts & Dashboards**
  - CloudWatch alarms notify on high error rates or CPU usage.
  - Grafana dashboards (optional) for real-time monitoring.
- **Backups & Updates**
  - Automated daily RDS snapshots and weekly full exports.
  - Monthly OS and PHP security updates, managed via CI/CD pipeline.
  - Zero-downtime deployments using rolling updates.

## 9. Conclusion and Overall Backend Summary

The JOKAS Web App backend is a robust, Laravel-powered API designed with scalability, security, and maintainability in mind. It uses a clear MVC structure, Eloquent ORM, and modular services to keep code organized. Hosted on AWS with managed databases, caching, and queues, it delivers reliable performance even as the business grows. Security best practices—HTTPS, role-based access, encryption—protect user data at every step. Monitoring tools and automated maintenance ensure the system remains healthy and up-to-date, ready to support the dynamic needs of a multitenant rental and sales platform.