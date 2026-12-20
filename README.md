# ShopEase - Full Stack E-Commerce (CodeAlpha Task 1)

Full Stack Developer Internship project at CodeAlpha.

## Features
- Product listing, search, category filter, sorting
- Separate product details page (`product.html?id=1`)
- Shopping cart (add, update quantity, remove) saved per user in the database, and wishlist
- User registration and login (bcrypt password hashing + JWT)
- Checkout and order processing (orders saved in SQLite database)
- View and cancel orders
- Server-side price calculation for orders

## Tech Stack
- Frontend: HTML, CSS, JavaScript
- Backend: Node.js, Express.js
- Database: SQLite (better-sqlite3)
- Auth: JWT, bcryptjs

## Project Structure
```
CodeAlpha_Ecommerce/
├── index.html
├── style.css
├── product.html
├── script.js
├── product.js
└── backend/
    ├── server.js
    └── package.json
```

## Run Locally
```bash
cd backend
npm install
npm start
```
Backend runs at http://localhost:5000. Then open `index.html` in the browser.

## API Endpoints
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | /api/products | All products | No |
| GET | /api/products/:id | Single product | No |
| POST | /api/register | Create account | No |
| POST | /api/login | Login, returns JWT | No |
| GET | /api/cart | Get my saved cart | Yes |
| PUT | /api/cart | Save my cart | Yes |
| POST | /api/orders | Place order | Yes |
| GET | /api/orders | My orders | Yes |
| PUT | /api/orders/:orderId/cancel | Cancel order | Yes |

## Deployment
Deploy `backend/` on Render/Railway, set `JWT_SECRET`, then update `API` in `script.js` with the deployed URL.
