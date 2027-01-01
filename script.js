const apiBaseUrlMeta = document.querySelector('meta[name="api-base-url"]');
const apiBaseUrl = apiBaseUrlMeta
  ? apiBaseUrlMeta.content.trim().replace(/\/+$/, "")
  : "";
const apiUrl = (path) => `${apiBaseUrl}${path}`;

const countdownDate = new Date("2027-05-28T07:30:00+07:00").getTime();

function updateCountdown() {
  const now = Date.now();
  const distance = countdownDate - now;

  if (distance <= 0) {
    const countdown = document.querySelector(".countdown");
    countdown.classList.add("countdown--complete");
    countdown.replaceChildren();

    const message = document.createElement("div");
    message.className = "countdown__message";
    const heading = document.createElement("strong");
    heading.textContent = "Hari bahagia kami telah berlangsung";
    const detail = document.createElement("span");
    detail.textContent = "Terima kasih atas doa dan perhatian Anda.";
    message.append(heading, detail);
    countdown.append(message);
    return;
  }

  const day = 1000 * 60 * 60 * 24;
  const hour = 1000 * 60 * 60;
  const minute = 1000 * 60;

  document.getElementById("days").textContent = Math.floor(distance / day);
  document.getElementById("hours").textContent = Math.floor((distance % day) / hour);
  document.getElementById("minutes").textContent = Math.floor((distance % hour) / minute);
  document.getElementById("seconds").textContent = Math.floor((distance % minute) / 1000);
}

updateCountdown();
setInterval(updateCountdown, 1000);

const toggle = document.querySelector(".nav__toggle");
const links = document.querySelector(".nav__links");

toggle.addEventListener("click", () => {
  const open = links.classList.toggle("open");
  toggle.setAttribute("aria-expanded", String(open));
});

links.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    links.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  });
});

const welcomeScreen = document.getElementById("welcome-screen");
const enterButton = document.getElementById("enter-invitation");
const backgroundMusic = document.getElementById("background-music");
backgroundMusic.volume = 0.55;

async function startMusic() {
  await backgroundMusic.play();
}

function revealSections() {
  if (!("IntersectionObserver" in window)) return;

  const revealTargets = [
    ".eyebrow", "h2", ".section__ornament", ".intro__text",
    ".story", ".story > *", ".couple > *", ".person__photo", ".person__monogram",
    ".dua__card > *", ".event__intro", ".countdown > div", ".event-card > article",
    ".location__card", ".rsvp__notice", ".rsvp__form > *", ".rsvp__list-note",
    ".gallery__intro", ".gallery__item", ".gallery__item img",
    ".gift__intro", ".gift__card", ".gift__upload",
    ".closing > *"
  ].join(", ");

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll("main .section, .closing").forEach((section) => {
    section.classList.add("reveal-section");
    section.querySelectorAll(revealTargets).forEach((item, index) => {
      item.classList.add("reveal-item");
      item.style.setProperty("--reveal-delay", `${Math.min(index * 90, 540)}ms`);
    });
    observer.observe(section);
  });
}

enterButton.addEventListener("click", () => {
  enterButton.disabled = true;
  startMusic().catch((error) => {
    console.error("Musik undangan tidak dapat diputar:", error);
  });

  window.scrollTo(0, 0);
  document.body.classList.remove("is-invitation-closed");
  document.body.classList.add("is-invitation-open");
  welcomeScreen.classList.add("is-opening");
  revealSections();
  window.setTimeout(() => {
    welcomeScreen.hidden = true;
  }, 1100);
});

const musicToggle = document.getElementById("music-toggle");
const backToTop = document.getElementById("back-to-top");
const scrollProgress = document.getElementById("scroll-progress-bar");

function updateMusicButton() {
  const isPlaying = !backgroundMusic.paused;
  musicToggle.classList.toggle("is-paused", !isPlaying);
  musicToggle.setAttribute("aria-pressed", String(isPlaying));
  musicToggle.setAttribute("aria-label", isPlaying ? "Hentikan musik" : "Putar musik");
}

musicToggle.addEventListener("click", async () => {
  if (backgroundMusic.paused) {
    try {
      await startMusic();
    } catch (error) {
      console.error("Musik undangan tidak dapat diputar:", error);
    }
  } else {
    backgroundMusic.pause();
  }
  updateMusicButton();
});

backgroundMusic.addEventListener("play", updateMusicButton);
backgroundMusic.addEventListener("pause", updateMusicButton);

function updatePageControls() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
  scrollProgress.style.width = `${Math.min(progress, 100)}%`;
  backToTop.classList.toggle("is-visible", window.scrollY > 500);
}

window.addEventListener("scroll", updatePageControls, { passive: true });
window.addEventListener("resize", updatePageControls);
updatePageControls();

backToTop.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

const copyToast = document.getElementById("copy-toast");
let toastTimer;

