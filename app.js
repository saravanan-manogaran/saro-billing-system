(function () {
  "use strict";

  const STORAGE_PREFIX = "pos:v1";
  const KEY_SETTINGS = `${STORAGE_PREFIX}:settings`;
  const KEY_MENU = `${STORAGE_PREFIX}:menuItems`;
  const KEY_ORDERS = `${STORAGE_PREFIX}:orders`;

  const $ = (sel) => document.querySelector(sel);

  const els = {
    restaurantNameDisplay: $("#restaurantNameDisplay"),
    welcomeText: $("#welcomeText"),
    logoInitials: $("#logoInitials"),
    nowDateTime: $("#nowDateTime"),
    billNoDisplay: $("#billNoDisplay"),
    orderDateTimeDisplay: $("#orderDateTimeDisplay"),
    billItemsTbody: $("#billItemsTbody"),
    grandTotalDisplay: $("#grandTotalDisplay"),
    grandTotalAmountDisplay: $("#grandTotalAmountDisplay"),
    totalItemsOrderedDisplay: $("#totalItemsOrderedDisplay"),
    menuGrid: $("#menuGrid"),
    searchInput: $("#searchInput"),
    categoryFilters: $("#categoryFilters"),

    generateBillBtn: $("#generateBillBtn"),
    clearBillBtn: $("#clearBillBtn"),
    printBillBtn: $("#printBillBtn"),
    downloadPdfBtn: $("#downloadPdfBtn"),
    openHistoryBtn: $("#openHistoryBtn"),

    loadingOverlay: $("#loadingOverlay"),
    toast: $("#toast"),

    markPaidBtn: $("#markPaidBtn"),
    payNowBtn: $("#payNowBtn"),
    copyUpiBtn: $("#copyUpiBtn"),
    upiIdDisplay: $("#upiIdDisplay"),
    upiAmountDisplay: $("#upiAmountDisplay"),
    qrCode: $("#qrCode"),
    paymentBillNo: $("#paymentBillNo"),

    // printable
    printBillItemsTbody: $("#printBillItemsTbody"),
    printGrandTotal: $("#printGrandTotal"),
    printOrderDateTime: $("#printOrderDateTime"),
    printBillNo: $("#printBillNo"),
    printRestaurantName: $("#printRestaurantName"),
    printWelcome: $("#printWelcome"),
    printLogoInitials: $("#printLogoInitials"),

    // theme
    themeToggle: $("#themeToggle"),
    themeToggleText: $("#themeToggleText"),

    // modals
    settingsBtn: $("#settingsBtn"),
    settingsModal: $("#settingsModal"),
    closeSettingsBtn: $("#closeSettingsBtn"),
    adminPinInput: $("#adminPinInput"),
    unlockAdminBtn: $("#unlockAdminBtn"),
    saveSettingsBtn: $("#saveSettingsBtn"),
    restaurantNameInput: $("#restaurantNameInput"),
    logoFileInput: $("#logoFileInput"),
    upiIdInput: $("#upiIdInput"),
    upiPayeeNameInput: $("#upiPayeeNameInput"),
    setAdminPinInput: $("#setAdminPinInput"),
    addOrUpdateItemBtn: $("#addOrUpdateItemBtn"),
    cancelEditItemBtn: $("#cancelEditItemBtn"),
    itemIdHidden: $("#itemIdHidden"),
    itemNameInput: $("#itemNameInput"),
    itemPriceInput: $("#itemPriceInput"),
    itemCategorySelect: $("#itemCategorySelect"),
    itemImageInput: $("#itemImageInput"),
    menuAdminList: $("#menuAdminList"),

    // history
    historyModal: $("#historyModal"),
    closeHistoryBtn: $("#closeHistoryBtn"),
    closeHistoryBtn2: null,
    ordersList: $("#ordersList"),
    clearHistoryBtn: $("#clearHistoryBtn"),
  };

  const defaultCategories = ["Breakfast", "Snacks", "Meals"];

  const createPlaceholderDataUrl = (label, bgHex) => {
    const safe = String(label || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    const bg = bgHex || "#2563eb";
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="${bg}" stop-opacity="1"/>
            <stop offset="1" stop-color="#1d4ed8" stop-opacity="1"/>
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="256" height="256" rx="28" fill="url(#g)"/>
        <text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle"
          font-family="system-ui, -apple-system, Segoe UI, Roboto, Arial" font-size="34" font-weight="900" fill="white">
          ${safe}
        </text>
      </svg>
    `.trim();
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  };

  const money = (n) => {
    const num = Number(n || 0);
    return `₹ ${num.toFixed(2)}`;
  };

  const clampInt = (v, min, max) => {
    const x = Math.trunc(Number(v));
    if (Number.isNaN(x)) return min;
    return Math.max(min, Math.min(max ?? x, x));
  };

  const safeParse = (s, fallback) => {
    try {
      const v = JSON.parse(s);
      return v ?? fallback;
    } catch {
      return fallback;
    }
  };

  const getSettings = () => {
    const raw = localStorage.getItem(KEY_SETTINGS);
    if (!raw) return null;
    return safeParse(raw, null);
  };

  const getMenuItems = () => {
    const raw = localStorage.getItem(KEY_MENU);
    if (!raw) return null;
    return safeParse(raw, null);
  };

  const getOrders = () => {
    const raw = localStorage.getItem(KEY_ORDERS);
    if (!raw) return [];
    const parsed = safeParse(raw, []);
    return Array.isArray(parsed) ? parsed : [];
  };

  const persistSettings = (settings) => {
    localStorage.setItem(KEY_SETTINGS, JSON.stringify(settings));
  };
  const saveMenuItems = (items) => {
    localStorage.setItem(KEY_MENU, JSON.stringify(items));
  };
  const saveOrders = (orders) => {
    localStorage.setItem(KEY_ORDERS, JSON.stringify(orders));
  };

  const seedDefaults = () => {
    const existingSettings = getSettings();
    const existingMenu = getMenuItems();
    const now = Date.now();
    if (!existingSettings) {
      const seed = {
        restaurantName: "SARO Restaurant",
        welcomeMessage: "Welcome to SARO Restaurant",
        logoDataUrl: "",
        upiId: "example@upi",
        upiPayeeName: "SARO Restaurant",
        theme: "light",
        adminPinHash: hashPin("saro123"), // default Admin PIN: saro123
        billCounter: 0,
        updatedAt: now,
      };
      persistSettings(seed);
    }
    if (!existingMenu) {
      const items = [
        {
          id: cryptoRandomId(),
          name: "Idly",
          price: 35,
          category: "Breakfast",
          imageDataUrl: createPlaceholderDataUrl("Idly", "#2563eb"),
          isActive: true,
        },
        {
          id: cryptoRandomId(),
          name: "Poori",
          price: 60,
          category: "Breakfast",
          imageDataUrl: createPlaceholderDataUrl("Poori", "#0ea5e9"),
          isActive: true,
        },
        {
          id: cryptoRandomId(),
          name: "Vada",
          price: 40,
          category: "Snacks",
          imageDataUrl: createPlaceholderDataUrl("Vada", "#f97316"),
          isActive: true,
        },
        {
          id: cryptoRandomId(),
          name: "Pongal",
          price: 55,
          category: "Meals",
          imageDataUrl: createPlaceholderDataUrl("Pongal", "#22c55e"),
          isActive: true,
        },
      ];
      saveMenuItems(items);
    }
  };

  const cryptoRandomId = () => {
    // Vite not used; use Web Crypto if available.
    try {
      const buf = new Uint32Array(4);
      crypto.getRandomValues(buf);
      return Array.from(buf)
        .map((x) => x.toString(16))
        .join("");
    } catch {
      return `id_${Math.random().toString(16).slice(2)}_${Date.now()}`;
    }
  };

  const initTheme = (settings) => {
    const theme = settings.theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", theme);
    els.themeToggleText.textContent = theme === "dark" ? "Light" : "Dark";
  };

  const applySettingsToUI = (settings) => {
    const restaurantName = settings.restaurantName || "SARO Restaurant";
    const welcomeMessage = settings.welcomeMessage || `Welcome to ${restaurantName}`;
    els.restaurantNameDisplay.textContent = restaurantName;
    els.welcomeText.textContent = welcomeMessage;

    const initials = restaurantName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("");
    els.logoInitials.textContent = initials || "SR";
    els.printLogoInitials.textContent = initials || "SR";

    // If a logo is uploaded, display it instead of the initials.
    // We set inline background to ensure the uploaded image shows even if the CSS uses a gradient.
    const logoDataUrl = settings.logoDataUrl;
    const logoContainer = els.logoInitials?.parentElement;
    const printLogoContainer = els.printLogoInitials?.parentElement;
    if (logoDataUrl) {
      if (els.logoInitials) els.logoInitials.style.display = "none";
      if (logoContainer) logoContainer.style.background = `center / cover no-repeat url(${logoDataUrl})`;

      if (els.printLogoInitials) els.printLogoInitials.style.display = "none";
      if (printLogoContainer) {
        printLogoContainer.style.background = `center / cover no-repeat url(${logoDataUrl})`;
      }
    } else {
      if (els.logoInitials) els.logoInitials.style.display = "";
      if (logoContainer) logoContainer.style.background = "";

      if (els.printLogoInitials) els.printLogoInitials.style.display = "";
      if (printLogoContainer) printLogoContainer.style.background = "";
    }

    els.printRestaurantName.textContent = restaurantName;
    els.printWelcome.textContent = welcomeMessage;

    els.upiIdDisplay.textContent = settings.upiId || "-";
    els.upiAmountDisplay.textContent = money(0);

    els.paymentBillNo.textContent = els.billNoDisplay.textContent || "-";
  };

  const hashPin = (pin) => {
    // Simple local hash; this is not cryptographically secure but avoids storing plain PIN.
    // For small family hotel use, this is sufficient for accident prevention.
    const s = String(pin || "");
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h.toString(16);
  };

  // App state (current cart before generating an order)
  const state = {
    settings: null,
    menuItems: [],
    cart: new Map(), // itemId -> qty
    currentBill: null, // { billNo, createdAt, items, total, ...}
    isAdminUnlocked: false,
    currentAdminEditItemId: "",
    searchQuery: "",
    activeCategory: "All",
    orders: [],
  };

  const setToast = (msg, ms = 1400) => {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add("show");
    window.clearTimeout(setToast._t);
    setToast._t = window.setTimeout(() => els.toast.classList.remove("show"), ms);
  };

  const showLoading = (show) => {
    if (!els.loadingOverlay) return;
    els.loadingOverlay.classList.toggle("show", !!show);
  };

  const playSuccessSound = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 880;
      gain.gain.value = 0.06;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      const t0 = ctx.currentTime;
      gain.gain.setValueAtTime(0.06, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      osc.frequency.setValueAtTime(880, t0);
      osc.frequency.exponentialRampToValueAtTime(1320, t0 + 0.2);
      osc.stop(t0 + 0.23);
      setTimeout(() => ctx.close?.(), 350);
    } catch {
      // Ignore sound errors
    }
  };

  let lastQrLink = "";
  const playQrSound = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.value = 1320; // short high beep
      gain.gain.value = 0.04;

      osc.connect(gain);
      gain.connect(ctx.destination);

      const t0 = ctx.currentTime;
      osc.start(t0);
      gain.gain.setValueAtTime(0.04, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
      osc.stop(t0 + 0.13);
      setTimeout(() => ctx.close?.(), 200);
    } catch {
      // Ignore sound errors
    }
  };

  const showSuccessPopup = () => {
    const popup = $("#successPopup");
    if (!popup) return;
    popup.classList.add("show");
    popup.setAttribute("aria-hidden", "false");
    window.setTimeout(() => {
      popup.classList.remove("show");
      popup.setAttribute("aria-hidden", "true");
    }, 1500);
  };

  const renderNowTime = () => {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const s = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(
      d.getMinutes()
    )}`;
    els.nowDateTime.textContent = s;
  };

  const cartTotals = () => {
    let total = 0;
    let qtySum = 0;
    for (const [itemId, qty] of state.cart.entries()) {
      const item = state.menuItems.find((x) => x.id === itemId);
      if (!item || !item.isActive) continue;
      const q = Number(qty) || 0;
      qtySum += q;
      total += q * (Number(item.price) || 0);
    }
    return { grandTotal: total, totalQty: qtySum };
  };

  const updateCartUI = () => {
    // mark paid disabled unless cart has items and bill generated
    const { grandTotal, totalQty } = cartTotals();
    els.grandTotalDisplay.textContent = money(grandTotal);
    els.grandTotalAmountDisplay.textContent = money(grandTotal);
    els.totalItemsOrderedDisplay.textContent = String(totalQty);
    els.upiAmountDisplay.textContent = money(grandTotal);

    const hasCart = totalQty > 0;
    els.markPaidBtn.disabled = !hasCart || !state.currentBill;
    if (els.payNowBtn) els.payNowBtn.disabled = !hasCart;

    // Always regenerate QR for current total (bill amount)
    generateQrForUpi(settingsToUpiLink(grandTotal));

  };

  const settingsToUpiLink = (amount) => {
    const upiId = String(state.settings?.upiId || "").trim();
    const payeeName = String(state.settings?.upiPayeeName || state.settings?.restaurantName || "").trim();

    // Most UPI QR scanners require a valid UPI handle.
    if (!upiId || !upiId.includes("@")) return "";
    const amt = Number(amount || 0);
    const isInt = Math.abs(amt - Math.round(amt)) < 1e-9;
    const amStr = isInt ? String(Math.round(amt)) : amt.toFixed(2).replace(/\.00$/, "");

    // Avoid URLSearchParams encoding for `pa` (some scanners are picky).
    const pn = encodeURIComponent(payeeName);
    return `upi://pay?pa=${upiId}&pn=${pn}&am=${amStr}&cu=INR`;
  };

  const generateQrForUpi = (upiLink) => {
    if (!els.qrCode) return;
    els.qrCode.innerHTML = "";
    const safeLink = String(upiLink || "");
    if (!safeLink || !safeLink.includes("upi://pay")) {
      els.qrCode.textContent = "Set UPI ID in Settings";
      return;
    }
    try {
      // qrcodejs creates a canvas element inside the container
      // eslint-disable-next-line no-new
      new QRCode(els.qrCode, {
        text: safeLink,
        width: 140,
        height: 140,
        correctLevel: QRCode.CorrectLevel.M,
      });
      // Only beep when QR link changes to avoid annoying repeated sounds.
      if (safeLink !== lastQrLink) {
        lastQrLink = safeLink;
        playQrSound();
      }
    } catch {
      els.qrCode.textContent = "QR unavailable";
    }
  };

  const renderCartTable = () => {
    els.billItemsTbody.innerHTML = "";
    for (const [itemId, qty] of state.cart.entries()) {
      const item = state.menuItems.find((x) => x.id === itemId);
      if (!item || !item.isActive) continue;
      const q = clampInt(qty, 1, 999);
      const lineTotal = q * (Number(item.price) || 0);

      const tr = document.createElement("tr");

      const tdName = document.createElement("td");
      tdName.textContent = item.name;

      const tdQty = document.createElement("td");
      const qtyInput = document.createElement("input");
      qtyInput.className = "qtyInput";
      qtyInput.type = "number";
      qtyInput.min = "1";
      qtyInput.step = "1";
      qtyInput.value = String(q);
      qtyInput.addEventListener("input", () => {
        const newQty = clampInt(qtyInput.value, 1, 999);
        state.cart.set(itemId, newQty);
        renderCartTable();
        updateCartUI();
      });
      tdQty.appendChild(qtyInput);

      const tdPrice = document.createElement("td");
      tdPrice.className = "priceCol";
      tdPrice.textContent = money(item.price).replace("₹ ", "");

      const tdTotal = document.createElement("td");
      tdTotal.className = "totalCol";
      tdTotal.textContent = money(lineTotal).replace("₹ ", "");

      const tdRemove = document.createElement("td");
      const removeBtn = document.createElement("button");
      removeBtn.className = "removeBtn";
      removeBtn.type = "button";
      removeBtn.textContent = "❌";
      removeBtn.addEventListener("click", () => {
        state.cart.delete(itemId);
        state.currentBill = null; // invalidate bill until regenerate
        renderCartTable();
        updateCartUI();
        els.billNoDisplay.textContent = "-";
        els.orderDateTimeDisplay.textContent = "--";
      });
      tdRemove.appendChild(removeBtn);

      tr.appendChild(tdName);
      tr.appendChild(tdQty);
      tr.appendChild(tdPrice);
      tr.appendChild(tdTotal);
      tr.appendChild(tdRemove);
      els.billItemsTbody.appendChild(tr);
    }

    if (state.cart.size === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 5;
      td.style.color = "var(--muted)";
      td.style.fontWeight = "900";
      td.textContent = "Add items from the menu to start billing.";
      tr.appendChild(td);
      els.billItemsTbody.appendChild(tr);
    }

    updateCartUI();
  };

  const menuMatches = (item) => {
    if (!item || !item.isActive) return false;
    const q = state.searchQuery.trim().toLowerCase();
    if (q) {
      const name = (item.name || "").toLowerCase();
      if (!name.includes(q)) return false;
    }
    if (state.activeCategory !== "All" && item.category !== state.activeCategory) return false;
    return true;
  };

  const renderMenu = () => {
    els.menuGrid.innerHTML = "";
    const items = state.menuItems.filter(menuMatches);
    for (const item of items) {
      const card = document.createElement("div");
      card.className = "menuCard";

      const img = document.createElement("img");
      img.className = "menuImg";
      img.alt = item.name;
      img.src = item.imageDataUrl || createPlaceholderDataUrl(item.name, "#2563eb");

      const main = document.createElement("div");
      main.className = "menuMain";

      const title = document.createElement("div");
      title.className = "menuName";
      title.textContent = item.name;

      const price = document.createElement("div");
      price.className = "menuPrice";
      price.textContent = money(item.price);

      const controls = document.createElement("div");
      controls.className = "menuControls";

      const stepper = document.createElement("div");
      stepper.className = "stepper";

      const minus = document.createElement("button");
      minus.type = "button";
      minus.textContent = "−";
      minus.addEventListener("click", () => {
        const current = state.cart.get(item.id) || 0;
        const next = Math.max(0, current - 1);
        if (next <= 0) state.cart.delete(item.id);
        else state.cart.set(item.id, next);
        state.currentBill = null;
        renderCartTable();
        renderMenu(); // reflect qty in stepper
      });

      const qtyInput = document.createElement("input");
      qtyInput.type = "number";
      qtyInput.min = "0";
      qtyInput.step = "1";
      const qty = state.cart.get(item.id) || 0;
      qtyInput.value = String(qty);
      qtyInput.addEventListener("input", () => {
        const v = clampInt(qtyInput.value, 0, 999);
        if (v <= 0) state.cart.delete(item.id);
        else state.cart.set(item.id, v);
        state.currentBill = null;
        renderCartTable();
      });

      const plus = document.createElement("button");
      plus.type = "button";
      plus.textContent = "+";
      plus.addEventListener("click", () => {
        const current = state.cart.get(item.id) || 0;
        state.cart.set(item.id, clampInt(current + 1, 1, 999));
        state.currentBill = null;
        renderCartTable();
        renderMenu();
      });

      stepper.appendChild(minus);
      stepper.appendChild(qtyInput);
      stepper.appendChild(plus);

      const addBtn = document.createElement("button");
      addBtn.className = "addBtn";
      addBtn.type = "button";
      addBtn.textContent = "Add to Bill";
      addBtn.addEventListener("click", () => {
        const current = state.cart.get(item.id) || 0;
        state.cart.set(item.id, clampInt(current + 1, 1, 999));
        state.currentBill = null;
        renderCartTable();
        setToast(`Added ${item.name}`);
      });

      controls.appendChild(stepper);
      controls.appendChild(addBtn);

      main.appendChild(title);
      main.appendChild(price);
      main.appendChild(controls);

      card.appendChild(img);
      card.appendChild(main);
      els.menuGrid.appendChild(card);
    }
    if (items.length === 0) {
      const empty = document.createElement("div");
      empty.style.color = "var(--muted)";
      empty.style.fontWeight = "900";
      empty.textContent = "No items found. Try another search or category.";
      els.menuGrid.appendChild(empty);
    }
  };

  const formatBillNo = (counter) => {
    const d = new Date();
    const y = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const seq = String(counter).padStart(4, "0");
    return `SARO-${y}${mm}${dd}-${seq}`;
  };

  const generateOrderFromCart = () => {
    const { grandTotal, totalQty } = cartTotals();
    if (totalQty <= 0) return null;

    const settings = state.settings;
    const nextCounter = (Number(settings.billCounter) || 0) + 1;
    const billNo = formatBillNo(nextCounter);
    const createdAt = new Date().toISOString();

    const items = [];
    for (const [itemId, qty] of state.cart.entries()) {
      const item = state.menuItems.find((x) => x.id === itemId);
      if (!item || !item.isActive) continue;
      const q = clampInt(qty, 1, 999);
      items.push({
        id: item.id,
        name: item.name,
        qty: q,
        price: Number(item.price) || 0,
        lineTotal: q * (Number(item.price) || 0),
      });
    }

    const order = {
      billNo,
      createdAt,
      items,
      totalQty,
      grandTotal,
      payment: {
        status: "unpaid",
        method: "UPI",
        upiId: settings.upiId,
        upiLink: settingsToUpiLink(grandTotal),
        paidAt: null,
        upiRef: null,
      },
    };

    // persist
    const nextSettings = { ...settings, billCounter: nextCounter, updatedAt: Date.now() };
    persistSettings(nextSettings);
    state.settings = nextSettings;

    const orders = getOrders();
    orders.unshift(order);
    saveOrders(orders);
    state.orders = orders;
    return order;
  };

  const renderPrintableBill = (order) => {
    els.printBillItemsTbody.innerHTML = "";
    for (const it of order.items) {
      const tr = document.createElement("tr");
      const td1 = document.createElement("td");
      td1.textContent = it.name;
      const td2 = document.createElement("td");
      td2.textContent = String(it.qty);
      const td3 = document.createElement("td");
      td3.textContent = money(it.price);
      const td4 = document.createElement("td");
      td4.textContent = money(it.lineTotal);
      tr.appendChild(td1);
      tr.appendChild(td2);
      tr.appendChild(td3);
      tr.appendChild(td4);
      els.printBillItemsTbody.appendChild(tr);
    }
    els.printGrandTotal.textContent = money(order.grandTotal);
    els.printOrderDateTime.textContent = formatLocalDateTime(order.createdAt);
    els.printBillNo.textContent = order.billNo;
  };

  const formatLocalDateTime = (iso) => {
    const d = new Date(iso);
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(
      d.getSeconds()
    )}`;
  };

  const generateBill = async () => {
    showLoading(true);
    state.currentBill = null;
    els.billNoDisplay.textContent = "-";
    els.orderDateTimeDisplay.textContent = "--";
    try {
      // small loading animation delay to feel responsive for staff
      await new Promise((r) => setTimeout(r, 700));
      const order = generateOrderFromCart();
      if (!order) {
        setToast("Add items before generating bill.");
        return;
      }

      state.currentBill = order;
      els.billNoDisplay.textContent = order.billNo;
      els.orderDateTimeDisplay.textContent = formatLocalDateTime(order.createdAt);
      els.paymentBillNo.textContent = order.billNo;

      // bill printable rendering
      renderPrintableBill(order);
      // mark paid enabled
      els.markPaidBtn.disabled = false;
      // refresh QR amount in case of rounding differences
      generateQrForUpi(order.payment.upiLink);
      setToast("Bill generated.");
    } finally {
      showLoading(false);
    }
  };

  const clearBill = () => {
    const hasCart = state.cart.size > 0;
    if (hasCart && !window.confirm("Clear current bill items?")) return;
    state.cart.clear();
    state.currentBill = null;
    els.billNoDisplay.textContent = "-";
    els.orderDateTimeDisplay.textContent = "--";
    renderCartTable();
    els.printBillItemsTbody.innerHTML = "";
    els.printGrandTotal.textContent = money(0);
    els.printBillNo.textContent = "-";
    els.printOrderDateTime.textContent = "--";
    els.markPaidBtn.disabled = true;
    els.paymentBillNo.textContent = "-";
    generateQrForUpi(settingsToUpiLink(0));
  };

  const printBill = () => {
    if (!state.currentBill) {
      setToast("Generate bill first to print.");
      return;
    }
    // Ensure printable DOM updated
    renderPrintableBill(state.currentBill);
    window.print();
  };

  const downloadPdf = async () => {
    if (!state.currentBill) {
      setToast("Generate bill first to download PDF.");
      return;
    }
    showLoading(true);
    try {
      await new Promise((r) => setTimeout(r, 250));
      const billNode = $("#billPrintable.printOnly");
      if (!billNode) throw new Error("Printable node missing");

      // Temporarily reveal for capture
      billNode.style.display = "block";
      billNode.style.position = "static";
      billNode.style.padding = "0";

      const canvas = await html2canvas(billNode, { scale: 2 });
      const imgData = canvas.toDataURL("image/png");

      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF("p", "mm", "a4");
      const imgProps = pdf.getImageProperties(imgData);
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pageWidth;
      const imgHeight = (imgProps.height * imgWidth) / imgProps.width;

      let position = 0;
      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);

      // multi-page support if needed
      if (imgHeight > pageHeight) {
        let remaining = imgHeight - pageHeight;
        while (remaining > 0) {
          position -= pageHeight;
          pdf.addPage();
          pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
          remaining -= pageHeight;
        }
      }

      const fileNameSafe = state.currentBill.billNo.replace(/[^\w-]+/g, "_");
      pdf.save(`Bill_${fileNameSafe}.pdf`);

      setToast("PDF downloaded.");
    } catch (e) {
      setToast("PDF download failed.");
    } finally {
      showLoading(false);
      const billNode = $("#billPrintable.printOnly");
      if (billNode) {
        billNode.style.display = "";
        billNode.style.position = "";
        billNode.style.padding = "";
      }
    }
  };

  const openModal = (modalEl) => {
    if (!modalEl) return;
    modalEl.style.display = "flex";
    modalEl.setAttribute("aria-hidden", "false");
  };

  const closeModal = (modalEl) => {
    if (!modalEl) return;
    modalEl.style.display = "none";
    modalEl.setAttribute("aria-hidden", "true");
  };

  const loadMenuAdminList = () => {
    els.menuAdminList.innerHTML = "";
    const items = state.menuItems.slice().sort((a, b) => a.name.localeCompare(b.name));
    for (const item of items) {
      const row = document.createElement("div");
      row.className = "adminItemRow";

      const img = document.createElement("img");
      img.className = "adminThumb";
      img.alt = item.name;
      img.src = item.imageDataUrl || createPlaceholderDataUrl(item.name, "#2563eb");

      const info = document.createElement("div");
      const name = document.createElement("div");
      name.className = "adminItemName";
      name.textContent = item.name;

      const meta = document.createElement("div");
      meta.className = "adminItemMeta";
      meta.textContent = `${item.category} • ${money(item.price)}`;

      info.appendChild(name);
      info.appendChild(meta);

      const actions = document.createElement("div");
      actions.className = "adminItemActions";

      const editBtn = document.createElement("button");
      editBtn.className = "ghostBtn";
      editBtn.type = "button";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => {
        if (!state.isAdminUnlocked) return;
        state.currentAdminEditItemId = item.id;
        els.itemIdHidden.value = item.id;
        els.itemNameInput.value = item.name;
        els.itemPriceInput.value = String(item.price);
        els.itemCategorySelect.value = item.category || "Breakfast";
        els.itemImageInput.value = "";
        els.addOrUpdateItemBtn.textContent = "Update Item";
        els.cancelEditItemBtn.disabled = false;
      });

      const removeBtn = document.createElement("button");
      removeBtn.className = "ghostBtn";
      removeBtn.type = "button";
      removeBtn.textContent = "Delete";
      removeBtn.addEventListener("click", () => {
        if (!state.isAdminUnlocked) return;
        if (!window.confirm(`Remove "${item.name}"?`)) return;
        state.menuItems = state.menuItems.filter((x) => x.id !== item.id);
        saveMenuItems(state.menuItems);
        loadMenuAdminList();
        renderMenu();
        setToast("Item removed.");
        // If deleting the item being edited
        if (state.currentAdminEditItemId === item.id) {
          els.itemIdHidden.value = "";
          els.itemNameInput.value = "";
          els.itemPriceInput.value = "";
          els.itemCategorySelect.value = "Breakfast";
          els.itemImageInput.value = "";
          state.currentAdminEditItemId = "";
          els.addOrUpdateItemBtn.textContent = "Add Item";
          els.cancelEditItemBtn.disabled = true;
        }
      });

      actions.appendChild(editBtn);
      actions.appendChild(removeBtn);

      row.appendChild(img);
      row.appendChild(info);
      row.appendChild(actions);
      els.menuAdminList.appendChild(row);
    }
  };

  const setAdminUnlocked = (unlocked) => {
    state.isAdminUnlocked = unlocked;
    els.saveSettingsBtn.disabled = !unlocked;
    els.addOrUpdateItemBtn.disabled = !unlocked;
    els.cancelEditItemBtn.disabled = !unlocked;
  };

  const fileToDataUrl = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.onload = () => resolve(String(reader.result || ""));
      reader.readAsDataURL(file);
    });
  };

  const resizeImageDataUrl = async (dataUrl, maxSize = 320) => {
    // Resize client-side for speed; keep as JPEG-ish quality via canvas.
    try {
      const img = new Image();
      img.src = dataUrl;
      await new Promise((res, rej) => {
        img.onload = () => res();
        img.onerror = () => rej(new Error("Image load failed"));
      });

      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return dataUrl;
      ctx.drawImage(img, 0, 0, w, h);
      return canvas.toDataURL("image/jpeg", 0.82);
    } catch {
      return dataUrl;
    }
  };

  const refreshSettingsModal = () => {
    const s = state.settings;
    els.restaurantNameInput.value = s.restaurantName || "";
    els.upiIdInput.value = s.upiId || "";
    els.upiPayeeNameInput.value = s.upiPayeeName || s.restaurantName || "";
    els.setAdminPinInput.value = "";
    els.adminPinInput.value = "";

    // If no PIN set, allow edits by default.
    const pinSet = Boolean(s.adminPinHash);
    if (!pinSet) setAdminUnlocked(true);
    else setAdminUnlocked(false);

    loadMenuAdminList();
  };

  const saveSettings = async () => {
    const s = state.settings || {};
    const restaurantName = els.restaurantNameInput.value.trim() || "SARO Restaurant";
    const upiId = els.upiIdInput.value.trim();
    const upiPayeeName = els.upiPayeeNameInput.value.trim() || restaurantName;

    let logoDataUrl = s.logoDataUrl || "";
    const logoFile = els.logoFileInput.files?.[0];
    if (logoFile) {
      const dataUrl = await fileToDataUrl(logoFile);
      logoDataUrl = await resizeImageDataUrl(dataUrl, 160);
    }

    // optional PIN change
    const pinPlain = els.setAdminPinInput.value;
    let adminPinHash = s.adminPinHash || "";
    if (pinPlain && pinPlain.trim().length > 0) adminPinHash = hashPin(pinPlain.trim());

    const welcomeMessage = `Welcome to ${restaurantName}`;

    const next = {
      ...s,
      restaurantName,
      welcomeMessage,
      upiId,
      upiPayeeName,
      logoDataUrl,
      adminPinHash,
      updatedAt: Date.now(),
    };
    persistSettings(next);
    state.settings = next;

    applySettingsToUI(next);
    initTheme(next);
    renderMenu();
    setToast("Settings saved.");
  };

  const addOrUpdateMenuItem = async () => {
    if (!state.isAdminUnlocked) return;
    const name = els.itemNameInput.value.trim();
    const price = Number(els.itemPriceInput.value);
    const category = els.itemCategorySelect.value || "Breakfast";
    if (!name) return setToast("Enter item name.");
    if (!Number.isFinite(price) || price < 0) return setToast("Enter valid price.");

    const imageFile = els.itemImageInput.files?.[0];
    let imageDataUrl = "";
    if (imageFile) {
      const dataUrl = await fileToDataUrl(imageFile);
      imageDataUrl = await resizeImageDataUrl(dataUrl, 300);
    }

    const editingId = els.itemIdHidden.value;
    if (editingId) {
      const idx = state.menuItems.findIndex((x) => x.id === editingId);
      if (idx >= 0) {
        const current = state.menuItems[idx];
        state.menuItems[idx] = {
          ...current,
          name,
          price: Math.round(price),
          category,
          imageDataUrl: imageDataUrl || current.imageDataUrl,
          isActive: true,
        };
      }
    } else {
      state.menuItems.unshift({
        id: cryptoRandomId(),
        name,
        price: Math.round(price),
        category,
        imageDataUrl: imageDataUrl || createPlaceholderDataUrl(name.slice(0, 10), "#2563eb"),
        isActive: true,
      });
    }

    saveMenuItems(state.menuItems);
    renderMenu();
    loadMenuAdminList();

    // Reset form
    els.itemIdHidden.value = "";
    els.itemNameInput.value = "";
    els.itemPriceInput.value = "";
    els.itemCategorySelect.value = "Breakfast";
    els.itemImageInput.value = "";
    state.currentAdminEditItemId = "";
    els.addOrUpdateItemBtn.textContent = "Add Item";
    els.cancelEditItemBtn.disabled = true;
    setToast("Menu saved.");
  };

  const resetEditItem = () => {
    els.itemIdHidden.value = "";
    els.itemNameInput.value = "";
    els.itemPriceInput.value = "";
    els.itemCategorySelect.value = "Breakfast";
    els.itemImageInput.value = "";
    state.currentAdminEditItemId = "";
    els.addOrUpdateItemBtn.textContent = "Add Item";
    els.cancelEditItemBtn.disabled = true;
  };

  const renderOrdersList = () => {
    if (!els.ordersList) return;
    const orders = state.orders || getOrders();
    els.ordersList.innerHTML = "";
    if (!orders.length) {
      const empty = document.createElement("div");
      empty.style.color = "var(--muted)";
      empty.style.fontWeight = "900";
      empty.textContent = "No orders yet.";
      els.ordersList.appendChild(empty);
      return;
    }

    for (const order of orders) {
      const card = document.createElement("div");
      card.className = "historyCard";

      const top = document.createElement("div");
      top.className = "historyTop";
      const left = document.createElement("div");
      const title = document.createElement("div");
      title.className = "historyTitle";
      title.textContent = order.billNo;

      const meta = document.createElement("div");
      meta.className = "historyMeta";
      meta.textContent = `${formatLocalDateTime(order.createdAt)} • ${order.totalQty} items`;

      left.appendChild(title);
      left.appendChild(meta);

      const right = document.createElement("div");
      right.className = "historyActions";

      const viewBtn = document.createElement("button");
      viewBtn.className = "secondaryBtn";
      viewBtn.type = "button";
      viewBtn.textContent = "Reprint";
      viewBtn.addEventListener("click", () => {
        state.cart.clear();
        for (const it of order.items) {
          state.cart.set(it.id, it.qty);
        }
        state.currentBill = order;
        els.billNoDisplay.textContent = order.billNo;
        els.orderDateTimeDisplay.textContent = formatLocalDateTime(order.createdAt);
        els.paymentBillNo.textContent = order.billNo;
        renderCartTable();
        renderPrintableBill(order);
        els.markPaidBtn.disabled = order.payment?.status !== "unpaid" ? true : false;
        closeModal(els.historyModal);
        setToast("Loaded order for reprint.");
        // open printable view for staff
      });

      const downloadBtn = document.createElement("button");
      downloadBtn.className = "secondaryBtn";
      downloadBtn.type = "button";
      downloadBtn.textContent = "Download PDF";
      downloadBtn.addEventListener("click", async () => {
        state.currentBill = order;
        renderPrintableBill(order);
        await downloadPdf();
      });

      right.appendChild(viewBtn);
      right.appendChild(downloadBtn);

      top.appendChild(left);
      top.appendChild(right);

      const bottom = document.createElement("div");
      bottom.style.color = "var(--muted)";
      bottom.style.fontWeight = "900";
      bottom.style.fontSize = "13px";
      bottom.textContent = `Grand Total: ${money(order.grandTotal)} • Payment: ${order.payment?.status || "unpaid"}`;

      card.appendChild(top);
      card.appendChild(bottom);
      els.ordersList.appendChild(card);
    }
  };

  const clearHistory = () => {
    if (!window.confirm("Clear all order history?")) return;
    saveOrders([]);
    state.orders = [];
    renderOrdersList();
  };

  const unlockAdmin = () => {
    const s = state.settings;
    const pinPlain = els.adminPinInput.value;
    const pinSet = Boolean(s.adminPinHash);
    if (!pinSet) {
      setAdminUnlocked(true);
      return setToast("Admin unlocked.");
    }
    if (!pinPlain) return setToast("Enter PIN.");
    if (hashPin(pinPlain.trim()) === s.adminPinHash) {
      setAdminUnlocked(true);
      setToast("Admin unlocked.");
    } else {
      setAdminUnlocked(false);
      setToast("Incorrect PIN.");
    }
  };

  const markPaid = () => {
    if (!state.currentBill) return;
    if (state.currentBill.payment?.status === "paid") {
      setToast("Already marked paid.");
      return;
    }

    const orders = getOrders();
    const idx = orders.findIndex((o) => o.billNo === state.currentBill.billNo);
    if (idx < 0) {
      setToast("Order not found in history.");
      return;
    }

    orders[idx] = {
      ...orders[idx],
      payment: {
        ...orders[idx].payment,
        status: "paid",
        paidAt: new Date().toISOString(),
      },
    };
    saveOrders(orders);
    state.orders = orders;
    state.currentBill = orders.find((o) => o.billNo === state.currentBill.billNo) || state.currentBill;
    renderOrdersList();

    // Payment UI/UX
    showSuccessPopup();
    playSuccessSound();
    setToast("Payment successful, thank you for your order");
    els.markPaidBtn.disabled = true;
  };

  const initEvents = () => {
    // Theme
    els.themeToggle.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      els.themeToggleText.textContent = next === "dark" ? "Light" : "Dark";
      if (state.settings) {
        const nextSettings = { ...state.settings, theme: next };
        persistSettings(nextSettings);
        state.settings = nextSettings;
      }
    });

    // Search & filters
    els.searchInput.addEventListener("input", () => {
      state.searchQuery = els.searchInput.value || "";
      renderMenu();
    });

    els.categoryFilters.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-category]");
      if (!btn) return;
      const cat = btn.getAttribute("data-category") || "All";
      state.activeCategory = cat;
      for (const c of els.categoryFilters.querySelectorAll(".chip")) c.classList.remove("active");
      btn.classList.add("active");
      renderMenu();
    });

    // Cart - table initially
    els.generateBillBtn.addEventListener("click", generateBill);
    els.clearBillBtn.addEventListener("click", clearBill);
    els.printBillBtn.addEventListener("click", printBill);
    els.downloadPdfBtn.addEventListener("click", downloadPdf);

    // Modals
    els.settingsBtn.addEventListener("click", () => {
      refreshSettingsModal();
      openModal(els.settingsModal);
    });
    els.closeSettingsBtn.addEventListener("click", () => {
      closeModal(els.settingsModal);
    });

    els.unlockAdminBtn.addEventListener("click", unlockAdmin);
    els.saveSettingsBtn.addEventListener("click", async () => {
      if (!state.isAdminUnlocked) return;
      await saveSettings();
      refreshSettingsModal(); // re-evaluate lock state / list
    });
    els.addOrUpdateItemBtn.addEventListener("click", async () => {
      await addOrUpdateMenuItem();
    });
    els.cancelEditItemBtn.addEventListener("click", () => {
      resetEditItem();
    });

    // History
    els.openHistoryBtn.addEventListener("click", () => {
      state.orders = getOrders();
      renderOrdersList();
      openModal(els.historyModal);
    });
    els.closeHistoryBtn.addEventListener("click", () => closeModal(els.historyModal));
    if (els.clearHistoryBtn) els.clearHistoryBtn.addEventListener("click", clearHistory);

    // Payment
    els.markPaidBtn.addEventListener("click", markPaid);
    if (els.payNowBtn) {
      els.payNowBtn.addEventListener("click", () => {
        const { grandTotal } = cartTotals();
        const link = settingsToUpiLink(grandTotal);
        if (!link.includes("upi://pay")) return setToast("Set UPI ID in Settings.");
        playQrSound();
        // On Android, this should open the UPI app chooser.
        window.location.href = link;
      });
    }
    if (els.copyUpiBtn) {
      els.copyUpiBtn.addEventListener("click", async () => {
        const { grandTotal } = cartTotals();
        const link = settingsToUpiLink(grandTotal);
        try {
          await navigator.clipboard.writeText(link);
          setToast("UPI link copied.");
        } catch {
          // Fallback: show prompt for manual copy
          window.prompt("Copy UPI link:", link);
        }
      });
    }

    // Close modal on backdrop click
    for (const m of [els.settingsModal, els.historyModal]) {
      if (!m) continue;
      m.addEventListener("click", (e) => {
        if (e.target === m) closeModal(m);
      });
    }
  };

  const init = () => {
    seedDefaults();
    state.settings = getSettings();
    state.menuItems = getMenuItems();
    state.orders = getOrders();

    // One-time migration: if Admin PIN was never set, default it to "saro123".
    if (state.settings && !state.settings.adminPinHash) {
      const next = { ...state.settings, adminPinHash: hashPin("saro123"), updatedAt: Date.now() };
      persistSettings(next);
      state.settings = next;
    }

    initTheme(state.settings);
    applySettingsToUI(state.settings);

    // Theme setting should affect QR bg if needed; ignore.

    renderMenu();
    renderCartTable();
    renderOrdersList();

    // Time update
    renderNowTime();
    window.setInterval(renderNowTime, 15000);

    // Modals: close by default via display none
    for (const m of [els.settingsModal, els.historyModal]) {
      if (!m) continue;
      m.style.display = "none";
      m.setAttribute("aria-hidden", "true");
    }

    // Defaults
    generateQrForUpi(settingsToUpiLink(0));

    initEvents();
    updateCartUI();
  };

  // Start
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

