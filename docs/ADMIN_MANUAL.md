# Mega Himalayan - Admin Manual

## Table of Contents
1. [Admin Access](#admin-access)
2. [Dashboard Overview](#dashboard-overview)
3. [Order Management](#order-management)
4. [Product Management](#product-management)
5. [User Management](#user-management)
6. [Coupon Management](#coupon-management)
7. [Returns Management](#returns-management)
8. [Media Library](#media-library)
9. [Analytics & Reports](#analytics--reports)
10. [Customer Support](#customer-support)
11. [Notifications](#notifications)
12. [Business Settings](#business-settings)
13. [API Reference](#api-reference)

---

## Admin Access

### Admin Login

**Frontend Route:** `/admin/login`

**API Endpoint:** `POST /api/v1/login`

#### Login Credentials
1. Navigate to `/admin/login`
2. Enter admin email and password
3. System verifies admin role
4. Redirected to admin dashboard

**Required Role:** `admin`

**Note:** Regular user login route is separate. Admin role is verified server-side.

---

## Dashboard Overview

**Frontend Route:** `/admin/dashboard`

**API Endpoint:** `GET /api/v1/admin/dashboard`

### Dashboard Metrics

The dashboard provides real-time business insights:

#### Key Performance Indicators (KPIs)
- **Total Revenue**: Overall sales revenue
- **Total Orders**: Number of orders placed
- **Total Users**: Registered customer count
- **Pending Orders**: Orders awaiting processing
- **Active Products**: Published product count
- **Low Stock Alerts**: Products with inventory ≤ 10 units

#### Recent Activity
- Latest orders with status
- New user registrations
- Recent product reviews
- Return requests pending action

#### Quick Actions
- Create new product
- View pending orders
- Process return requests
- Create coupon codes
- Send notifications

---

## Order Management

### View All Orders

**Frontend Route:** `/admin/orders`

**API Endpoint:** `GET /api/v1/admin/orders`

**Required Role:** `admin`

#### Features
- List all customer orders
- Filter by:
  - Order status (Pending, Processing, Shipped, Delivered, Cancelled)
  - Date range
  - Customer name/email
  - Order amount
- Sort by date, amount, status
- Search by order ID or customer details
- Export orders to CSV/Excel

#### Order Status Values
- `Pending` - Payment received, awaiting processing
- `Processing` - Order being prepared
- `Shipped` - Order dispatched
- `Out for Delivery` - With delivery partner
- `Delivered` - Successfully delivered
- `Cancelled` - Order cancelled by customer or admin

### View Order Details

**Frontend Route:** `/admin/orders/:id`

**API Endpoint:** `GET /api/v1/admin/order/:id`

**Required Role:** `admin`

#### Information Displayed
- Order number and date
- Customer information:
  - Name, email, phone
  - Shipping address
  - Billing address
- Order items:
  - Product details
  - Quantity
  - Price per unit
  - Subtotal
- Payment details:
  - Payment method
  - Transaction ID
  - Payment status
  - Total amount paid
- Order timeline/history
- Shipping tracking information
- Applied coupons/discounts

### Update Order Status

**API Endpoint:** `PUT /api/v1/admin/order/:id`

**Required Role:** `admin`

#### Request Body
```json
{
  "status": "Processing",
  "trackingNumber": "TRACK123456",
  "carrier": "DHL Express",
  "notes": "Order packed and ready for shipment"
}
```

#### Steps to Update
1. Open order details
2. Select new status from dropdown
3. Add tracking information (if shipping)
4. Add internal notes (optional)
5. Click **Update Status**
6. Customer receives email notification automatically

### Delete Order

**API Endpoint:** `DELETE /api/v1/admin/order/:id`

**Required Role:** `admin`

**Warning:** Use with caution. This is a soft delete and can be used for spam/fraudulent orders.

---

## Product Management

**Note:** Both **Admin** and **Intern** roles have access to product management.

### View All Products

**Frontend Route:** `/admin/products`

**API Endpoint:** `GET /api/v1/admin/products`

**Required Roles:** `admin`, `intern`

#### Features
- List all products with detailed information
- Filter by:
  - Category
  - Brand
  - Stock status (In Stock, Low Stock, Out of Stock)
  - Published/Draft status
  - Price range
- Search by name, SKU, or description
- Bulk actions:
  - Bulk delete
  - Bulk status update
  - Bulk pricing update
- Sort by name, price, stock, date created

### Create New Product

**Frontend Route:** `/admin/products/new`

**API Endpoint:** `POST /api/v1/admin/product/create`

**Required Roles:** `admin`, `intern`

#### Product Information Form

**Basic Information:**
- Product Name (required)
- Description (rich text editor)
- Short Description
- SKU/Product Code (auto-generated or custom)
- Barcode/UPC

**Categorization:**
- Category (Eyeglasses, Sunglasses, Watches, Perfumes, etc.)
- Sub-category
- Brand
- Tags (comma-separated)

**Pricing:**
- Regular Price (required)
- Sale Price (optional)
- Cost Price (for profit calculation)
- Tax Class

**Inventory:**
- Stock Quantity
- Low Stock Threshold
- Stock Status (In Stock, Out of Stock, On Backorder)
- Allow Backorders (yes/no)

**Product Variations:**
- Color options
- Size options
- Material options
- Custom attributes

**Images:**
- Upload product images (drag & drop or browse)
- Set featured image
- Image gallery (multiple images)
- Image alt text for SEO

**Specifications:**
- Frame Width
- Lens Height
- Bridge Width
- Temple Length
- Frame Material
- Lens Material
- UV Protection level
- Gender (Men/Women/Unisex)
- Face Shape recommendations

**SEO Settings:**
- Meta Title
- Meta Description
- URL Slug
- Keywords

**Shipping:**
- Weight
- Dimensions (L x W x H)
- Shipping Class

**Status:**
- Published/Draft
- Featured Product (yes/no)
- Visibility (Catalog & Search, Catalog Only, Search Only, Hidden)

#### Request Body Example
```json
{
  "name": "Ray-Ban Aviator Classic",
  "description": "Iconic aviator sunglasses with premium quality",
  "shortDescription": "Classic aviator design",
  "category": "Sunglasses",
  "brand": "Ray-Ban",
  "price": 5999,
  "salePrice": 4999,
  "stock": 50,
  "sku": "RB-AV-001",
  "images": [
    "https://cloudinary.com/...",
    "https://cloudinary.com/..."
  ],
  "specifications": {
    "frameWidth": "140mm",
    "lensMaterial": "Glass",
    "uvProtection": "UV400",
    "gender": "Unisex"
  },
  "tags": ["aviator", "classic", "metal frame"],
  "status": "published",
  "isFeatured": true
}
```

### Edit Product

**Frontend Route:** `/admin/products/:id/edit`

**API Endpoint:** `PUT /api/v1/admin/product/:id`

**Required Roles:** `admin`, `intern`

#### Steps to Edit
1. Navigate to Products page
2. Find the product to edit
3. Click **Edit** button
4. Modify any fields (same form as create)
5. Click **Update Product**
6. Changes are saved and cache is cleared

### Delete Product

**API Endpoint:** `DELETE /api/v1/admin/product/:id`

**Required Roles:** `admin`, `intern`

**Warning:** Deleting a product removes it permanently. Consider marking as "Draft" instead.

#### Steps to Delete
1. Find product in product list
2. Click **Delete** button
3. Confirm deletion in popup
4. Product is removed from catalog

### Manage Product Reviews

**Frontend Route:** Accessible from product edit page

**API Endpoint:** `DELETE /api/v1/reviews?productId=<id>&id=<reviewId>`

**Required Roles:** `admin`, `intern`

#### Admin Capabilities
- View all reviews for a product
- See review ratings and content
- Delete inappropriate reviews
- Respond to customer reviews (if feature enabled)

---

## User Management

### View All Users

**Frontend Route:** `/admin/users`

**API Endpoint:** `GET /api/v1/admin/users`

**Required Role:** `admin`

#### Features
- List all registered users
- Filter by:
  - Role (Customer, Admin, Intern)
  - Registration date
  - Account status (Active, Inactive, Banned)
  - Email verification status
- Search by name, email, phone
- View user statistics:
  - Total orders
  - Total spent
  - Reward points balance
  - Last login date

### View User Details

**Frontend Route:** `/admin/users/:id`

**API Endpoint:** `GET /api/v1/admin/user/:id`

**Required Role:** `admin`

#### User Profile Information
- Personal Details:
  - Full name
  - Email address
  - Phone number
  - Date of birth
  - Gender
- Account Information:
  - Account creation date
  - Last login
  - Email verified status
  - Account status
  - User role
- Order History:
  - Total orders placed
  - Total amount spent
  - Average order value
  - Last order date
- Saved Addresses
- Wishlist items
- Rewards points:
  - Current balance
  - Total earned
  - Total redeemed
  - Transaction history
- Activity Log

### Update User Role

**API Endpoint:** `PUT /api/v1/admin/user/:id`

**Required Role:** `admin`

#### Request Body
```json
{
  "role": "intern"
}
```

#### Available Roles
- `user` - Regular customer (default)
- `admin` - Full administrative access
- `intern` - Limited access (products, media only)

#### Steps to Change Role
1. Open user details page
2. Find **Role** section
3. Select new role from dropdown
4. Click **Update Role**
5. User's permissions are immediately updated

### Delete User

**API Endpoint:** `DELETE /api/v1/admin/user/:id`

**Required Role:** `admin`

**Warning:** This is a permanent action. User data, orders, and history will be retained for legal/accounting purposes, but the account will be deactivated.

---

## Coupon Management

### View All Coupons

**Frontend Route:** `/admin/coupons`

**API Endpoint:** `GET /api/v1/admin/coupons`

**Required Role:** `admin`

#### Features
- List all coupon codes
- Filter by:
  - Status (Active, Expired, Disabled)
  - Discount type (Percentage, Fixed Amount)
  - Date range
- View usage statistics:
  - Times used
  - Total discount given
  - Revenue generated
- Sort by creation date, expiry, usage count

### Create Coupon

**API Endpoint:** `POST /api/v1/admin/coupons`

**Required Role:** `admin`

#### Coupon Configuration

**Basic Settings:**
- Coupon Code (e.g., SUMMER25, WELCOME100)
- Description/Name
- Discount Type:
  - Percentage (e.g., 25% off)
  - Fixed Amount (e.g., Rs. 500 off)
- Discount Value

**Usage Restrictions:**
- Minimum Order Amount
- Maximum Discount Amount (for percentage coupons)
- Valid From Date
- Valid Until Date
- Usage Limit per Coupon
- Usage Limit per User
- Allowed User Roles
- First Order Only (yes/no)

**Product Restrictions:**
- Applicable Categories
- Excluded Categories
- Specific Products
- Excluded Products
- Brands

**Status:**
- Active/Inactive

#### Request Body Example
```json
{
  "code": "SUMMER25",
  "description": "25% off summer collection",
  "discountType": "percentage",
  "discountValue": 25,
  "minOrderAmount": 2000,
  "maxDiscount": 1000,
  "validFrom": "2024-06-01",
  "validUntil": "2024-08-31",
  "usageLimit": 1000,
  "usageLimitPerUser": 1,
  "applicableCategories": ["Sunglasses"],
  "status": "active"
}
```

### Update Coupon

**API Endpoint:** `PUT /api/v1/admin/coupon/:id`

**Required Role:** `admin`

Edit existing coupon codes. Same fields as create.

### Delete Coupon

**API Endpoint:** `DELETE /api/v1/admin/coupon/:id`

**Required Role:** `admin`

Remove coupon from system. Consider disabling instead of deleting to preserve usage history.

---

## Returns Management

### View All Returns

**Frontend Route:** `/admin/returns`

**API Endpoint:** `GET /api/v1/admin/returns`

**Required Role:** `admin`

#### Features
- List all return requests
- Filter by:
  - Status (Pending, Approved, Rejected, Refund Processed)
  - Reason (Defective, Wrong Item, Size Issue, etc.)
  - Date range
  - Refund amount range
- Search by order number or customer name
- Priority indicators (high-value returns)

#### Return Status Flow
1. **Pending Review** - New request submitted
2. **Approved** - Return approved, awaiting item receipt
3. **Return Shipped** - Customer shipped item back
4. **Inspection in Progress** - Item being inspected
5. **Refund Approved** - Inspection passed, refund approved
6. **Refund Processed** - Money refunded to customer
7. **Rejected** - Return request denied
8. **Cancelled** - Customer cancelled request

### View Return Details

**Frontend Route:** `/admin/returns/:id`

**API Endpoint:** `GET /api/v1/admin/returns/:id`

**Required Role:** `admin`

#### Return Information
- Return request number
- Original order details
- Customer information
- Items being returned:
  - Product details
  - Quantity
  - Price
  - Reason for return
- Return reason (customer's explanation)
- Photos uploaded by customer
- Return tracking information
- Inspection notes
- Refund details:
  - Refund method
  - Refund amount
  - Processing date
  - Transaction ID
- Timeline/History of return

### Update Return Status

**API Endpoint:** `PUT /api/v1/admin/returns/:id`

**Required Role:** `admin`

#### Request Body
```json
{
  "status": "Approved",
  "inspectionNotes": "Product condition verified, return approved",
  "refundAmount": 4999,
  "adminNotes": "Customer satisfied with resolution"
}
```

#### Steps to Process Return
1. Review return request details
2. Check customer photos and reason
3. Decide to approve or reject
4. If approved:
   - Generate return shipping label (optional)
   - Wait for item receipt
   - Inspect received item
   - Update inspection notes
   - Approve or reject refund
5. Process refund (if approved)
6. Update status at each step
7. Customer receives email notifications

### Process Refund

**API Endpoint:** `PUT /api/v1/admin/returns/:id/refund`

**Required Role:** `admin`

#### Request Body
```json
{
  "refundMethod": "original_payment_method",
  "refundAmount": 4999,
  "transactionId": "REF-2024-12345",
  "notes": "Refund processed to original card"
}
```

#### Refund Methods
- Original payment method
- Store credit/Gift card
- Bank transfer
- Manual check

### Delete Return Record

**API Endpoint:** `DELETE /api/v1/admin/returns/:id`

**Required Role:** `admin`

**Note:** This is a soft delete for administrative cleanup. Use sparingly.

---

## Media Library

**Note:** Both **Admin** and **Intern** roles have access to media library.

**Frontend Route:** `/admin/media`

### Overview

The Media Library is a centralized system for managing all digital assets used across the platform.

### View Folders

**API Endpoint:** `GET /api/v1/admin/media/folders`

**Required Roles:** `admin`, `intern`

#### Default Folders
- Products
- Banners
- Categories
- Users/Avatars
- Blog Posts
- Email Templates
- Returns/Customer Photos

### Create Folder

**API Endpoint:** `POST /api/v1/admin/media/folders`

**Required Roles:** `admin`, `intern`

#### Request Body
```json
{
  "folderName": "Summer Collection 2024",
  "parentFolder": "Products"
}
```

### Delete Folder

**API Endpoint:** `DELETE /api/v1/admin/media/folders`

**Required Roles:** `admin`, `intern`

**Warning:** Deleting a folder moves all assets to root or requires folder to be empty.

### View Assets

**API Endpoint:** `GET /api/v1/admin/media/assets`

**Required Roles:** `admin`, `intern`

#### Query Parameters
```
?folder=Products&page=1&limit=50&sortBy=uploadDate&order=desc
```

#### Features
- Grid/List view toggle
- Filter by:
  - File type (Images, Videos, Documents)
  - Upload date
  - File size
  - Folder
- Search by filename or tags
- Preview images and videos
- View file details:
  - Filename
  - File size
  - Dimensions (for images)
  - Upload date
  - Uploader name
  - Public URL
  - Used in (which products/pages)

### Upload Assets

**API Endpoint:** `POST /api/v1/admin/media/assets`

**Required Roles:** `admin`, `intern`

#### Upload Methods
1. **Drag & Drop**: Drag files into media library
2. **Browse**: Click "Upload" button to select files
3. **Bulk Upload**: Select multiple files at once

#### Supported File Types
- Images: JPG, JPEG, PNG, GIF, WebP, SVG
- Videos: MP4, WebM, MOV
- Documents: PDF

#### Request Format
```
POST with multipart/form-data
```

#### Request Fields
```
files: [File, File, ...]
folder: "Products"
tags: "sunglasses,summer,featured"
```

#### Image Optimization
- Automatic compression
- Multiple size variants (thumbnail, medium, large, original)
- WebP conversion for supported browsers
- Lazy loading URLs

### Delete Asset

**API Endpoint:** `DELETE /api/v1/admin/media/assets`

**Required Roles:** `admin`, `intern`

#### Request Body
```json
{
  "assetId": "65a1b2c3d4e5f6789abcdef0"
}
```

**Warning:** System checks if asset is in use before deletion.

### Move Asset

**API Endpoint:** `PUT /api/v1/admin/media/assets/move`

**Required Roles:** `admin`, `intern`

#### Request Body
```json
{
  "assetId": "65a1b2c3d4e5f6789abcdef0",
  "targetFolder": "Products/Sunglasses"
}
```

Move assets between folders for better organization.

---

## Analytics & Reports

### Analytics Dashboard

**Frontend Route:** `/admin/analytics`

**API Endpoint:** `GET /api/v1/admin/analytics`

**Required Role:** `admin`

#### Query Parameters
```
?startDate=2024-01-01&endDate=2024-12-31&metric=revenue
```

#### Available Metrics

**Sales Analytics:**
- Total Revenue (by period)
- Revenue Trends (daily, weekly, monthly)
- Average Order Value
- Sales by Category
- Sales by Product
- Sales by Brand
- Top Performing Products
- Conversion Rate

**Order Analytics:**
- Total Orders
- Order Status Breakdown
- Orders by Payment Method
- Cancelled Orders Rate
- Return Rate
- Average Items per Order

**Customer Analytics:**
- New Customers
- Returning Customers
- Customer Lifetime Value
- Customer Acquisition Cost
- Geographic Distribution
- Customer Segments

**Product Analytics:**
- Most Viewed Products
- Best Sellers
- Slow-Moving Items
- Out of Stock Items
- Low Stock Alerts
- Product Rating Distribution

**Traffic Analytics:**
- Page Views
- Unique Visitors
- Bounce Rate
- Traffic Sources
- Popular Search Terms
- Category Views

#### Export Reports
- Download as PDF
- Download as Excel
- Download as CSV
- Schedule automated email reports

### Top Customers

**API Endpoint:** `GET /api/v1/admin/customers/top`

**Required Role:** `admin`

#### Query Parameters
```
?limit=50&sortBy=totalSpent&period=last_year
```

View your most valuable customers:
- Total amount spent
- Number of orders
- Average order value
- Customer since date
- Last purchase date
- Reward points balance

---

## Customer Support

### View Messages

**Frontend Route:** `/admin/messages`

**API Endpoint:** Not explicitly defined (likely part of contact routes)

**Required Role:** `admin`

#### Features
- View all customer inquiries from contact form
- Filter by:
  - Status (New, In Progress, Resolved, Closed)
  - Priority (High, Medium, Low)
  - Date received
  - Category (Order Issue, Product Question, Returns, General)
- Assign messages to team members
- Mark as read/unread
- Add internal notes
- Respond to customers via email

#### Message Details
- Customer name and email
- Subject
- Message content
- Date submitted
- Related order (if applicable)
- Status
- Priority
- Assigned to
- Response history
- Internal notes

---

## Notifications

### Admin Notifications

**Frontend Route:** `/admin/notifications`

**API Endpoint:** `GET /api/v1/notifications` (admin-filtered)

**Required Role:** `admin`

#### Notification Types
- New orders placed
- Low stock alerts
- Return requests submitted
- Customer messages received
- Payment failures
- System errors
- User registrations
- Product reviews pending approval

#### Notification Settings
- Enable/Disable notification types
- Email notifications
- In-app notifications
- SMS notifications (if configured)
- Notification frequency

### Send Notifications

**API Endpoint:** Managed through notification system

**Required Role:** `admin`

#### Broadcast Notifications
- Send announcements to all users
- Send promotional messages
- Send system maintenance alerts
- Send order status updates

---

## Business Settings

**API Endpoint:** `GET/PUT /api/v1/business-settings`

**Required Role:** `admin`

### Configurable Settings

#### Store Information
- Store Name
- Store Logo
- Store Description
- Contact Email
- Contact Phone
- Business Address
- Tax Registration Number

#### Payment Settings
- Enabled Payment Methods
- Payment Gateway Credentials
- Currency Settings
- Tax Rates

#### Shipping Settings
- Shipping Zones
- Shipping Methods
- Shipping Rates
- Free Shipping Threshold
- Estimated Delivery Times

#### Email Settings
- SMTP Configuration
- Email Templates
- Sender Name and Email
- Email Signatures

#### Rewards Settings
- Points Earning Rate
- Points Redemption Rate
- Points Expiry Period
- Welcome Bonus
- Referral Bonus

#### SEO Settings
- Default Meta Title
- Default Meta Description
- Social Media Links
- Google Analytics ID
- Facebook Pixel ID

---

## API Reference

### Authentication
All admin API requests require authentication via JWT token stored in httpOnly cookie.

### Base URL
```
http://localhost:5000/api/v1
```

### Request Headers
```
Content-Type: application/json
Cookie: token=<jwt_token>
```

### Response Format
All API responses follow this structure:

#### Success Response
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { /* response data */ }
}
```

#### Error Response
```json
{
  "success": false,
  "message": "Error message",
  "error": "Detailed error information"
}
```

### Admin API Endpoints Summary

#### Orders
- `GET /api/v1/admin/orders` - List all orders
- `GET /api/v1/admin/order/:id` - Get order details
- `PUT /api/v1/admin/order/:id` - Update order status
- `DELETE /api/v1/admin/order/:id` - Delete order

#### Products
- `GET /api/v1/admin/products` - List all products
- `POST /api/v1/admin/product/create` - Create product
- `PUT /api/v1/admin/product/:id` - Update product
- `DELETE /api/v1/admin/product/:id` - Delete product

#### Users
- `GET /api/v1/admin/users` - List all users
- `GET /api/v1/admin/user/:id` - Get user details
- `PUT /api/v1/admin/user/:id` - Update user role
- `DELETE /api/v1/admin/user/:id` - Delete user

#### Coupons
- `GET /api/v1/admin/coupons` - List all coupons
- `POST /api/v1/admin/coupons` - Create coupon
- `PUT /api/v1/admin/coupon/:id` - Update coupon
- `DELETE /api/v1/admin/coupon/:id` - Delete coupon

#### Returns
- `GET /api/v1/admin/returns` - List all returns
- `GET /api/v1/admin/returns/:id` - Get return details
- `PUT /api/v1/admin/returns/:id` - Update return status
- `PUT /api/v1/admin/returns/:id/refund` - Process refund
- `DELETE /api/v1/admin/returns/:id` - Delete return

#### Media Library
- `GET /api/v1/admin/media/folders` - List folders
- `POST /api/v1/admin/media/folders` - Create folder
- `DELETE /api/v1/admin/media/folders` - Delete folder
- `GET /api/v1/admin/media/assets` - List assets
- `POST /api/v1/admin/media/assets` - Upload assets
- `DELETE /api/v1/admin/media/assets` - Delete asset
- `PUT /api/v1/admin/media/assets/move` - Move asset

#### Analytics
- `GET /api/v1/admin/dashboard` - Dashboard stats
- `GET /api/v1/admin/analytics` - Detailed analytics
- `GET /api/v1/admin/customers/top` - Top customers

---

## Admin Role Permissions

### Admin (Full Access)
✅ Dashboard & Analytics
✅ Order Management
✅ Product Management
✅ User Management
✅ Coupon Management
✅ Returns Management
✅ Media Library
✅ Customer Messages
✅ Notifications
✅ Business Settings

### Intern (Limited Access)
❌ Dashboard & Analytics
❌ Order Management
✅ Product Management
❌ User Management
❌ Coupon Management
❌ Returns Management
✅ Media Library
❌ Customer Messages
❌ Notifications
❌ Business Settings

---

## Best Practices

### Security
1. **Never share admin credentials**
2. **Use strong passwords** (min 12 characters)
3. **Logout when done** using shared computers
4. **Regular password changes** every 3 months
5. **Monitor login activity** for suspicious access
6. **Use HTTPS** always in production

### Order Processing
1. **Process orders promptly** within 24 hours
2. **Update status regularly** to keep customers informed
3. **Add tracking numbers** for shipped orders
4. **Double-check addresses** before shipping
5. **Handle cancellations quickly** to maintain trust

### Product Management
1. **High-quality images** (minimum 1000x1000px)
2. **Detailed descriptions** with specifications
3. **Accurate stock levels** to avoid overselling
4. **Regular price reviews** and competitive analysis
5. **SEO optimization** for better visibility
6. **Clear product categorization**

### Customer Service
1. **Respond within 24 hours** to inquiries
2. **Professional communication** always
3. **Empathy for customer issues**
4. **Clear refund policies**
5. **Document all interactions**

### Returns Management
1. **Review returns promptly** within 48 hours
2. **Fair inspection** of returned items
3. **Quick refund processing** (3-5 business days)
4. **Document condition** of returned products
5. **Track return trends** to identify quality issues

---

## Troubleshooting

### Can't Access Admin Panel?
- Verify you have admin role assigned
- Clear browser cookies and cache
- Try logging in again
- Contact system administrator

### Orders Not Showing?
- Check date filters
- Verify API connection
- Refresh the page
- Check server logs

### Can't Upload Images?
- Check file size (max 5MB)
- Verify file format (JPG, PNG)
- Check internet connection
- Try different browser

### Analytics Not Loading?
- Verify date range selection
- Check if data exists for period
- Clear browser cache
- Check server performance

---

## Support & Contact

For technical issues or questions about admin functionalities:

**Email:** admin-support@megahimalayan.com  
**Phone:** [Admin Support Number]  
**System Administrator:** [Name/Contact]

---

**Mega Himalayan Admin Panel** - Empowering efficient business management 🏔️
