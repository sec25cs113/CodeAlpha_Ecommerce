// Product details page (product.html?id=1)
// Uses api(), products, addToCart(), toggleWishlist() from script.js

const productId = Number(new URLSearchParams(window.location.search).get("id"));
let currentProduct = null;

async function loadProductPage() {
    const container = document.getElementById("product-details");

    try {
        currentProduct = await api("/products/" + productId);
    } catch (err) {
        // backend offline or not found: use built-in list
        currentProduct = products.find(p => p.id === productId) || null;
    }

    if (!currentProduct) {
        container.innerHTML = "<p>Product not found.</p>";
        return;
    }

    if (!products.some(p => p.id === currentProduct.id)) products.push(currentProduct);

    document.title = currentProduct.name + " - ShopEase";
    refreshProductPage();
}

function refreshProductPage() {
    if (!currentProduct) return;

    document.getElementById("product-details").innerHTML = `
        <div class="details-card">
            <img src="${currentProduct.image}" alt="${currentProduct.name}">

            <div>
                <span class="category">${currentProduct.category}</span>
                <h2>${currentProduct.name}</h2>
                <h3 class="price">Price: ₹${currentProduct.price}</h3>
                <p>${currentProduct.description}</p>
                <p>${currentProduct.price >= 2000 ? "🚚 Free delivery on this item" : "🚚 Free delivery on orders above ₹2000"}</p>

                <button onclick="addToCart(${currentProduct.id})">Add to Cart</button>
                <button class="wishlist-btn" onclick="toggleWishlist(${currentProduct.id})">
                    ${wishlist.includes(currentProduct.id) ? "❤️ In Wishlist" : "🤍 Add to Wishlist"}
                </button>
                <a href="index.html#cart" class="btn go-cart">Go to Cart 🛒</a>
            </div>
        </div>`;
}

loadProductPage();
