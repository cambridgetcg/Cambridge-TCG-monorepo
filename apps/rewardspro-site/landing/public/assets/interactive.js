/* global globalThis */
/*
 * RewardsPro (rewardspro.io) — progressive-enhancement interactive modules.
 *
 * Strictly client-side, zero cookies, zero browser storage, zero network calls.
 * Mounts onto three static fallback containers in landing/public/index.html:
 *   1. [data-rp-widget-playground] — interactive preview of the storefront widget
 *   2. [data-rp-calculator]        — cashback & VIP tier margin calculator
 *   3. [data-rp-readiness]         — 10-second Shopify store readiness check
 *
 * Every figure and rule reflects what RewardsPro ships today:
 *   - Free Shopify app ($0/mo, no order cap); merchants fund their own store credit.
 *   - Cashback base = products after discounts minus store credit spent.
 *   - Post-12-May-2025 Shopify third-party transaction fee applies only to the
 *     store-credit share on stores created on or after 12 May 2025.
 */
(function initRewardsProSite(rootScope) {
  "use strict";

  var CURRENCIES = {
    GBP: { code: "GBP", symbol: "£", label: "£ GBP" },
    USD: { code: "USD", symbol: "$", label: "$ USD" },
    EUR: { code: "EUR", symbol: "€", label: "€ EUR" }
  };

  var ACCENTS = [
    { hex: "#17BEBB", name: "RewardsPro teal" },
    { hex: "#1A3E5C", name: "Brand navy" },
    { hex: "#1F7A5A", name: "Forest green" },
    { hex: "#C95B3C", name: "Terracotta" }
  ];

  var DEMO_TIERS = [
    { name: "Everyone", minSpend: 0, rate: 5 },
    { name: "Silver", minSpend: 150, rate: 6 },
    { name: "Gold", minSpend: 400, rate: 8 },
    { name: "Platinum", minSpend: 800, rate: 10 }
  ];

  var SHOPIFY_PLANS = [
    { id: "basic", label: "Basic (2.0%)", feePct: 2.0 },
    { id: "grow", label: "Grow / Shopify (1.0%)", feePct: 1.0 },
    { id: "advanced", label: "Advanced (0.6%)", feePct: 0.6 },
    { id: "plus", label: "Plus (0.2%)", feePct: 0.2 }
  ];

  var INSTALL_BASE = "https://apps.shopify.com/rewards-pro";

  function el(doc, tag, attrs, children) {
    var node = doc.createElement(tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i += 1) {
        var key = keys[i];
        var val = attrs[key];
        if (val === undefined || val === null || val === false) continue;
        if (key === "className") {
          node.className = val;
        } else if (key === "text") {
          node.textContent = String(val);
        } else if (key === "value") {
          node.value = String(val);
        } else if (key === "checked") {
          node.checked = Boolean(val);
        } else if (key === "hidden") {
          node.hidden = Boolean(val);
        } else if (key.indexOf("on") === 0 && typeof val === "function") {
          node.addEventListener(key.slice(2).toLowerCase(), val);
        } else {
          node.setAttribute(key, val === true ? "" : String(val));
        }
      }
    }
    if (children) {
      for (var j = 0; j < children.length; j += 1) {
        var child = children[j];
        if (child === null || child === undefined || child === false) continue;
        if (typeof child === "string" || typeof child === "number") {
          node.appendChild(doc.createTextNode(String(child)));
        } else {
          node.appendChild(child);
        }
      }
    }
    return node;
  }

  function clearNode(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function clamp(num, min, max) {
    if (!Number.isFinite(num)) return min;
    return Math.min(max, Math.max(min, num));
  }

  function formatMoney(amount, currencyCode) {
    var cur = CURRENCIES[currencyCode] || CURRENCIES.GBP;
    var negative = amount < 0;
    var abs = Math.abs(amount);
    var formatted = abs.toLocaleString("en-GB", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return (negative ? "−" : "") + cur.symbol + formatted;
  }

  function formatPercent(value) {
    var rounded = Math.round(value * 100) / 100;
    return (Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(2).replace(/0$/, "")) + "%";
  }

  function resolveTier(spend) {
    var activeIndex = 0;
    for (var i = 0; i < DEMO_TIERS.length; i += 1) {
      if (spend >= DEMO_TIERS[i].minSpend) {
        activeIndex = i;
      }
    }
    var current = DEMO_TIERS[activeIndex];
    var next = DEMO_TIERS[activeIndex + 1] || null;
    var pct = 100;
    var remaining = 0;
    if (next) {
      var span = next.minSpend - current.minSpend;
      pct = span > 0 ? clamp(Math.round(((spend - current.minSpend) / span) * 100), 0, 100) : 100;
      remaining = Math.max(0, next.minSpend - spend);
    }
    return {
      current: current,
      next: next,
      progressPct: pct,
      remaining: remaining
    };
  }

  /* ------------------------------------------------------------------------
     1. Live Storefront Widget Playground ([data-rp-widget-playground])
     ------------------------------------------------------------------------ */
  function mountWidgetPlayground(doc, container) {
    var state = {
      visitor: "signed_in",
      look: "light",
      accent: ACCENTS[0].hex,
      currency: "GBP",
      spend: 640,
      panelOpen: true,
      guestNotice: ""
    };

    var panelId = "rpi-widget-panel";
    var spendId = "rpi-widget-spend";

    clearNode(container);

    var labelEl = el(doc, "p", { className: "preview-label", text: "Interactive storefront widget preview" });

    var controls = el(doc, "div", { className: "rpi-controls" });

    // Visitor group: Signed in / Guest
    var visitorGroup = el(doc, "div", {
      className: "rpi-group",
      role: "group",
      "aria-label": "Shopper view"
    });
    var btnSignedIn = el(doc, "button", {
      type: "button",
      className: "rpi-seg",
      "data-rpi-visitor": "signed_in",
      text: "Signed in",
      onClick: function () {
        state.visitor = "signed_in";
        state.panelOpen = true;
        state.guestNotice = "";
        render();
      }
    });
    var btnGuest = el(doc, "button", {
      type: "button",
      className: "rpi-seg",
      "data-rpi-visitor": "guest",
      text: "Guest",
      onClick: function () {
        state.visitor = "guest";
        state.panelOpen = true;
        state.guestNotice = "";
        render();
      }
    });
    visitorGroup.appendChild(btnSignedIn);
    visitorGroup.appendChild(btnGuest);

    // Look group: Light / Dark
    var lookGroup = el(doc, "div", {
      className: "rpi-group",
      role: "group",
      "aria-label": "Widget look"
    });
    var btnLight = el(doc, "button", {
      type: "button",
      className: "rpi-seg",
      "data-rpi-look": "light",
      text: "Light",
      onClick: function () {
        state.look = "light";
        render();
      }
    });
    var btnDark = el(doc, "button", {
      type: "button",
      className: "rpi-seg",
      "data-rpi-look": "dark",
      text: "Dark",
      onClick: function () {
        state.look = "dark";
        render();
      }
    });
    lookGroup.appendChild(btnLight);
    lookGroup.appendChild(btnDark);

    // Currency group: GBP / USD / EUR
    var currencyGroup = el(doc, "div", {
      className: "rpi-group",
      role: "group",
      "aria-label": "Currency"
    });
    var currencyButtons = {};
    ["GBP", "USD", "EUR"].forEach(function (code) {
      var b = el(doc, "button", {
        type: "button",
        className: "rpi-seg",
        "data-rpi-currency": code,
        text: CURRENCIES[code].symbol,
        "aria-label": CURRENCIES[code].label,
        onClick: function () {
          state.currency = code;
          render();
        }
      });
      currencyButtons[code] = b;
      currencyGroup.appendChild(b);
    });

    // Accent swatches
    var swatchGroup = el(doc, "div", {
      className: "rpi-swatches",
      role: "group",
      "aria-label": "Accent colour"
    });
    var swatchButtons = ACCENTS.map(function (swatch) {
      var b = el(doc, "button", {
        type: "button",
        className: "rpi-swatch",
        "aria-label": swatch.name,
        "data-rpi-accent": swatch.hex,
        onClick: function () {
          state.accent = swatch.hex;
          render();
        }
      });
      b.style.setProperty("--swatch", swatch.hex);
      swatchGroup.appendChild(b);
      return b;
    });

    controls.appendChild(visitorGroup);
    controls.appendChild(lookGroup);
    controls.appendChild(currencyGroup);
    controls.appendChild(swatchGroup);

    // Storefront widget preview stage
    var stage = el(doc, "div", { className: "rpi-widget-stage", "data-look": "light" });
    var rwRoot = el(doc, "div", { className: "rpi-rw", "data-look": "light" });

    var launcherDot = el(doc, "span", { className: "rpi-rw-dot", "aria-hidden": "true" });
    var launcherValue = el(doc, "span", { className: "rpi-rw-value" });
    var launcherBtn = el(doc, "button", {
      type: "button",
      className: "rpi-rw-button",
      "aria-controls": panelId,
      "aria-expanded": "true",
      onClick: function () {
        state.panelOpen = !state.panelOpen;
        render();
      }
    }, [launcherDot, launcherValue]);

    var panel = el(doc, "div", {
      id: panelId,
      className: "rpi-rw-panel",
      role: "region",
      "aria-label": "Rewards widget preview panel",
      "aria-live": "polite"
    });

    rwRoot.appendChild(launcherBtn);
    rwRoot.appendChild(panel);
    stage.appendChild(rwRoot);

    // Spend slider to watch tier progression live
    var spendBox = el(doc, "div", { className: "rpi-spend-box" });
    var spendValueEl = el(doc, "span", { className: "rpi-range-value" });
    var spendRow = el(doc, "div", { className: "rpi-range-row" }, [
      el(doc, "label", { for: spendId, className: "rpi-field-label", text: "Simulated 12-month customer spend" }),
      spendValueEl
    ]);
    var spendInput = el(doc, "input", {
      id: spendId,
      type: "range",
      className: "rpi-range",
      min: "0",
      max: "1000",
      step: "20",
      value: String(state.spend),
      onInput: function (ev) {
        state.spend = clamp(Number(ev.target.value), 0, 1000);
        if (state.visitor === "guest") {
          state.visitor = "signed_in";
        }
        state.panelOpen = true;
        render();
      }
    });
    var tierScale = el(doc, "div", { className: "rpi-tier-scale", "aria-hidden": "true" }, [
      el(doc, "span", { text: "Everyone 5%" }),
      el(doc, "span", { text: "Silver 6%" }),
      el(doc, "span", { text: "Gold 8%" }),
      el(doc, "span", { text: "Platinum 10%" })
    ]);
    spendBox.appendChild(spendRow);
    spendBox.appendChild(spendInput);
    spendBox.appendChild(tierScale);

    var footerNote = el(doc, "p", { className: "rpi-playground-foot" }, [
      "Click the launcher pill or drag spend to preview how RewardsPro renders on your theme. Zero cookies on your storefront. ",
      el(doc, "a", { href: "/guides/shopify-theme-app-embeds/", text: "How the theme embed works" }),
      "."
    ]);

    container.appendChild(labelEl);
    container.appendChild(controls);
    container.appendChild(stage);
    container.appendChild(spendBox);
    container.appendChild(footerNote);

    // Escape closes open preview panel, matching the live storefront widget
    doc.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && state.panelOpen && container.contains(doc.activeElement)) {
        state.panelOpen = false;
        render();
        launcherBtn.focus();
      }
    });

    function render() {
      var tierInfo = resolveTier(state.spend);
      var balance = Math.round((state.spend * 0.022 + 0.42) * 100) / 100;
      if (state.spend === 0) balance = 0;

      btnSignedIn.setAttribute("aria-pressed", String(state.visitor === "signed_in"));
      btnGuest.setAttribute("aria-pressed", String(state.visitor === "guest"));
      btnLight.setAttribute("aria-pressed", String(state.look === "light"));
      btnDark.setAttribute("aria-pressed", String(state.look === "dark"));

      Object.keys(currencyButtons).forEach(function (code) {
        currencyButtons[code].setAttribute("aria-pressed", String(state.currency === code));
      });
      swatchButtons.forEach(function (btn) {
        btn.setAttribute("aria-pressed", String(btn.getAttribute("data-rpi-accent") === state.accent));
      });

      stage.setAttribute("data-look", state.look);
      rwRoot.setAttribute("data-look", state.look);
      rwRoot.style.setProperty("--rw-accent", state.accent);

      spendValueEl.textContent = formatMoney(state.spend, state.currency);
      spendInput.value = String(state.spend);

      launcherBtn.setAttribute("aria-expanded", String(state.panelOpen));
      panel.hidden = !state.panelOpen;

      clearNode(panel);

      if (state.visitor === "guest") {
        launcherValue.textContent = DEMO_TIERS[0].rate + "% back";
        panel.appendChild(el(doc, "p", { className: "rpi-rw-title", text: "Earn " + DEMO_TIERS[0].rate + "% back" }));
        panel.appendChild(el(doc, "p", {
          text: "Sign in to earn cashback as Shopify store credit on paid orders and unlock higher VIP tiers."
        }));
        var ctaBtn = el(doc, "button", {
          type: "button",
          className: "rpi-rw-cta",
          text: "Sign in",
          onClick: function () {
            state.guestNotice = "Preview only — on a live store this opens your Shopify customer sign-in page.";
            render();
          }
        });
        panel.appendChild(ctaBtn);
        if (state.guestNotice) {
          panel.appendChild(el(doc, "p", { className: "rpi-rw-note", text: state.guestNotice }));
        } else {
          panel.appendChild(el(doc, "p", {
            className: "rpi-rw-note",
            text: "For guests, the widget sends no request to RewardsPro and sets no cookies."
          }));
        }
      } else {
        launcherValue.textContent = tierInfo.current.name + " · " + formatMoney(balance, state.currency);

        panel.appendChild(el(doc, "p", { className: "rpi-rw-title", text: tierInfo.current.name }));
        panel.appendChild(el(doc, "p", {
          text: tierInfo.current.rate + "% back as store credit on paid orders"
        }));

        var balanceBlock = el(doc, "p", null, [
          el(doc, "span", { className: "rpi-rw-label", text: "Store credit" }),
          el(doc, "span", { className: "rpi-rw-amount", text: formatMoney(balance, state.currency) })
        ]);
        panel.appendChild(balanceBlock);

        if (tierInfo.next) {
          var fill = el(doc, "div", { className: "rpi-rw-fill" });
          fill.style.width = tierInfo.progressPct + "%";
          var track = el(doc, "div", {
            className: "rpi-rw-track",
            role: "progressbar",
            "aria-label": "Progress to " + tierInfo.next.name,
            "aria-valuemin": "0",
            "aria-valuemax": "100",
            "aria-valuenow": String(tierInfo.progressPct)
          }, [fill]);
          panel.appendChild(track);
          panel.appendChild(el(doc, "p", {
            className: "rpi-rw-note",
            text: formatMoney(tierInfo.remaining, state.currency) + " to " + tierInfo.next.name + " (" + tierInfo.next.rate + "% back)"
          }));
        } else {
          var fullFill = el(doc, "div", { className: "rpi-rw-fill" });
          fullFill.style.width = "100%";
          panel.appendChild(el(doc, "div", {
            className: "rpi-rw-track",
            role: "progressbar",
            "aria-label": "Top tier reached",
            "aria-valuemin": "0",
            "aria-valuemax": "100",
            "aria-valuenow": "100"
          }, [fullFill]));
          panel.appendChild(el(doc, "p", {
            className: "rpi-rw-note",
            text: "Top tier reached · Spend store credit directly at Shopify checkout."
          }));
        }

        panel.appendChild(el(doc, "p", {
          className: "rpi-rw-note",
          text: "Choose Apply store credit at checkout when signed in."
        }));
      }
    }

    render();
  }

  /* ------------------------------------------------------------------------
     2. Cashback & VIP Tier Margin Calculator ([data-rp-calculator])
     ------------------------------------------------------------------------ */
  function computeCashbackEconomics(input) {
    var orders = clamp(input.orders, 1, 100000);
    var aov = clamp(input.aov, 1, 10000);
    var marginPct = clamp(input.marginPct, 5, 95);
    var ratePct = clamp(input.ratePct, 0, 25);
    var redemptionPct = clamp(input.redemptionPct, 0, 100);
    var postMay2025 = Boolean(input.postMay2025);
    var shopifyFeePct = postMay2025 ? clamp(input.shopifyFeePct, 0, 5) : 0;

    var monthlyRevenue = orders * aov;
    var creditIssued = monthlyRevenue * (ratePct / 100);
    var creditRedeemed = creditIssued * (redemptionPct / 100);
    var shopifyFee = creditRedeemed * (shopifyFeePct / 100);
    var totalProgramCost = creditRedeemed + shopifyFee;
    var effectiveCostPct = monthlyRevenue > 0 ? (totalProgramCost / monthlyRevenue) * 100 : 0;

    // Single-order worked example: card-paid vs partially paid with store credit
    var sampleCreditUsed = Math.min(Math.round(aov * 0.25 * 100) / 100, aov);
    var cardBase = aov;
    var creditOrderBase = Math.max(0, aov - sampleCreditUsed);
    var cardEarned = cardBase * (ratePct / 100);
    var creditOrderEarned = creditOrderBase * (ratePct / 100);

    // Repeat-order margin comparison vs a flat 10% discount code
    var grossMarginPerOrder = aov * (marginPct / 100);
    var netMarginWithCashback = grossMarginPerOrder - (cardEarned * (redemptionPct / 100)) - (cardEarned * (redemptionPct / 100) * (shopifyFeePct / 100));
    var netMarginWithTenPctCoupon = grossMarginPerOrder - (aov * 0.10);

    return {
      monthlyRevenue: monthlyRevenue,
      creditIssued: creditIssued,
      creditRedeemed: creditRedeemed,
      shopifyFee: shopifyFee,
      totalProgramCost: totalProgramCost,
      effectiveCostPct: effectiveCostPct,
      sampleCreditUsed: sampleCreditUsed,
      cardBase: cardBase,
      creditOrderBase: creditOrderBase,
      cardEarned: cardEarned,
      creditOrderEarned: creditOrderEarned,
      netMarginWithCashback: netMarginWithCashback,
      netMarginWithTenPctCoupon: netMarginWithTenPctCoupon
    };
  }

  function mountCalculator(doc, container) {
    var state = {
      currency: "GBP",
      orders: 300,
      aov: 70,
      marginPct: 55,
      ratePct: 5,
      redemptionPct: 65,
      postMay2025: false,
      planId: "basic"
    };

    clearNode(container);

    var layout = el(doc, "div", { className: "rpi-calc-layout" });
    var form = el(doc, "div", { className: "rpi-calc-form" });

    // Currency selector
    var curSelect = el(doc, "select", {
      id: "rpi-calc-currency",
      className: "rpi-select",
      onChange: function (ev) {
        state.currency = ev.target.value;
        render();
      }
    }, Object.keys(CURRENCIES).map(function (code) {
      return el(doc, "option", { value: code, text: CURRENCIES[code].label });
    }));
    curSelect.value = state.currency;

    var ordersInput = el(doc, "input", {
      id: "rpi-calc-orders",
      type: "number",
      className: "rpi-input",
      min: "10",
      max: "50000",
      step: "10",
      value: String(state.orders),
      onInput: function (ev) {
        state.orders = clamp(Number(ev.target.value), 1, 100000);
        render();
      }
    });

    var aovInput = el(doc, "input", {
      id: "rpi-calc-aov",
      type: "number",
      className: "rpi-input",
      min: "5",
      max: "5000",
      step: "5",
      value: String(state.aov),
      onInput: function (ev) {
        state.aov = clamp(Number(ev.target.value), 1, 10000);
        render();
      }
    });

    var marginInput = el(doc, "input", {
      id: "rpi-calc-margin",
      type: "number",
      className: "rpi-input",
      min: "10",
      max: "95",
      step: "1",
      value: String(state.marginPct),
      onInput: function (ev) {
        state.marginPct = clamp(Number(ev.target.value), 5, 95);
        render();
      }
    });

    var rateInput = el(doc, "input", {
      id: "rpi-calc-rate",
      type: "number",
      className: "rpi-input",
      min: "0",
      max: "25",
      step: "0.5",
      value: String(state.ratePct),
      onInput: function (ev) {
        state.ratePct = clamp(Number(ev.target.value), 0, 25);
        render();
      }
    });

    var presetRates = [
      { label: "VIP-only 0%", rate: 0 },
      { label: "Base 5%", rate: 5 },
      { label: "Silver 6%", rate: 6 },
      { label: "Gold 8%", rate: 8 },
      { label: "Platinum 10%", rate: 10 }
    ];
    var presetBtns = presetRates.map(function (item) {
      return el(doc, "button", {
        type: "button",
        className: "rpi-preset",
        "data-rpi-rate": String(item.rate),
        text: item.label,
        onClick: function () {
          state.ratePct = item.rate;
          rateInput.value = String(item.rate);
          render();
        }
      });
    });

    var redemptionValEl = el(doc, "span", { className: "rpi-range-value" });
    var redemptionInput = el(doc, "input", {
      id: "rpi-calc-redemption",
      type: "range",
      className: "rpi-range",
      min: "10",
      max: "100",
      step: "5",
      value: String(state.redemptionPct),
      onInput: function (ev) {
        state.redemptionPct = clamp(Number(ev.target.value), 0, 100);
        render();
      }
    });

    var postMayCheckbox = el(doc, "input", {
      id: "rpi-calc-post-may",
      type: "checkbox",
      checked: state.postMay2025,
      onChange: function (ev) {
        state.postMay2025 = Boolean(ev.target.checked);
        render();
      }
    });

    var planSelect = el(doc, "select", {
      id: "rpi-calc-plan",
      className: "rpi-select",
      onChange: function (ev) {
        state.planId = ev.target.value;
        render();
      }
    }, SHOPIFY_PLANS.map(function (p) {
      return el(doc, "option", { value: p.id, text: p.label });
    }));
    planSelect.value = state.planId;

    var planField = el(doc, "div", { className: "rpi-field rpi-calc-span" }, [
      el(doc, "label", { for: "rpi-calc-plan", text: "Shopify plan (third-party transaction fee rate on redeemed store credit)" }),
      planSelect
    ]);

    form.appendChild(el(doc, "div", { className: "rpi-field" }, [
      el(doc, "label", { for: "rpi-calc-currency", text: "Store currency" }),
      curSelect
    ]));
    form.appendChild(el(doc, "div", { className: "rpi-field" }, [
      el(doc, "label", { for: "rpi-calc-orders", text: "Paid orders / month" }),
      ordersInput
    ]));
    form.appendChild(el(doc, "div", { className: "rpi-field" }, [
      el(doc, "label", { for: "rpi-calc-aov", text: "Product value / order (after discounts)" }),
      aovInput
    ]));
    form.appendChild(el(doc, "div", { className: "rpi-field" }, [
      el(doc, "label", { for: "rpi-calc-margin", text: "Gross margin (%)" }),
      marginInput
    ]));
    form.appendChild(el(doc, "div", { className: "rpi-field rpi-calc-span" }, [
      el(doc, "label", { for: "rpi-calc-rate", text: "Cashback rate (%)" }),
      rateInput,
      el(doc, "div", { className: "rpi-presets", role: "group", "aria-label": "Cashback rate presets" }, presetBtns)
    ]));
    form.appendChild(el(doc, "div", { className: "rpi-field rpi-calc-span" }, [
      el(doc, "div", { className: "rpi-range-row" }, [
        el(doc, "label", { for: "rpi-calc-redemption", text: "Share of issued store credit redeemed" }),
        redemptionValEl
      ]),
      redemptionInput,
      el(doc, "span", {
        className: "rpi-field-hint",
        text: "Unredeemed store credit stays in your store as future purchase incentive rather than an immediate discount."
      })
    ]));
    form.appendChild(el(doc, "div", { className: "rpi-check-row rpi-calc-span" }, [
      postMayCheckbox,
      el(doc, "label", {
        for: "rpi-calc-post-may",
        text: "Store created on or after 12 May 2025 (include Shopify's third-party transaction fee on the store-credit share of an order)"
      })
    ]));
    form.appendChild(planField);

    // Output column: KPIs + live single-order ledger table
    var outputCol = el(doc, "div", { "aria-live": "polite" });

    var kpiIssued = el(doc, "div", { className: "rpi-kpi-value", "data-rpi-kpi": "issued" });
    var kpiIssuedSub = el(doc, "div", { className: "rpi-kpi-sub" });
    var kpiEffective = el(doc, "div", { className: "rpi-kpi-value", "data-rpi-kpi": "effective" });
    var kpiEffectiveSub = el(doc, "div", { className: "rpi-kpi-sub" });
    var kpiFee = el(doc, "div", { className: "rpi-kpi-value", "data-rpi-kpi": "shopify-fee" });
    var kpiFeeSub = el(doc, "div", { className: "rpi-kpi-sub" });
    var kpiMargin = el(doc, "div", { className: "rpi-kpi-value", "data-rpi-kpi": "margin" });
    var kpiMarginSub = el(doc, "div", { className: "rpi-kpi-sub" });

    var kpiGrid = el(doc, "div", { className: "rpi-kpi-grid" }, [
      el(doc, "div", { className: "rpi-kpi" }, [
        el(doc, "div", { className: "rpi-kpi-label", text: "Store credit issued / mo" }),
        kpiIssued,
        kpiIssuedSub
      ]),
      el(doc, "div", { className: "rpi-kpi" }, [
        el(doc, "div", { className: "rpi-kpi-label", text: "Effective cost (% of sales)" }),
        kpiEffective,
        kpiEffectiveSub
      ]),
      el(doc, "div", { className: "rpi-kpi" }, [
        el(doc, "div", { className: "rpi-kpi-label", text: "Shopify store-credit fee / mo" }),
        kpiFee,
        kpiFeeSub
      ]),
      el(doc, "div", { className: "rpi-kpi" }, [
        el(doc, "div", { className: "rpi-kpi-label", text: "Net margin / order (vs 10% code)" }),
        kpiMargin,
        kpiMarginSub
      ])
    ]);

    var tableCaption = el(doc, "caption");
    var thCreditCol = el(doc, "th", { scope: "col", className: "num" });
    var tdCardProducts = el(doc, "td", { className: "num" });
    var tdCreditProducts = el(doc, "td", { className: "num" });
    var tdCardUsed = el(doc, "td", { className: "num" });
    var tdCreditUsed = el(doc, "td", { className: "num" });
    var tdCardBase = el(doc, "td", { className: "num" });
    var tdCreditBase = el(doc, "td", { className: "num" });
    var thEarnedRow = el(doc, "th", { scope: "row" });
    var tdCardEarned = el(doc, "td", { className: "num", "data-rpi-cell": "card-earned" });
    var tdCreditEarned = el(doc, "td", { className: "num", "data-rpi-cell": "credit-earned" });

    var tableWrap = el(doc, "div", { className: "table-wrap" }, [
      el(doc, "table", null, [
        tableCaption,
        el(doc, "thead", null, [
          el(doc, "tr", null, [
            el(doc, "th", { scope: "col", text: "Single-order breakdown" }),
            el(doc, "th", { scope: "col", className: "num", text: "Paid by card" }),
            thCreditCol
          ])
        ]),
        el(doc, "tbody", null, [
          el(doc, "tr", null, [
            el(doc, "th", { scope: "row", text: "Products after discounts" }),
            tdCardProducts,
            tdCreditProducts
          ]),
          el(doc, "tr", null, [
            el(doc, "th", { scope: "row", text: "Store credit spent (excluded)" }),
            tdCardUsed,
            tdCreditUsed
          ]),
          el(doc, "tr", null, [
            el(doc, "th", { scope: "row", text: "Cashback base" }),
            tdCardBase,
            tdCreditBase
          ]),
          el(doc, "tr", null, [
            thEarnedRow,
            tdCardEarned,
            tdCreditEarned
          ])
        ])
      ])
    ]);

    var calcFootnote = el(doc, "p", { className: "rpi-calc-note" }, [
      "RewardsPro app fee: ",
      el(doc, "strong", { text: formatMoney(0, state.currency) }),
      " (free for every store; you fund the cashback you give). ",
      el(doc, "a", { href: "/guides/shopify-store-credit-refunds-and-fees/", text: "Read the fees and refunds guide" }),
      "."
    ]);

    outputCol.appendChild(kpiGrid);
    outputCol.appendChild(tableWrap);
    outputCol.appendChild(calcFootnote);

    layout.appendChild(form);
    layout.appendChild(outputCol);
    container.appendChild(layout);

    function currentPlan() {
      for (var i = 0; i < SHOPIFY_PLANS.length; i += 1) {
        if (SHOPIFY_PLANS[i].id === state.planId) return SHOPIFY_PLANS[i];
      }
      return SHOPIFY_PLANS[0];
    }

    function render() {
      var plan = currentPlan();
      var res = computeCashbackEconomics({
        orders: state.orders,
        aov: state.aov,
        marginPct: state.marginPct,
        ratePct: state.ratePct,
        redemptionPct: state.redemptionPct,
        postMay2025: state.postMay2025,
        shopifyFeePct: plan.feePct
      });

      redemptionValEl.textContent = state.redemptionPct + "%";
      planField.hidden = !state.postMay2025;
      postMayCheckbox.checked = state.postMay2025;

      presetBtns.forEach(function (btn) {
        btn.setAttribute("aria-pressed", String(Number(btn.getAttribute("data-rpi-rate")) === state.ratePct));
      });

      kpiIssued.textContent = formatMoney(res.creditIssued, state.currency);
      kpiIssuedSub.textContent = "Est. redeemed: " + formatMoney(res.creditRedeemed, state.currency) + " (" + state.redemptionPct + "%)";

      kpiEffective.textContent = formatPercent(res.effectiveCostPct);
      kpiEffectiveSub.textContent = "On " + formatMoney(res.monthlyRevenue, state.currency) + " monthly product sales";

      kpiFee.textContent = formatMoney(res.shopifyFee, state.currency);
      kpiFeeSub.textContent = state.postMay2025
        ? plan.label + " on redeemed credit"
        : "Pre-12-May-2025 store (no extra fee)";

      kpiMargin.textContent = formatMoney(res.netMarginWithCashback, state.currency);
      var diff = res.netMarginWithCashback - res.netMarginWithTenPctCoupon;
      kpiMarginSub.textContent = (diff >= 0 ? "+" : "") + formatMoney(diff, state.currency) + " vs 10% coupon (" + formatMoney(res.netMarginWithTenPctCoupon, state.currency) + ")";

      tableCaption.textContent = "Live rule check at " + formatPercent(state.ratePct) + " cashback on a " + formatMoney(state.aov, state.currency) + " order (shipping and tax excluded).";
      thCreditCol.textContent = "Paid with " + formatMoney(res.sampleCreditUsed, state.currency) + " credit";
      tdCardProducts.textContent = formatMoney(state.aov, state.currency);
      tdCreditProducts.textContent = formatMoney(state.aov, state.currency);
      tdCardUsed.textContent = formatMoney(0, state.currency);
      tdCreditUsed.textContent = formatMoney(-res.sampleCreditUsed, state.currency);
      tdCardBase.textContent = formatMoney(res.cardBase, state.currency);
      tdCreditBase.textContent = formatMoney(res.creditOrderBase, state.currency);
      thEarnedRow.textContent = "Store credit issued at " + formatPercent(state.ratePct);
      tdCardEarned.textContent = formatMoney(res.cardEarned, state.currency);
      tdCreditEarned.textContent = formatMoney(res.creditOrderEarned, state.currency);

      calcFootnote.firstChild.nextSibling.textContent = formatMoney(0, state.currency);
    }

    render();

    return {
      setPostMay2025: function (enabled) {
        state.postMay2025 = Boolean(enabled);
        render();
      }
    };
  }

  /* ------------------------------------------------------------------------
     3. 10-Second Shopify Store Readiness Check ([data-rp-readiness])
     ------------------------------------------------------------------------ */
  function mountReadinessCheck(doc, container, calcApi) {
    var state = {
      accounts: "new",
      storeCredit: "on",
      created: "before"
    };

    clearNode(container);

    var grid = el(doc, "div", { className: "rpi-ready-grid" });

    function makeQuestion(name, title, adminPath, options) {
      var fieldset = el(doc, "fieldset", { className: "rpi-ready-q" });
      fieldset.appendChild(el(doc, "legend", { text: title }));
      fieldset.appendChild(el(doc, "div", { className: "rpi-ready-path" }, [
        el(doc, "kbd", { className: "admin-path", text: adminPath })
      ]));
      var list = el(doc, "div", { className: "rpi-ready-options" });
      options.forEach(function (opt) {
        var input = el(doc, "input", {
          type: "radio",
          name: "rpi-ready-" + name,
          value: opt.value,
          checked: state[name] === opt.value,
          onChange: function () {
            state[name] = opt.value;
            if (name === "created" && calcApi && typeof calcApi.setPostMay2025 === "function") {
              calcApi.setPostMay2025(opt.value === "after");
            }
            render();
          }
        });
        list.appendChild(el(doc, "label", { className: "rpi-ready-opt" }, [input, opt.label]));
      });
      fieldset.appendChild(list);
      return fieldset;
    }

    grid.appendChild(makeQuestion(
      "accounts",
      "1. Customer accounts",
      "Settings → Customer accounts",
      [
        { value: "new", label: "New Customer Accounts (or Shop Pay)" },
        { value: "legacy", label: "Legacy (classic) accounts" },
        { value: "unsure", label: "Not sure yet" }
      ]
    ));

    grid.appendChild(makeQuestion(
      "storeCredit",
      "2. Store credit toggle",
      "Settings → Customer accounts → Store credit",
      [
        { value: "on", label: "Store credit is turned on" },
        { value: "off", label: "Off or not checked yet" }
      ]
    ));

    grid.appendChild(makeQuestion(
      "created",
      "3. When your store was created",
      "Settings → Plan / Billing",
      [
        { value: "before", label: "Before 12 May 2025" },
        { value: "after", label: "On or after 12 May 2025" }
      ]
    ));

    var verdict = el(doc, "div", {
      className: "rpi-verdict",
      "aria-live": "polite",
      "data-status": "ready"
    });

    container.appendChild(grid);
    container.appendChild(verdict);

    function render() {
      clearNode(verdict);
      var blockers = [];
      var notes = [];

      if (state.accounts === "legacy") {
        blockers.push({
          text: "Switch from Legacy to New Customer Accounts first — legacy accounts cannot spend store credit at checkout. ",
          href: "/guides/shopify-new-customer-accounts/",
          linkText: "Step-by-step switching guide"
        });
      } else if (state.accounts === "unsure") {
        blockers.push({
          text: "Confirm New Customer Accounts is active in Settings → Customer accounts before going live. ",
          href: "/guides/shopify-new-customer-accounts/",
          linkText: "How to check in 30 seconds"
        });
      }

      if (state.storeCredit === "off") {
        blockers.push({
          text: "Turn on the Store credit toggle under Settings → Customer accounts so balances appear at checkout. ",
          href: "/guides/shopify-store-credit-cashback-setup/",
          linkText: "Store credit setup guide"
        });
      }

      if (state.created === "after") {
        notes.push({
          text: calcApi
            ? "Stores created on or after 12 May 2025 pay Shopify's third-party transaction fee on the store-credit share of an order (synced to the calculator above). "
            : "Stores created on or after 12 May 2025 pay Shopify's third-party transaction fee on the store-credit share of an order. ",
          href: calcApi ? "/guides/shopify-store-credit-refunds-and-fees/" : "/#calculator",
          linkText: calcApi ? "How Shopify store-credit fees work" : "Model the fee in the cashback calculator"
        });
      }

      var isReady = blockers.length === 0;
      verdict.setAttribute("data-status", isReady ? "ready" : "action-needed");

      var titleText = isReady
        ? (notes.length > 0
          ? "Ready to install — with Shopify's post-12-May-2025 fee rule factored in."
          : "Your store is ready for native Shopify store-credit cashback.")
        : (blockers.length === 1
          ? "1 Shopify Admin setting to check before customers can spend store credit:"
          : blockers.length + " Shopify Admin settings to check before customers can spend store credit:");

      verdict.appendChild(el(doc, "p", { className: "rpi-verdict-title", text: titleText }));

      var items = blockers.concat(notes);
      if (items.length > 0) {
        var ul = el(doc, "ul", { className: "rpi-verdict-list" });
        items.forEach(function (item) {
          ul.appendChild(el(doc, "li", null, [
            item.text,
            el(doc, "a", { href: item.href, text: item.linkText }),
            "."
          ]));
        });
        verdict.appendChild(ul);
      } else {
        verdict.appendChild(el(doc, "p", {
          className: "rpi-calc-note",
          text: "Install RewardsPro free, set your base rate and VIP tiers, and enable the Theme App Embed in your Shopify Theme Editor."
        }));
      }

      var actions = el(doc, "div", { className: "rpi-verdict-actions" }, [
        el(doc, "a", {
          className: "button",
          href: INSTALL_BASE + "?utm_source=rewardspro_io&utm_medium=website&utm_campaign=readiness_check",
          text: "Install RewardsPro on Shopify App Store"
        }),
        el(doc, "a", {
          className: "button-secondary",
          href: isReady ? "/guides/shopify-theme-app-embeds/" : "/guides/shopify-new-customer-accounts/",
          text: isReady ? "Next: Enable the storefront widget" : "Open Shopify setup guide"
        })
      ]);
      verdict.appendChild(actions);
    }

    render();
  }

  function initRewardsProInteractive(doc) {
    var targetDoc = doc || (typeof document !== "undefined" ? document : null);
    if (!targetDoc) return;

    var playgrounds = targetDoc.querySelectorAll("[data-rp-widget-playground]");
    for (var i = 0; i < playgrounds.length; i += 1) {
      var pg = playgrounds[i];
      if (!pg.hasAttribute("data-rp-mounted")) {
        pg.setAttribute("data-rp-mounted", "true");
        mountWidgetPlayground(targetDoc, pg);
      }
    }

    var calcApi = null;
    var calcs = targetDoc.querySelectorAll("[data-rp-calculator]");
    for (var j = 0; j < calcs.length; j += 1) {
      var calcEl = calcs[j];
      if (!calcEl.hasAttribute("data-rp-mounted")) {
        calcEl.setAttribute("data-rp-mounted", "true");
        calcApi = mountCalculator(targetDoc, calcEl);
      }
    }

    var readinessNodes = targetDoc.querySelectorAll("[data-rp-readiness]");
    for (var k = 0; k < readinessNodes.length; k += 1) {
      var readinessEl = readinessNodes[k];
      if (!readinessEl.hasAttribute("data-rp-mounted")) {
        readinessEl.setAttribute("data-rp-mounted", "true");
        mountReadinessCheck(targetDoc, readinessEl, calcApi);
      }
    }
  }

  var api = {
    initRewardsProInteractive: initRewardsProInteractive,
    computeCashbackEconomics: computeCashbackEconomics,
    resolveTier: resolveTier
  };

  if (rootScope) {
    rootScope.__rewardsproInteractive = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () {
        initRewardsProInteractive(document);
      });
    } else {
      initRewardsProInteractive(document);
    }
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : null);
