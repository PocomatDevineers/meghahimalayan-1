# Mega Himalayan - Complete Routes Reference

## Overview

This document provides a comprehensive reference of all routes and API endpoints in the Mega Himalayan e-commerce platform, organized by user role.

---

## Table of Contents

1. [Frontend Routes](#frontend-routes)
2. [API Endpoints](#api-endpoints)
3. [Role-Based Access](#role-based-access)
4. [Authentication](#authentication)

---

## Frontend Routes

### Public Routes (No Authentication Required)

| Route | Page | Description |
|-------|------|-------------|
| `/` | Home | Landing page with featured products |
| `/shop` | Shop | Product catalog with filters |
| `/product/:id` | Product Details | Individual product page |
| `/search` | Search Results | Product search results |
| `/cart` | Shopping Cart | View and manage cart items |
| `/how-to-choose-eyewear` | Eyewear Guide | Educational content |
| `/shipping` | Shipping Info | Shipping policy and rates |
| `/returns` | Returns Policy | Return policy information |
| `/faq` | FAQs | Frequently asked questions |
| `/contact` | Contact Us | Contact form and information |
| `/privacy` | Privacy Policy | Privacy policy details |
| `/terms` | Terms & Conditions | Terms of service |

### Authentication Routes

| Route | Page | Description |
|-------|------|-------------|
| `/login` | User Login | Customer login |
| `/signup` | User Registration | Create new account |
| `/forgot-password` | Forgot Password | Password recovery |
| `/password/reset/:token` | Reset Password | Set new password |
| `/admin/login` | Admin Login | Admin/Intern login |

### Customer Routes (Authentication Required)

| Route | Page | Description |
|-------|------|-------------|
| `/account` | Account Dashboard | User profile and settings |
| `/orders` | Order History | View all orders |
| `/wishlist` | Wishlist | Saved products |
| `/rewards` | Rewards Program | View and manage reward points |
| `/checkout` | Checkout | Complete purchase |
| `/order-confirmation` | Order Success | Order confirmation page |
| `/order-failed` | Payment Failed | Failed payment page |
| `/order/:id/return` | Return Request | Submit return request |
| `/my-returns` | My Returns | View return requests |

### Admin Routes (Admin Role Required)

| Route | Page | Description | Roles |
|-------|------|-------------|-------|
| `/admin/dashboard` | Dashboard | Admin dashboard with KPIs | `admin` |
| `/admin/analytics` | Analytics | Detailed analytics and reports | `admin` |
| `/admin/orders` | Orders Management | View all orders | `admin` |
| `/admin/orders/:id` | Order Details | Single order details | `admin` |
| `/admin/users` | User Management | View all users | `admin` |
| `/admin/users/:id` | User Details | Single user profile | `admin` |
| `/admin/coupons` | Coupon Management | Manage discount coupons | `admin` |
| `/admin/messages` | Customer Messages | Support inquiries | `admin` |
| `/admin/returns` | Returns Management | Process return requests | `admin` |
| `/admin/returns/:id` | Return Details | Single return details | `admin` |
| `/admin/notifications` | Notifications | System notifications | `admin` |

### Admin/Intern Routes (Both Roles Allowed)

| Route | Page | Description | Roles |
|-------|------|-------------|-------|
| `/admin/products` | Product Management | View all products | `admin`, `intern` |
| `/admin/products/new` | Create Product | Add new product | `admin`, `intern` |
| `/admin/products/:id/edit` | Edit Product | Update existing product | `admin`, `intern` |
| `/admin/media` | Media Library | Manage media assets | `admin`, `intern` |

---

## API Endpoints

### Base URL
```
http://localhost:5000/api/v1
```

All API responses follow this format:
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { /* response data */ }
}
```

---

### Authentication Endpoints

#### Register User
```
POST /api/v1/register
```
**Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securePassword123",
  "phone": "1234567890"
}
```

#### Login User
```
POST /api/v1/login
```
**Body:**
```json
{
  "email": "john@example.com",
  "password": "securePassword123"
}
```

#### Logout
```
POST /api/v1/logout
```

#### Forgot Password
```
POST /api/v1/password/forgot
```
**Body:**
```json
{
  "email": "john@example.com"
}
```

#### Reset Password
```
PUT /api/v1/password/reset/:token
```
**Body:**
```json
{
  "password": "newPassword123",
  "confirmPassword": "newPassword123"
}
```

---

### User Profile Endpoints (Authentication Required)

#### Get User Details
```
GET /api/v1/me
```

#### Update Profile
```
PUT /api/v1/me/update
```
**Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "1234567890"
}
```

#### Update Password
```
PUT /api/v1/password/update
```
**Body:**
```json
{
  "oldPassword": "currentPassword",
  "newPassword": "newSecurePassword123"
}
```

#### Add Address
```
POST /api/v1/addresses
```
**Body:**
```json
{
  "street": "123 Main St",
  "city": "Kathmandu",
  "state": "Bagmati",
  "postalCode": "44600",
  "country": "Nepal",
  "phone": "1234567890",
  "isDefault": true
}
```

#### Update Address
```
PUT /api/v1/address/:addressId
```

#### Delete Address
```
DELETE /api/v1/address/:addressId
```

---

### Product Endpoints

#### Get All Products (Public)
```
GET /api/v1/products
```
**Query Parameters:**
```
?category=Sunglasses&brand=Ray-Ban&minPrice=1000&maxPrice=10000
&page=1&limit=20&sort=price&order=asc
```

#### Get Single Product (Public)
```
GET /api/v1/product/:id
```
Note: `:id` can be MongoDB ObjectId or product slug

#### Get Filter Options (Public)
```
GET /api/v1/filters
```
Returns available categories, brands, price ranges, etc.

#### Get Product Reviews (Public)
```
GET /api/v1/reviews?productId=<id>
```

#### Create/Update Review (Authentication Required)
```
PUT /api/v1/review
```
**Body:**
```json
{
  "productId": "65a1b2c3d4e5f6789abcdef0",
  "rating": 5,
  "comment": "Excellent product!"
}
```

#### Delete Review (Authentication Required)
```
DELETE /api/v1/reviews?productId=<id>&id=<reviewId>
```

---

### Wishlist Endpoints (Authentication Required)

#### Get Wishlist
```
GET /api/v1/wishlist
```

#### Add to Wishlist
```
POST /api/v1/wishlist
```
**Body:**
```json
{
  "productId": "65a1b2c3d4e5f6789abcdef0"
}
```

#### Remove from Wishlist
```
DELETE /api/v1/wishlist/:productId
```

---

### Cart Endpoints (Authentication Required)

#### Get Cart
```
GET /api/v1/cart
```

#### Add to Cart
```
POST /api/v1/cart
```
**Body:**
```json
{
  "productId": "65a1b2c3d4e5f6789abcdef0",
  "quantity": 2,
  "options": {
    "color": "Gold",
    "size": "Medium"
  }
}
```

#### Update Cart Item
```
PUT /api/v1/cart/:itemId
```

#### Remove from Cart
```
DELETE /api/v1/cart/:itemId
```

#### Clear Cart
```
DELETE /api/v1/cart
```

---

### Order Endpoints (Authentication Required)

#### Create Order
```
POST /api/v1/order/new
```
**Body:**
```json
{
  "shippingAddress": "addressId",
  "paymentMethod": "Credit Card",
  "items": [
    {
      "product": "productId",
      "quantity": 1,
      "price": 4999
    }
  ],
  "couponCode": "SUMMER25"
}
```

#### Get My Orders
```
GET /api/v1/orders/me
```

#### Get Single Order
```
GET /api/v1/order/:id
```

#### Cancel Order
```
PUT /api/v1/order/:id/cancel
```
**Body:**
```json
{
  "reason": "Changed my mind"
}
```

---

### Coupon Endpoints

#### Get Active Coupons (Public)
```
GET /api/v1/coupons/active
```

#### Validate Coupon (Authentication Required)
```
POST /api/v1/coupon/validate
```
**Body:**
```json
{
  "code": "SUMMER25",
  "cartTotal": 5000
}
```

---

### Returns Endpoints (Authentication Required)

#### Upload Return Images
```
POST /api/v1/returns/upload-images
```
**Body:** multipart/form-data with image files

#### Create Return Request
```
POST /api/v1/returns
```
**Body:**
```json
{
  "orderId": "65a1b2c3d4e5f6789abcdef0",
  "items": [
    {
      "product": "productId",
      "quantity": 1,
      "reason": "Defective"
    }
  ],
  "description": "Product arrived damaged",
  "images": ["url1", "url2"]
}
```

#### Get My Returns
```
GET /api/v1/returns/me
```

#### Get Single Return
```
GET /api/v1/returns/:id
```

#### Cancel Return
```
PUT /api/v1/returns/:id/cancel
```

---

### Rewards Endpoints (Authentication Required)

#### Get Rewards Balance
```
GET /api/v1/rewards
```

#### Get Rewards History
```
GET /api/v1/rewards/history
```

#### Redeem Points
```
POST /api/v1/rewards/redeem
```
**Body:**
```json
{
  "points": 100
}
```

---

### Payment Endpoints (Authentication Required)

#### Initialize Payment
```
POST /api/v1/payment/initialize
```

#### Verify Payment
```
POST /api/v1/payment/verify
```

#### Get Payment Details
```
GET /api/v1/payment/:id
```

---

### Contact Endpoint (Public)

#### Send Contact Message
```
POST /api/v1/contact
```
**Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "subject": "Product Inquiry",
  "message": "I have a question about..."
}
```

---

### Social Auth Endpoints (Public)

#### Google Login
```
POST /api/v1/auth/google
```

#### Facebook Login
```
POST /api/v1/auth/facebook
```

---

### Newsletter Endpoint (Public)

#### Unsubscribe
```
GET /api/v1/unsubscribe/:email
```

---

## Admin Endpoints

All admin endpoints require `admin` role unless specified otherwise.

### Dashboard & Analytics

#### Get Dashboard Stats
```
GET /api/v1/admin/dashboard
```
**Role:** `admin`

#### Get Analytics
```
GET /api/v1/admin/analytics
```
**Role:** `admin`
**Query Parameters:**
```
?startDate=2024-01-01&endDate=2024-12-31&metric=revenue
```

#### Get Top Customers
```
GET /api/v1/admin/customers/top
```
**Role:** `admin`
**Query Parameters:**
```
?limit=50&sortBy=totalSpent
```

---

### Order Management

#### Get All Orders
```
GET /api/v1/admin/orders
```
**Role:** `admin`
**Query Parameters:**
```
?status=Processing&page=1&limit=20&startDate=2024-01-01
```

#### Get Single Order
```
GET /api/v1/admin/order/:id
```
**Role:** `admin`

#### Update Order Status
```
PUT /api/v1/admin/order/:id
```
**Role:** `admin`
**Body:**
```json
{
  "status": "Shipped",
  "trackingNumber": "TRACK123456",
  "carrier": "DHL Express",
  "notes": "Order dispatched"
}
```

#### Delete Order
```
DELETE /api/v1/admin/order/:id
```
**Role:** `admin`

---

### Product Management

#### Get All Products (Admin)
```
GET /api/v1/admin/products
```
**Roles:** `admin`, `intern`
**Query Parameters:**
```
?category=Sunglasses&status=published&page=1&limit=50
```

#### Create Product
```
POST /api/v1/admin/product/create
```
**Roles:** `admin`, `intern`
**Body:**
```json
{
  "name": "Ray-Ban Aviator Classic",
  "description": "Iconic aviator sunglasses...",
  "category": "Sunglasses",
  "brand": "Ray-Ban",
  "price": 5999,
  "salePrice": 4999,
  "stock": 50,
  "images": ["url1", "url2"],
  "specifications": {
    "frameWidth": "140mm",
    "uvProtection": "UV400"
  },
  "tags": ["aviator", "classic"],
  "status": "published"
}
```

#### Update Product
```
PUT /api/v1/admin/product/:id
```
**Roles:** `admin`, `intern`

#### Delete Product
```
DELETE /api/v1/admin/product/:id
```
**Roles:** `admin`, `intern`

---

### User Management

#### Get All Users
```
GET /api/v1/admin/users
```
**Role:** `admin`
**Query Parameters:**
```
?role=user&page=1&limit=50
```

#### Get Single User
```
GET /api/v1/admin/user/:id
```
**Role:** `admin`

#### Update User Role
```
PUT /api/v1/admin/user/:id
```
**Role:** `admin`
**Body:**
```json
{
  "role": "intern"
}
```

#### Delete User
```
DELETE /api/v1/admin/user/:id
```
**Role:** `admin`

---

### Coupon Management

#### Get All Coupons
```
GET /api/v1/admin/coupons
```
**Role:** `admin`

#### Create Coupon
```
POST /api/v1/admin/coupons
```
**Role:** `admin`
**Body:**
```json
{
  "code": "SUMMER25",
  "discountType": "percentage",
  "discountValue": 25,
  "minOrderAmount": 2000,
  "validFrom": "2024-06-01",
  "validUntil": "2024-08-31",
  "usageLimit": 1000,
  "status": "active"
}
```

#### Update Coupon
```
PUT /api/v1/admin/coupon/:id
```
**Role:** `admin`

#### Delete Coupon
```
DELETE /api/v1/admin/coupon/:id
```
**Role:** `admin`

---

### Returns Management

#### Get All Returns
```
GET /api/v1/admin/returns
```
**Role:** `admin`
**Query Parameters:**
```
?status=Pending&page=1&limit=20
```

#### Get Single Return
```
GET /api/v1/admin/returns/:id
```
**Role:** `admin`

#### Update Return
```
PUT /api/v1/admin/returns/:id
```
**Role:** `admin`
**Body:**
```json
{
  "status": "Approved",
  "inspectionNotes": "Product verified",
  "refundAmount": 4999
}
```

#### Process Refund
```
PUT /api/v1/admin/returns/:id/refund
```
**Role:** `admin`
**Body:**
```json
{
  "refundMethod": "original_payment_method",
  "refundAmount": 4999,
  "transactionId": "REF-123456"
}
```

#### Delete Return
```
DELETE /api/v1/admin/returns/:id
```
**Role:** `admin`

---

### Media Library Management

#### List Folders
```
GET /api/v1/admin/media/folders
```
**Roles:** `admin`, `intern`

#### Create Folder
```
POST /api/v1/admin/media/folders
```
**Roles:** `admin`, `intern`
**Body:**
```json
{
  "folderName": "Summer Collection 2024",
  "parentFolder": "Products"
}
```

#### Delete Folder
```
DELETE /api/v1/admin/media/folders
```
**Roles:** `admin`, `intern`
**Body:**
```json
{
  "folderId": "65a1b2c3d4e5f6789abcdef0"
}
```

#### List Assets
```
GET /api/v1/admin/media/assets
```
**Roles:** `admin`, `intern`
**Query Parameters:**
```
?folder=Products&page=1&limit=50&sortBy=uploadDate
```

#### Upload Assets
```
POST /api/v1/admin/media/assets
```
**Roles:** `admin`, `intern`
**Body:** multipart/form-data
```
files: [File, File, ...]
folder: "Products"
tags: "sunglasses,summer"
```

#### Delete Asset
```
DELETE /api/v1/admin/media/assets
```
**Roles:** `admin`, `intern`
**Body:**
```json
{
  "assetId": "65a1b2c3d4e5f6789abcdef0"
}
```

#### Move Asset
```
PUT /api/v1/admin/media/assets/move
```
**Roles:** `admin`, `intern`
**Body:**
```json
{
  "assetId": "65a1b2c3d4e5f6789abcdef0",
  "targetFolder": "Products/Sunglasses"
}
```

---

### Notifications Management

#### Get Notifications
```
GET /api/v1/notifications
```
**Role:** `admin`

#### Mark as Read
```
PUT /api/v1/notifications/:id/read
```
**Role:** `admin`

#### Send Notification
```
POST /api/v1/notifications
```
**Role:** `admin`

---

### Business Settings

#### Get Settings
```
GET /api/v1/business-settings
```
**Role:** `admin`

#### Update Settings
```
PUT /api/v1/business-settings
```
**Role:** `admin`

---

## Role-Based Access Summary

### Public Access (No Authentication)
- Product browsing
- Product search
- Product details
- Information pages
- Contact form

### Customer Access (Authenticated Users)
- All public routes
- Account management
- Order placement
- Order tracking
- Wishlist
- Returns requests
- Rewards program

### Intern Access (Authenticated, `intern` role)
- Product management (CRUD)
- Media library management
- Review moderation

### Admin Access (Authenticated, `admin` role)
- All customer access
- All intern access
- Dashboard & analytics
- Order management
- User management
- Coupon management
- Returns processing
- Customer support
- Notifications
- Business settings

---

## Role Permission Matrix

| Feature | Public | Customer | Intern | Admin |
|---------|--------|----------|--------|-------|
| View Products | ✅ | ✅ | ✅ | ✅ |
| Place Orders | ❌ | ✅ | ✅ | ✅ |
| Manage Products | ❌ | ❌ | ✅ | ✅ |
| Media Library | ❌ | ❌ | ✅ | ✅ |
| View Orders | ❌ | Own Only | ❌ | All |
| Manage Orders | ❌ | ❌ | ❌ | ✅ |
| View Users | ❌ | Own Profile | ❌ | All |
| Manage Users | ❌ | ❌ | ❌ | ✅ |
| Coupons | View Active | View/Use | ❌ | Manage |
| Returns | ❌ | Create/View Own | ❌ | Process All |
| Analytics | ❌ | ❌ | ❌ | ✅ |
| Settings | ❌ | ❌ | ❌ | ✅ |

---

## Authentication

### JWT Authentication

The API uses JWT (JSON Web Tokens) for authentication.

#### Login Response
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "65a1b2c3d4e5f6789abcdef0",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

#### Token Storage
- Token stored in httpOnly cookie
- Automatically sent with requests
- Secure flag enabled in production

#### Protected Routes
All protected routes require valid JWT token:
```
Cookie: token=<jwt_token>
```

#### Token Expiration
- Configured in `.env`: `JWT_EXPIRE`
- Default: 7 days
- Cookie expiration matches token

---

## Rate Limiting

### Auth Endpoints
```
15 minutes window
20 requests per IP
```

Applies to:
- `/api/v1/register`
- `/api/v1/login`
- `/api/v1/password/forgot`

### General API
```
1 minute window
300 requests per IP
```

Applies to all `/api/` routes

---

## Error Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 409 | Conflict |
| 422 | Validation Error |
| 429 | Too Many Requests |
| 500 | Server Error |

---

## CORS Configuration

**Allowed Origins:**
```
http://localhost:5173 (development)
Production URL (configured in .env)
```

**Allowed Methods:**
```
GET, POST, PUT, DELETE, PATCH, OPTIONS
```

**Credentials:**
```
Enabled (cookies allowed)
```

---

## Documentation Links

- [User Manual](./USER_MANUAL.md) - Complete guide for customers
- [Admin Manual](./ADMIN_MANUAL.md) - Administrative functions guide
- [Intern Manual](./INTERN_MANUAL.md) - Product management guide

---

**Last Updated:** January 2025  
**API Version:** v1  
**Base URL:** `http://localhost:5000/api/v1`
