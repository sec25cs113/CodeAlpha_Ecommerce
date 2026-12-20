const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Database = require("better-sqlite3");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const SECRET = process.env.JWT_SECRET || "change-this-secret-in-production";

// ---------- DATABASE ----------
const db = new Database("shop.db");

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  price REAL NOT NULL,
  category TEXT,
  image TEXT,
  description TEXT
);
CREATE TABLE IF NOT EXISTS cart_items (
  user_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  PRIMARY KEY (user_id, product_id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT UNIQUE NOT NULL,
  user_id INTEGER NOT NULL,
  date TEXT NOT NULL,
  customer TEXT,
  phone TEXT,
  address TEXT,
  payment TEXT,
  total REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'Confirmed',
  FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL,
  product_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  price REAL NOT NULL,
  quantity INTEGER NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(order_id)
);
`);

// Seed products (only first time)
if (db.prepare("SELECT COUNT(*) AS c FROM products").get().c === 0) {
  const insert = db.prepare(
    "INSERT INTO products (id, name, price, category, image, description) VALUES (?,?,?,?,?,?)"
  );
  const seed = [
    [1, "Wireless Headphones", 1499, "Electronics",
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80",
      "Enjoy clear sound and comfortable listening with wireless headphones."],
    [2, "Smart Watch", 1999, "Electronics",
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80",
      "A stylish smartwatch for everyday activities."],
    [3, "Running Shoes", 2499, "Fashion",
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80",
      "Comfortable shoes for walking and running."],
    [4, "Backpack", 999, "Accessories",
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80",
      "A spacious backpack for everyday use."]
  ];
  seed.forEach(p => insert.run(...p));
}

// ---------- AUTH MIDDLEWARE ----------
function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Please login first" });
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Session expired, please login again" });
  }
}

// ---------- PRODUCT ROUTES ----------
app.get("/api/products", (req, res) => {
  res.json(db.prepare("SELECT * FROM products").all());
});

app.get("/api/products/:id", (req, res) => {
  const product = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json(product);
});

// ---------- AUTH ROUTES ----------
app.post("/api/register", (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ message: "All fields are required" });
  if (password.length < 6)
    return res.status(400).json({ message: "Password must be at least 6 characters" });

  const cleanEmail = email.trim().toLowerCase();
  if (db.prepare("SELECT id FROM users WHERE email = ?").get(cleanEmail))
    return res.status(409).json({ message: "Email already registered!" });

  const hash = bcrypt.hashSync(password, 10);
  db.prepare("INSERT INTO users (name, email, password) VALUES (?,?,?)")
    .run(name.trim(), cleanEmail, hash);

  res.status(201).json({ message: "Registration successful" });
});

app.post("/api/login", (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare("SELECT * FROM users WHERE email = ?")
    .get((email || "").trim().toLowerCase());

  if (!user || !bcrypt.compareSync(password || "", user.password))
    return res.status(401).json({ message: "Invalid Email or Password!" });

  const token = jwt.sign({ id: user.id, name: user.name, email: user.email }, SECRET, {
    expiresIn: "7d"
  });
  res.json({ token, user: { name: user.name, email: user.email } });
});

// ---------- CART ROUTES (saved per user) ----------
app.get("/api/cart", auth, (req, res) => {
  const rows = db.prepare("SELECT product_id AS id, quantity FROM cart_items WHERE user_id = ?")
    .all(req.user.id);
  res.json(rows);
});

app.put("/api/cart", auth, (req, res) => {
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  const getProduct = db.prepare("SELECT id FROM products WHERE id = ?");

  const save = db.transaction(() => {
    db.prepare("DELETE FROM cart_items WHERE user_id = ?").run(req.user.id);
    const insert = db.prepare(
      "INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?,?,?)"
    );
    for (const item of items) {
      const qty = parseInt(item.quantity, 10);
      if (getProduct.get(item.id) && qty > 0) insert.run(req.user.id, item.id, qty);
    }
  });
  save();

  res.json({ message: "Cart saved" });
});

// ---------- ORDER ROUTES ----------
app.post("/api/orders", auth, (req, res) => {
  const { customer, phone, address, payment, items } = req.body;

  if (!customer || !phone || !address || !payment)
    return res.status(400).json({ message: "Please fill all checkout details" });
  if (!Array.isArray(items) || items.length === 0)
    return res.status(400).json({ message: "Cart is empty" });

  // Price is calculated on the server (never trust the browser)
  const getProduct = db.prepare("SELECT * FROM products WHERE id = ?");
  let subtotal = 0;
  const lines = [];

  for (const item of items) {
    const product = getProduct.get(item.id);
    const qty = parseInt(item.quantity, 10);
    if (!product || !qty || qty < 1)
      return res.status(400).json({ message: "Invalid item in cart" });
    subtotal += product.price * qty;
    lines.push({ product, qty });
  }

  const delivery = subtotal >= 2000 ? 0 : 50;
  const total = subtotal + delivery;
  const orderId = "ORD" + Date.now();
  const date = new Date().toLocaleString("en-IN");

  const placeOrder = db.transaction(() => {
    db.prepare(
      `INSERT INTO orders (order_id, user_id, date, customer, phone, address, payment, total, status)
       VALUES (?,?,?,?,?,?,?,?, 'Confirmed')`
    ).run(orderId, req.user.id, date, customer, phone, address, payment, total);

    const insertItem = db.prepare(
      "INSERT INTO order_items (order_id, product_id, name, price, quantity) VALUES (?,?,?,?,?)"
    );
    lines.forEach(l => insertItem.run(orderId, l.product.id, l.product.name, l.product.price, l.qty));
    db.prepare("DELETE FROM cart_items WHERE user_id = ?").run(req.user.id);
  });
  placeOrder();

  res.status(201).json({ orderId, date, customer, payment, total, status: "Confirmed" });
});

app.get("/api/orders", auth, (req, res) => {
  const orders = db.prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC").all(req.user.id);
  const getItems = db.prepare("SELECT name, price, quantity FROM order_items WHERE order_id = ?");

  res.json(orders.map(o => ({
    orderId: o.order_id,
    date: o.date,
    customer: o.customer,
    phone: o.phone,
    address: o.address,
    payment: o.payment,
    total: o.total,
    status: o.status,
    items: getItems.all(o.order_id)
  })));
});

app.put("/api/orders/:orderId/cancel", auth, (req, res) => {
  const order = db.prepare("SELECT * FROM orders WHERE order_id = ? AND user_id = ?")
    .get(req.params.orderId, req.user.id);

  if (!order) return res.status(404).json({ message: "Order not found" });
  if (order.status === "Cancelled")
    return res.status(400).json({ message: "Order already cancelled!" });

  db.prepare("UPDATE orders SET status = 'Cancelled' WHERE order_id = ?").run(order.order_id);
  res.json({ message: "Order cancelled successfully" });
});

app.get("/", (req, res) => res.send("E-commerce API is running"));

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
