(function () {
  "use strict";

  var header = document.getElementById("header");
  var burger = document.getElementById("burger");
  var nav = document.getElementById("nav");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- sticky header ---------- */
  function onScroll() {
    if (window.scrollY > 24) header.classList.add("is-scrolled");
    else header.classList.remove("is-scrolled");
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- mobile nav ---------- */
  function closeNav() {
    nav.classList.remove("is-open");
    burger.classList.remove("is-open");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Открыть меню");
  }

  burger.addEventListener("click", function () {
    var isOpen = nav.classList.toggle("is-open");
    burger.classList.toggle("is-open", isOpen);
    burger.setAttribute("aria-expanded", String(isOpen));
    burger.setAttribute("aria-label", isOpen ? "Закрыть меню" : "Открыть меню");
  });

  nav.addEventListener("click", function (event) {
    if (event.target.closest("a")) closeNav();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeNav();
  });

  window.addEventListener("resize", function () {
    if (window.innerWidth > 900) closeNav();
  });

  /* ---------- reveal on scroll ---------- */
  var revealItems = document.querySelectorAll(".reveal");

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });

    revealItems.forEach(function (el) { observer.observe(el); });
  }

  /* ---------- FAQ accordion ---------- */
  var faqButtons = document.querySelectorAll(".faq__q");

  function closePanel(btn) {
    btn.setAttribute("aria-expanded", "false");
    var item = btn.closest(".faq__item");
    if (item) item.classList.remove("is-open");
  }

  faqButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var isOpen = btn.getAttribute("aria-expanded") === "true";

      faqButtons.forEach(function (other) {
        if (other !== btn) closePanel(other);
      });

      if (isOpen) {
        closePanel(btn);
      } else {
        btn.setAttribute("aria-expanded", "true");
        var item = btn.closest(".faq__item");
        if (item) item.classList.add("is-open");
      }
    });
  });

  /* ---------- footer year ---------- */
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  /* ==========================================================
     Корзина: добавление позиций, итог и заказ в WhatsApp
     ========================================================== */

  var WA_NUMBER = "79053308576";

  var cart = [];
  var cartFab = document.getElementById("cart-fab");
  var cartFabCount = document.getElementById("cart-fab-count");
  var cartFabTotal = document.getElementById("cart-fab-total");
  var cartModal = document.getElementById("cart-modal");
  var cartList = document.getElementById("cart-list");
  var cartEmpty = document.getElementById("cart-empty");
  var cartFoot = document.getElementById("cart-foot");
  var cartTotalEl = document.getElementById("cart-total");
  var headerCart = document.getElementById("header-cart");
  var cartForm = document.getElementById("cart-form");
  var nameInput = document.getElementById("cart-name");
  var addressInput = document.getElementById("cart-address");

  var PLUS_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>';
  var TRASH_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 7h15M9.5 7V4.8h5V7M6.8 7l1 12.2h8.4L17.2 7M10.3 10.6v5.4M13.7 10.6v5.4"/></svg>';
  var LAST_FOCUS = null;

  function formatPrice(value) {
    return value.toLocaleString("ru-RU") + " ₽";
  }

  function cartCount() {
    return cart.reduce(function (sum, item) { return sum + item.qty; }, 0);
  }

  function cartTotal() {
    return cart.reduce(function (sum, item) { return sum + item.qty * item.price; }, 0);
  }

  function findItem(id) {
    for (var i = 0; i < cart.length; i++) {
      if (cart[i].id === id) return cart[i];
    }
    return null;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function changeQty(id, name, price, delta) {
    var item = findItem(id);

    if (!item) {
      if (delta <= 0) return;
      item = { id: id, name: name, price: price, qty: 0 };
      cart.push(item);
    }

    item.qty += delta;

    if (item.qty <= 0) {
      cart = cart.filter(function (entry) { return entry.id !== id; });
    }

    render();
  }

  function removeItem(id) {
    cart = cart.filter(function (entry) { return entry.id !== id; });
    render();
  }

  /* кнопка «+» в меню превращается в счётчик «- 1 +» */
  function renderVariant(variant) {
    var slot = variant.querySelector(".variant__cart");
    if (!slot) return;

    var item = findItem(variant.getAttribute("data-id"));
    var qty = item ? item.qty : 0;

    if (qty > 0) {
      var stepper = slot.querySelector(".stepper");

      if (stepper) {
        stepper.querySelector(".stepper__qty").textContent = qty;
      } else {
        slot.innerHTML =
          '<span class="stepper">' +
            '<button class="stepper__btn" type="button" data-cart-action="dec" aria-label="Убрать одну порцию">−</button>' +
            '<span class="stepper__qty">' + qty + "</span>" +
            '<button class="stepper__btn" type="button" data-cart-action="inc" aria-label="Добавить ещё одну порцию">+</button>' +
          "</span>";
      }
    } else if (!slot.querySelector(".add-btn")) {
      slot.innerHTML =
        '<button class="add-btn" type="button" data-cart-action="add" aria-label="Добавить в корзину">' +
          PLUS_ICON +
        "</button>";
    }
  }

  function renderFab() {
    if (!cartFab) return;

    var count = cartCount();
    cartFab.hidden = count === 0;

    if (count > 0) {
      cartFabCount.textContent = "(" + count + ")";
      cartFabTotal.textContent = formatPrice(cartTotal());
    }
  }

  function renderCart() {
    if (!cartList || !cartFoot) return;

    if (!cart.length) {
      cartEmpty.hidden = false;
      cartList.hidden = true;
      cartList.innerHTML = "";
      cartFoot.hidden = true;
      return;
    }

    cartEmpty.hidden = true;
    cartList.hidden = false;
    cartFoot.hidden = false;

    cartList.innerHTML = cart.map(function (item) {
      var name = escapeHtml(item.name);

      return '<li class="cart-item">' +
        '<div class="cart-item__info">' +
          '<p class="cart-item__name">' + name + "</p>" +
          '<p class="cart-item__unit">' + formatPrice(item.price) + " / шт.</p>" +
          '<span class="stepper">' +
            '<button class="stepper__btn" type="button" data-cart-action="dec" data-id="' + item.id + '" aria-label="Уменьшить количество: ' + name + '">−</button>' +
            '<span class="stepper__qty">' + item.qty + "</span>" +
            '<button class="stepper__btn" type="button" data-cart-action="inc" data-id="' + item.id + '" aria-label="Увеличить количество: ' + name + '">+</button>' +
          "</span>" +
        "</div>" +
        '<div class="cart-item__side">' +
          '<p class="cart-item__sum">' + formatPrice(item.price * item.qty) + "</p>" +
          '<button class="cart-item__remove" type="button" data-cart-action="remove" data-id="' + item.id + '" aria-label="Удалить из корзины: ' + name + '">' + TRASH_ICON + "</button>" +
        "</div>" +
      "</li>";
    }).join("");

    cartTotalEl.textContent = formatPrice(cartTotal());
  }

  function render() {
    document.querySelectorAll(".variant").forEach(renderVariant);
    renderFab();
    renderCart();
  }

  function openCart() {
    if (!cartModal) return;

    LAST_FOCUS = document.activeElement;
    renderCart();
    cartModal.hidden = false;
    document.body.classList.add("is-cart-open");

    var closeBtn = cartModal.querySelector(".cart-modal__close");
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function closeCart() {
    if (!cartModal || cartModal.hidden) return;

    cartModal.hidden = true;
    document.body.classList.remove("is-cart-open");

    if (LAST_FOCUS && typeof LAST_FOCUS.focus === "function") {
      LAST_FOCUS.focus({ preventScroll: true });
    }
  }

  /* добавление и изменение количества прямо в меню */
  var menuGroups = document.querySelector(".menu__groups");
  if (menuGroups) {
    menuGroups.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-cart-action]");
      if (!btn) return;

      var variant = btn.closest(".variant");
      if (!variant) return;

      var action = btn.getAttribute("data-cart-action");
      var id = variant.getAttribute("data-id");
      var name = variant.getAttribute("data-name") || "";
      var price = parseInt(variant.getAttribute("data-price"), 10) || 0;

      changeQty(id, name, price, action === "dec" ? -1 : 1);
    });
  }

  /* кнопки внутри модального окна */
  if (cartList) {
    cartList.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-cart-action]");
      if (!btn) return;

      var id = btn.getAttribute("data-id");
      var action = btn.getAttribute("data-cart-action");
      var item = findItem(id);
      if (!item) return;

      if (action === "remove") {
        removeItem(id);
      } else {
        changeQty(id, item.name, item.price, action === "dec" ? -1 : 1);
      }
    });
  }

  /* открытие панели: плавающая кнопка и «Доставка» в шапке */
  if (cartFab) cartFab.addEventListener("click", openCart);
  if (headerCart) headerCart.addEventListener("click", openCart);

  if (cartModal) {
    cartModal.addEventListener("click", function (event) {
      if (event.target.closest("[data-cart-close]")) closeCart();
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeCart();
  });

  /* ---------- валидация имени и адреса ---------- */

  function validateField(input) {
    var field = input.closest(".field");
    var isValid = input.value.trim().length > 0;

    if (field) field.classList.toggle("is-invalid", !isValid);
    input.setAttribute("aria-invalid", String(!isValid));

    return isValid;
  }

  [nameInput, addressInput].forEach(function (input) {
    if (!input) return;

    input.addEventListener("input", function () {
      var field = input.closest(".field");
      if (field && input.value.trim().length > 0) field.classList.remove("is-invalid");
      input.setAttribute("aria-invalid", "false");
    });
  });

  function buildOrderMessage(name, address) {
    var lines = ["Здравствуйте! Хочу заказать доставку:"];

    cart.forEach(function (item, index) {
      lines.push(
        index + 1 + ". " + item.name + " - " + item.qty + " шт. (" + item.qty * item.price + " ₽)"
      );
    });

    lines.push("Итого: " + cartTotal() + " ₽");
    lines.push("Имя: " + name);
    lines.push("Адрес: " + address);

    return lines.join("\n");
  }

  if (cartForm) {
    cartForm.addEventListener("submit", function (event) {
      event.preventDefault();

      if (!cart.length) return;

      var nameValid = validateField(nameInput);
      var addressValid = validateField(addressInput);

      if (!nameValid || !addressValid) {
        (nameValid ? addressInput : nameInput).focus();
        return;
      }

      var text = buildOrderMessage(nameInput.value.trim(), addressInput.value.trim());
      var url = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(text);
      var opened = window.open(url, "_blank", "noopener");

      if (!opened) window.location.href = url;
    });
  }

  render();
})();
