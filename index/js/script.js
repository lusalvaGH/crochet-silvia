// Elementos del carrito y botones principales del frontend
const cartButtons = document.querySelectorAll(".add-to-cart");
const cartCount = document.querySelector(".cart-count");
const cartButton = document.querySelector(".cart-button");
const cartPanel = document.querySelector(".cart-panel");
const cartOverlay = document.querySelector(".cart-overlay");
const closeCartButton = document.querySelector(".close-cart");
const clearCartButton = document.querySelector(".clear-cart");
const cartItemsContainer = document.querySelector(".cart-items");
const cartEmpty = document.querySelector(".cart-empty");
const cartTotalItems = document.querySelector(".cart-total-items");
const cartTotalPrice = document.querySelector(".cart-total-price");
const checkoutButton = document.querySelector(".checkout-button");
const authOpenButton = document.querySelector(".auth-open");
const authCloseButton = document.querySelector(".auth-close");
const authModal = document.querySelector(".auth-modal");
const authOverlay = document.querySelector(".auth-overlay");
const authTabs = document.querySelectorAll(".auth-tab");
const authForms = document.querySelectorAll(".auth-form");
const loginForm = document.querySelector("#login-form");
const registerForm = document.querySelector("#register-form");
const userBadge = document.querySelector(".user-badge");
const menuToggle = document.querySelector(".menu-toggle");
const navMenu = document.querySelector("#nav-menu");
const productsMenuButton = document.querySelector(".products-menu-button");
const productsMenu = document.querySelector(".products-menu");
const productsGrid = document.querySelector(".products-grid");
const productCards = Array.from(document.querySelectorAll(".product-card"));
const emptyMessage = document.querySelector(".empty-message");
const productsFilterToggle = document.querySelector(".products-filter-toggle");
const productsFilterPanel = document.querySelector(".products-filter-panel");
const sortFilterToggle = document.querySelector(".sort-filter-toggle");
const sortFilterPanel = document.querySelector(".sort-filter-panel");
const filterButtons = document.querySelectorAll("[data-filter-category]");
const sizeFilter = document.querySelector("#size-filter");
const priceSort = document.querySelector("#price-sort");
const categoryLinks = document.querySelectorAll("[data-category-link]");

const SUPABASE_URL = "https://zdupoxcdetbcjoatdyvr.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_3Z2DldID1Ltlo5Q1DPszdg_KsPj7oZ9";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let cartItems = 0;
let currentCategory = "todos";
let cart = [];
let currentUser = null;

cartButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const productCard = button.closest(".product-card");
    const product = {
      name: button.dataset.product,
      price: Number(productCard.dataset.price),
    };

    addProductToCart(product);
    openCart();
  });
});

cartButton.addEventListener("click", openCart);
closeCartButton.addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);
clearCartButton.addEventListener("click", clearCart);
checkoutButton.addEventListener("click", async () => {
  if (cart.length === 0) {
    alert("El carrito está vacío.");
    return;
  }

  if (!currentUser) {
    openAuthModal("login");
    return;
  }

  await handleMercadoPagoCheckout();
});

cartItemsContainer.addEventListener("click", (event) => {
  const actionButton = event.target.closest("[data-cart-action]");
  if (!actionButton) return;

  const productName = actionButton.dataset.product;
  const action = actionButton.dataset.cartAction;

  if (action === "increase") increaseProductQuantity(productName);
  if (action === "decrease") decreaseProductQuantity(productName);
});

authOpenButton.addEventListener("click", async () => {
  if (currentUser) {
    await supabaseClient.auth.signOut();
    return;
  }

  navMenu.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
  openAuthModal("login");
});

authCloseButton.addEventListener("click", closeAuthModal);
authOverlay.addEventListener("click", closeAuthModal);

authTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    setAuthTab(tab.dataset.authTab);
  });
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = loginForm.elements.email.value.trim().toLowerCase();
  const password = loginForm.elements.password.value.trim();
  const validationError = validateLogin(email, password);

  if (validationError) {
    showAuthError(loginForm, validationError);
    return;
  }

  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    showAuthError(loginForm, "Email o contraseña incorrectos.");
    return;
  }

  currentUser = data.user;
  loginForm.reset();
  clearAuthErrors();
  updateUserBadge();
  closeAuthModal();
});

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = registerForm.elements.name.value.trim();
  const email = registerForm.elements.email.value.trim().toLowerCase();
  const password = registerForm.elements.password.value.trim();
  const validationError = validateRegister(name, email, password);

  if (validationError) {
    showAuthError(registerForm, validationError);
    return;
  }

  const { data, error } = await supabaseClient.auth.signUp({
    email,
    password,
    options: {
      data: { name },
    },
  });

  if (error) {
    showAuthError(registerForm, error.message);
    return;
  }

  registerForm.reset();
  clearAuthErrors();

  if (!data.session) {
    currentUser = null;
    updateUserBadge();
    alert("Cuenta creada. Revisá tu email si Supabase te pide confirmar la cuenta.");
    setAuthTab("login");
    return;
  }

  currentUser = data.user;
  updateUserBadge();
  closeAuthModal();
});

menuToggle.addEventListener("click", () => {
  const isOpen = navMenu.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", isOpen);
  closeFloatingMenus("nav");
});

navMenu.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navMenu.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

productsMenuButton.addEventListener("click", () => {
  const isOpen = productsMenu.classList.toggle("open");
  productsMenuButton.setAttribute("aria-expanded", isOpen);
  closeFloatingMenus("headerProducts");
});

categoryLinks.forEach((link) => {
  link.addEventListener("click", () => {
    currentCategory = link.dataset.categoryLink;
    productsMenu.classList.remove("open");
    productsMenuButton.setAttribute("aria-expanded", "false");
    updateActiveFilterButton();
    applyProductFilters();
  });
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentCategory = button.dataset.filterCategory;
    productsFilterPanel.classList.remove("open");
    productsFilterToggle.setAttribute("aria-expanded", "false");
    updateActiveFilterButton();
    applyProductFilters();
  });
});

productsFilterToggle.addEventListener("click", () => {
  const isOpen = productsFilterPanel.classList.toggle("open");
  productsFilterToggle.setAttribute("aria-expanded", isOpen);
  closeFloatingMenus("productsFilter");
});

sortFilterToggle.addEventListener("click", () => {
  const isOpen = sortFilterPanel.classList.toggle("open");
  sortFilterToggle.setAttribute("aria-expanded", isOpen);
  closeFloatingMenus("sortFilter");
});

document.addEventListener("click", (event) => {
  const clickedInsideMenu = event.target.closest(
    ".menu-toggle, .nav-links, .products-menu-button, .products-menu, .products-filter-box, .sort-filter-box"
  );

  if (!clickedInsideMenu) closeFloatingMenus();
});

sizeFilter.addEventListener("change", applyProductFilters);
priceSort.addEventListener("change", applyProductFilters);

function applyProductFilters() {
  const selectedSize = sizeFilter.value;
  const selectedSort = priceSort.value;
  let visibleProducts = 0;

  const sortedCards = [...productCards].sort((firstCard, secondCard) => {
    const firstPrice = Number(firstCard.dataset.price);
    const secondPrice = Number(secondCard.dataset.price);

    if (selectedSort === "asc") return firstPrice - secondPrice;
    if (selectedSort === "desc") return secondPrice - firstPrice;
    return productCards.indexOf(firstCard) - productCards.indexOf(secondCard);
  });

  sortedCards.forEach((card) => {
    const matchesCategory = currentCategory === "todos" || card.dataset.category === currentCategory;
    const matchesSize = selectedSize === "todos" || card.dataset.size === selectedSize;

    card.hidden = !(matchesCategory && matchesSize);
    if (!card.hidden) visibleProducts += 1;
    productsGrid.appendChild(card);
  });

  emptyMessage.hidden = visibleProducts > 0;
}

function updateActiveFilterButton() {
  filterButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.filterCategory === currentCategory);
  });
}

