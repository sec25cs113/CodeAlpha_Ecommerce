// ============ API SETTINGS ============
// Local testing:
const API = "https://shopease-backend-t135.onrender.com/api";
// After deploying backend (Render etc.), change to:
// const API = "https://your-backend-name.onrender.com/api";

async function api(path, options = {}) {
    const token = localStorage.getItem("token");
    const res = await fetch(API + path, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: "Bearer " + token } : {})
        }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || "Something went wrong");
    return data;
}

// Run a listener only if the element exists (script.js is shared by index.html and product.html)
function on(id, eventName, handler) {
    const element = document.getElementById(id);
    if (element) element.addEventListener(eventName, handler);
}

// ============ PRODUCT DATABASE (fallback if backend is offline) ============
let products = [
    { id: 1, name: "Wireless Headphones", price: 1499, category: "Electronics",
      image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80",
      description: "Enjoy clear sound and comfortable listening with wireless headphones." },
    { id: 2, name: "Smart Watch", price: 1999, category: "Electronics",
      image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80",
      description: "A stylish smartwatch for everyday activities." },
    { id: 3, name: "Running Shoes", price: 2499, category: "Fashion",
      image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80",
      description: "Comfortable shoes for walking and running." },
    { id: 4, name: "Backpack", price: 999, category: "Accessories",
      image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80",
      description: "A spacious backpack for everyday use." }
];

// ============ STORAGE ============
// Cart: saved in browser, and also in the database when the user is logged in
let cart = JSON.parse(localStorage.getItem("cart")) || [];
let wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];
let orders = [];

function saveData() {
    localStorage.setItem("cart", JSON.stringify(cart));
    localStorage.setItem("wishlist", JSON.stringify(wishlist));
    syncCartToServer();
}

// ============ CART <-> DATABASE SYNC ============
function syncCartToServer() {
    if (!localStorage.getItem("token")) return;
    api("/cart", {
        method: "PUT",
        body: JSON.stringify({
            items: cart.map(item => ({ id: item.id, quantity: item.quantity }))
        })
    }).catch(err => console.warn("Cart sync failed:", err.message));
}

async function mergeCartFromServer() {
    try {
        const serverCart = await api("/cart");
        const merged = {};

        serverCart.forEach(item => { merged[item.id] = item.quantity; });
        cart.forEach(item => {
            merged[item.id] = Math.max(merged[item.id] || 0, item.quantity);
        });

        cart = Object.entries(merged)
            .map(([id, quantity]) => {
                const product = products.find(p => p.id === Number(id));
                return product ? { ...product, quantity } : null;
            })
            .filter(Boolean);

        saveData();
        displayCart();
    } catch (err) {
        console.warn("Could not load cart from server:", err.message);
    }
}

// ============ LOAD PRODUCTS FROM BACKEND ============
async function loadProducts() {
    try {
        products = await api("/products");
    } catch (err) {
        console.warn("Backend not reachable, using built-in products.", err);
    }
    filterProducts();
    displayWishlist();
}

// ============ DISPLAY PRODUCTS (search, filter, sort) ============
function productCard(product) {
    return `
        <div class="product-card">
            <img src="${product.image}" alt="${product.name}">
            <span class="category">${product.category}</span>
            <h3>${product.name}</h3>
            <p class="price">₹${product.price}</p>
            <button onclick="showDetails(${product.id})">View Details</button>
            <button onclick="addToCart(${product.id})">Add to Cart</button>
            <button class="wishlist-btn" onclick="toggleWishlist(${product.id})">
                ${wishlist.includes(product.id) ? "❤️" : "🤍"}
            </button>
        </div>`;
}

function filterProducts() {
    const container = document.getElementById("product-list");
    if (!container) return;

    const search = document.getElementById("search-input").value.toLowerCase();
    const category = document.getElementById("category-filter").value;
    const sort = document.getElementById("sort-filter").value;

    let filtered = products.filter(p =>
        p.name.toLowerCase().includes(search) &&
        (category === "All" || p.category === category)
    );

    if (sort === "low") filtered.sort((a, b) => a.price - b.price);
    if (sort === "high") filtered.sort((a, b) => b.price - a.price);
    if (sort === "name") filtered.sort((a, b) => a.name.localeCompare(b.name));

    container.innerHTML = filtered.length === 0
        ? "<p>No products found.</p>"
        : filtered.map(productCard).join("");
}

function displayProducts() { filterProducts(); }

// ============ PRODUCT DETAILS (separate page: product.html) ============
function showDetails(id) {
    window.location.href = "product.html?id=" + id;
}

