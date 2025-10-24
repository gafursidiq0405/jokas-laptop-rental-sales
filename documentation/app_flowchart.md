flowchart TD
  A[Start] --> B[Sign In Page]
  B --> C{Valid Credentials?}
  C -->|Yes| D[Load Tenant Data]
  C -->|No| E[Show Error Message]
  E --> B
  D --> F{User Role}
  F -->|Owner| G[Owner Dashboard]
  F -->|Cashier| H[POS Interface]
  F -->|Super Admin| I[Admin Panel]
  G --> J[View Charts]
  G --> K[Manage Inventory]
  G --> L[Configure Store]
  G --> M[Manage Rentals]
  H --> N[Scan or Select Item]
  N --> O[Add to Cart]
  O --> P{Proceed to Checkout?}
  P -->|Yes| Q[Process Payment]
  P -->|No| O
  Q --> R[Confirm Sale]
  R --> H
  M --> S[Book Rental]
  S --> T[Submit Booking]
  T --> U[Booking Confirmation]
  U --> G
  I --> V[Manage Tenants]
  I --> W[Manage System Settings]
  G --> X[Logout]
  H --> X
  I --> X
  X --> B