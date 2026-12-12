// PRODUCT DATABASE

const products = [
    {
        id: 1,
        name: "Wireless Headphones",
        price: 1499,
        category: "Electronics",
        image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80",
        description: "Enjoy clear sound and comfortable listening with wireless headphones."
    },
    {
        id: 2,
        name: "Smart Watch",
        price: 1999,
        category: "Electronics",
        image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80",
        description: "A stylish smartwatch for everyday activities."
    },
    {
        id: 3,
        name: "Running Shoes",
        price: 2499,
        category: "Fashion",
        image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80",
        description: "Comfortable shoes for walking and running."
    },
    {
        id: 4,
        name: "Backpack",
        price: 999,
        category: "Accessories",
        image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80",
        description: "A spacious backpack for everyday use."
    }
];


// STORAGE

let cart = JSON.parse(localStorage.getItem("cart")) || [];
let orders = JSON.parse(localStorage.getItem("orders")) || [];
let wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];


// SAVE FUNCTIONS

function saveData() {
    localStorage.setItem("cart", JSON.stringify(cart));
    localStorage.setItem("orders", JSON.stringify(orders));
    localStorage.setItem("wishlist", JSON.stringify(wishlist));
}


// DISPLAY PRODUCTS

function displayProducts() {

    const container = document.getElementById("product-list");

    container.innerHTML = products.map(product => `
        <div class="product-card">

            <img src="${product.image}" alt="${product.name}">

            <span class="category">${product.category}</span>

            <h3>${product.name}</h3>

            <p class="price">₹${product.price}</p>

            <button onclick="showDetails(${product.id})">
                View Details
            </button>

            <button onclick="addToCart(${product.id})">
                Add to Cart
            </button>

            <button class="wishlist-btn"
                onclick="toggleWishlist(${product.id})">
                ${wishlist.includes(product.id) ? "❤️" : "🤍"}
            </button>

        </div>
    `).join("");
}


// SEARCH, FILTER AND SORT

function filterProducts() {

    const search = document.getElementById("search-input")
        .value.toLowerCase();

    const category = document.getElementById("category-filter").value;
    const sort = document.getElementById("sort-filter").value;

    let filtered = products.filter(product =>
        product.name.toLowerCase().includes(search) &&
        (category === "All" || product.category === category)
    );

    if (sort === "low") {
        filtered.sort((a, b) => a.price - b.price);
    }

    if (sort === "high") {
        filtered.sort((a, b) => b.price - a.price);
    }

    if (sort === "name") {
        filtered.sort((a, b) => a.name.localeCompare(b.name));
    }

    const container = document.getElementById("product-list");

    if (filtered.length === 0) {
        container.innerHTML = "<p>No products found.</p>";
        return;
    }

    container.innerHTML = filtered.map(product => `
        <div class="product-card">

            <img src="${product.image}" alt="${product.name}">

            <span class="category">${product.category}</span>

            <h3>${product.name}</h3>

            <p class="price">₹${product.price}</p>

            <button onclick="showDetails(${product.id})">
                View Details
            </button>

            <button onclick="addToCart(${product.id})">
                Add to Cart
            </button>

            <button class="wishlist-btn"
                onclick="toggleWishlist(${product.id})">
                ${wishlist.includes(product.id) ? "❤️" : "🤍"}
            </button>

        </div>
    `).join("");
}


// PRODUCT DETAILS

function showDetails(id) {

    const product = products.find(item => item.id === id);

    document.getElementById("product-details").innerHTML = `
        <div class="details-card">

            <img src="${product.image}" alt="${product.name}">

            <div>
                <h2>${product.name}</h2>

                <p>Category: ${product.category}</p>

                <h3>Price: ₹${product.price}</h3>

                <p>${product.description}</p>

                <button onclick="addToCart(${product.id})">
                    Add to Cart
                </button>

            </div>

        </div>
    `;

    document.getElementById("product-details")
        .scrollIntoView({ behavior: "smooth" });
}


// ADD TO CART

function addToCart(id) {

    const product = products.find(item => item.id === id);

    const existingItem = cart.find(item => item.id === id);

    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            ...product,
            quantity: 1
        });
    }

    saveData();
    displayCart();

    alert("Product added to cart!");
}


