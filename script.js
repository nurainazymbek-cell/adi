const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

const overlay = $(".overlay");
const cart = $(".cart-drawer");
const menu = $(".mobile-menu");
const search = $(".search-panel");
const supabase = window.maisonSupabase;
const items = [];

function setOverlay(open) {
  overlay.classList.toggle("open", open);
  document.body.style.overflow = open ? "hidden" : "";
}

function openPanel(panel) {
  [cart, menu, search].forEach((item) => item.classList.remove("open"));
  panel.classList.add("open");
  setOverlay(true);
}

function closePanels() {
  [cart, menu, search].forEach((item) => item.classList.remove("open"));
  setOverlay(false);
}

function renderCart() {
  $(".bag-count").textContent = items.length;
  $(".cart-total").textContent = `$${items.reduce((sum, item) => sum + item.price, 0).toLocaleString()}`;
  const container = $(".cart-items");
  if (!items.length) {
    container.innerHTML = '<p class="empty-message">Your bag is currently empty.</p>';
    return;
  }
  container.innerHTML = items
    .map((item, index) => `<div class="cart-item"><div><p>${item.name}</p><span>$${item.price.toLocaleString()}</span></div><button class="remove-item" data-index="${index}">Remove</button></div>`)
    .join("");
  $$(".remove-item").forEach((button) => button.addEventListener("click", () => {
    items.splice(Number(button.dataset.index), 1);
    renderCart();
  }));
}

$(".announcement-close").addEventListener("click", (event) => event.currentTarget.parentElement.remove());
$(".cart-trigger").addEventListener("click", () => openPanel(cart));
$(".menu-trigger").addEventListener("click", () => openPanel(menu));
$(".search-trigger").addEventListener("click", () => openPanel(search));
[$(".drawer-close"), $(".mobile-close"), $(".search-close"), overlay].forEach((button) => button.addEventListener("click", closePanels));
$$(".mobile-menu a").forEach((link) => link.addEventListener("click", closePanels));

$$(".add-button").forEach((button) => button.addEventListener("click", () => {
  items.push({ name: button.dataset.name, price: Number(button.dataset.price) });
  renderCart();
  openPanel(cart);
}));

$$(".filter").forEach((button) => button.addEventListener("click", () => {
  $$(".filter").forEach((item) => item.classList.remove("active"));
  button.classList.add("active");
  $$(".product-card").forEach((card) => {
    card.style.display = button.dataset.filter === "all" || card.dataset.category === button.dataset.filter ? "" : "none";
  });
}));

$(".newsletter form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = $("input", event.currentTarget);
  subscribeToNewsletter(input.value.trim(), input);
});

$(".checkout").addEventListener("click", async () => {
  if (!items.length) {
    return;
  }

  const button = $(".checkout");
  const originalText = button.textContent;
  const subtotal = items.reduce((sum, item) => sum + item.price, 0);
  button.textContent = "Saving order...";
  button.disabled = true;

  const { error } = await supabaseInsert("orders", {
    items,
    subtotal,
    currency: "USD",
    status: "pending",
  });

  button.disabled = false;
  button.textContent = error ? "Check Supabase setup" : "Order received";
  setTimeout(() => {
    button.textContent = originalText;
  }, 2400);

  if (!error) {
    items.length = 0;
    renderCart();
  }
});

async function subscribeToNewsletter(email, input) {
  if (!email) {
    return;
  }

  input.disabled = true;
  const { error } = await supabaseInsert("newsletter_signups", {
    email,
    source: "maison-elara-homepage",
  });
  input.disabled = false;
  input.value = "";
  input.placeholder = error ? "Check Supabase setup." : "Thank you for joining us.";
}

async function supabaseInsert(table, payload) {
  if (!supabase) {
    console.warn("Supabase client is not available. Check the SDK script and config.");
    return { error: new Error("Supabase client unavailable") };
  }

  const { error } = await supabase.from(table).insert(payload);
  if (error) {
    console.warn(`Supabase insert failed for ${table}:`, error.message);
  }
  return { error };
}
