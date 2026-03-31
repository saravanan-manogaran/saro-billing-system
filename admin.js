(function () {
  "use strict";

  const STORAGE_PREFIX = "pos:v1";
  const KEY_SETTINGS = `${STORAGE_PREFIX}:settings`;
  const KEY_MENU = `${STORAGE_PREFIX}:menuItems`;

  const $ = (s) => document.querySelector(s);
  const els = {
    adminPinInput: $("#adminPinInput"),
    unlockBtn: $("#unlockBtn"),
    unlockState: $("#unlockState"),
    restaurantNameInput: $("#restaurantNameInput"),
    upiIdInput: $("#upiIdInput"),
    upiPayeeNameInput: $("#upiPayeeNameInput"),
    newPinInput: $("#newPinInput"),
    saveSettingsBtn: $("#saveSettingsBtn"),
    upiPreviewText: $("#upiPreviewText"),
    adminQr: $("#adminQr"),
    itemIdHidden: $("#itemIdHidden"),
    itemNameInput: $("#itemNameInput"),
    itemPriceInput: $("#itemPriceInput"),
    itemCategorySelect: $("#itemCategorySelect"),
    itemImageInput: $("#itemImageInput"),
    saveItemBtn: $("#saveItemBtn"),
    cancelEditBtn: $("#cancelEditBtn"),
    menuList: $("#menuList"),
  };

  let isUnlocked = false;
  let settings = null;
  let menu = [];

  const safeParse = (v, fallback) => {
    try {
      const x = JSON.parse(v);
      return x ?? fallback;
    } catch {
      return fallback;
    }
  };
  const hashPin = (pin) => {
    const s = String(pin || "");
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h.toString(16);
  };
  const persistSettings = (v) => localStorage.setItem(KEY_SETTINGS, JSON.stringify(v));
  const persistMenu = (v) => localStorage.setItem(KEY_MENU, JSON.stringify(v));
  const getSettings = () =>
    safeParse(localStorage.getItem(KEY_SETTINGS), {
      restaurantName: "SARO Restaurant",
      welcomeMessage: "Welcome to SARO Restaurant",
      upiId: "example@upi",
      upiPayeeName: "SARO Restaurant",
      theme: "light",
      adminPinHash: hashPin("saro123"),
      billCounter: 0,
    });
  const getMenu = () => safeParse(localStorage.getItem(KEY_MENU), []);

  const id = () => (crypto?.randomUUID ? crypto.randomUUID() : `id_${Date.now()}_${Math.random().toString(16).slice(2)}`);

  const dataUrl = (file) =>
    new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ""));
      r.onerror = () => reject(new Error("read failed"));
      r.readAsDataURL(file);
    });

  async function shrink(src, max = 300) {
    try {
      const img = new Image();
      img.src = src;
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = rej;
      });
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * k));
      const h = Math.max(1, Math.round(img.height * k));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      if (!ctx) return src;
      ctx.drawImage(img, 0, 0, w, h);
      return c.toDataURL("image/jpeg", 0.82);
    } catch {
      return src;
    }
  }

  function setUnlocked(v) {
    isUnlocked = v;
    els.unlockState.textContent = v ? "Unlocked" : "Locked";
    els.saveSettingsBtn.disabled = !v;
    els.saveItemBtn.disabled = !v;
    els.cancelEditBtn.disabled = !v;
  }

  function renderSettings() {
    els.restaurantNameInput.value = settings.restaurantName || "SARO Restaurant";
    els.upiIdInput.value = settings.upiId || "";
    els.upiPayeeNameInput.value = settings.upiPayeeName || settings.restaurantName || "";
    renderUpiPreview();
  }

  function renderUpiPreview() {
    const upiId = (els.upiIdInput.value || "").trim();
    const payee = (els.upiPayeeNameInput.value || "").trim();
    if (!upiId || !upiId.includes("@")) {
      els.adminQr.innerHTML = "";
      els.adminQr.textContent = "Enter valid UPI ID";
      return;
    }
    const link = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(payee)}&am=1&cu=INR`;
    els.upiPreviewText.textContent = link;
    els.adminQr.innerHTML = "";
    // eslint-disable-next-line no-new
    new QRCode(els.adminQr, { text: link, width: 160, height: 160 });
  }

  function renderMenu() {
    els.menuList.innerHTML = "";
    for (const item of menu) {
      const row = document.createElement("div");
      row.className = "adminItemRow";

      const img = document.createElement("img");
      img.className = "adminThumb";
      img.alt = item.name;
      img.src = item.imageDataUrl || "";

      const info = document.createElement("div");
      const nm = document.createElement("div");
      nm.className = "adminItemName";
      nm.textContent = item.name;
      const mt = document.createElement("div");
      mt.className = "adminItemMeta";
      mt.textContent = `${item.category} • ₹ ${Number(item.price || 0).toFixed(2)}`;
      info.append(nm, mt);

      const actions = document.createElement("div");
      actions.className = "adminItemActions";
      const eBtn = document.createElement("button");
      eBtn.className = "ghostBtn";
      eBtn.textContent = "Edit";
      eBtn.onclick = () => {
        if (!isUnlocked) return;
        els.itemIdHidden.value = item.id;
        els.itemNameInput.value = item.name;
        els.itemPriceInput.value = item.price;
        els.itemCategorySelect.value = item.category || "Breakfast";
        els.saveItemBtn.textContent = "Update Item";
        els.cancelEditBtn.disabled = false;
      };
      const dBtn = document.createElement("button");
      dBtn.className = "ghostBtn";
      dBtn.textContent = "Delete";
      dBtn.onclick = () => {
        if (!isUnlocked) return;
        menu = menu.filter((x) => x.id !== item.id);
        persistMenu(menu);
        renderMenu();
      };
      actions.append(eBtn, dBtn);
      row.append(img, info, actions);
      els.menuList.appendChild(row);
    }
  }

  function resetItemForm() {
    els.itemIdHidden.value = "";
    els.itemNameInput.value = "";
    els.itemPriceInput.value = "";
    els.itemCategorySelect.value = "Breakfast";
    els.itemImageInput.value = "";
    els.saveItemBtn.textContent = "Add Item";
    els.cancelEditBtn.disabled = true;
  }

  async function saveItem() {
    if (!isUnlocked) return;
    const name = els.itemNameInput.value.trim();
    const price = Number(els.itemPriceInput.value);
    const category = els.itemCategorySelect.value;
    if (!name || !Number.isFinite(price)) return;
    let imageDataUrl = "";
    const file = els.itemImageInput.files?.[0];
    if (file) imageDataUrl = await shrink(await dataUrl(file), 300);

    const editingId = els.itemIdHidden.value;
    if (editingId) {
      const idx = menu.findIndex((x) => x.id === editingId);
      if (idx >= 0) {
        menu[idx] = {
          ...menu[idx],
          name,
          price: Math.round(price),
          category,
          imageDataUrl: imageDataUrl || menu[idx].imageDataUrl,
          isActive: true,
        };
      }
    } else {
      menu.unshift({
        id: id(),
        name,
        price: Math.round(price),
        category,
        imageDataUrl: imageDataUrl || "",
        isActive: true,
      });
    }
    persistMenu(menu);
    renderMenu();
    resetItemForm();
  }

  async function saveSettings() {
    if (!isUnlocked) return;
    const restaurantName = els.restaurantNameInput.value.trim() || "SARO Restaurant";
    const upiId = els.upiIdInput.value.trim();
    const upiPayeeName = els.upiPayeeNameInput.value.trim() || restaurantName;
    const newPin = els.newPinInput.value.trim();
    settings = {
      ...settings,
      restaurantName,
      welcomeMessage: `Welcome to ${restaurantName}`,
      upiId,
      upiPayeeName,
      adminPinHash: newPin ? hashPin(newPin) : settings.adminPinHash || hashPin("saro123"),
      updatedAt: Date.now(),
    };
    persistSettings(settings);
    els.newPinInput.value = "";
    renderUpiPreview();
    alert("Saved");
  }

  function init() {
    settings = getSettings();
    if (!settings.adminPinHash) {
      settings.adminPinHash = hashPin("saro123");
      persistSettings(settings);
    }
    menu = getMenu();
    renderSettings();
    renderMenu();
    setUnlocked(false);

    els.unlockBtn.addEventListener("click", () => {
      const p = (els.adminPinInput.value || "").trim();
      if (hashPin(p) === settings.adminPinHash) setUnlocked(true);
      else setUnlocked(false);
    });

    els.upiIdInput.addEventListener("input", renderUpiPreview);
    els.upiPayeeNameInput.addEventListener("input", renderUpiPreview);
    els.saveSettingsBtn.addEventListener("click", saveSettings);
    els.saveItemBtn.addEventListener("click", saveItem);
    els.cancelEditBtn.addEventListener("click", resetItemForm);
  }

  init();
})();

