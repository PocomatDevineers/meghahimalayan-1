# Mega Himalayan - User Manual

## Table of Contents
1. [Getting Started](#getting-started)
2. [Account Management](#account-management)
3. [Shopping Features](#shopping-features)
4. [Orders & Payments](#orders--payments)
5. [Returns & Refunds](#returns--refunds)
6. [Rewards Program](#rewards-program)
7. [Support & Help](#support--help)

---

## Getting Started

### Creating Your Account

1. Visit the website and click **Sign Up** in the top navigation
2. Fill in your details:
   - Full Name
   - Email Address
   - Password (minimum 8 characters)
   - Phone Number
3. Agree to Terms & Conditions
4. Click **Create Account**
5. You'll receive a welcome email confirmation

### Logging In

1. Click **Login** in the navigation bar
2. Enter your email and password
3. Click **Sign In**
4. You can also use **Social Login** (Google/Facebook)

**Route:** `/login`

### Forgot Password?

1. Click **Forgot Password** on the login page
2. Enter your registered email
3. Check your inbox for a password reset link
4. Click the link and create a new password
5. Your password is now updated!

**Routes:** 
- `/forgot-password`
- `/password/reset/:token`

---

## Account Management

### View Your Profile

Access your account dashboard to manage all your information.

**Route:** `/account`

### Update Personal Information

1. Go to your **Account** page
2. Click **Edit Profile**
3. Update your:
   - Name
   - Email
   - Phone Number
4. Click **Save Changes**

### Change Password

1. Navigate to **Account** → **Security**
2. Enter your current password
3. Enter your new password (twice)
4. Click **Update Password**

### Managing Addresses

#### Add New Address
1. Go to **Account** → **Addresses**
2. Click **Add New Address**
3. Fill in:
   - Street Address
   - City
   - State/Province
   - Postal Code
   - Country
   - Phone Number
4. Mark as **Default Address** (optional)
5. Click **Save Address**

#### Edit Address
1. Find the address in your address book
2. Click **Edit**
3. Make changes
4. Click **Update**

#### Delete Address
1. Find the address you want to remove
2. Click **Delete**
3. Confirm deletion

---

## Shopping Features

### Browsing Products

**Route:** `/shop`

#### View All Products
- Navigate to the **Shop** page
- Browse through our complete product catalog

#### Filter Products
Use filters to narrow down your search:
- **Category**: Eyeglasses, Sunglasses, Watches, Perfumes, etc.
- **Brand**: Select your favorite brands
- **Price Range**: Set minimum and maximum price
- **Frame Material**: Metal, Plastic, Wood, etc.
- **Gender**: Men, Women, Unisex
- **Color**: Filter by frame color

#### Search Products
1. Use the search bar in the navigation
2. Type product name, brand, or keywords
3. Press Enter to see results

**Route:** `/search`

### Product Details

**Route:** `/product/:id`

View comprehensive product information:
- High-quality product images
- Product name and brand
- Current price and discounts
- Detailed description
- Specifications
- Available colors and sizes
- Stock availability
- Customer reviews and ratings

### Customer Reviews

#### Read Reviews
- Scroll to the **Reviews** section on any product page
- View overall rating and individual reviews
- See helpful/verified purchase badges

#### Write a Review
1. You must purchase the product first
2. Go to **Orders** → Find your order
3. Click **Write Review**
4. Rate the product (1-5 stars)
5. Write your review (optional)
6. Submit

#### Edit Your Review
1. Go to the product page
2. Find your review
3. Click **Edit**
4. Make changes and save

### Wishlist

**Route:** `/wishlist`

#### Add to Wishlist
1. Click the **heart icon** on any product card
2. Product is added to your wishlist
3. View all saved items on the Wishlist page

#### Remove from Wishlist
- Click the heart icon again, or
- Go to Wishlist page and click **Remove**

---

## Orders & Payments

### Shopping Cart

**Route:** `/cart`

#### Add Items to Cart
1. Browse products
2. Select quantity and options (color, size)
3. Click **Add to Cart**

#### Manage Cart
- Update quantities using +/- buttons
- Remove items with the **Remove** button
- Cart automatically calculates:
  - Subtotal
  - Shipping charges
  - Tax
  - Discounts
  - Total amount

### Checkout Process

**Route:** `/checkout`

#### Step 1: Shipping Information
1. Select or add a delivery address
2. Enter contact details
3. Click **Continue to Payment**

#### Step 2: Apply Coupons (Optional)
1. Enter coupon code in the **Promo Code** field
2. Click **Apply**
3. Discount is automatically calculated

#### Step 3: Payment
1. Choose payment method:
   - **Credit/Debit Card**
   - **Digital Wallets** (Khalti, eSewa)
   - **Cash on Delivery** (if available)
2. Enter payment details
3. Review your order summary
4. Click **Place Order**

#### Order Confirmation
- You'll see a confirmation message
- Order details are sent to your email
- Track your order from the Orders page

**Route:** `/order-confirmation`

### View Your Orders

**Route:** `/orders`

Access all your orders:
- Order number and date
- Items ordered
- Order status (Processing, Shipped, Delivered, etc.)
- Total amount paid
- Tracking information (when available)

### Track an Order

1. Go to **Orders** page
2. Click on the order you want to track
3. View detailed status:
   - Order Placed
   - Payment Confirmed
   - Processing
   - Shipped
   - Out for Delivery
   - Delivered

### Cancel an Order

1. Go to **Orders** page
2. Find the order (must be in "Processing" status)
3. Click **Cancel Order**
4. Select cancellation reason
5. Confirm cancellation
6. Refund will be processed within 7-10 business days

---

## Returns & Refunds

### Return Policy

**Route:** `/returns`

View our complete return policy including:
- Return eligibility (30-day window)
- Conditions for returns
- Items that cannot be returned
- Refund processing times

### Request a Return

**Route:** `/order/:id/return`

#### Steps to Return an Item

1. Go to **Orders** page
2. Find the order you want to return
3. Click **Return Items**
4. Select items to return
5. Choose return reason:
   - Defective/Damaged
   - Wrong item received
   - Size/fit issues
   - Changed mind
   - Other
6. Upload photos of the item (if applicable)
7. Add detailed description
8. Submit return request

### Track Your Returns

**Route:** `/my-returns`

Monitor all your return requests:
- Return request number
- Date submitted
- Items being returned
- Return status:
  - Pending Review
  - Approved
  - Return Shipped
  - Inspection in Progress
  - Refund Approved
  - Refund Processed
  - Rejected
- Refund amount
- Tracking information for return shipment

### Cancel a Return Request

1. Go to **My Returns** page
2. Find the return (must be "Pending Review" status)
3. Click **Cancel Return**
4. Confirm cancellation

---

## Rewards Program

**Route:** `/rewards`

### How Rewards Work

Earn Mega Coins on every purchase and redeem them for discounts!

#### Earning Coins
- **Sign Up Bonus**: 100 coins
- **Purchase Rewards**: 1 coin per Rs. 100 spent
- **Review Products**: 50 coins per review
- **Birthday Bonus**: Special coins on your birthday
- **Referral Bonus**: Earn when friends make their first purchase

#### Coins Value
- **100 Mega Coins = Rs. 10 discount**

### View Your Balance
- Check your current coin balance on the Rewards page
- View transaction history
- See coins earned and redeemed

### Redeem Coins

1. Go to **Checkout** page
2. Select **Use Mega Coins**
3. Enter number of coins to redeem
4. Discount is automatically applied
5. Complete your purchase

### Coins Expiry
- Coins expire after 12 months of inactivity
- Use them or lose them!

---

## Support & Help

### Shipping Information

**Route:** `/shipping`

Learn about:
- Shipping zones and rates
- Estimated delivery times
- Tracking your shipment
- International shipping options

### Frequently Asked Questions

**Route:** `/faq`

Find quick answers to common questions:
- Account and login issues
- Order and payment questions
- Shipping and delivery
- Returns and refunds
- Product information
- Rewards program

### Contact Customer Support

**Route:** `/contact`

#### Get in Touch

1. Visit the **Contact** page
2. Fill out the contact form:
   - Your Name
   - Email Address
   - Subject
   - Message
3. Click **Send Message**
4. Our team will respond within 24-48 hours

#### Contact Information
- **Email**: support@megahimalayan.com
- **Phone**: [Phone Number]
- **Business Hours**: Mon-Fri, 9 AM - 6 PM

### Eyewear Guide

**Route:** `/how-to-choose-eyewear`

Expert tips on:
- Choosing the right frame for your face shape
- Understanding lens types
- Frame materials explained
- Style guides and trends
- Maintenance and care tips

### Legal Information

#### Privacy Policy
**Route:** `/privacy`

Learn how we protect your personal information and data.

#### Terms & Conditions
**Route:** `/terms`

Read our terms of service, user agreements, and policies.

---

## Quick Reference - All User Routes

### Public Pages
- `/` - Home Page
- `/shop` - Product Catalog
- `/product/:id` - Product Details
- `/search` - Search Results
- `/how-to-choose-eyewear` - Eyewear Guide

### Authentication
- `/login` - User Login
- `/signup` - Create Account
- `/forgot-password` - Password Recovery
- `/password/reset/:token` - Reset Password

### User Account
- `/account` - Account Dashboard
- `/orders` - Order History
- `/wishlist` - Saved Items
- `/rewards` - Rewards Program

### Shopping
- `/cart` - Shopping Cart
- `/checkout` - Checkout Process
- `/order-confirmation` - Order Success
- `/order-failed` - Payment Failed

### Returns
- `/returns` - Return Policy
- `/my-returns` - My Return Requests
- `/order/:id/return` - Create Return Request

### Information
- `/shipping` - Shipping Info
- `/faq` - FAQs
- `/contact` - Contact Us
- `/privacy` - Privacy Policy
- `/terms` - Terms & Conditions

---

## Tips for Best Experience

### Shopping Tips
1. **Create a Wishlist**: Save items you like for later
2. **Enable Notifications**: Get alerts on price drops and new arrivals
3. **Check Reviews**: Read what other customers say
4. **Use Filters**: Narrow down products quickly
5. **Subscribe to Newsletter**: Get exclusive deals

### Account Security
1. **Use Strong Passwords**: Mix letters, numbers, and symbols
2. **Update Password Regularly**: Change every 3-6 months
3. **Logout on Shared Devices**: Always logout when done
4. **Verify Emails**: Check sender before clicking links
5. **Enable Two-Factor Authentication**: (if available)

### Order Management
1. **Save Addresses**: Pre-save addresses for quick checkout
2. **Track Orders**: Monitor delivery progress
3. **Keep Receipts**: Save order confirmation emails
4. **Review Products**: Help others with your feedback
5. **Use Rewards**: Don't let coins expire

---

## Troubleshooting

### Can't Login?
- Verify email and password
- Try password reset
- Clear browser cache
- Check if account is verified

### Order Issues?
- Check order status in Orders page
- Contact support with order number
- Review our return policy

### Payment Failed?
- Verify card details
- Check bank balance
- Try different payment method
- Contact your bank

### Not Receiving Emails?
- Check spam/junk folder
- Add us to safe senders
- Verify email address in account
- Contact support

---

## Newsletter & Marketing

### Subscribe to Newsletter
Stay updated with:
- New product launches
- Exclusive discounts
- Style tips and trends
- Special events and sales

### Unsubscribe
If you wish to stop receiving marketing emails:
- Click **Unsubscribe** link at bottom of any email
- Or contact support to opt-out

---

**Need More Help?**

Visit our [Contact Page](/contact) or email us at support@megahimalayan.com

Thank you for shopping with Mega Himalayan! 🏔️