// ============ CART ============
function addToCart(id) {
    const product = products.find(item => item.id === id);
    if (!product) return;

    const existingItem = cart.find(item => item.id === id);
    if (existingItem) existingItem.quantity++;
    else cart.push({ ...product, quantity: 1 });

    saveData();
    displayCart();
    alert("Product added to cart!");
}

function changeQuantity(id, amount) {
    const item = cart.find(item => item.id === id);
    if (!item) return;
    item.quantity += amount;
    if (item.quantity <= 0) cart = cart.filter(i => i.id !== id);
    saveData();
    displayCart();
}

function removeFromCart(id) {
    cart = cart.filter(item => item.id !== id);
    saveData();
    displayCart();
}

function displayCart() {
    const container = document.getElementById("cart-items");
    if (!container) return;

    if (cart.length === 0) {
        container.innerHTML = "<p>Your cart is empty!</p>";
    } else {
        container.innerHTML = cart.map(item => `
            <div class="cart-item">
                <img src="${item.image}" alt="${item.name}">
                <div>
                    <h3>${item.name}</h3>
                    <p>₹${item.price}</p>
                    <div class="quantity-controls">
                        <button onclick="changeQuantity(${item.id}, -1)">−</button>
                        <span>${item.quantity}</span>
                        <button onclick="changeQuantity(${item.id}, 1)">+</button>
                    </div>
                    <p>Subtotal: ₹${item.price * item.quantity}</p>
                    <button class="remove-btn" onclick="removeFromCart(${item.id})">Remove</button>
                </div>
            </div>`).join("");
    }

    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const delivery = cart.length === 0 ? 0 : subtotal >= 2000 ? 0 : 50;

    document.getElementById("subtotal").textContent = "Subtotal: ₹" + subtotal;
    document.getElementById("delivery").textContent = "Delivery: ₹" + delivery;
    document.getElementById("total").textContent = "Total: ₹" + (subtotal + delivery);
}

// ============ WISHLIST ============
function toggleWishlist(id) {
    if (wishlist.includes(id)) {
        wishlist = wishlist.filter(item => item !== id);
        alert("Removed from wishlist!");
    } else {
        wishlist.push(id);
        alert("Added to wishlist!");
    }
    saveData();
    displayWishlist();
    filterProducts();
    if (typeof refreshProductPage === "function") refreshProductPage();
}

function displayWishlist() {
    const container = document.getElementById("wishlist-items");
    if (!container) return;

    const items = products.filter(p => wishlist.includes(p.id));

    if (items.length === 0) {
        container.innerHTML = "<p>Your wishlist is empty.</p>";
        return;
    }

    container.innerHTML = items.map(product => `
        <div class="product-card">
            <img src="${product.image}" alt="${product.name}">
            <h3>${product.name}</h3>
            <p>₹${product.price}</p>
            <button onclick="addToCart(${product.id})">Add to Cart</button>
            <button class="remove-btn" onclick="toggleWishlist(${product.id})">Remove ❤️</button>
        </div>`).join("");
}

// ============ CHECKOUT ============
function checkout() {
    if (!getLoggedInUser()) {
        alert("Please login before placing an order!");
        document.getElementById("auth-section").scrollIntoView({ behavior: "smooth" });
        showLogin();
        return;
    }

    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    document.getElementById("checkout").hidden = false;
    document.getElementById("customer-name").value = getLoggedInUser().name;

    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const delivery = subtotal >= 2000 ? 0 : 50;

    document.getElementById("checkout-summary").innerHTML = `
        <h3>Order Summary</h3>
        <p>Subtotal: ₹${subtotal}</p>
        <p>Delivery: ₹${delivery}</p>
        <h3>Final Total: ₹${subtotal + delivery}</h3>`;

    document.getElementById("checkout").scrollIntoView({ behavior: "smooth" });
}

function closeCheckout() {
    document.getElementById("checkout").hidden = true;
    document.getElementById("cart").scrollIntoView({ behavior: "smooth" });
}

// ============ PLACE ORDER (saved in database) ============
on("checkout-form", "submit", async function (event) {
    event.preventDefault();

    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    const payment = document.querySelector('input[name="payment"]:checked').value;

    const orderData = {
        customer: document.getElementById("customer-name").value,
        phone: document.getElementById("customer-phone").value,
        address:
            document.getElementById("customer-address").value + ", " +
            document.getElementById("customer-city").value + " - " +
            document.getElementById("customer-pincode").value,
        payment: payment,
        items: cart.map(item => ({ id: item.id, quantity: item.quantity }))
    };

    try {
        const order = await api("/orders", {
            method: "POST",
            body: JSON.stringify(orderData)
        });

        cart = [];
        saveData();
        displayCart();
        displayOrders();

        document.getElementById("checkout").hidden = true;
        document.getElementById("order-success").hidden = false;

        document.getElementById("success-details").innerHTML = `
            <h3>Thank you, ${order.customer}!</h3>
            <p>Order ID: ${order.orderId}</p>
            <p>Total Amount: ₹${order.total}</p>
            <p>Payment: ${order.payment}</p>
            <p>Status: Confirmed</p>`;

        document.getElementById("checkout-form").reset();
        document.getElementById("order-success").scrollIntoView({ behavior: "smooth" });
    } catch (err) {
        alert("Order failed: " + err.message);
    }
});