document.querySelectorAll(".copy-button").forEach((button) => {
  button.addEventListener("click", async () => {
    const value = button.dataset.copy;
    try {
      await navigator.clipboard.writeText(value);
      copyToast.textContent = "Nomor berhasil disalin";
    } catch (error) {
      console.error("Nomor tidak dapat disalin:", error);
      copyToast.textContent = "Salin gagal, silakan pilih nomornya";
    }
    copyToast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      copyToast.classList.remove("is-visible");
    }, 2200);
  });
});

const rsvpForm = document.querySelector(".rsvp__form");
const rsvpNotice = document.querySelector(".rsvp__notice");
const rsvpSummary = document.getElementById("rsvp-summary");

async function loadRsvpSummary() {
  rsvpSummary.setAttribute("aria-busy", "true");
  rsvpSummary.classList.remove("is-error");

  if (window.location.protocol === "file:") {
    window.location.replace("http://127.0.0.1:8080/");
    return false;
  }

  try {
    const response = await fetch(apiUrl("/api/rsvp"));
    if (!response.ok) {
      throw new Error(`Server mengembalikan status ${response.status}`);
    }
    const summary = await response.json();
    if (!Number.isInteger(summary.attending) || !Number.isInteger(summary.unavailable)) {
      throw new Error("Format ringkasan dari server tidak sesuai");
    }

    rsvpSummary.replaceChildren();
    [
      ["Hadir", summary.attending],
      ["Tidak hadir", summary.unavailable]
    ].forEach(([label, count]) => {
      const item = document.createElement("span");
      const value = document.createElement("strong");
      item.append(`${label}: `, value);
      value.textContent = count;
      rsvpSummary.append(item);
    });
    rsvpSummary.setAttribute("aria-busy", "false");
    return true;
  } catch (error) {
    console.error("Ringkasan RSVP tidak dapat dimuat:", error);
    showRsvpSummaryError("Ringkasan belum dapat dimuat. Pastikan server.py sedang berjalan, lalu muat ulang halaman.");
    return false;
  }
}

function showRsvpSummaryError(message) {
  const notice = document.createElement("p");
  notice.textContent = message;
  rsvpSummary.replaceChildren(notice);
  rsvpSummary.classList.add("is-error");
  rsvpSummary.setAttribute("aria-busy", "false");
}

rsvpForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitButton = rsvpForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.textContent = "Mengirim...";

  const formData = new FormData(rsvpForm);
  const payload = {
    name: formData.get("guest-name").trim(),
    status: formData.get("guest-status"),
    count: Number(formData.get("guest-count")),
    message: formData.get("guest-message").trim()
  };

  try {
    const response = await fetch(apiUrl("/api/rsvp"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Konfirmasi gagal disimpan");

    rsvpNotice.textContent = "Terima kasih. Konfirmasi Anda berhasil disimpan.";
    rsvpForm.reset();
    const refreshed = await loadRsvpSummary();
    if (!refreshed) {
      rsvpNotice.textContent += " Namun, ringkasan belum berhasil diperbarui.";
    }
  } catch (error) {
    rsvpNotice.textContent = error.message || "Konfirmasi gagal dikirim.";
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Kirim Konfirmasi";
  }
});

loadRsvpSummary();

const giftUploadForm = document.getElementById("gift-upload-form");
const giftProofInput = document.getElementById("gift-proof");
const giftUploadStatus = document.getElementById("gift-upload-status");
const maxProofSize = 5 * 1024 * 1024;
const allowedProofTypes = new Set(["image/jpeg", "image/png", "application/pdf"]);

giftUploadForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const file = giftProofInput.files[0];
  if (!file) return;

  if (!allowedProofTypes.has(file.type)) {
    giftUploadStatus.textContent = "Pilih file JPG, PNG, atau PDF.";
    giftUploadStatus.classList.add("is-error");
    return;
  }
  if (file.size > maxProofSize) {
    giftUploadStatus.textContent = "Ukuran file melebihi batas 5 MB.";
    giftUploadStatus.classList.add("is-error");
    return;
  }

  const submitButton = giftUploadForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.textContent = "Mengunggah...";
  giftUploadStatus.textContent = "";
  giftUploadStatus.classList.remove("is-error");

  try {
    const response = await fetch(apiUrl("/api/upload"), {
      method: "POST",
      headers: { "Content-Type": file.type },
      body: file
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Bukti transfer gagal diunggah.");

    giftUploadStatus.textContent = "Bukti transfer berhasil disimpan di server undangan.";
    giftUploadForm.reset();
  } catch (error) {
    console.error("Bukti transfer tidak dapat diunggah:", error);
    giftUploadStatus.textContent = error.message || "Unggah gagal. Pastikan server undangan aktif.";
    giftUploadStatus.classList.add("is-error");
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Unggah Bukti";
  }
});
