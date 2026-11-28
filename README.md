# Rudravardhan Naturals Private Limited (RNPL) — Website

**Nature's Goodness, Your Wellness** · प्रकृति की शुद्धता, आपके स्वास्थ्य के लिए

A company and online-shopping website for RNPL: pure, natural Indian spices.
It is a static site (plain HTML, CSS and JavaScript) and works on GitHub Pages with no build step.

## Features
- Home, Products (shop), Product details, Cart, Checkout, About Us, Quality, Gallery, Contact/Enquiry
- **Hindi + English** language switch (remembered per visitor)
- Shopping cart with pack-size variants, quantity, slide-in cart drawer, coupon codes (`RNPL10`, `WELCOME5`) and a free-delivery threshold
- Checkout with address form, Cash on Delivery / UPI, order confirmation, and **send order on WhatsApp**
- Search, category filters and sorting on the shop page
- WhatsApp chat button, enquiry form (WhatsApp or email)
- Responsive layout for mobile, tablet and laptop
- New RNPL leaf logo (`assets/img/logo.svg`)

## Editing content
Everything you'll usually change is in **`assets/js/data.js`**:
- `RNPL_CONFIG`: phone, WhatsApp number, email, address, shipping fee, coupons
- `RNPL_PRODUCTS`: products, prices, MRP, pack sizes, descriptions (English and Hindi)
- `RNPL_I18N`: all on-page text in English and Hindi

> Contact: Manoj Sharma, +91 94253 92766 (phone and WhatsApp), companyrnpl@gmail.com. ⚠️ The address is still a **placeholder**.

## Run locally
Open `index.html` in a browser, or serve the folder:
```
python -m http.server 8000
```

## Planned next
- Customer login / signup and order history
- Online payment gateway (Razorpay / PhonePe)
- Admin panel for products and orders (backend + database)
- Real product photos (replace the illustrated packs)
- Custom domain (e.g. rudravardhannaturals.in)

## Data storage note
Right now the cart, orders and enquiries are kept in the visitor's browser (localStorage), and orders reach the business via WhatsApp.
A backend is needed later for central order management.