// ============ DISPLAY ORDERS (from database) ============
async function displayOrders() {
    const container = document.getElementById("order-list");
    if (!container) return;

    if (!getLoggedInUser()) {
        container.innerHTML = "<p>Please login to see your orders.</p>";
        return;
    }

    try {
        orders = await api("/orders");
    } catch (err) {
        container.innerHTML = "<p>Could not load orders: " + err.message + "</p>";
        return;
    }

    if (orders.length === 0) {
        container.innerHTML = "<p>No orders placed yet.</p>";
        return;
    }

    container.innerHTML = orders.map(order => `
        <div class="order-card">
            <h3>Order ID: ${order.orderId}</h3>
            <p>Date: ${order.date}</p>
            <p>Status:
                <span class="${order.status === "Cancelled" ? "cancelled" : "confirmed"}">${order.status}</span>
            </p>
            <p>Payment: ${order.payment || "Not Available"}</p>
            <p>Delivery Address: ${order.address || "Not Available"}</p>
            <h4>Products:</h4>
            ${order.items.map(item => `<p>${item.name} × ${item.quantity}</p>`).join("")}
            <h3>Total: ₹${order.total}</h3>
            ${order.status !== "Cancelled" ? `
                <button class="cancel-btn" onclick="cancelOrder('${order.orderId}')">Cancel Order</button>` : ""}
        </div>`).join("");
}

async function cancelOrder(orderId) {
    if (!confirm("Are you sure you want to cancel this order?")) return;
    try {
        await api("/orders/" + orderId + "/cancel", { method: "PUT" });
        alert("Order cancelled successfully!");
        displayOrders();
    } catch (err) {
        alert(err.message);
    }
}

// ============ REGISTER / LOGIN (JWT + hashed password) ============
function showLogin() {
    document.getElementById("login-form").hidden = false;
    document.getElementById("register-form").hidden = true;
}

function showRegister() {
    document.getElementById("register-form").hidden = false;
    document.getElementById("login-form").hidden = true;
}

on("register-form", "submit", async function (event) {
    event.preventDefault();
    try {
        await api("/register", {
            method: "POST",
            body: JSON.stringify({
                name: document.getElementById("reg-name").value.trim(),
                email: document.getElementById("reg-email").value.trim(),
                password: document.getElementById("reg-password").value
            })
        });
        alert("Registration successful! Please login.");
        this.reset();
        showLogin();
    } catch (err) {
        alert(err.message);
    }
});

on("login-form", "submit", async function (event) {
    event.preventDefault();
    try {
        const data = await api("/login", {
            method: "POST",
            body: JSON.stringify({
                email: document.getElementById("login-email").value.trim(),
                password: document.getElementById("login-password").value
            })
        });
        localStorage.setItem("token", data.token);
        localStorage.setItem("loggedInUser", JSON.stringify(data.user));
        alert("Login successful! Welcome " + data.user.name);
        this.reset();
        updateLoginStatus();
        displayOrders();
        mergeCartFromServer();
    } catch (err) {
        alert(err.message);
    }
});

function getLoggedInUser() {
    return JSON.parse(localStorage.getItem("loggedInUser"));
}

function updateLoginStatus() {
    const user = getLoggedInUser();
    const auth = document.getElementById("auth-section");
    const welcome = document.getElementById("welcome-user");
    const logoutBtn = document.getElementById("logout-btn");

    if (auth) auth.hidden = !!user;
    if (welcome) welcome.textContent = user ? "Welcome, " + user.name : "";
    if (logoutBtn) logoutBtn.hidden = !user;
}

function logout() {
    localStorage.removeItem("loggedInUser");
    localStorage.removeItem("token");
    // cart stays saved in the database for the next login
    cart = [];
    localStorage.setItem("cart", JSON.stringify(cart));
    updateLoginStatus();
    displayCart();
    displayOrders();
    alert("You have logged out successfully!");
}

// ============ EVENT LISTENERS ============
on("search-input", "input", filterProducts);
on("category-filter", "change", filterProducts);
on("sort-filter", "change", filterProducts);

// ============ INITIALIZE ============
async function initShop() {
    updateLoginStatus();
    displayCart();
    displayOrders();
    await loadProducts();
    if (getLoggedInUser()) await mergeCartFromServer();
}

initShop();
