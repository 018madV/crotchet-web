document.addEventListener("DOMContentLoaded", () => {
    const CART_STORAGE_KEY = "gatis_crafty_corner_cart_v1";
    const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";

    // Navigation DOM elements
    const menuToggler = document.getElementById("menu-toggler");
    const navbar = document.getElementById("navbar");
    const navLinks = navbar ? navbar.querySelectorAll("a") : [];

    // Cart DOM elements
    const cartLink = document.getElementById("cart-link");
    const cartModal = document.getElementById("cart-modal");
    const closeCartBtn = document.querySelector(".close-cart");
    const cartItemsContainer = document.getElementById("cart-items");
    const cartTotal = document.getElementById("cart-total");
    const cartCount = document.getElementById("cart-count");
    const checkoutBtn = document.getElementById("checkout-btn");

    // Custom Orders Web3Forms element
    const customOrderForm =
        document.querySelector("#custom-orders form") || document.querySelector("form");

    let cart = loadCart();

    function loadCart() {
        try {
            const raw = localStorage.getItem(CART_STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (err) {
            console.warn("Unable to read cart from storage:", err);
            return [];
        }
    }

    function saveCart() {
        try {
            localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
        } catch (err) {
            console.warn("Unable to save cart to storage:", err);
        }
    }

    function updateCartDisplay() {
        const totalQuantity = cart.reduce((sum, item) => sum + item.qty, 0);
        const totalAmount = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

        if (cartCount) {
            cartCount.textContent = totalQuantity;
        }

        if (cartTotal) {
            cartTotal.textContent = totalAmount.toFixed(2);
        }

        if (!cartItemsContainer) return;

        cartItemsContainer.innerHTML = "";

        if (cart.length === 0) {
            const emptyMsg = document.createElement("p");
            emptyMsg.textContent = "Your cart is currently empty.";
            cartItemsContainer.appendChild(emptyMsg);
            return;
        }

        cart.forEach((item) => {
            const row = document.createElement("div");
            row.classList.add("cart-item");

            const label = document.createElement("span");
            label.textContent = `${item.name} (x${item.qty}) - Ksh${(item.price * item.qty).toFixed(2)}`;

            const removeBtn = document.createElement("button");
            removeBtn.type = "button";
            removeBtn.classList.add("remove-item");
            removeBtn.dataset.name = item.name;
            removeBtn.textContent = "Remove";

            row.appendChild(label);
            row.appendChild(removeBtn);
            cartItemsContainer.appendChild(row);
        });
    }

    function addToCart(name, price, triggerBtn) {
        const existingItem = cart.find((item) => item.name === name);
        if (existingItem) {
            existingItem.qty += 1;
        } else {
            cart.push({ name, price, qty: 1 });
        }

        saveCart();
        updateCartDisplay();

        if (triggerBtn) {
            const originalText = triggerBtn.dataset.originalText || triggerBtn.textContent;
            triggerBtn.dataset.originalText = originalText;
            triggerBtn.textContent = "Added!";
            clearTimeout(triggerBtn._addedTimer);
            triggerBtn._addedTimer = setTimeout(() => {
                triggerBtn.textContent = originalText;
            }, 1200);
        }
    }

    function openCartModal() {
        if (!cartModal) return;
        updateCartDisplay();
        cartModal.classList.add("open");
        cartModal.style.display = "flex";
    }

    function closeCartModal() {
        if (!cartModal) return;
        cartModal.classList.remove("open");
        cartModal.style.display = "none";
    }

    // Mobile Navigation Toggle
    if (menuToggler && navbar) {
        menuToggler.addEventListener("click", () => {
            const isOpen = navbar.classList.toggle("active");
            menuToggler.setAttribute("aria-expanded", String(isOpen));
        });

        navLinks.forEach((link) => {
            if (link.id === "cart-link") return;
            link.addEventListener("click", () => {
                navbar.classList.remove("active");
                menuToggler.setAttribute("aria-expanded", "false");
            });
        });
    }

    // Add to Cart Buttons across product cards and product detail pages
    document.querySelectorAll(".product button, .product-detail button, .add-to-cart, [data-add-to-cart]").forEach((button) => {
        button.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();

            const productEl = button.closest("[data-name][data-price]") || button;
            const name = (button.dataset.name || productEl.dataset.name || "").trim();
            const price = parseFloat(button.dataset.price || productEl.dataset.price);

            if (!name || Number.isNaN(price)) {
                console.warn("Missing data-name or data-price on product:", productEl);
                return;
            }

            addToCart(name, price, button);
        });
    });

    // Open and close cart modal
    if (cartLink) {
        cartLink.addEventListener("click", (e) => {
            e.preventDefault();
            openCartModal();
        });
    }

    if (closeCartBtn) {
        closeCartBtn.addEventListener("click", closeCartModal);
    }

    if (cartModal) {
        cartModal.addEventListener("click", (e) => {
            if (e.target === cartModal) {
                closeCartModal();
            }
        });
    }

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && cartModal && cartModal.style.display === "flex") {
            closeCartModal();
        }
    });

    // Remove item from cart
    if (cartItemsContainer) {
        cartItemsContainer.addEventListener("click", (e) => {
            const removeBtn = e.target.closest(".remove-item");
            if (!removeBtn) return;

            const itemName = removeBtn.dataset.name;
            cart = cart.filter((item) => item.name !== itemName);
            saveCart();
            updateCartDisplay();
        });
    }

    // Checkout action
    if (checkoutBtn) {
        checkoutBtn.addEventListener("click", () => {
            if (cart.length === 0) {
                alert("Your cart is empty.");
                return;
            }

            alert("Thank you for your order! We will reach out shortly to confirm.");
            cart = [];
            saveCart();
            updateCartDisplay();
            closeCartModal();
        });
    }

    // Web3Forms Custom Order Submission
    if (customOrderForm) {
        customOrderForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const formData = new FormData(customOrderForm);
            const accessKey = (formData.get("access_key") || "").toString().trim();

            if (!accessKey || accessKey === "YOUR_ACCESS_KEY_HERE") {
                alert("Web3Forms access key is missing. Please check the form configuration.");
                return;
            }

            if (!formData.get("subject")) {
                formData.set("subject", "New Custom Order Request - Gati's Crafty Corner");
            }

            const submitBtn = customOrderForm.querySelector("button[type='submit']");
            const originalBtnText = submitBtn ? submitBtn.textContent : "";

            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = "Submitting...";
            }

            try {
                const response = await fetch(WEB3FORMS_ENDPOINT, {
                    method: "POST",
                    body: formData
                });

                const result = await response.json();

                if (response.ok && result.success) {
                    alert("Custom order submitted successfully! We will get back to you soon.");
                    customOrderForm.reset();

                    const redirectInput = customOrderForm.querySelector("input[name='redirect']");
                    const redirectUrl = redirectInput ? redirectInput.value.trim() : "";

                    if (
                        redirectUrl &&
                        !redirectUrl.includes("yourwebsite.com") &&
                        window.location.protocol !== "file:"
                    ) {
                        window.location.href = redirectUrl;
                    }
                } else {
                    alert(result.message || "Could not submit your order. Please check your details and try again.");
                }
            } catch (error) {
                console.error("Web3Forms submission error:", error);
                alert("Network error while submitting your order. Please check your connection and try again.");
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalBtnText || "Submit";
                }
            }
        });
    }

    // Hydrate cart badge and list on page load
    updateCartDisplay();
});
