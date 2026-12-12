/* ==========================================================================
   Sakcargas Autoservice — Frontend Application Logic
   1. Live Bangkok Open/Closed Status Pill
   2. Instant Car Search (Thai & English aliases) + 422-Car LPG Kit Finder
   3. Interactive LPG Fuel Savings Estimator
   4. Portfolio Gallery Category Filter & Prev/Next Lightbox Modal
   5. Mobile Menu & Scroll-Spy Active Nav Highlighting
   ========================================================================== */

(function () {
  "use strict";

  const CFG = window.SAKCARGAS_CONFIG || {};
  const ALL_CARS = window.SAKCARGAS_CARS || {};
  const $ = (id) => document.getElementById(id);

  function createEl(tag, props, ...children) {
    const node = document.createElement(tag);
    if (props) {
      Object.entries(props).forEach(([k, v]) => {
        if (k === "className") node.className = v;
        else if (k === "textContent") node.textContent = v;
        else if (k.startsWith("on") && typeof v === "function") {
          node.addEventListener(k.slice(2).toLowerCase(), v);
        } else {
          node.setAttribute(k, v);
        }
      });
    }
    children.forEach((child) => {
      if (child == null) return;
      if (typeof child === "string") node.appendChild(document.createTextNode(child));
      else node.appendChild(child);
    });
    return node;
  }

  /* ------------------------------------------------------------------------
     1. Live Open/Closed Shop Status (Asia/Bangkok: Mon–Sat 08:00–17:00)
     ------------------------------------------------------------------------ */
  function updateShopStatus() {
    const pill = $("shop-status");
    const text = $("shop-status-text");
    if (!pill || !text) return;

    try {
      const now = new Date();
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Bangkok",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      }).formatToParts(now);

      const map = {};
      parts.forEach((p) => { map[p.type] = p.value; });
      const isSunday = map.weekday === "Sun";
      const mins = parseInt(map.hour, 10) * 60 + parseInt(map.minute, 10);
      const isOpen = !isSunday && mins >= 8 * 60 && mins < 17 * 60;

      if (isOpen) {
        pill.classList.remove("closed");
        text.textContent = "กำลังเปิดให้บริการ · ปิด 17:00 น.";
      } else {
        pill.classList.add("closed");
        text.textContent = "นอกเวลาทำการ · ทัก LINE ทิ้งไว้ได้";
      }
    } catch (_) {
      text.textContent = "จ.–ส. 08:00–17:00 น.";
    }
  }
  updateShopStatus();

  /* ------------------------------------------------------------------------
     2. Interactive Car LPG Kit Finder (422 Models + Thai/English Quick Search)
     ------------------------------------------------------------------------ */
  const brandSel = $("car-brand");
  const modelSel = $("car-model");
  const engineSel = $("car-engine");
  const resultBox = $("finder-result");
  const searchInput = $("car-quick-search");
  const suggestBox = $("search-suggestions");

  // Thai phonetic aliases so Thai typing finds English model names effortlessly
  const THAI_ALIASES = {
    "Toyota": "โตโยต้า",
    "Corolla Altis": "อัลติส โคโรลล่า",
    "Camry": "แคมรี่ คัมรี่",
    "Vios": "วีออส",
    "Yaris": "ยาริส",
    "Yaris Ativ": "เอทีฟ ยาริสเอทีฟ",
    "Hilux Vigo": "วีโก้ ไฮลักซ์",
    "Hilux Revo": "รีโว่ ไฮลักซ์",
    "Hilux Champ": "แชมป์ กระบะแชมป์",
    "Fortuner": "ฟอร์จูนเนอร์",
    "Innova": "อินโนว่า",
    "Avanza": "อแวนซ่า",
    "Veloz": "เวลอซ",
    "Sienta": "เซียนต้า",
    "Commuter": "คอมมิวเตอร์ รถตู้",
    "Wish": "วิช",
    "Alphard / Vellfire": "อัลฟาร์ด เวลไฟร์",
    "Harrier": "แฮริเออร์ แฮร์ริเออร์ ฮาริเออร์ harier",
    "Honda": "ฮอนด้า",
    "City": "ซิตี้",
    "Jazz": "แจ๊ส แจ๊ซ",
    "Civic": "ซีวิค",
    "Accord": "แอคคอร์ด",
    "CR-V": "ซีอาร์วี crv",
    "HR-V": "เอชอาร์วี hrv",
    "BR-V": "บีอาร์วี brv",
    "Brio / Brio Amaze": "บริโอ้ อเมซ",
    "Freed": "ฟรีด",
    "Mazda": "มาสด้า",
    "Mazda2": "มาสด้า2 มาสด้า 2",
    "Mazda3": "มาสด้า3 มาสด้า 3",
    "Mitsubishi": "มิตซูบิชิ มิตซู",
    "Lancer": "แลนเซอร์",
    "Lancer EX": "แลนเซอร์ อีเอ็กซ์",
    "Mirage": "มิราจ",
    "Attrage": "แอททราจ",
    "Xpander / Xpander Cross": "เอ็กซ์แพนเดอร์ xpander",
    "Pajero Sport": "ปาเจโร่",
    "Triton": "ไทรทัน",
    "Nissan": "นิสสัน",
    "Almera": "อัลเมร่า",
    "March": "มาร์ช",
    "Sylphy": "ซิลฟี่",
    "Teana": "เทียน่า",
    "Tiida": "ทีด้า",
    "X-Trail": "เอ็กซ์เทรล xtrail",
    "Suzuki": "ซูซูกิ",
    "Swift": "สวิฟท์",
    "Ciaz": "เซียส",
    "Ertiga": "เออร์ติก้า",
    "Celerio": "เซเลริโอ้",
    "Carry": "แครี่",
    "Subaru": "ซูบารุ",
    "Forester": "ฟอเรสเตอร์",
    "Chevrolet": "เชฟโรเลต เชฟ",
    "Cruze": "ครูซ",
    "Optra": "ออพตร้า",
    "Aveo": "อาวีโอ้",
    "Captiva": "แคปติว่า",
    "Ford": "ฟอร์ด",
    "Fiesta": "เฟียสต้า",
    "Focus": "โฟกัส",
    "EcoSport": "เอคโคสปอร์ต",
    "Escape": "เอสเคป",
    "MG": "เอ็มจี",
    "Tata": "ทาทา",
    "Mercedes-Benz": "เบนซ์ เมอร์เซเดส",
    "BMW": "บีเอ็ม บีเอ็มดับเบิลยู",
    "Kia": "เกีย",
    "Picanto": "พิคานโต ปิกันโต",
    "Rio": "ริโอ",
    "Cerato / Forte": "เซราโต ฟอร์เต",
    "Carens": "คาเรนส์",
    "Soul": "โซล",
    "Sportage": "สปอร์เทจ",
    "K5 / Optima": "เค5 ออพติมา",
    "Carnival": "คาร์นิวัล",
    "Sorento": "โซเรนโต",
    "Carnival / Sorento": "คาร์นิวัล โซเรนโต",
    "Lexus": "เลกซัส เล็กซัส",
    "CT200h": "ซีที200 ซีที200เอช ซีที",
    "IS200": "ไอเอส200",
    "IS250": "ไอเอส250",
    "IS200t / IS300": "ไอเอส200ที ไอเอส300 is200t is300",
    "IS300h": "ไอเอส300เอช",
    "ES300": "อีเอส300",
    "ES300h": "อีเอส300เอช",
    "GS300": "จีเอส300",
    "GS250": "จีเอส250",
    "GS200t / GS300": "จีเอส200ที จีเอส300 gs200t gs300",
    "GS300h": "จีเอส300เอช",
    "LS400 / LS430": "แอลเอส400 แอลเอส430 ls400 ls430",
    "UX200": "ยูเอ็กซ์200",
    "UX250h / UX300h": "ยูเอ็กซ์250เอช ยูเอ็กซ์300เอช ux250h ux300h",
    "NX200t / NX300": "เอ็นเอ็กซ์200ที เอ็นเอ็กซ์300 nx200t nx300",
    "NX300h": "เอ็นเอ็กซ์300เอช",
    "NX350h": "เอ็นเอ็กซ์350เอช",
    "RX270": "อาร์เอ็กซ์270",
    "RX300": "อาร์เอ็กซ์300",
    "RX200t / RX300": "อาร์เอ็กซ์200ที อาร์เอ็กซ์300 rx200t rx300",
    "RX330": "อาร์เอ็กซ์330",
    "RX350": "อาร์เอ็กซ์350",
    "RX350h": "อาร์เอ็กซ์350เอช",
    "LM300h": "แอลเอ็ม300เอช",
    "LM350h": "แอลเอ็ม350เอช",
    "LX470": "แอลเอ็กซ์470"
  };

  // Build flat search index across all 422 entries
  const flatCarIndex = [];
  Object.entries(ALL_CARS).forEach(([brand, list]) => {
    list.forEach((car, idx) => {
      const [model, engine, years, , code] = car;
      const alias = (THAI_ALIASES[brand] || "") + " " + (THAI_ALIASES[model] || "");
      const searchStr = `${brand} ${model} ${engine} ${years} ${code} ${alias}`.toLowerCase();
      flatCarIndex.push({
        brand,
        model,
        engine,
        years,
        code,
        idx,
        searchStr
      });
    });
  });

  function resetSelect(sel, placeholder) {
    sel.replaceChildren(new Option(placeholder, ""));
    sel.disabled = true;
  }

  function selectCarProgrammatically(brand, model, carIdx) {
    if (!ALL_CARS[brand]) return;
    brandSel.value = brand;
    brandSel.dispatchEvent(new Event("change"));

    modelSel.value = model;
    modelSel.dispatchEvent(new Event("change"));

    if (carIdx != null) {
      engineSel.value = String(carIdx);
      renderCarResult();
    } else if (engineSel.options.length > 1 && engineSel.value === "") {
      const list = ALL_CARS[brand] || [];
      let bestOptIdx = engineSel.options.length - 1;
      for (let i = engineSel.options.length - 1; i >= 1; i--) {
        const entry = list[Number(engineSel.options[i].value)];
        if (entry && entry[3] !== "?") {
          bestOptIdx = i;
          break;
        }
      }
      engineSel.selectedIndex = bestOptIdx;
      renderCarResult();
    }
  }

  if (brandSel && modelSel && engineSel && resultBox) {
    Object.keys(ALL_CARS).forEach((brand) => {
      brandSel.add(new Option(brand, brand));
    });

    function getBrandCars() {
      return ALL_CARS[brandSel.value] || [];
    }

    brandSel.addEventListener("change", () => {
      resetSelect(modelSel, "— เลือกรุ่นรถ —");
      resetSelect(engineSel, "— เลือกเครื่องยนต์ —");
      renderEmptyFinder();

      const list = getBrandCars();
      if (!list.length) return;

      const uniqueModels = [...new Set(list.map((c) => c[0]))].sort((a, b) =>
        a.localeCompare(b, "th")
      );
      uniqueModels.forEach((m) => modelSel.add(new Option(m, m)));
      modelSel.disabled = false;
    });

    modelSel.addEventListener("change", () => {
      resetSelect(engineSel, "— เลือกเครื่องยนต์ —");
      renderEmptyFinder();

      const model = modelSel.value;
      if (!model) return;

      getBrandCars().forEach((c, index) => {
        if (c[0] === model) {
          engineSel.add(new Option(`${c[1]} · รหัส ${c[4]} · ปี ${c[2]}`, String(index)));
        }
      });
      engineSel.disabled = false;

      if (engineSel.options.length === 2) {
        engineSel.selectedIndex = 1;
        renderCarResult();
      }
    });

    engineSel.addEventListener("change", renderCarResult);

    // Quick popular car buttons
    document.querySelectorAll("[data-quick-brand]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-quick-brand]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        if (searchInput) searchInput.value = "";
        if (suggestBox) suggestBox.classList.remove("open");

        selectCarProgrammatically(
          btn.getAttribute("data-quick-brand"),
          btn.getAttribute("data-quick-model"),
          null
        );
      });
    });

    // Instant Search Input
    if (searchInput && suggestBox) {
      searchInput.addEventListener("input", () => {
        const q = searchInput.value.trim().toLowerCase();
        suggestBox.replaceChildren();
        if (!q) {
          suggestBox.classList.remove("open");
          return;
        }

        const tokens = q.split(/\s+/).filter(Boolean);
        const matches = flatCarIndex
          .filter((item) => tokens.every((tk) => item.searchStr.includes(tk)))
          .slice(0, 12);

        if (!matches.length) {
          suggestBox.appendChild(
            createEl(
              "div",
              { className: "suggestion-item", style: "cursor:default" },
              createEl("span", { textContent: "ไม่พบรุ่นที่พิมพ์ — ทัก LINE @scg11 ให้ช่างเช็กได้ครับ" })
            )
          );
          suggestBox.classList.add("open");
          return;
        }

        matches.forEach((m) => {
          const btn = createEl(
            "button",
            {
              type: "button",
              className: "suggestion-item",
              onClick: () => {
                document.querySelectorAll("[data-quick-brand]").forEach((b) => b.classList.remove("active"));
                searchInput.value = `${m.brand} ${m.model} ${m.engine} (${m.years})`;
                suggestBox.classList.remove("open");
                selectCarProgrammatically(m.brand, m.model, m.idx);
              }
            },
            createEl("strong", { textContent: `${m.brand} ${m.model} · ${m.engine}` }),
            createEl("small", { textContent: `ปี ${m.years} · ${m.code}` })
          );
          suggestBox.appendChild(btn);
        });
        suggestBox.classList.add("open");
      });

      document.addEventListener("click", (e) => {
        if (!e.target.closest(".finder-search-bar")) {
          suggestBox.classList.remove("open");
        }
      });
    }
  }

  function renderEmptyFinder() {
    if (!resultBox) return;
    resultBox.replaceChildren(
      createEl(
        "div",
        { className: "finder-empty" },
        "เลือกรุ่นรถและเครื่องยนต์ให้ครบทั้ง 3 ช่อง หรือพิมพ์ค้นหาชื่อรุ่นรถด้านบน เพื่อดูชุดแก๊สที่รองรับครับ"
      )
    );
  }

  function formatKitPrice(code, priceTag) {
    if (CFG.showPrices && CFG.pricesByCode && CFG.pricesByCode[code]) {
      return CFG.pricesByCode[code].toLocaleString("th-TH") + " บาท";
    }
    if (priceTag) {
      return priceTag;
    }
    return "สอบถามราคา";
  }

  function applyLineActionLink(anchorEl, fullMsg) {
    if (!anchorEl) return;
    anchorEl.href = "https://line.me/R/oaMessage/%40scg11/?" + encodeURIComponent(fullMsg);
    anchorEl.setAttribute("data-line-msg", fullMsg);
    anchorEl.onclick = null;
    anchorEl.removeAttribute("title");
  }

  function parseOptionTitleAndBadge(label) {
    const clean = String(label || "").trim();
    const match = clean.match(/^(.*?)\s*\(([^()]+)\)$/);
    if (!match) {
      return { title: clean, badge: "" };
    }
    return { title: match[1].trim(), badge: match[2].trim() };
  }

  function getTankVisual(tank) {
    const id = String((tank && tank.id) || "");
    const label = String((tank && tank.label) || "");
    if (id.includes("capsule")) {
      return {
        img: "assets/img/lpg-tank-capsule.jpg",
        desc: tank && tank.underbody
          ? "ถังทรงแคปซูลติดตั้งใต้ท้องรถ คู่การ์ดกันถัง–แกนยึด"
          : /กระบะท้าย/.test(label)
            ? "ถังทรงแคปซูลมาตรฐาน 58 ลิตร หรือวางกระบะท้าย 75–96 ลิตร"
            : "ถังทรงแคปซูลมาตรฐานวางท้ายรถ แข็งแรง คุ้มค่า (รวมใบวิศวกร)"
      };
    }
    if (tank && tank.underbody) {
      return {
        img: "assets/img/lpg-tank-donut-underbody.png?v=51",
        desc: "ถังโดนัทวาล์วนอกติดตั้งใต้ท้องรถ ไม่เสียพื้นที่เบาะ/ห้องโดยสาร (บังคับการ์ดกันถัง +2,000 บาท)"
      };
    }
    return {
      img: "assets/img/lpg-tank-donut.jpg",
      desc: "ถังโดนัทวาล์วในวางในหลุมยางอะไหล่ ปิดแผ่นพื้นท้ายรถเรียบสวย"
    };
  }

  function getAddonVisual(addonId, fuelResetInfo) {
    if (addonId === "fuel_pump_cut") {
      return {
        img: "assets/img/addon-fuel-pump-cut.png?v=51",
        title: "ตัวตัดปั๊มติ๊ก",
        desc: "ตัดการทำงานปั๊มติ๊กน้ำมันอัตโนมัติขณะรถวิ่งแก๊ส ช่วยถนอมอายุการใช้งานปั๊มติ๊ก",
        badge: "+1,000 บาท"
      };
    }
    if (addonId === "fuel_gauge_reset") {
      const status = fuelResetInfo && fuelResetInfo.status;
      return {
        img: "assets/img/addon-fuel-reset.png?v=51",
        title: "ตัวรีเซ็ตเกจวัดน้ำมัน",
        desc: status === "required"
          ? "จำเป็นสำหรับรุ่นนี้ — ป้องกันเข็ม/ขีดน้ำมันตกหลอกขณะวิ่งแก๊ส (ระบบบังคับเลือกรวมให้แล้ว)"
          : status === "check"
            ? "บางโฉมอาจพบเข็มหรือระยะทางน้ำมันลด ช่างช่วยตรวจเช็กหน้างานก่อนติดตั้ง"
            : "รุ่นนี้โดยทั่วไปเข็มอ่านค่าจากลูกลอยตรง เลือกเพิ่มได้หากต้องการ",
        badge: status === "required"
          ? "+1,000 บาท · บังคับรุ่นนี้"
          : status === "check"
            ? "+1,000 บาท · เช็กหน้างาน"
            : "+1,000 บาท"
      };
    }
    return {
      img: "assets/img/addon-underbody-guard.png?v=51",
      title: "การ์ดกันถังแก๊ส–แกนยึดถังแก๊ส",
      desc: "แผ่นเหล็กการ์ดกันกระแทกและแกนยึดถังแก๊สใต้ท้อง เพื่อความปลอดภัยและผ่านเกณฑ์ขนส่ง",
      badge: "+2,000 บาท · บังคับเมื่อติดใต้ท้อง"
    };
  }

  function formatTankLabelForKit(label, isAebMp48) {
    if (!isAebMp48 || !label) return label;
    return label
      .replace(" (+1,000 บาท · แนะนำ)", " (แนะนำ)")
      .replace(" (+1,000 บาท)", "");
  }

  function formatTankHintForKit(hint, isAebMp48) {
    if (!isAebMp48 || !hint) return hint;
    return hint
      .replace(" หรืออัปเกรดโดนัท 42 ลิตร (+1,000 บาท) จากชุดเริ่มต้นแคปซูล 58 ลิตร", " หรือเลือกโดนัท 42 ลิตร (รวมในชุดโปร AEB MP48 แล้ว)")
      .replace("มาตรฐานเริ่มต้นถังแคปซูล 58 ลิตร · เลือกอัปเกรดถังโดนัท 42 ลิตร (+1,000 บาท)", "ชุดโปร AEB MP48 รวมถังโดนัท 42 ลิตรแล้ว")
      .replace("มาตรฐานเริ่มต้นถังแคปซูล 58 ลิตร · อัปเกรดถังโดนัท 42 ลิตร (+1,000 บาท)", "ชุดโปร AEB MP48 รวมถังโดนัท 42 ลิตรแล้ว")
      .replace("เริ่มต้นถังแคปซูล 58 ลิตร · อัปเกรดถังโดนัท 42 ลิตร (+1,000 บาท)", "ชุดโปร AEB MP48 รวมถังโดนัท 42 ลิตรแล้ว")
      .replace(" (+1,000 บาท)", "");
  }

  /* Popup Alert Modal for "สอบถามราคา" & Quoted Kit Prices */
  let priceModalEl = null;
  let priceModalLastTrigger = null;

  function closePriceAlertModal() {
    if (!priceModalEl) return;
    priceModalEl.classList.remove("open");
    document.body.style.overflow = "";
    if (priceModalLastTrigger && typeof priceModalLastTrigger.focus === "function") {
      priceModalLastTrigger.focus();
    }
    priceModalLastTrigger = null;
  }

  function ensurePriceAlertModal() {
    if (priceModalEl) return priceModalEl;

    const closeTopBtn = createEl("button", {
      type: "button",
      className: "price-alert-close",
      "aria-label": "ปิดหน้าต่างแจ้งเตือน",
      textContent: "×",
      onClick: closePriceAlertModal
    });

    const summaryBox = createEl("div", { className: "price-alert-summary" });
    const lineAction = createEl("a", {
      className: "btn btn-line btn-sm",
      target: "_blank",
      rel: "noopener",
      textContent: "สอบถามราคาผ่าน LINE @scg11"
    });
    const telAction = createEl("a", {
      className: "btn btn-crimson btn-sm",
      href: "tel:0825389389",
      textContent: "โทร 082-538-9389"
    });
    const copyAction = createEl("button", {
      type: "button",
      className: "btn btn-outline btn-sm",
      textContent: "คัดลอกข้อความ"
    });
    const dismissBtn = createEl("button", {
      type: "button",
      className: "btn btn-outline btn-sm",
      textContent: "ปิด",
      onClick: closePriceAlertModal
    });

    const kickerEl = createEl("span", { className: "price-alert-kicker", textContent: "แจ้งเตือนสอบถามราคาตรงรุ่น" });
    const noticeEl = createEl("p", {
      className: "price-alert-notice",
      textContent: "ชุดนี้ราคาขึ้นอยู่กับสเปกหม้อต้ม/หัวฉีดและพื้นที่ถังของรถแต่ละคัน กดส่งข้อมูลให้ช่างแจ้งราคาทาง LINE @scg11 ได้ทันทีครับ"
    });

    const dialog = createEl(
      "div",
      { className: "price-alert-dialog" },
      createEl(
        "div",
        { className: "price-alert-head" },
        createEl(
          "div",
          null,
          kickerEl,
          createEl("h3", { id: "price-alert-title", textContent: "ข้อมูลชุดแก๊สที่เลือกพร้อมส่งให้ช่าง" })
        ),
        closeTopBtn
      ),
      createEl(
        "div",
        { className: "price-alert-body" },
        noticeEl,
        summaryBox,
        createEl("div", { className: "price-alert-actions" }, lineAction, telAction, copyAction, dismissBtn)
      )
    );

    const modal = createEl("div", {
      id: "price-alert-modal",
      className: "price-alert-modal",
      role: "dialog",
      "aria-modal": "true",
      "aria-labelledby": "price-alert-title"
    }, dialog);

    modal.addEventListener("click", (e) => {
      if (e.target === modal) closePriceAlertModal();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("open") && !document.querySelector(".line-qr-modal.open")) {
        closePriceAlertModal();
      }
    });

    modal._refs = { kickerEl, noticeEl, summaryBox, lineAction, copyAction, closeTopBtn };
    document.body.appendChild(modal);
    priceModalEl = modal;
    return modal;
  }

  function openPriceAlertModal(data) {
    const modal = ensurePriceAlertModal();
    const { kickerEl, noticeEl, summaryBox, lineAction, copyAction, closeTopBtn } = modal._refs;
    priceModalLastTrigger = data.triggerEl || null;

    const rows = [
      ["รถที่เลือก", `${data.carLabel} (รหัสเครื่อง ${data.engineCode})`],
      ["ชุดอุปกรณ์", `${data.tierName} · หม้อต้ม ${data.reducer} · หัวฉีด ${data.injector} (รหัส ${data.code})`]
    ];
    if (data.isQuotedPrice && data.priceText) {
      const priceDisplay = /^โปรเริ่มต้น/.test(data.priceText) ? data.priceText : `เริ่มต้น ${data.priceText}`;
      kickerEl.textContent = "ยืนยันราคาติดตั้ง & สอบถามคิวตรงรุ่น";
      noticeEl.textContent = `ราคาชุดนี้${priceDisplay} (รวมใบวิศวกรรับรอง · อัปเกรดถัง/อุปกรณ์เสริมตามรายการด้านล่าง) กดส่งข้อมูลเข้า LINE @scg11 เพื่อยืนยันราคาตรงรุ่นและเช็กคิวว่างได้ทันทีครับ`;
      rows.push(["ราคาชุดติดตั้ง", priceDisplay]);
      lineAction.textContent = "สอบถามราคา / จองคิวผ่าน LINE @scg11";
    } else {
      kickerEl.textContent = "แจ้งเตือนสอบถามราคาตรงรุ่น";
      noticeEl.textContent = "ชุดนี้ราคาขึ้นอยู่กับสเปกหม้อต้ม/หัวฉีดและพื้นที่ถังของรถแต่ละคัน กดส่งข้อมูลให้ช่างแจ้งราคาทาง LINE @scg11 ได้ทันทีครับ";
      lineAction.textContent = "สอบถามราคาผ่าน LINE @scg11";
    }
    if (data.tankLabel) rows.push(["รูปแบบถังแก๊ส", data.tankLabel]);
    if (data.addons && data.addons.length) rows.push(["อุปกรณ์เสริม", data.addons.join(", ")]);

    summaryBox.replaceChildren(
      ...rows.map(([label, val]) =>
        createEl(
          "div",
          { className: "price-alert-row" },
          createEl("span", { textContent: label }),
          createEl("strong", { textContent: val })
        )
      )
    );

    applyLineActionLink(lineAction, data.fullMsg);
    copyAction.textContent = "คัดลอกข้อความ";
    copyAction.onclick = async () => {
      try {
        await navigator.clipboard.writeText(data.fullMsg);
        copyAction.textContent = "คัดลอกแล้ว!";
      } catch (_) {
        copyAction.textContent = "คัดลอกไม่สำเร็จ";
      }
      setTimeout(() => {
        copyAction.textContent = "คัดลอกข้อความ";
      }, 2200);
    };

    modal.classList.add("open");
    document.body.style.overflow = "hidden";
    closeTopBtn.focus();
  }

  function buildBrandCompatibilityCards(group, flags, aebInfo, tiers) {
    const f = flags || "";
    const egTiers = tiers.filter((t) => t.brand === "EuropeGAS");
    const kmeTiers = tiers.filter((t) => t.brand === "KME");
    const aebTiers = tiers.filter((t) => t.brand === "AEB");

    let egCard;
    if (egTiers.length) {
      const names = egTiers.map((t) => t.name.replace(/^EuropeGAS\s+/, "")).join(" · ");
      egCard = { cls: "is-yes", brand: "EuropeGAS", badge: "✅ รองรับ", desc: names };
    } else if (group === "?") {
      const checkDesc = f.includes("r")
        ? "เครื่องโรตารี่ไม่รองรับชุดมาตรฐาน"
        : f.includes("n")
          ? "เปลี่ยน CNG โรงงาน — นัดช่างประเมิน"
          : f.includes("p")
            ? "หัวฉีด Piezo — ส่งเลขตัวถังให้ช่างเช็ก"
            : "ส่งรุ่น–รหัสเครื่องให้ช่างเช็กก่อน";
      egCard = { cls: "is-check", brand: "EuropeGAS", badge: "⏳ เช็กหน้างาน", desc: checkDesc };
    } else {
      egCard = {
        cls: "is-no",
        brand: "EuropeGAS",
        badge: "❌ ไม่รองรับ",
        desc: group === "DUO"
          ? "หัวฉีดคู่ D-4S — ใช้เฉพาะ KME DUAL"
          : "เครื่องฉีดตรง GDI — ใช้เฉพาะ KME DIRECT"
      };
    }

    let kmeCard;
    if (kmeTiers.length) {
      const names = kmeTiers.map((t) => t.name.replace(/^KME NEVO-SKY\s+/, "NEVO-SKY ")).join(" · ");
      kmeCard = { cls: "is-yes", brand: "KME NEVO-SKY", badge: "✅ รองรับ", desc: names };
    } else {
      const kmeCheck = f.includes("r")
        ? "เครื่องโรตารี่ไม่รองรับชุดมาตรฐาน"
        : f.includes("p")
          ? "หัวฉีด Piezo — ส่งเลขตัวถังให้ช่างเช็กก่อน"
          : f.includes("n")
            ? "เปลี่ยน CNG โรงงาน — นัดช่างประเมิน"
            : f.includes("h")
              ? "ส่งรุ่น–ปีรถให้ช่างตรวจระบบไฮบริดก่อน"
              : "ส่งรหัสเครื่องให้ช่างเช็กก่อนรับงาน";
      kmeCard = { cls: "is-check", brand: "KME NEVO-SKY", badge: "⏳ เช็กหน้างาน", desc: kmeCheck };
    }

    let aebCard;
    if (aebTiers.length) {
      if (aebInfo && aebInfo.model === "MP6C") {
        aebCard = {
          cls: "is-yes",
          brand: "AEB MP6C (6 สูบ)",
          badge: "✅ รองรับ (6 สูบ)",
          desc: "กล่อง AEB MP6C + หม้อต้ม Tomasetto NORDIC XP + ราง Rail / Valtek"
        };
      } else {
        aebCard = {
          cls: "is-yes",
          brand: "AEB MP48 (ชุดเริ่มต้น)",
          badge: "✅ รองรับ · 19,000.-",
          desc: "ชุดเริ่มต้น MP48 + หม้อต้ม AT09 NORDIC + ราง IG1"
        };
      }
    } else {
      let badge = "❌ ไม่รองรับ";
      let desc = "";
      let cls = "is-no";
      if (group === "DI4" || group === "DI6") {
        desc = "เครื่องฉีดตรง GDI — ใช้ KME DIRECT เท่านั้น";
      } else if (group === "DUO") {
        desc = "หัวฉีดคู่ D-4S — ใช้ KME DUAL เท่านั้น";
      } else if (group === "M4J" || f.includes("j")) {
        desc = "หัวฉีดคู่ 8 หัวท่อไอดี — แนะนำ EG DUAL JET หรือ KME";
      } else if (group === "M4T") {
        desc = "เครื่องเทอร์โบ — แนะนำ EuropeGAS หรือ KME";
      } else if (group === "M4HY") {
        desc = "ระบบไฮบริด — แนะนำ EG 48 หรือ KME ไฮบริด";
      } else if (group === "M8") {
        desc = "รองรับเฉพาะเบนซิน 3–4 สูบ (MP48) และ 6 สูบ (MP6C)";
      } else if (group === "M4H") {
        desc = "เครื่องกำลังสูง — แนะนำ EuropeGAS หรือ KME";
      } else if (f.includes("f")) {
        desc = "เครื่องสูบนอน Boxer — แนะนำ EuropeGAS หรือ KME";
      } else if (group === "?") {
        cls = "is-check";
        badge = "⏳ เช็กหน้างาน";
        desc = "ส่งรุ่น–รหัสเครื่องให้ช่างประเมินก่อน";
      } else {
        badge = "แนะนำ EG / KME";
        desc = "แนะนำชุด EuropeGAS หรือ KME NEVO-SKY";
      }
      aebCard = { cls, brand: "AEB Italy (MP48 / MP6C)", badge, desc };
    }

    return createEl(
      "div",
      { className: "brand-compat-grid", role: "region", "aria-label": "สรุปการรองรับ 3 ยี่ห้อแก๊ส" },
      ...[egCard, kmeCard, aebCard].map((c) =>
        createEl(
          "div",
          { className: `compat-card ${c.cls}` },
          createEl(
            "div",
            { className: "compat-card-head" },
            createEl("strong", { textContent: c.brand }),
            createEl("span", { className: "compat-pill", textContent: c.badge })
          ),
          createEl("p", { textContent: c.desc })
        )
      )
    );
  }

  function renderCarResult() {
    if (!resultBox) return;
    resultBox.replaceChildren();
    if (engineSel.value === "") {
      renderEmptyFinder();
      return;
    }

    const car = (ALL_CARS[brandSel.value] || [])[Number(engineSel.value)];
    if (!car) return;

    const [model, engine, years, group, engineCode, hp, flags] = car;
    const brand = brandSel.value;
    const carLabel = `${brand} ${model} ${engine} (ปี ${years})`;
    const aebInfo = typeof window.getAebEligibility === "function"
      ? window.getAebEligibility(group, flags, years)
      : { eligible: false, reason: "spec", spanning: false };
    const isAebEligible = aebInfo.eligible;
    const tiers = (group !== "?" && typeof window.buildCarKitTiers === "function")
      ? window.buildCarKitTiers(group, hp, flags, years)
      : [];

    // 1. Summary Header
    const groupLabels = {
      M4: isAebEligible
        ? "เครื่องหัวฉีดธรรมดา 3–4 สูบ · รองรับ EuropeGAS, KME & AEB"
        : "เครื่องหัวฉีดธรรมดา 4 สูบ · รองรับ EuropeGAS & KME",
      M4H: "เครื่อง 4 สูบกำลังสูง · รองรับ EuropeGAS & KME",
      M4J: "เครื่อง 4 สูบ หัวฉีดคู่ 8 หัวท่อไอดี (Dualjet) · รองรับ EuropeGAS & KME",
      M4T: "เครื่องเทอร์โบหัวฉีดท่อไอดี · รองรับ EuropeGAS & KME",
      M4HY: "เครื่องไฮบริดหัวฉีดท่อไอดี · รองรับ EuropeGAS & KME (โหมดไฮบริด)",
      M6: "เครื่องยนต์ 6 สูบ · รองรับ EuropeGAS, KME & AEB MP6C",
      M8: "เครื่องยนต์ 8 สูบ · รองรับ EuropeGAS & KME",
      DI4: "เครื่องฉีดตรง GDI · รองรับ KME NEVO-SKY DIRECT",
      DUO: "เครื่องหัวฉีดคู่ D-4S · รองรับ KME NEVO-SKY DUAL",
      DI6: "เครื่องฉีดตรง 6–8 สูบ · รองรับ KME NEVO-SKY DIRECT",
      "?": "ส่งรหัสเครื่องให้ช่างเช็กก่อน"
    };

    const summary = createEl(
      "div",
      { className: "car-summary-bar" },
      createEl(
        "div",
        null,
        createEl("h3", { textContent: `${brand} ${model} · เครื่อง ${engine}` }),
        createEl("p", {
          textContent: `โฉมปี ${years} · รหัสเครื่องยนต์ ${engineCode}${hp ? ` · ${hp} แรงม้า` : ""}`
        })
      ),
      createEl(
        "span",
        { className: "tier-badge" },
        groupLabels[group] || "มีชุดแก๊สรองรับ"
      )
    );
    resultBox.appendChild(summary);
    resultBox.appendChild(buildBrandCompatibilityCards(group, flags, aebInfo, tiers));

    // 2. Engineering Notes
    const notes = [];
    if (flags.includes("6")) notes.push("Camry 2.0 D-4S ติดชุดหัวฉีดคู่ KME NEVO-SKY DUAL ได้เฉพาะรุ่นที่รหัสเครื่องตรงตาราง ช่างต้องตรวจเช็กรหัสเครื่องจริงที่รถก่อนรับงาน");
    if (flags.includes("d") && !flags.includes("6") && group === "DUO") notes.push("เครื่องยนต์ระบบหัวฉีดคู่ 8 หัวฉีด (D-4S) ใช้ชุดกล่อง KME NEVO-SKY DUAL ควบคุมทั้งหัวฉีดตรงและหัวฉีดท่อไอดีร่วมกัน");
    if (flags.includes("e") && group.startsWith("DI")) notes.push("เครื่องยนต์ระบบฉีดตรง (GDI) ชุด KME NEVO-SKY DIRECT จะจ่ายแก๊ส LPG เป็นหลัก (~90–95%) ควบคู่ฉีดน้ำมันเลี้ยงปลายหัวฉีดเล็กน้อย (~5–10%) เพื่อถนอมหัวฉีดน้ำมัน");
    if (flags.includes("j")) notes.push("เครื่องยนต์ระบบหัวฉีดคู่ 8 หัวที่ท่อไอดี (Dualjet / Dual Injector เช่น Nissan HR16DE หรือ Suzuki K12M) ต้องใช้ชุด EuropeGAS AVANCE DUAL JET 48 - 4 สูบ / EG SUPERIOR 48 คู่ชุดตัดหัวฉีดรอง หรือ KME NEVO-SKY JET EXPERT จึงจะคุมครบ 8 หัวฉีด");
    if (flags.includes("p")) notes.push("เครื่องยนต์รุ่นนี้ใช้หัวฉีดฉีดตรงแบบ Piezo แรงดันสูง (ยังไม่รองรับกล่องฉีดตรงโซลีนอยด์มาตรฐาน) แนะนำส่งเลขตัวถัง/รหัสเครื่องให้ช่างตรวจเช็กก่อนครับ");
    if (flags.includes("r")) notes.push("เครื่องยนต์สูบหมุน (Rotary 13B) ไม่รองรับการติดตั้งชุดแก๊สสำหรับเครื่องยนต์ลูกสูบมาตรฐาน");
    if (flags.includes("u")) notes.push("รหัสเครื่องยนต์ฉีดตรง/เครื่องพิเศษรุ่นนี้ยังไม่อยู่ในตารางเฟิร์มแวร์ชุดมาตรฐาน แนะนำส่งรูปรหัสเครื่องในเล่มทะเบียนให้ช่างตรวจสอบก่อนครับ");
    if (flags.includes("v")) notes.push("เครื่องยนต์รุ่นนี้แนะนำให้เช็กระยะวาล์วตามรอบการใช้งานเมื่อติดแก๊ส");
    if (flags.includes("c")) notes.push("ช่างจะตรวจเทียบรหัสเครื่องยนต์จริงที่ตัวรถอีกครั้งก่อนยืนยันชุดอุปกรณ์");
    if (flags.includes("t")) notes.push("เครื่องยนต์มีเทอร์โบ ช่างต้องตรวจความสมบูรณ์ของระบบบูสต์และวิ่งปรับจูนละเอียดหลังติดตั้ง");
    if (flags.includes("f")) {
      const boxerExtra = group === "M4"
        ? " (เครื่องสูบนอนแยก 2 ฝั่ง ไม่เหมาะกับรางหัวฉีด 4 สูบชุดเดียวของชุดเริ่มต้น AEB MP48 แนะนำ EuropeGAS หรือ KME)"
        : "";
      notes.push("เครื่องยนต์สูบนอน (Boxer) ช่างต้องตรวจพื้นที่จัดวางอุปกรณ์ในห้องเครื่องก่อนติดตั้ง" + boxerExtra);
    }
    if (flags.includes("n")) notes.push("รถติด CNG จากโรงงาน เปลี่ยนเป็น LPG ต้องถอดชุดถังและอุปกรณ์ CNG เดิมออก พร้อมแจ้งแก้เล่มทะเบียน ช่างดูรถจริงก่อนประเมิน");
    if (flags.includes("h")) {
      if (group === "M4HY" || group === "DUO") {
        notes.push("รถยนต์ระบบไฮบริดรุ่นนี้สามารถติดตั้งแก๊ส LPG ด้วยชุดโหมดไฮบริด (ตัดต่อรอบเครื่องติด–ดับ Start-Stop) โดยช่างจะตรวจพื้นที่วางถังโดนัทวาล์วในและระบบระบายความร้อนก่อนติดตั้ง");
      } else {
        notes.push("รถยนต์ระบบไฮบริด / e:HEV / e-Power / PHEV แนะนำส่งรุ่นรถและปีรถให้ช่างตรวจสอบระบบ ความเหมาะสม และความคุ้มค่าก่อนตัดสินใจครับ");
      }
    }
    if (flags.includes("w")) notes.push("หากรถยังอยู่ในระยะประกันศูนย์ การติดแก๊สอาจมีผลกับประกันเครื่องยนต์ ควรตรวจสอบก่อนตัดสินใจ");
    const fuelResetInfo = typeof window.getCarFuelResetInfo === "function"
      ? window.getCarFuelResetInfo(brand, model, engine, years, group, flags)
      : null;
    if (fuelResetInfo) {
      const resetPrefix = fuelResetInfo.status === "required"
        ? "ตัวรีเซ็ตเกจวัดน้ำมัน (บังคับติด +1,000 บาท): "
        : fuelResetInfo.status === "check"
          ? "ตัวรีเซ็ตเกจวัดน้ำมัน (เช็กหน้างาน): "
          : "ตัวรีเซ็ตเกจวัดน้ำมัน (โดยทั่วไปไม่ต้องติด): ";
      notes.push(resetPrefix + fuelResetInfo.note);
    }
    if (isAebEligible && aebInfo.model === "MP48") {
      notes.push("รุ่นนี้รองรับโปรชุดเริ่มต้นราคาประหยัด AEB MP48 พร้อมติดตั้ง 19,000.- (คู่หม้อต้ม Tomasetto AT09 NORDIC + รางหัวฉีด Rail IG1 + ถังโดนัท 42 ลิตร มอก. รวมใบวิศวกร · ติดตั้งใต้ท้อง + การ์ดกันถังแก๊ส–แกนยึดถังแก๊ส +2,000 บาท สอบถามช่างได้ครับ)");
      if (/2\.[2-9]|2\.4|2\.7/.test(engine) || hp >= 150) {
        notes.push("เครื่องยนต์ 2.2–2.7 ลิตร (ใกล้เพดานหม้อต้ม AT09 NORDIC 170 แรงม้า) ชุดเริ่มต้น AEB MP48 ใช้ขับใช้งานทั่วไปได้ หากบรรทุกหนักหรือวิ่งทางไกลความเร็วสูง แนะนำเลือก EuropeGAS หรือ KME เพื่อจ่ายแก๊สเผื่อรอบสูงครับ");
      }
    } else if (isAebEligible && aebInfo.model === "MP6C") {
      notes.push("รุ่นนี้รองรับกล่อง AEB MP6C (5–6 สูบ แท้อิตาลี) จับคู่หม้อต้ม Tomasetto AT09 NORDIC XP + รางหัวฉีด Rail / Valtek รับประกันกล่อง ECU 2 ปี" + (hp > 245 ? " (รถรุ่นนี้กำลังเกิน 245 แรงม้า ช่างจะช่วยประเมินขนาดหม้อต้มที่เหมาะสมที่สุดหน้างานครับ)" : ""));
    }
    if (group !== "?") {
      const isDirectGroup = group === "DI4" || group === "DUO" || group === "DI6";
      notes.push(
        isDirectGroup
          ? "ข้อมูลจับคู่ตามสเปกชุด KME NEVO-SKY (อ้างอิงฐานข้อมูล KME Poland) ช่างจะตรวจสภาพรถและรหัสเครื่องจริงก่อนเริ่มงานทุกคัน"
          : isAebEligible
            ? "ข้อมูลจับคู่ตามสเปกชุด EuropeGAS Thailand, KME NEVO-SKY และ AEB Italy ช่างจะตรวจสภาพรถจริงและแจ้งราคาที่แน่นอนก่อนเริ่มงานทุกคัน"
            : "ข้อมูลจับคู่ตามสเปกชุด EuropeGAS Thailand และ KME NEVO-SKY ช่างจะตรวจสภาพรถจริงและแจ้งราคาที่แน่นอนก่อนเริ่มงานทุกคัน"
      );
    }

    // Resolve per-model tank fitment before rendering engineering notes
    let selectedKitLabel = "";
    let selectedKitCode = "";
    const tankInfo = typeof window.getCarTankOptions === "function"
      ? window.getCarTankOptions(brand, model, engine, flags, years)
      : { underbodyRequired: false, hint: "", tanks: CFG.tanks || [{ id: "capsule58", label: "ถังแคปซูล 58 ลิตร (มาตรฐานเริ่มต้น)", underbody: false }] };
    const tanks = tankInfo.tanks;
    let selectedTankLabel = tanks[0].label;
    let selectedTankIsUnderbody = Boolean(tanks[0] && tanks[0].underbody);
    const addons = Array.isArray(CFG.addons) ? CFG.addons : [];
    const selectedAddons = new Set();
    let tankSelectorLabelEl = null;
    let tankHintEl = null;
    let underbodyGuardBtn = null;
    let underbodyGuardLabel = "";
    let addonPillsWrap = null;
    const tankPillBtns = [];

    function syncAddonNumbers() {
      if (!addonPillsWrap) return;
      let visIdx = 1;
      addonPillsWrap.querySelectorAll(".choice-row").forEach((row) => {
        if (!row.hidden) {
          const numEl = row.querySelector(".choice-num");
          if (numEl) numEl.textContent = String(visIdx++);
        }
      });
    }

    function syncUnderbodyGuardAddon() {
      if (underbodyGuardLabel) {
        if (selectedTankIsUnderbody) {
          selectedAddons.add(underbodyGuardLabel);
        } else {
          selectedAddons.delete(underbodyGuardLabel);
        }
      }
      if (underbodyGuardBtn) {
        underbodyGuardBtn.hidden = !selectedTankIsUnderbody;
      }
      syncAddonNumbers();
    }

    function syncTankUiForSelectedKit() {
      const isAebMp48 = selectedKitCode === "AEB-MP48-STD";
      if (tankSelectorLabelEl) {
        if (selectedTankIsUnderbody) {
          tankSelectorLabelEl.textContent = "เลือกรูปแบบถังแก๊สที่เหมาะกับรุ่นนี้ (ติดตั้งถังใต้ท้อง · บังคับการ์ดกันถังแก๊ส–แกนยึดถังแก๊ส +2,000 บาท · รวมใบวิศวกรรับรอง):";
        } else {
          tankSelectorLabelEl.textContent = isAebMp48
            ? "เลือกรูปแบบถังแก๊สที่เหมาะกับรุ่นนี้ (ชุดโปร AEB MP48 รวมถังโดนัท 42 ลิตรแล้ว · รวมใบวิศวกรรับรอง):"
            : "เลือกรูปแบบถังแก๊สที่เหมาะกับรุ่นนี้ (เริ่มต้นถังแคปซูล 58 ลิตร · รวมใบวิศวกรรับรอง):";
        }
      }
      if (tankHintEl && tankInfo.hint) {
        tankHintEl.textContent = formatTankHintForKit(tankInfo.hint, isAebMp48);
      }
      tankPillBtns.forEach((btn) => {
        const formatted = formatTankLabelForKit(btn.dataset.baseLabel, isAebMp48);
        btn.dataset.fullLabel = formatted;
        const parsed = parseOptionTitleAndBadge(formatted);
        const titleEl = btn.querySelector(".choice-title");
        const badgeEl = btn.querySelector(".choice-badge");
        if (titleEl) titleEl.textContent = parsed.title;
        if (badgeEl) {
          if (isAebMp48 && /42 ลิตร/.test(parsed.title) && btn.dataset.underbody !== "1") {
            badgeEl.textContent = /แนะนำ/.test(formatted) ? "รวมในโปร · แนะนำ" : "รวมในโปร";
          } else {
            badgeEl.textContent = parsed.badge || "มาตรฐาน";
          }
        }
        if (btn.classList.contains("active")) {
          selectedTankLabel = formatted;
        }
      });
      refreshLineMessage();
    }

    if (tanks.some((t) => t.underbody)) {
      notes.push("หมายเหตุการติดตั้งถังใต้ท้อง (+2,000 บาท): หากเลือกติดตั้งถังใต้ท้องรถ จำเป็นต้องใส่การ์ดกันถังแก๊ส–แกนยึดถังแก๊ส (+2,000 บาท · ระบบเลือกให้อัตโนมัติเมื่อเลือกถังใต้ท้อง และยกเลิกให้อัตโนมัติหากเลือกวางถังด้านบนรถ)");
    }
    if (!tiers.length && tankInfo.hint) {
      notes.push("แนวทางถังแก๊สเบื้องต้น: " + tankInfo.hint);
    }

    const notesEl = createEl(
      "div",
      { className: "car-notes" },
      ...notes.map((n) => createEl("div", { textContent: "• " + n }))
    );
    resultBox.appendChild(notesEl);

    const msgStrong = createEl("strong");
    const lineBtn = createEl("a", {
      className: "btn btn-line btn-sm",
      target: "_blank",
      rel: "noopener",
      textContent: "สอบถามราคาทาง LINE"
    });

    function refreshLineMessage() {
      const actionText = flags.includes("n") ? "สนใจเปลี่ยน CNG เป็น LPG" : "สนใจสอบถามราคาติดแก๊ส LPG";
      const kitPart = selectedKitLabel ? ` · ชุด ${selectedKitLabel}` : "";
      const tankPart = selectedTankLabel ? ` · ${selectedTankLabel}` : "";
      const addonPart = selectedAddons.size ? ` · อุปกรณ์เสริม: ${[...selectedAddons].join(", ")}` : "";
      const fullMsg = `${actionText} รถ ${carLabel} [รหัสเครื่อง ${engineCode}]${kitPart}${tankPart}${addonPart}`;
      msgStrong.textContent = fullMsg;
      applyLineActionLink(lineBtn, fullMsg);
      return fullMsg;
    }

    // 3. Brand-Grouped Kit Sections + Brand Filter Bar
    if (tiers.length) {
      const tierGroupsWrap = createEl("div", { className: "tier-brand-groups" });

      const hasEg = tiers.some((t) => t.brand === "EuropeGAS");
      const hasKme = tiers.some((t) => t.brand === "KME");
      const hasAeb = tiers.some((t) => t.brand === "AEB");
      const activeBrands = [
        hasEg ? "EuropeGAS" : null,
        hasKme ? "KME" : null,
        hasAeb ? "AEB" : null
      ].filter(Boolean);

      const brandBar = createEl("div", { className: "brand-filter-bar", role: "group", "aria-label": "กรองตามยี่ห้ออุปกรณ์แก๊ส" });
      const brandChoices = [
        { id: "all", label: `ทุกยี่ห้อ (${activeBrands.join(" + ")})` }
      ];
      if (hasEg) brandChoices.push({ id: "EuropeGAS", label: "เฉพาะ EuropeGAS" });
      if (hasKme) brandChoices.push({ id: "KME", label: "เฉพาะ KME NEVO-SKY" });
      if (hasAeb) brandChoices.push({ id: "AEB", label: aebInfo.model === "MP6C" ? "เฉพาะ AEB MP6C (6 สูบ)" : "เฉพาะ AEB MP48 (ชุดประหยัด 19,000.-)" });

      const brandMetaMap = {
        EuropeGAS: {
          slug: "eg",
          title: "ค่าย EuropeGAS (โปแลนด์)",
          sub: "ระบบหัวฉีดท่อไอดีมาตรฐานยุโรป · ประกันกล่อง ECU 2–5 ปี / ติดตั้ง 1 ปี"
        },
        KME: {
          slug: "kme",
          title: "ค่าย KME NEVO-SKY (โปแลนด์)",
          sub: "ครบทั้งหัวฉีดท่อไอดี เทอร์โบ V6–V8 และฉีดตรง GDI/D-4S · ประกันอุปกรณ์ทุกชิ้น 2 ปี / ติดตั้ง 1 ปี"
        },
        AEB: {
          slug: "aeb",
          title: aebInfo.model === "MP6C" ? "ค่าย AEB Italy (รุ่น MP6C · 5–6 สูบ)" : "ค่าย AEB Italy (ชุดเริ่มต้น MP48 · โปร 19,000.-)",
          sub: "กล่องแท้อิตาลีคุ้มค่า อะไหล่หาง่าย · ประกันกล่อง ECU 2 ปี / ติดตั้ง 1 ปี"
        }
      };

      const groupedTiers = new Map();
      tiers.forEach((tier) => {
        const key = tier.brand || "EuropeGAS";
        if (!groupedTiers.has(key)) groupedTiers.set(key, []);
        groupedTiers.get(key).push(tier);
      });

      const canonicalBrandOrder = ["EuropeGAS", "KME", "AEB"];
      const extraBrands = [...groupedTiers.keys()].filter((k) => !canonicalBrandOrder.includes(k));
      const orderedBrands = [...canonicalBrandOrder, ...extraBrands].filter((k) => groupedTiers.has(k));

      let isFirstKit = true;
      orderedBrands.forEach((brandKey, bOrderIdx) => {
        const brandTiers = groupedTiers.get(brandKey) || [];
        const meta = brandMetaMap[brandKey] || { slug: "eg", title: brandKey, sub: "" };
        const brandGrid = createEl("div", { className: "tier-grid" });

        brandTiers.forEach((tier) => {
          const listWrap = createEl("div", { className: "kit-list" });
          const tierBrand = tier.brand || "EuropeGAS";

          tier.list.forEach((kit) => {
            const isDefault = isFirstKit;
            if (isFirstKit) isFirstKit = false;
            const kitName = `${tier.name} (หม้อต้ม ${kit.reducer} + หัวฉีด ${kit.injector})`;
            if (isDefault) {
              selectedKitLabel = kitName;
              selectedKitCode = kit.code;
            }

            const radio = createEl("input", {
              type: "radio",
              name: "selected-lpg-kit"
            });
            if (isDefault) radio.checked = true;

            const priceText = formatKitPrice(kit.code, kit.priceTag);
            const isQuotedPrice = priceText !== "สอบถามราคา";
            const priceEl = createEl("button", {
              type: "button",
              className: "kit-price-tag kit-price-btn" + (isQuotedPrice ? " kit-price-btn-quoted" : ""),
              textContent: priceText,
              title: isQuotedPrice
                ? `กดเพื่อดูรายละเอียดราคา ${priceText} และส่งสอบถามผ่าน LINE @scg11`
                : "กดเพื่อดูรายละเอียดแจ้งเตือนและส่งสอบถามราคาให้ช่าง",
              onClick: (e) => {
                e.preventDefault();
                e.stopPropagation();
                tierGroupsWrap.querySelectorAll(".kit-option").forEach((el) => el.classList.remove("selected"));
                radio.checked = true;
                optionLabel.classList.add("selected");
                selectedKitLabel = kitName;
                selectedKitCode = kit.code;
                syncTankUiForSelectedKit();
                const fullMsg = refreshLineMessage();
                openPriceAlertModal({
                  carLabel,
                  engineCode,
                  tierName: tier.name,
                  reducer: kit.reducer,
                  injector: kit.injector,
                  code: kit.code,
                  priceText,
                  isQuotedPrice,
                  tankLabel: selectedTankLabel,
                  addons: [...selectedAddons],
                  fullMsg,
                  triggerEl: priceEl
                });
              }
            });

            const optionLabel = createEl(
              "label",
              { className: "kit-option" + (isDefault ? " selected" : "") },
              radio,
              createEl(
                "span",
                { className: "kit-meta" },
                createEl("strong", { textContent: `หม้อต้ม ${kit.reducer}` }),
                createEl("small", { textContent: `หัวฉีด ${kit.injector} · รหัส ${kit.code}` })
              ),
              priceEl
            );

            radio.addEventListener("change", () => {
              tierGroupsWrap.querySelectorAll(".kit-option").forEach((el) => el.classList.remove("selected"));
              optionLabel.classList.add("selected");
              selectedKitLabel = kitName;
              selectedKitCode = kit.code;
              syncTankUiForSelectedKit();
            });

            listWrap.appendChild(optionLabel);
          });

          const titleChildren = [];
          if (tier.img) {
            titleChildren.push(
              createEl("img", {
                className: "tier-ecu-thumb",
                src: tier.img,
                alt: tier.name,
                loading: "lazy"
              })
            );
          }
          titleChildren.push(createEl("strong", { textContent: tier.name }));

          const tierBox = createEl(
            "div",
            { className: "tier-box" + (tierBrand === "AEB" && aebInfo.model === "MP48" ? " tier-box-promo" : ""), "data-brand": tierBrand },
            createEl(
              "div",
              { className: "tier-head" },
              createEl("div", { className: "tier-title-wrap" }, ...titleChildren),
              createEl("span", { className: "tier-badge", textContent: tier.badge })
            ),
            createEl("span", { className: "tier-sub", textContent: tier.sub }),
            listWrap
          );
          brandGrid.appendChild(tierBox);
        });

        const brandSection = createEl(
          "section",
          { className: `tier-brand-section is-${meta.slug}`, "data-brand": brandKey },
          createEl(
            "div",
            { className: "tier-brand-head" },
            createEl(
              "div",
              { className: "tier-brand-head-main" },
              createEl("span", { className: "tier-brand-index", textContent: `ยี่ห้อที่ ${bOrderIdx + 1}` }),
              createEl("h4", { className: "tier-brand-title", textContent: meta.title }),
              createEl("p", { className: "tier-brand-sub", textContent: meta.sub })
            ),
            createEl("span", { className: "tier-brand-count", textContent: `${brandTiers.length} รุ่นกล่องให้เลือก` })
          ),
          brandGrid
        );
        tierGroupsWrap.appendChild(brandSection);
      });

      brandChoices.forEach((choice, bIdx) => {
        const bBtn = createEl("button", {
          type: "button",
          className: "chip-btn" + (bIdx === 0 ? " active" : ""),
          textContent: choice.label,
          onClick: () => {
            brandBar.querySelectorAll(".chip-btn").forEach((btn) => btn.classList.remove("active"));
            bBtn.classList.add("active");

            const sections = Array.from(tierGroupsWrap.querySelectorAll(".tier-brand-section"));
            sections.forEach((section) => {
              const show = choice.id === "all" || section.getAttribute("data-brand") === choice.id;
              section.hidden = !show;
            });

            const firstRadio = tierGroupsWrap.querySelector(".tier-brand-section:not([hidden]) .kit-option input[type='radio']");
            if (firstRadio) {
              firstRadio.checked = true;
              firstRadio.dispatchEvent(new Event("change"));
            }
          }
        });
        brandBar.appendChild(bBtn);
      });

      if (activeBrands.length > 1) {
        resultBox.appendChild(brandBar);
      }
      resultBox.appendChild(tierGroupsWrap);

      // 4. Tank Choice Ordered List with Product Photos
      const tankPillsWrap = createEl("div", { className: "choice-list", role: "group", "aria-label": "ตัวเลือกรูปแบบถังแก๊ส" });
      tanks.forEach((t, idx) => {
        const parsed = parseOptionTitleAndBadge(t.label);
        const vis = getTankVisual(t);
        const isFirst = idx === 0;
        const btn = createEl(
          "button",
          {
            type: "button",
            className: "choice-row" + (isFirst ? " active" : ""),
            onClick: () => {
              tankPillBtns.forEach((b) => {
                b.classList.remove("active");
                const stEl = b.querySelector(".choice-status");
                if (stEl) stEl.textContent = "กดเลือก";
              });
              btn.classList.add("active");
              const curStatusEl = btn.querySelector(".choice-status");
              if (curStatusEl) curStatusEl.textContent = "เลือกอยู่";
              selectedTankLabel = btn.dataset.fullLabel || t.label;
              selectedTankIsUnderbody = Boolean(t.underbody);
              syncUnderbodyGuardAddon();
              syncTankUiForSelectedKit();
            }
          },
          createEl("span", { className: "choice-num", textContent: String(idx + 1) }),
          createEl(
            "span",
            { className: "choice-thumb" },
            createEl("img", { src: vis.img, alt: parsed.title, loading: "lazy" })
          ),
          createEl(
            "span",
            { className: "choice-copy" },
            createEl("strong", { className: "choice-title", textContent: parsed.title }),
            createEl("small", { className: "choice-desc", textContent: vis.desc })
          ),
          createEl(
            "span",
            { className: "choice-side" },
            createEl("span", { className: "choice-badge", textContent: parsed.badge || "มาตรฐาน" }),
            createEl("span", { className: "choice-status", textContent: isFirst ? "เลือกอยู่" : "กดเลือก" })
          )
        );
        btn.dataset.baseLabel = t.label;
        btn.dataset.fullLabel = t.label;
        btn.dataset.underbody = t.underbody ? "1" : "0";
        tankPillBtns.push(btn);
        tankPillsWrap.appendChild(btn);
      });

      addonPillsWrap = addons.length
        ? createEl("div", { className: "choice-list", role: "group", "aria-label": "ตัวเลือกอุปกรณ์เสริมเพิ่มเติม" })
        : null;
      if (addonPillsWrap) {
        addons.forEach((a) => {
          const vis = getAddonVisual(a.id, fuelResetInfo);
          if (a.id === "underbody_guard") {
            underbodyGuardLabel = a.label;
            underbodyGuardBtn = createEl(
              "button",
              {
                type: "button",
                className: "choice-row active is-locked",
                title: "บังคับติดตั้งเมื่อวางถังใต้ท้องรถ เพื่อความปลอดภัยและผ่านเกณฑ์ขนส่ง",
                onClick: () => {}
              },
              createEl("span", { className: "choice-num", textContent: "3" }),
              createEl(
                "span",
                { className: "choice-thumb" },
                createEl("img", { src: vis.img, alt: vis.title, loading: "lazy" })
              ),
              createEl(
                "span",
                { className: "choice-copy" },
                createEl("strong", { className: "choice-title", textContent: vis.title }),
                createEl("small", { className: "choice-desc", textContent: vis.desc })
              ),
              createEl(
                "span",
                { className: "choice-side" },
                createEl("span", { className: "choice-badge", textContent: vis.badge }),
                createEl("span", { className: "choice-status", textContent: "บังคับติด" })
              )
            );
            underbodyGuardBtn.disabled = true;
            underbodyGuardBtn.setAttribute("aria-disabled", "true");
            underbodyGuardBtn.hidden = !selectedTankIsUnderbody;
            addonPillsWrap.appendChild(underbodyGuardBtn);
            return;
          }
          const isFuelReset = a.id === "fuel_gauge_reset";
          const isReq = isFuelReset && fuelResetInfo && fuelResetInfo.status === "required";
          if (isReq) {
            selectedAddons.add(a.label);
          }
          const abtn = createEl(
            "button",
            {
              type: "button",
              className: "choice-row" + (isReq ? " active is-locked" : ""),
              onClick: () => {
                if (isReq) return;
                const stEl = abtn.querySelector(".choice-status");
                if (selectedAddons.has(a.label)) {
                  selectedAddons.delete(a.label);
                  abtn.classList.remove("active");
                  if (stEl) stEl.textContent = "กดเลือก";
                } else {
                  selectedAddons.add(a.label);
                  abtn.classList.add("active");
                  if (stEl) stEl.textContent = "เลือกอยู่";
                }
                refreshLineMessage();
              }
            },
            createEl("span", { className: "choice-num", textContent: "1" }),
            createEl(
              "span",
              { className: "choice-thumb" },
              createEl("img", { src: vis.img, alt: vis.title, loading: "lazy" })
            ),
            createEl(
              "span",
              { className: "choice-copy" },
              createEl("strong", { className: "choice-title", textContent: vis.title }),
              createEl("small", { className: "choice-desc", textContent: vis.desc })
            ),
            createEl(
              "span",
              { className: "choice-side" },
              createEl("span", { className: "choice-badge", textContent: vis.badge }),
              createEl("span", { className: "choice-status", textContent: isReq ? "บังคับติด" : "กดเลือก" })
            )
          );
          if (isReq) {
            abtn.disabled = true;
            abtn.setAttribute("aria-disabled", "true");
            abtn.title = "จำเป็นต้องติดตั้งสำหรับรถรุ่นนี้เพื่อป้องกันเข็มน้ำมันตก";
          }
          addonPillsWrap.appendChild(abtn);
        });
      }

      tankSelectorLabelEl = createEl("span", {
        className: "tank-selector-label",
        textContent: "เลือกรูปแบบถังแก๊สที่เหมาะกับรุ่นนี้ (เริ่มต้นถังแคปซูล 58 ลิตร · รวมใบวิศวกรรับรอง):"
      });
      tankHintEl = tankInfo.hint
        ? createEl("p", {
            className: "tank-selector-hint",
            textContent: tankInfo.hint
          })
        : null;

      resultBox.appendChild(
        createEl(
          "div",
          { className: "tank-selector" },
          tankSelectorLabelEl,
          tankHintEl,
          tankPillsWrap,
          addonPillsWrap
            ? createEl("span", {
                className: "tank-selector-label",
                style: "margin-top: 12px;",
                textContent: "อุปกรณ์เสริมเพิ่มเติม (เลือกเพิ่มได้):"
              })
            : null,
          addonPillsWrap
        )
      );
      syncUnderbodyGuardAddon();
      syncTankUiForSelectedKit();
    } else {
      selectedTankLabel = "";
    }

    // 5. Send to LINE / Call / Copy Box
    const copyBtn = createEl("button", {
      type: "button",
      className: "btn btn-outline btn-sm",
      textContent: "คัดลอกข้อความ",
      onClick: async () => {
        const msg = refreshLineMessage();
        try {
          await navigator.clipboard.writeText(msg);
          copyBtn.textContent = "คัดลอกเรียบร้อย!";
        } catch (_) {
          copyBtn.textContent = "คัดลอกไม่สำเร็จ";
        }
        setTimeout(() => { copyBtn.textContent = "คัดลอกข้อความ"; }, 2400);
      }
    });

    refreshLineMessage();

    const sendBox = createEl(
      "div",
      { className: "finder-send-box" },
      createEl(
        "div",
        { className: "msg-preview" },
        createEl("small", { textContent: "ข้อความที่จะส่งให้ร้านประเมินราคา:" }),
        msgStrong
      ),
      createEl(
        "div",
        { className: "send-actions" },
        lineBtn,
        createEl("a", {
          className: "btn btn-yellow btn-sm",
          href: "tel:0825389389",
          textContent: "โทร 082-538-9389"
        }),
        copyBtn
      )
    );

    resultBox.appendChild(sendBox);
  }

  /* ------------------------------------------------------------------------
     4. Interactive LPG Fuel Savings Calculator
     ------------------------------------------------------------------------ */
  const dailyKmInput = $("daily-km");
  const dailyKmVal = $("daily-km-val");
  const monthlySavingEl = $("monthly-saving");
  const yearlySavingEl = $("yearly-saving");
  const petrolCostEl = $("petrol-cost");
  const lpgCostEl = $("lpg-cost");
  let currentKml = 12;

  function updateSavingsCalc() {
    if (!dailyKmInput || !monthlySavingEl) return;
    const dailyKm = Number(dailyKmInput.value) || 60;
    const monthlyKm = dailyKm * 30;

    // Estimated reference prices: Gasohol ~36 THB/L, LPG ~16 THB/L (LPG volume ~1.12x petrol)
    const petrolPrice = 36;
    const lpgPrice = 16;
    const petrolMonthly = Math.round((monthlyKm / currentKml) * petrolPrice);
    const lpgMonthly = Math.round(((monthlyKm / currentKml) * 1.12) * lpgPrice);
    const savingMonthly = Math.max(0, petrolMonthly - lpgMonthly);
    const savingYearly = savingMonthly * 12;

    dailyKmVal.textContent = `${dailyKm} กม./วัน (~${monthlyKm.toLocaleString("th-TH")} กม./เดือน)`;
    monthlySavingEl.textContent = `฿${savingMonthly.toLocaleString("th-TH")} / เดือน`;
    yearlySavingEl.textContent = `คิดเป็นส่วนต่างราว ฿${savingYearly.toLocaleString("th-TH")} ต่อปี`;
    petrolCostEl.textContent = `~฿${petrolMonthly.toLocaleString("th-TH")}/เดือน`;
    lpgCostEl.textContent = `~฿${lpgMonthly.toLocaleString("th-TH")}/เดือน`;
  }

  if (dailyKmInput) {
    dailyKmInput.addEventListener("input", updateSavingsCalc);
    document.querySelectorAll("#car-size-pills [data-kml]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#car-size-pills [data-kml]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        currentKml = Number(btn.getAttribute("data-kml")) || 12;
        updateSavingsCalc();
      });
    });
    updateSavingsCalc();
  }

  /* ------------------------------------------------------------------------
     5. Gallery Filter & Lightbox Modal (with Prev/Next Navigation)
     ------------------------------------------------------------------------ */
  const filterBtns = document.querySelectorAll("#gallery-filters [data-filter]");
  const galleryItems = Array.from(document.querySelectorAll("#gallery-grid .gallery-item"));
  const galleryCountEl = $("gallery-visible-count");

  function updateGalleryCount() {
    if (!galleryCountEl) return;
    const shown = galleryItems.filter((item) => !item.hidden).length;
    galleryCountEl.textContent = `แสดง ${shown} จากทั้งหมด ${galleryItems.length} ผลงาน`;
  }
  updateGalleryCount();

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const filter = btn.getAttribute("data-filter");
      galleryItems.forEach((item) => {
        const match = filter === "all" || item.getAttribute("data-cat") === filter;
        item.hidden = !match;
      });
      updateGalleryCount();
    });
  });

  const lightbox = $("lightbox");
  const lbImg = $("lightbox-img");
  const lbTitle = $("lightbox-title");
  const lbDesc = $("lightbox-desc");
  const lbClose = $("lightbox-close");
  const lbPrev = $("lb-prev");
  const lbNext = $("lb-next");
  let activeLbIndex = 0;

  function getVisibleGalleryItems() {
    return galleryItems.filter((item) => !item.hidden);
  }

  function showLightboxAt(index) {
    const visible = getVisibleGalleryItems();
    if (!visible.length || !lightbox || !lbImg) return;
    activeLbIndex = (index + visible.length) % visible.length;
    const item = visible[activeLbIndex];
    const img = item.querySelector("img");
    const title = item.querySelector("strong");
    const desc = item.querySelector("p");
    lbImg.src = img ? img.src : "";
    lbImg.alt = img ? img.alt : "";
    lbTitle.textContent = title ? title.textContent : "";
    lbDesc.textContent = desc ? desc.textContent : "";
    lightbox.classList.add("open");
  }

  function closeLightbox() {
    if (lightbox) lightbox.classList.remove("open");
  }

  galleryItems.forEach((item) => {
    item.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      const visible = getVisibleGalleryItems();
      showLightboxAt(Math.max(0, visible.indexOf(item)));
    });
    item.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const visible = getVisibleGalleryItems();
        showLightboxAt(Math.max(0, visible.indexOf(item)));
      }
    });
  });

  if (lbPrev) lbPrev.addEventListener("click", () => showLightboxAt(activeLbIndex - 1));
  if (lbNext) lbNext.addEventListener("click", () => showLightboxAt(activeLbIndex + 1));
  if (lbClose) lbClose.addEventListener("click", closeLightbox);
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (!lightbox || !lightbox.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") showLightboxAt(activeLbIndex - 1);
    if (e.key === "ArrowRight") showLightboxAt(activeLbIndex + 1);
  });
})();
