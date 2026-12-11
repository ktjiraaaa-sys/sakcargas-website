(function () {
  "use strict";

  const BOOKING_API_URL = "https://script.google.com/macros/s/AKfycbxq8Rss0d70P7Biv7KpggXbCsDwpCDsCX3BeEP_OEIboBHggSJ-wT9JtRW0wRnUs6_2Fg/exec";
  const FALLBACK_CALENDAR_URL =
    "https://calendar.google.com/calendar/appointments/schedules/AcZssZ07y7356thbDjMZmYa9SqUbQ8E2RHYZIiICg_HfR4z7u6CV0_CIAGEfPw-iyhO_3MY3G19Auuvt";
  const LINE_OA_DIRECT_URL = "https://line.me/R/ti/p/@scg11";

  const SERVICES = [
    "ติดตั้งแก๊ส LPG",
    "จูน–ซ่อมแก๊ส LPG",
    "เช็กเครื่องยนต์–ไฟโชว์",
    "ช่วงล่าง–เบรค",
    "แอร์–ไดนาโม",
    "ซ่อมทั่วไป",
  ];

  const root = document.getElementById("sakcargas-booking-app");
  if (!root) return;

  const isConfigured =
    typeof BOOKING_API_URL === "string" &&
    BOOKING_API_URL.startsWith("https://script.google.com/");

  const state = {
    days: [],
    selectedDate: "",
    selectedTime: "",
    selectedService: SERVICES[0],
    loading: true,
    submitting: false,
    error: "",
    submitted: null,
  };

  function escapeHtml(str) {
    return String(str || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function renderFallback(reasonText) {
    root.innerHTML =
      '<div class="booking-fallback">' +
      '  <div>' +
      '    <span class="booking-kicker">จองคิวออนไลน์</span>' +
      '    <h3>เปิดปฏิทินนัดคิวออนไลน์ของอู่ศักดิ์คาร์แก๊ส</h3>' +
      '    <p>' + escapeHtml(reasonText) + "</p>" +
      "  </div>" +
      '  <div class="cta-band-actions">' +
      '    <a href="' + FALLBACK_CALENDAR_URL + '" target="_blank" rel="noopener" class="btn btn-crimson">จองคิวผ่าน Google Calendar</a>' +
      '    <a href="' + LINE_OA_DIRECT_URL + '" target="_blank" rel="noopener" class="btn btn-white">ทักแชต LINE @scg11</a>' +
      "  </div>" +
      "</div>";
  }

  async function loadAvailability() {
    if (!isConfigured) {
      renderFallback("กำลังเชื่อมต่อปฏิทินร้าน หรือเลือกจองผ่าน Google Calendar และยืนยันคิวใน LINE @scg11 ได้ทันที");
      return;
    }

    state.loading = true;
    state.error = "";
    render();

    try {
      const url = BOOKING_API_URL + "?action=availability&days=14&_t=" + Date.now();
      const resp = await fetch(url, { method: "GET" });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      const data = await resp.json();
      if (!data || !data.ok || !Array.isArray(data.days)) {
        throw new Error((data && data.message) || "โหลดตารางคิวไม่สำเร็จ");
      }

      state.days = data.days;
      const validDay =
        state.days.find(function (d) {
          return d.iso === state.selectedDate && !d.isSunday && d.slots.some(function (s) { return s.available; });
        }) ||
        state.days.find(function (d) {
          return !d.isSunday && d.slots.some(function (s) { return s.available; });
        }) ||
        state.days.find(function (d) {
          return !d.isSunday;
        });

      state.selectedDate = validDay ? validDay.iso : "";
      if (validDay) {
        const stillFree = validDay.slots.find(function (s) {
          return s.time === state.selectedTime && s.available;
        });
        const firstFree = validDay.slots.find(function (s) {
          return s.available;
        });
        state.selectedTime = stillFree ? stillFree.time : firstFree ? firstFree.time : "";
      } else {
        state.selectedTime = "";
      }

      state.loading = false;
      render();
    } catch (err) {
      state.loading = false;
      renderFallback("โหลดตารางคิวไม่สำเร็จชั่วคราว สามารถจองผ่าน Google Calendar หรือทัก LINE @scg11 ได้โดยตรงครับ");
    }
  }

  function buildDayGridHtml() {
    return state.days
      .map(function (d) {
        const freeCount = d.slots.filter(function (s) { return s.available; }).length;
        const parts = d.label.split(" ");
        const dayName = parts[0] || "";
        const dayNum = parts[1] || "";
        const monthName = parts[2] || "";
        const active = d.iso === state.selectedDate;
        const disabled = d.isSunday || freeCount === 0;
        const cls = [
          "booking-day-btn",
          active ? "is-active" : "",
          d.isSunday ? "is-sunday" : "",
          !d.isSunday && freeCount === 0 ? "is-full" : "",
        ]
          .filter(Boolean)
          .join(" ");

        const statusText = d.isSunday
          ? "หยุดอาทิตย์"
          : freeCount === 0
          ? "เต็มแล้ว"
          : "ว่าง " + freeCount + " รอบ";

        return (
          '<button type="button" class="' + cls + '" data-date="' + escapeHtml(d.iso) + '"' +
          (disabled && d.isSunday ? " disabled" : "") +
          ">" +
          '<span class="booking-day-top">' + escapeHtml(dayName + " " + monthName) + "</span>" +
          '<strong class="booking-day-num">' + escapeHtml(dayNum) + "</strong>" +
          '<span class="booking-day-sub">' + escapeHtml(statusText) + "</span>" +
          "</button>"
        );
      })
      .join("");
  }

  function buildTimeGridHtml(dayObj) {
    if (!dayObj) return "";
    return dayObj.slots
      .map(function (s) {
        const active = s.available && s.time === state.selectedTime;
        const cls = [
          "booking-time-btn",
          active ? "is-active" : "",
          !s.available ? "is-disabled" : "",
        ]
          .filter(Boolean)
          .join(" ");

        let sub = "ว่าง";
        if (!s.available) {
          if (s.reason === "too_soon") sub = "ต้องจองล่วงหน้า 4 ชม.";
          else if (s.reason === "closed") sub = "วันหยุด";
          else sub = "ไม่ว่าง";
        }

        return (
          '<button type="button" class="' + cls + '" data-time="' + escapeHtml(s.time) + '"' +
          (!s.available ? " disabled" : "") +
          ">" +
          "<strong>" + escapeHtml(s.time) + " น.</strong>" +
          "<span>" + escapeHtml(sub) + "</span>" +
          "</button>"
        );
      })
      .join("");
  }

  function buildServiceChipsHtml() {
    return SERVICES.map(function (srv) {
      const active = srv === state.selectedService;
      return (
        '<button type="button" class="booking-chip' + (active ? " is-active" : "") + '" data-service="' + escapeHtml(srv) + '">' +
        escapeHtml(srv) +
        "</button>"
      );
    }).join("");
  }

  function renderSuccessView(res) {
    root.innerHTML =
      '<div class="booking-success">' +
      '  <div class="booking-success-head">' +
      '    <span class="booking-kicker is-green">บันทึกคิวชั่วคราวแล้ว · รอยืนยันทาง LINE OA</span>' +
      '    <h3>รหัสคิว ' + escapeHtml(res.bookingId) + " — กรุณากดยืนยันใน LINE OA ภายใน " + escapeHtml(res.expireMinutes) + " นาที</h3>" +
      "    <p>คิวของท่านวัน <strong>" + escapeHtml(res.thaiDate) + " เวลา " + escapeHtml(res.time) + " น.</strong> ถูกจองชั่วคราวถึงเวลา <strong>" + escapeHtml(res.expireAtText) + "</strong> หากไม่กดส่งข้อความยืนยันใน LINE OA ระบบจะยกเลิกคิวอัตโนมัติทันที</p>" +
      "  </div>" +
      '  <pre class="booking-line-preview">' + escapeHtml(res.lineMessage) + "</pre>" +
      '  <div class="booking-success-actions">' +
      '    <a href="' + escapeHtml(res.lineUrl) + '" data-line-msg="' + escapeHtml(res.lineMessage || "") + '" target="_blank" rel="noopener" class="btn btn-line">เปิด LINE OA @scg11 ยืนยันคิวทันที</a>' +
      '    <button type="button" id="bk-copy-btn" class="btn btn-outline">คัดลอกข้อความ</button>' +
      '    <button type="button" id="bk-new-btn" class="btn btn-outline">จองคิวอื่นเพิ่ม</button>' +
      "  </div>" +
      "</div>";

    const copyBtn = document.getElementById("bk-copy-btn");
    if (copyBtn) {
      copyBtn.addEventListener("click", async function () {
        try {
          await navigator.clipboard.writeText(res.lineMessage);
          copyBtn.textContent = "คัดลอกแล้ว";
          setTimeout(function () { copyBtn.textContent = "คัดลอกข้อความ"; }, 1800);
        } catch (e) {
          copyBtn.textContent = "คัดลอกไม่สำเร็จ";
        }
      });
    }

    const newBtn = document.getElementById("bk-new-btn");
    if (newBtn) {
      newBtn.addEventListener("click", function () {
        state.submitted = null;
        loadAvailability();
      });
    }
  }

  function render() {
    if (state.submitted) {
      renderSuccessView(state.submitted);
      return;
    }

    if (state.loading) {
      root.innerHTML =
        '<div class="booking-loading">' +
        '  <div class="booking-spinner" aria-hidden="true"></div>' +
        "  <p>กำลังดึงตารางคิวว่างล่าสุดจาก Google Calendar ของอู่...</p>" +
        "</div>";
      return;
    }

    const currentDay = state.days.find(function (d) { return d.iso === state.selectedDate; });
    const prevName = (document.getElementById("bk-name") && document.getElementById("bk-name").value) || "";
    const prevPhone = (document.getElementById("bk-phone") && document.getElementById("bk-phone").value) || "";
    const prevCar = (document.getElementById("bk-car") && document.getElementById("bk-car").value) || "";
    const prevPlate = (document.getElementById("bk-plate") && document.getElementById("bk-plate").value) || "";
    const prevNote = (document.getElementById("bk-note") && document.getElementById("bk-note").value) || "";
    const prevAgree = !!(document.getElementById("bk-agree") && document.getElementById("bk-agree").checked);

    root.innerHTML =
      '<div class="booking-head">' +
      "  <div>" +
      '    <span class="booking-kicker">Sakcargas Real-Time Booking</span>' +
      "    <h3>จองคิวเข้าอู่ล่วงหน้า (เชื่อมปฏิทินอู่ + ยืนยันทาง LINE OA @scg11)</h3>" +
      "  </div>" +
      '  <div class="booking-meta">จันทร์–เสาร์ 08:00–17:00 น. · พักเที่ยง 12:00–13:00 น. · รับรอบละ 1 คัน</div>' +
      "</div>" +
      '<form id="bk-form" class="booking-form" novalidate>' +
      '  <div class="booking-block">' +
      '    <div class="booking-label-row">' +
      '      <label class="booking-label">1. เลือกวันนัดหมาย <span class="req">*</span></label>' +
      '      <span class="booking-hint">เปิดจองล่วงหน้า 14 วัน (หยุดวันอาทิตย์)</span>' +
      "    </div>" +
      '    <div class="booking-day-grid">' + buildDayGridHtml() + "</div>" +
      "  </div>" +
      '  <div class="booking-block">' +
      '    <div class="booking-label-row">' +
      '      <label class="booking-label">2. เลือกเวลารอบ 1 ชม. <span class="req">*</span></label>' +
      '      <span class="booking-hint is-accent">' + escapeHtml(currentDay ? currentDay.label : "") + " · เว้นพักเที่ยง 12:00–13:00 น.</span>" +
      "    </div>" +
      '    <div class="booking-time-grid">' + buildTimeGridHtml(currentDay) + "</div>" +
      "  </div>" +
      '  <div class="booking-block">' +
      '    <label class="booking-label">3. ข้อมูลลูกค้าและรถ</label>' +
      '    <div class="booking-fields">' +
      '      <div class="booking-field">' +
      '        <label for="bk-name">ชื่อ–นามสกุล หรือชื่อเล่น <span class="req">*</span></label>' +
      '        <input id="bk-name" type="text" required placeholder="เช่น คุณสมชาย" value="' + escapeHtml(prevName) + '" />' +
      "      </div>" +
      '      <div class="booking-field">' +
      '        <label for="bk-phone">เบอร์โทรศัพท์ <span class="req">*</span></label>' +
      '        <input id="bk-phone" type="tel" required placeholder="เช่น 081-234-5678" value="' + escapeHtml(prevPhone) + '" />' +
      "      </div>" +
      '      <div class="booking-field">' +
      '        <label for="bk-car">รุ่นรถ &amp; ปีรถ <span class="req">*</span></label>' +
      '        <input id="bk-car" type="text" required placeholder="เช่น Toyota Camry 2012" value="' + escapeHtml(prevCar) + '" />' +
      "      </div>" +
      '      <div class="booking-field">' +
      '        <label for="bk-plate">ป้ายทะเบียนรถ <span class="req">*</span></label>' +
      '        <input id="bk-plate" type="text" required placeholder="เช่น กก 1234 ปทุมธานี" value="' + escapeHtml(prevPlate) + '" />' +
      "      </div>" +
      '      <div class="booking-field is-full">' +
      '        <span class="booking-sub-label">บริการที่ต้องการ <span class="req">*</span></span>' +
      '        <div class="booking-chips">' + buildServiceChipsHtml() + "</div>" +
      "      </div>" +
      '      <div class="booking-field is-full">' +
      '        <label for="bk-note">อาการเบื้องต้น / หมายเหตุเพิ่มเติม (ถ้ามี)</label>' +
      '        <textarea id="bk-note" rows="2" placeholder="เช่น รอบเดินเบาสั่น หรือสอบถามติดตั้งถังโดนัท 42 ลิตร">' + escapeHtml(prevNote) + "</textarea>" +
      "      </div>" +
      "    </div>" +
      "  </div>" +
      '  <div class="booking-notice">' +
      '    <strong>สำคัญ: เงื่อนไขการยืนยันคิวผ่าน LINE OA (@scg11)</strong>' +
      "    <p>หลังกดปุ่มตกลง ระบบจะพาไปที่แชต LINE OA <strong>@scg11</strong> พร้อมข้อความนัดหมาย กรุณากดส่งเพื่อยืนยันคิวภายใน <strong>30 นาที</strong> หากไม่ยืนยันใน LINE OA ระบบจะยกเลิกคิวอัตโนมัติ (ถือเป็นโมฆะ) และทางอู่ขอสงวนสิทธิ์ยกเลิกหรือเปลี่ยนแปลงคิวได้ทุกเมื่อ</p>" +
      '    <label class="booking-agree">' +
      '      <input id="bk-agree" type="checkbox"' + (prevAgree ? " checked" : "") + " />" +
      "      <span>รับทราบเงื่อนไข และพร้อมกดยืนยันคิวต่อใน LINE OA @scg11 ภายใน 30 นาที</span>" +
      "    </label>" +
      "  </div>" +
      (state.error ? '<div class="booking-error" role="alert">' + escapeHtml(state.error) + "</div>" : "") +
      '  <div class="booking-submit-row">' +
      '    <button id="bk-submit" type="submit" class="btn btn-crimson booking-submit-btn"' + (state.submitting ? " disabled" : "") + ">" +
      (state.submitting ? "กำลังบันทึกคิวและเตรียมลิงก์ LINE OA..." : "ตกลง &amp; เปิด LINE OA (@scg11) เพื่อยืนยันคิว") +
      "</button>" +
      "  </div>" +
      "</form>";

    bindEvents();
  }

  function bindEvents() {
    root.querySelectorAll("[data-date]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const iso = btn.getAttribute("data-date");
        const dayObj = state.days.find(function (d) { return d.iso === iso; });
        if (!dayObj || dayObj.isSunday) return;
        state.selectedDate = iso;
        const firstFree = dayObj.slots.find(function (s) { return s.available; });
        state.selectedTime = firstFree ? firstFree.time : "";
        state.error = "";
        render();
      });
    });

    root.querySelectorAll("[data-time]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.selectedTime = btn.getAttribute("data-time") || "";
        state.error = "";
        render();
      });
    });

    root.querySelectorAll("[data-service]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.selectedService = btn.getAttribute("data-service") || SERVICES[0];
        render();
      });
    });

    const form = document.getElementById("bk-form");
    if (form) {
      form.addEventListener("submit", handleSubmit);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (state.submitting) return;

    const name = (document.getElementById("bk-name").value || "").trim();
    const phone = (document.getElementById("bk-phone").value || "").trim();
    const car = (document.getElementById("bk-car").value || "").trim();
    const plate = (document.getElementById("bk-plate").value || "").trim();
    const note = (document.getElementById("bk-note").value || "").trim();
    const agreed = document.getElementById("bk-agree").checked;

    if (!state.selectedDate || !state.selectedTime) {
      state.error = "กรุณาเลือกวันและช่วงเวลาที่ยังว่าง";
      render();
      return;
    }
    if (!name || !phone || !car || !plate) {
      state.error = "กรุณากรอกชื่อ เบอร์โทรศัพท์ รุ่นรถ และป้ายทะเบียนรถให้ครบถ้วน";
      render();
      return;
    }
    if (!agreed) {
      state.error = "กรุณาติ๊กยอมรับเงื่อนไขการยืนยันคิวใน LINE OA ภายใน 30 นาที";
      render();
      return;
    }

    state.submitting = true;
    state.error = "";
    render();

    try {
      const resp = await fetch(BOOKING_API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          date: state.selectedDate,
          time: state.selectedTime,
          name: name,
          phone: phone,
          car: car + " (ทะเบียน " + plate + ")",
          plate: plate,
          service: state.selectedService,
          note: note,
        }),
      });
      const res = await resp.json();
      state.submitting = false;

      if (!res || !res.ok) {
        state.error = (res && res.message) || "ไม่สามารถบันทึกคิวได้ กรุณาลองใหม่อีกครั้ง";
        if (res && res.code === "SLOT_TAKEN") {
          await loadAvailability();
          return;
        }
        render();
        return;
      }

      state.submitted = res;
      render();

      setTimeout(function () {
        if (!res.lineUrl) return;
        if (window.SAKCARGAS_LINE && typeof window.SAKCARGAS_LINE.openOrNavigate === "function") {
          window.SAKCARGAS_LINE.openOrNavigate(res.lineUrl, res.lineMessage || "");
        } else {
          window.location.href = res.lineUrl;
        }
      }, 600);
    } catch (err) {
      state.submitting = false;
      state.error = "เกิดข้อผิดพลาดในการเชื่อมต่อระบบจอง กรุณาลองใหม่หรือทัก LINE @scg11 โดยตรง";
      render();
    }
  }

  loadAvailability();
})();