// CHANGE QUANTITY

function changeQuantity(id, amount) {

    const item = cart.find(item => item.id === id);

    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {
        cart = cart.filter(item => item.id !== id);
    }

    saveData();
    displayCart();
}


// REMOVE FROM CART

function removeFromCart(id) {

    cart = cart.filter(item => item.id !== id);

    saveData();
    displayCart();
}


// DISPLAY CART

function displayCart() {

    const container = document.getElementById("cart-items");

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

                    <button class="remove-btn"
                        onclick="removeFromCart(${item.id})">
                        Remove
                    </button>
                </div>

            </div>
        `).join("");
    }

    const subtotal = cart.reduce(
        (sum, item) => sum + item.price * item.quantity, 0
    );

    const delivery = cart.length === 0 ? 0 :
                     subtotal >= 2000 ? 0 : 50;

    document.getElementById("subtotal").textContent =
        "Subtotal: ₹" + subtotal;

    document.getElementById("delivery").textContent =
        "Delivery: ₹" + delivery;

    document.getElementById("total").textContent =
        "Total: ₹" + (subtotal + delivery);
}


// WISHLIST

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
    displayProducts();
    filterProducts();
}


function displayWishlist() {

    const container = document.getElementById("wishlist-items");

    const items = products.filter(product =>
        wishlist.includes(product.id)
    );

    if (items.length === 0) {
        container.innerHTML = "<p>Your wishlist is empty.</p>";
        return;
    }

    container.innerHTML = items.map(product => `
        <div class="product-card">

            <img src="${product.image}" alt="${product.name}">

            <h3>${product.name}</h3>

            <p>₹${product.price}</p>

            <button onclick="addToCart(${product.id})">
                Add to Cart
            </button>

            <button class="remove-btn"
                onclick="toggleWishlist(${product.id})">
                Remove ❤️
            </button>

        </div>
    `).join("");
}


// CHECKOUT

function checkout() {

    if (!getLoggedInUser()) {
        alert("Please login before placing an order!");
        document.getElementById("auth-section")
            .scrollIntoView({ behavior: "smooth" });
        showLogin();
        return;
    }

    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    document.getElementById("checkout").hidden = false;

    const user = getLoggedInUser();

    document.getElementById("customer-name").value = user.name;

    const subtotal = cart.reduce(
        (sum, item) => sum + item.price * item.quantity, 0
    );

    const delivery = subtotal >= 2000 ? 0 : 50;

    document.getElementById("checkout-summary").innerHTML = `
        <h3>Order Summary</h3>
        <p>Subtotal: ₹${subtotal}</p>
        <p>Delivery: ₹${delivery}</p>
        <h3>Final Total: ₹${subtotal + delivery}</h3>
    `;

    document.getElementById("checkout")
        .scrollIntoView({ behavior: "smooth" });
}


function closeCheckout() {

    document.getElementById("checkout").hidden = true;

    document.getElementById("cart")
        .scrollIntoView({ behavior: "smooth" });
}


// PLACE ORDER

document.getElementById("checkout-form")
    .addEventListener("submit", function(event) {

    event.preventDefault();

    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    const subtotal = cart.reduce(
        (sum, item) => sum + item.price * item.quantity, 0
    );

    const delivery = subtotal >= 2000 ? 0 : 50;

    const payment = document.querySelector(
        'input[name="payment"]:checked'
    ).value;

    const order = {

        orderId: "ORD" + Date.now(),

        date: new Date().toLocaleString(),

        customer: document.getElementById("customer-name").value,

        phone: document.getElementById("customer-phone").value,

        address:
            document.getElementById("customer-address").value +
            ", " +
            document.getElementById("customer-city").value +
            " - " +
            document.getElementById("customer-pincode").value,

        payment: payment,

        items: cart.map(item => ({ ...item })),

        total: subtotal + delivery,

        status: "Confirmed"
    };

    orders.unshift(order);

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

        <p>Status: Confirmed</p>
    `;

    document.getElementById("checkout-form").reset();

    document.getElementById("order-success")
        .scrollIntoView({ behavior: "smooth" });

});


// DISPLAY ORDERS