function closeFloatingMenus(except = "") {
  if (except !== "nav") {
    navMenu.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  }

  if (except !== "headerProducts") {
    productsMenu.classList.remove("open");
    productsMenuButton.setAttribute("aria-expanded", "false");
  }

  if (except !== "productsFilter") {
    productsFilterPanel.classList.remove("open");
    productsFilterToggle.setAttribute("aria-expanded", "false");
  }

  if (except !== "sortFilter") {
    sortFilterPanel.classList.remove("open");
    sortFilterToggle.setAttribute("aria-expanded", "false");
  }
}

function addProductToCart(product) {
  const existingProduct = cart.find((item) => item.name === product.name);

  if (existingProduct) {
    existingProduct.quantity += 1;
  } else {
    cart.push({ ...product, quantity: 1 });
  }

  renderCart();
}

function increaseProductQuantity(productName) {
  const product = cart.find((item) => item.name === productName);
  if (!product) return;

  product.quantity += 1;
  renderCart();
}

function decreaseProductQuantity(productName) {
  const product = cart.find((item) => item.name === productName);
  if (!product) return;

  product.quantity -= 1;
  cart = cart.filter((item) => item.quantity > 0);
  renderCart();
}

function renderCart() {
  const totalQuantity = cart.reduce((total, item) => total + item.quantity, 0);
  const totalPrice = cart.reduce((total, item) => total + item.price * item.quantity, 0);

  cartItems = totalQuantity;
  cartCount.textContent = totalQuantity;
  cartTotalItems.textContent = `${totalQuantity} ${totalQuantity === 1 ? "producto" : "productos"}`;
  cartTotalPrice.textContent = formatPrice(totalPrice);
  cartEmpty.classList.toggle("hidden", cart.length > 0);
  checkoutButton.disabled = cart.length === 0;
  clearCartButton.disabled = cart.length === 0;

  cartItemsContainer.innerHTML = cart
    .map((item) => {
      const itemSubtotal = item.price * item.quantity;

      return `
        <article class="cart-item">
          <div>
            <h3>${item.name}</h3>
            <p>${formatPrice(item.price)} c/u · ${formatPrice(itemSubtotal)}</p>
          </div>
          <div class="cart-item-actions">
            <button class="quantity-button" type="button" data-cart-action="decrease" data-product="${item.name}">-</button>
            <span class="cart-quantity">${item.quantity}</span>
            <button class="quantity-button" type="button" data-cart-action="increase" data-product="${item.name}">+</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function openCart() {
  cartPanel.classList.add("open");
  cartPanel.setAttribute("aria-hidden", "false");
  cartOverlay.hidden = false;
}

function closeCart() {
  cartPanel.classList.remove("open");
  cartPanel.setAttribute("aria-hidden", "true");
  cartOverlay.hidden = true;
}

function clearCart() {
  if (cart.length === 0) return;

  cart = [];
  renderCart();
}

function formatPrice(value) {
  return `$${value.toLocaleString("es-AR")}`;
}

function openAuthModal(tabName = "login") {
  setAuthTab(tabName);
  authModal.classList.add("open");
  authModal.setAttribute("aria-hidden", "false");
  authOverlay.hidden = false;
}

function closeAuthModal() {
  authModal.classList.remove("open");
  authModal.setAttribute("aria-hidden", "true");
  authOverlay.hidden = true;
  clearAuthErrors();
}

function setAuthTab(tabName) {
  authTabs.forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.authTab === tabName);
  });

  authForms.forEach((form) => {
    form.classList.toggle("active", form.id === `${tabName}-form`);
  });

  clearAuthErrors();
}

function validateLogin(email, password) {
  if (!email || !password) return "Completá email y contraseña.";
  if (!isValidEmail(email)) return "Ingresá un email válido.";
  if (password.length < 6) return "La contraseña debe tener al menos 6 caracteres.";
  return "";
}

function validateRegister(name, email, password) {
  if (!name || !email || !password) return "Completá todos los campos.";
  if (name.length < 2) return "El nombre debe tener al menos 2 caracteres.";
  if (!isValidEmail(email)) return "Ingresá un email válido.";
  if (password.length < 6) return "La contraseña debe tener al menos 6 caracteres.";
  return "";
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function showAuthError(form, message) {
  const errorElement = form.querySelector(".auth-error");
  errorElement.textContent = message;
  errorElement.hidden = false;
}

function clearAuthErrors() {
  document.querySelectorAll(".auth-error").forEach((errorElement) => {
    errorElement.textContent = "";
    errorElement.hidden = true;
  });
}

function updateUserBadge() {
  if (!currentUser) {
    userBadge.hidden = true;
    authOpenButton.textContent = "Ingresar";
    return;
  }

  userBadge.textContent = `Hola, ${getUserName(currentUser)}`;
  userBadge.hidden = false;
  authOpenButton.textContent = "Salir";
}

function getUserName(user) {
  return user.user_metadata?.name || user.email?.split("@")[0] || "cliente";
}

async function loadSession() {
  const { data } = await supabaseClient.auth.getSession();
  currentUser = data.session?.user || null;
  updateUserBadge();

  supabaseClient.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user || null;
    updateUserBadge();
  });
}

// Esta función crea la preferencia en el backend y redirige al usuario a Mercado Pago
async function handleMercadoPagoCheckout() {
  try {
    checkoutButton.disabled = true;
    checkoutButton.textContent = "Procesando...";

    // Convertir carrito al formato de Mercado Pago
    const items = cart.map((item) => ({
      title: item.name,
      quantity: item.quantity,
      unit_price: item.price,
    }));

    console.log("checkout items:", items);

    // Obtener el JWT token del usuario autenticado
    const { data: { session } } = await supabaseClient.auth.getSession();
    const token = session?.access_token;
    console.log("checkout token present:", !!token);

    // Headers para la función Supabase
    const headers = {
      "Content-Type": "application/json",
    };

    // Si hay token, agregarlo para autenticación
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    // Llamar a la función Supabase
    const response = await fetch(
      "https://zdupoxcdetbcjoatdyvr.supabase.co/functions/v1/create-preference",
      {
        method: "POST",
        headers,
        body: JSON.stringify({ items }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Response error text:", errorText);
      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch {
        errorData = { error: errorText };
      }
      console.error("Parsed response error:", errorData);
      throw new Error(`Error ${response.status}: ${errorData.error || "Error al crear la preferencia"}`);
    }

    const data = await response.json();
    console.log("Preference created:", data);

    if (!data.init_point) {
      throw new Error("No se recibió el link de pago");
    }

    // Guardar la orden con estado "pendiente de pago"
    await saveOrder();

    // Redirigir a Mercado Pago
    window.location.href = data.init_point;
  } catch (error) {
    console.error("Error en checkout:", error);
    alert(`Hubo un error al procesar el pago. ${error.message || "Intentá de nuevo."}`);
    checkoutButton.disabled = false;
    checkoutButton.textContent = "Finalizar compra";
  }
}

async function saveOrder() {
  const totalPrice = cart.reduce((total, item) => total + item.price * item.quantity, 0);

  const { data: order, error: orderError } = await supabaseClient
    .from("orders")
    .insert({
      user_id: currentUser.id,
      total: totalPrice,
      status: "pendiente",
    })
    .select("id")
    .single();

  if (orderError) {
    alert("No se pudo guardar el pedido. Revisá si creaste las tablas de Supabase.");
    console.error(orderError);
    return;
  }

  const orderItems = cart.map((item) => ({
    order_id: order.id,
    product_name: item.name,
    price: item.price,
    quantity: item.quantity,
    subtotal: item.price * item.quantity,
  }));

  const { error: itemsError } = await supabaseClient.from("order_items").insert(orderItems);

  if (itemsError) {
    alert("El pedido se creó, pero no se pudieron guardar sus productos.");
    console.error(itemsError);
    return;
  }

  // Mensaje mejorado de agradecimiento
  const userName = getUserName(currentUser);
  alert(`✨ ¡Procesando tu compra, ${userName}!\n\nGracias por elegir Crochet Silvia. Tu pedido ha sido registrado exitosamente.\n\nSerás redirigido al pago seguro con Mercado Pago...`);
  cart = [];
  renderCart();
  closeCart();
}

updateActiveFilterButton();
renderCart();
updateUserBadge();
loadSession();
