/**
 * Shared Site Layout (Top Status Strip, Header, Mobile Drawer, Footer, Mobile Dock)
 * Single source of truth across all 8 pages of Sakcargas Autoservice.
 */
(function () {
  "use strict";

  const SITE = {
    brandName: "อู่ศักดิ์คาร์แก๊ส",
    brandSub: "ออโต้เซอร์วิส · ปทุมธานี",
    logoSrc: "assets/img/sakcargas-logo.jpg?v=15",
    phoneDisplay: "082-538-9389",
    phoneHref: "tel:0825389389",
    phoneBackup1: "084-990-3178",
    phoneBackup2: "097-071-6644",
    lineId: "@scg11",
    lineHref: "https://line.me/R/ti/p/@scg11",
    lineQrSrc: "assets/img/line-qr.png",
    bookingHref:
      "https://calendar.google.com/calendar/appointments/schedules/AcZssZ07y7356thbDjMZmYa9SqUbQ8E2RHYZIiICg_HfR4z7u6CV0_CIAGEfPw-iyhO_3MY3G19Auuvt",
    mapsHref: "https://maps.google.com/?cid=15156846580306405450",
    reviewHref: "https://search.google.com/local/writereview?placeid=ChIJGfjl3sqA4jARSuhBDqnvV9I",
    facebookHref: "https://www.facebook.com/sakcargas",
    address: "6 ซอยเทศบาล 2 ต.สามโคก อ.สามโคก จ.ปทุมธานี 12160",
    hours: "เปิด จ.–ส. 08:00–17:00 น. (หยุดอาทิตย์)",
    nav: [
      { href: "index.html", label: "หน้าแรก" },
      { href: "picker.html", label: "เช็กชุดแก๊ส" },
      { href: "lpg.html", label: "ชุดอุปกรณ์แก๊ส" },
      { href: "repair.html", label: "บริการซ่อมรถ" },
      { href: "gallery.html", label: "ผลงานจริง" },
      { href: "about.html", label: "เกี่ยวกับเรา" },
      { href: "contact.html", label: "นัดคิว & ติดต่อ" }
    ]
  };

  window.SAKCARGAS_SITE = SITE;

  window.renderSiteHeader = function renderSiteHeader(activeHref) {
    const root = document.getElementById("site-header-root");
    if (!root) return;

    const current = activeHref || "index.html";
    const navHtml = SITE.nav
      .map((item) => {
        const isActive = item.href === current;
        return `<a href="${item.href}" class="${isActive ? "active" : ""}"${isActive ? ' aria-current="page"' : ""}>${item.label}</a>`;
      })
      .join("");

    root.innerHTML = `
      <div class="top-strip">
        <div class="container top-strip-inner">
          <div class="top-strip-left">
            <span class="status-pill" id="shop-status" aria-live="polite">
              <span class="status-dot"></span>
              <span id="shop-status-text">กำลังตรวจสอบเวลาเปิดร้าน...</span>
            </span>
            <span class="top-strip-addr">ต.สามโคก อ.สามโคก จ.ปทุมธานี · ประสบการณ์กว่า 20 ปี</span>
          </div>
          <div class="top-strip-right">
            <span>${SITE.hours}</span>
          </div>
        </div>
      </div>

      <header class="site-header">
        <div class="container header-inner">
          <a href="index.html" class="brand" aria-label="${SITE.brandName} หน้าแรก">
            <img class="brand-mark" src="${SITE.logoSrc}" alt="โลโก้ อู่ศักดิ์คาร์แก๊ส" width="46" height="46" />
            <span class="brand-copy">
              <span class="brand-name">${SITE.brandName}</span>
              <span class="brand-tag">${SITE.brandSub}</span>
            </span>
          </a>

          <nav class="nav-links" aria-label="เมนูหลัก">
            ${navHtml}
          </nav>

          <div class="header-actions">
            <a href="${SITE.lineHref}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">LINE ${SITE.lineId}</a>
            <a href="${SITE.phoneHref}" class="btn btn-crimson btn-sm">โทร ${SITE.phoneDisplay}</a>
            <button type="button" class="menu-toggle" id="menu-toggle" aria-expanded="false" aria-controls="mobile-drawer" aria-label="เปิดเมนูนำทาง">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
          </div>
        </div>

        <div class="mobile-drawer" id="mobile-drawer" aria-label="เมนูมือถือ">
          <nav>${navHtml}</nav>
          <div class="mobile-drawer-actions">
            <a href="${SITE.lineHref}" target="_blank" rel="noopener" class="btn btn-line btn-sm">LINE ${SITE.lineId}</a>
            <a href="${SITE.phoneHref}" class="btn btn-crimson btn-sm">โทร ${SITE.phoneDisplay}</a>
          </div>
        </div>
      </header>
    `;

    const menuBtn = document.getElementById("menu-toggle");
    const drawer = document.getElementById("mobile-drawer");
    if (menuBtn && drawer) {
      menuBtn.addEventListener("click", () => {
        const open = drawer.classList.toggle("open");
        menuBtn.setAttribute("aria-expanded", String(open));
      });
      drawer.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          drawer.classList.remove("open");
          menuBtn.setAttribute("aria-expanded", "false");
        });
      });
    }
  };

  window.renderSiteFooter = function renderSiteFooter() {
    const root = document.getElementById("site-footer-root");
    if (!root) return;

    root.innerHTML = `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div class="footer-about">
              <div class="footer-brand">
                <img class="footer-logo" src="${SITE.logoSrc}" alt="โลโก้ อู่ศักดิ์คาร์แก๊ส" width="42" height="42" />
                <div>
                  <strong>${SITE.brandName}</strong>
                  <span>${SITE.brandSub}</span>
                </div>
              </div>
              <p class="footer-desc">
                ศูนย์ติดตั้งแก๊ส LPG มาตรฐาน (EuropeGAS, KME NEVO-SKY &amp; AEB MP48) และอู่ซ่อมบำรุงรถยนต์ครบวงจร
                ซื่อสัตย์ อะไหล่แท้ ตรงปก จบทุกอาการ
              </p>
            </div>

            <div class="footer-col">
              <h4>บริการและระบบแก๊ส</h4>
              <a href="picker.html">เช็กรุ่นรถ &amp; จัดสเปกแก๊ส (416 รุ่น)</a>
              <a href="picker.html#calculator">คำนวณความคุ้มค่าติดแก๊ส LPG</a>
              <a href="lpg.html">ชุดอุปกรณ์ EuropeGAS, KME &amp; AEB</a>
              <a href="repair.html">บริการซ่อมเครื่อง–เกียร์–ช่วงล่าง</a>
            </div>

            <div class="footer-col">
              <h4>ข้อมูลสำหรับลูกค้า</h4>
              <a href="about.html">เกี่ยวกับเรา &amp; ผู้ก่อตั้งอู่</a>
              <a href="gallery.html">รวมภาพผลงานจริงจากหน้าอู่</a>
              <a href="lpg.html#compare">ตารางเทียบ 3 แบรนด์แก๊ส (EG / KME / AEB)</a>
              <a href="contact.html#faq">คำถามที่พบบ่อย &amp; รีวิว Google 4.7 ★</a>
              <a href="contact.html#booking">จองคิวออนไลน์ Google Calendar</a>
              <a href="privacy.html">นโยบายความเป็นส่วนตัว</a>
            </div>

            <div class="footer-col">
              <h4>ติดต่อและนำทาง</h4>
              <a href="${SITE.phoneHref}">โทร ${SITE.phoneDisplay}</a>
              <a href="${SITE.lineHref}" target="_blank" rel="noopener">LINE Official: ${SITE.lineId}</a>
              <a href="${SITE.mapsHref}" target="_blank" rel="noopener">นำทาง Google Map อู่ศักดิ์คาร์แก๊ส</a>
              <a href="${SITE.facebookHref}" target="_blank" rel="noopener">Facebook: อู่ศักดิ์คาร์แก๊ส</a>
            </div>
          </div>

          <div class="footer-bottom">
            <span>© อู่ศักดิ์คาร์แก๊ส ออโต้เซอร์วิส · ${SITE.address}</span>
            <span>โทร ${SITE.phoneDisplay} · ${SITE.hours}</span>
            <span><a href="privacy.html">นโยบายความเป็นส่วนตัว</a> · <a href="privacy.html#data-deletion">ขอลบข้อมูล</a></span>
          </div>
        </div>
      </footer>

      <nav class="mobile-dock" aria-label="เมนูลัดติดต่อด่วน">
        <a href="${SITE.phoneHref}" class="btn btn-crimson">โทรเลย</a>
        <a href="${SITE.lineHref}" target="_blank" rel="noopener" class="btn btn-line">LINE ${SITE.lineId}</a>
        <a href="contact.html#booking" class="btn btn-outline">นัดคิว</a>
      </nav>
    `;
  };

  function isMobileLineClient() {
    return /Android|iPhone|iPad|iPod|Line/i.test(navigator.userAgent || "");
  }

  function extractOaMessageText(urlStr) {
    if (!urlStr) return "";
    try {
      const u = new URL(urlStr, window.location.origin);
      if (u.search && u.search.length > 1) {
        return decodeURIComponent(u.search.slice(1)).trim();
      }
      const m = u.pathname.match(/\/R\/oaMessage\/[^/]+\/(.+)$/i);
      if (m && m[1]) {
        return decodeURIComponent(m[1]).trim();
      }
    } catch (_) {
      const qIdx = String(urlStr).indexOf("?");
      if (qIdx !== -1) {
        const raw = String(urlStr).slice(qIdx + 1);
        try {
          return decodeURIComponent(raw).trim();
        } catch (__) {
          return raw.trim();
        }
      }
    }
    return "";
  }

  let lineModalEl = null;
  let lineModalLastTrigger = null;

  function closeLineDesktopModal() {
    if (!lineModalEl) return;
    lineModalEl.classList.remove("open");
    if (!document.querySelector(".price-alert-modal.open")) {
      document.body.style.overflow = "";
    }
    if (lineModalLastTrigger && typeof lineModalLastTrigger.focus === "function") {
      lineModalLastTrigger.focus();
    }
    lineModalLastTrigger = null;
  }

  function ensureLineDesktopModal() {
    if (lineModalEl) return lineModalEl;

    const modal = document.createElement("div");
    modal.id = "line-desktop-modal";
    modal.className = "line-qr-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "line-qr-title");
    modal.innerHTML = `
      <div class="line-qr-dialog">
        <div class="line-qr-head">
          <div>
            <span class="line-qr-kicker">LINE Official ${SITE.lineId} · สำหรับคอมพิวเตอร์</span>
            <h3 id="line-qr-title">สแกน QR Code เพื่อทักแชต LINE ${SITE.lineId}</h3>
          </div>
          <button type="button" class="line-qr-close" aria-label="ปิดหน้าต่าง LINE QR">×</button>
        </div>
        <div class="line-qr-body">
          <div class="line-qr-grid">
            <div class="line-qr-card">
              <img src="${SITE.lineQrSrc}" alt="QR Code LINE Official ${SITE.lineId} อู่ศักดิ์คาร์แก๊ส" width="180" height="180" />
              <strong class="line-qr-id">${SITE.lineId}</strong>
              <span class="line-qr-caption">เปิดแอป LINE บนมือถือแล้วสแกน</span>
            </div>
            <div class="line-qr-info">
              <p class="line-qr-tip">เปิดจากคอมพิวเตอร์: กดคัดลอกข้อความด้านล่างแล้วส่งใน LINE ${SITE.lineId} ได้ทันทีครับ</p>
              <div class="line-qr-msg-wrap">
                <span class="line-qr-msg-label">ข้อความที่เตรียมไว้ส่งให้ช่าง:</span>
                <pre class="line-qr-msg"></pre>
              </div>
              <div class="line-qr-actions">
                <button type="button" class="btn btn-crimson btn-sm" id="line-qr-copy-btn">คัดลอกข้อความ</button>
                <a href="${SITE.lineHref}" target="_blank" rel="noopener" class="btn btn-line btn-sm">เปิดหน้า LINE ${SITE.lineId} ↗</a>
                <a href="${SITE.phoneHref}" class="btn btn-outline btn-sm">โทร ${SITE.phoneDisplay}</a>
                <button type="button" class="btn btn-outline btn-sm" id="line-qr-dismiss-btn">ปิด</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    const closeTopBtn = modal.querySelector(".line-qr-close");
    const dismissBtn = modal.querySelector("#line-qr-dismiss-btn");
    const copyBtn = modal.querySelector("#line-qr-copy-btn");
    const msgWrap = modal.querySelector(".line-qr-msg-wrap");
    const msgEl = modal.querySelector(".line-qr-msg");

    closeTopBtn.addEventListener("click", closeLineDesktopModal);
    dismissBtn.addEventListener("click", closeLineDesktopModal);
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeLineDesktopModal();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && modal.classList.contains("open")) {
        e.stopImmediatePropagation();
        closeLineDesktopModal();
      }
    }, true);

    modal._refs = { closeTopBtn, copyBtn, msgWrap, msgEl };
    document.body.appendChild(modal);
    lineModalEl = modal;
    return modal;
  }

  function openLineDesktopModal(message, triggerEl) {
    const modal = ensureLineDesktopModal();
    const { closeTopBtn, copyBtn, msgWrap, msgEl } = modal._refs;
    const cleanMsg = String(message || "").trim();
    lineModalLastTrigger = triggerEl || null;

    if (cleanMsg) {
      msgEl.textContent = cleanMsg;
      msgWrap.hidden = false;
      copyBtn.hidden = false;
      copyBtn.textContent = "คัดลอกข้อความ";
      copyBtn.onclick = async function () {
        try {
          await navigator.clipboard.writeText(cleanMsg);
          copyBtn.textContent = "คัดลอกแล้ว!";
        } catch (_) {
          copyBtn.textContent = "คัดลอกไม่สำเร็จ";
        }
        setTimeout(function () {
          copyBtn.textContent = "คัดลอกข้อความ";
        }, 2200);
      };
    } else {
      msgEl.textContent = "";
      msgWrap.hidden = true;
      copyBtn.hidden = true;
      copyBtn.onclick = null;
    }

    modal.classList.add("open");
    document.body.style.overflow = "hidden";
    closeTopBtn.focus();
  }

  window.SAKCARGAS_LINE = {
    isMobile: isMobileLineClient,
    extractMessage: extractOaMessageText,
    openDesktopQrModal: openLineDesktopModal,
    openOrNavigate: function (lineUrl, fallbackMessage, triggerEl) {
      if (isMobileLineClient()) {
        window.location.href = lineUrl;
      } else {
        openLineDesktopModal(fallbackMessage || extractOaMessageText(lineUrl), triggerEl);
      }
    }
  };

  document.addEventListener("click", function (e) {
    if (isMobileLineClient()) return;
    const target = e.target;
    const anchor = target && typeof target.closest === "function"
      ? target.closest('a[href*="line.me/R/oaMessage/"]')
      : null;
    if (!anchor) return;
    e.preventDefault();
    const msg = anchor.getAttribute("data-line-msg") || extractOaMessageText(anchor.href);
    openLineDesktopModal(msg, anchor);
  });
})();