function displayOrders() {

    const container = document.getElementById("order-list");

    if (orders.length === 0) {
        container.innerHTML = "<p>No orders placed yet.</p>";
        return;
    }

    container.innerHTML = orders.map((order, index) => `

        <div class="order-card">

            <h3>Order ID: ${order.orderId}</h3>

            <p>Date: ${order.date}</p>

            <p>Status:
                <span class="${order.status === "Cancelled" ? "cancelled" : "confirmed"}">
                    ${order.status}
                </span>
            </p>

            <p>Payment: ${order.payment || "Not Available"}</p>

            <p>Delivery Address: ${order.address || "Not Available"}</p>

            <h4>Products:</h4>

            ${order.items.map(item => `
                <p>${item.name} × ${item.quantity}</p>
            `).join("")}

            <h3>Total: ₹${order.total}</h3>

            ${order.status !== "Cancelled" ? `
                <button class="cancel-btn"
                    onclick="cancelOrder(${index})">
                    Cancel Order
                </button>
            ` : ""}

        </div>

    `).join("");
}


// CANCEL ORDER

function cancelOrder(index) {

    if (orders[index].status === "Cancelled") {
        alert("Order already cancelled!");
        return;
    }

    if (confirm("Are you sure you want to cancel this order?")) {

        orders[index].status = "Cancelled";

        saveData();

        displayOrders();

        alert("Order cancelled successfully!");
    }
}


// REGISTRATION

function showLogin() {

    document.getElementById("login-form").hidden = false;
    document.getElementById("register-form").hidden = true;
}


function showRegister() {

    document.getElementById("register-form").hidden = false;
    document.getElementById("login-form").hidden = true;
}


document.getElementById("register-form")
    .addEventListener("submit", function(event) {

    event.preventDefault();

    const name = document.getElementById("reg-name").value.trim();

    const email = document.getElementById("reg-email")
        .value.trim().toLowerCase();

    const password = document.getElementById("reg-password").value;

    const users = JSON.parse(localStorage.getItem("shopEaseUsers")) || [];

    if (users.some(user => user.email === email)) {
        alert("Email already registered!");
        return;
    }

    users.push({ name, email, password });

    localStorage.setItem("shopEaseUsers", JSON.stringify(users));

    alert("Registration successful! Please login.");

    this.reset();

    showLogin();
});


// LOGIN

document.getElementById("login-form")
    .addEventListener("submit", function(event) {

    event.preventDefault();

    const email = document.getElementById("login-email")
        .value.trim().toLowerCase();

    const password = document.getElementById("login-password").value;

    const users = JSON.parse(localStorage.getItem("shopEaseUsers")) || [];

    const user = users.find(user =>
        user.email === email && user.password === password
    );

    if (!user) {
        alert("Invalid Email or Password!");
        return;
    }

    localStorage.setItem("loggedInUser", JSON.stringify({
        name: user.name,
        email: user.email
    }));

    alert("Login successful! Welcome " + user.name);

    this.reset();

    updateLoginStatus();

});


// LOGIN STATUS

function getLoggedInUser() {

    return JSON.parse(localStorage.getItem("loggedInUser"));
}


function updateLoginStatus() {

    const user = getLoggedInUser();

    const auth = document.getElementById("auth-section");

    const welcome = document.getElementById("welcome-user");

    const logoutBtn = document.getElementById("logout-btn");

    if (user) {

        auth.hidden = true;

        welcome.textContent = "Welcome, " + user.name;

        logoutBtn.hidden = false;

    } else {

        auth.hidden = false;

        welcome.textContent = "";

        logoutBtn.hidden = true;
    }
}


// LOGOUT

function logout() {

    localStorage.removeItem("loggedInUser");

    updateLoginStatus();

    alert("You have logged out successfully!");

}


// FILTER EVENT LISTENERS

document.getElementById("search-input")
    .addEventListener("input", filterProducts);

document.getElementById("category-filter")
    .addEventListener("change", filterProducts);

document.getElementById("sort-filter")
    .addEventListener("change", filterProducts);


// INITIALIZE WEBSITE

displayProducts();
displayCart();
displayWishlist();
displayOrders();
updateLoginStatus();