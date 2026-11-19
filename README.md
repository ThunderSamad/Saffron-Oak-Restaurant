# Saffron & Oak — Restaurant Reservation Website

A responsive restaurant website with a menu, guest table reservations, reservation lookup, contact form and an administrator dashboard.

## Technology

- **Frontend:** HTML5, CSS3 and Vanilla JavaScript
- **Backend:** Node.js and Express.js
- **Database:** MongoDB with Mongoose
- **Authentication:** JSON Web Tokens and bcrypt password hashing

## Features

- Responsive home, menu, story and contact pages
- Restaurant flower emblem in the navigation/footer and matching browser-tab favicon
- Cosmic Latte, Mocha Cream and Deep Burgundy visual theme
- Dish cards with dish-specific image mapping and image fallbacks
- Menu category filtering and search
- Table availability checking and guest reservations without requiring customer login
- Reservation lookup using the booking email and phone number
- Admin-only login and protected dashboard
- Admin reservation status management, table management, menu management and contact-message viewing
- Server-side validation and duplicate-slot protection for reservations

## Requirements

Install these before running the project:

1. Node.js (LTS) and npm
2. MongoDB Community Server running locally **or** a MongoDB Atlas database
3. A code editor such as Visual Studio Code

Verify Node.js and npm:

```bash
node -v
npm -v
```

## Setup and run

Open a terminal in the project folder.

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to a new file named `.env`.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Windows Command Prompt:

```cmd
copy .env.example .env
```

Open `.env` and set your own values:

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/saffron_oak
JWT_SECRET=use_a_long_random_secret_at_least_32_characters
ADMIN_EMAIL=admin@yourrestaurant.com
ADMIN_PASSWORD=use_a_unique_password_at_least_12_characters
```

For MongoDB Atlas, replace `MONGODB_URI` with your Atlas connection string. Keep `.env` private. It is excluded from Git by `.gitignore`.

### 3. Start MongoDB

If using MongoDB Community Server, make sure its service is running before starting the website. If using Atlas, make sure your database user and network access are configured.

### 4. Seed initial data

```bash
npm run seed
```

This creates the configured admin account (if one does not already exist), sample restaurant tables and the initial menu.

### 5. Start the website

```bash
npm start
```

Open:

- Website: http://localhost:3000
- Admin sign-in: http://localhost:3000/login.html
- Admin dashboard: http://localhost:3000/admin.html

Use the email and password that **you entered in your own `.env` file**. There is no shared default admin password.

For development with automatic restart:

```bash
npm run dev
```

## Testing checklist

Run the JavaScript syntax check:

```bash
npm run check
```

Then test in the browser:

1. Open the home page and confirm the flower logo and favicon appear.
2. Open Menu. Check category filters, search, dish names, prices and matching photos.
3. Open Reserve. Submit a reservation as a guest without signing in.
4. Try checking availability for a full/invalid time and confirm a useful validation message appears.
5. Open My Bookings and look up the reservation using the same email and phone.
6. Sign in through the Admin link using the credentials configured in `.env`.
7. Confirm a pending reservation, then test rejecting/cancelling another test reservation.
8. Add and delete a test table; do not delete a table used by an active reservation.
9. Add and delete a test menu item.
10. Send a test contact message and confirm it appears in the admin dashboard.
11. Test the navigation and forms at desktop and mobile widths.

The website needs a reachable MongoDB database for end-to-end testing. `npm run check` checks JavaScript syntax only; it does not replace database/browser testing.

## Project structure

```text
Saffron-Oak-Restaurant-V3/
├── config/
│   └── db.js
├── middleware/
│   └── auth.js
├── models/
│   └── index.js
├── routes/
│   └── api.js
├── public/
│   ├── css/style.css
│   ├── js/app.js
│   ├── images/
│   │   ├── dishes/
│   │   └── saffron-oak-mark.svg
│   ├── favicon.svg
│   ├── index.html
│   ├── menu.html
│   ├── reserve.html
│   ├── bookings.html
│   ├── about.html
│   ├── contact.html
│   ├── login.html
│   └── admin.html
├── .env.example
├── .gitignore
├── package.json
├── seed.js
└── server.js
```

## GitHub safety

Before publishing:

- Keep `.env` out of Git. Never upload database credentials, JWT secrets or real passwords.
- Do not commit `node_modules`; GitHub and the ZIP intentionally exclude it. Anyone cloning the repository can run `npm install`.
- Use your own strong admin password and a private database connection string.
- Do not publish real customer names, phone numbers, emails or reservation records.

## Important notes

- Customer reservations are guest-friendly; customer login is not required to book a table.
- The Admin area is separate and requires administrator authentication.
- This is a student/demo restaurant project. Configure production hosting, HTTPS, rate limiting, backups, monitoring and privacy/legal notices before using it with real customers.
