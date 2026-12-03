(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const desktopViewport = window.matchMedia("(min-width: 921px)");

  const header = document.querySelector(".site-header");
  const navToggle = document.querySelector(".nav-toggle");
  const progress = document.querySelector(".scroll-progress");
  const toTop = document.querySelector(".to-top");
  const sections = Array.from(document.querySelectorAll("main section[id]"));

  const navLinks = new Map(
    Array.from(document.querySelectorAll('.nav-list a[href^="#"]'), (link) => [
      link.getAttribute("href").slice(1),
      link,
    ]),
  );

  /* ---------------------------------------------------------------
     Navigation      
     --------------------------------------------------------------- */

  function initNavigation() {
    if (!header || !navToggle) return;

    const isMenuOpen = () => header.classList.contains("is-open");

    function setMenu(open) {
      header.classList.toggle("is-open", open);
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      document.body.classList.toggle("menu-open", open);
    }

    navToggle.addEventListener("click", () => setMenu(!isMenuOpen()));

    navLinks.forEach((link) => {
      link.addEventListener("click", () => {
        if (isMenuOpen()) setMenu(false);
      });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !isMenuOpen()) return;
      setMenu(false);
      navToggle.focus();
    });

    document.addEventListener("click", (event) => {
      if (isMenuOpen() && !header.contains(event.target)) setMenu(false);
    });

    // The breakpoint lives in style.css; keep 921px in sync with it.
    desktopViewport.addEventListener("change", (event) => {
      if (event.matches && isMenuOpen()) setMenu(false);
    });
  }

  /* ---------------------------------------------------------------
     Active section indicator
     --------------------------------------------------------------- */

  function activateSection(id) {
    navLinks.forEach((link, key) => {
      if (key === id) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function initSectionObserver() {
    if (!("IntersectionObserver" in window) || !sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const current = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) =>
              Math.abs(a.boundingClientRect.top) - Math.abs(b.boundingClientRect.top),
          )[0];

        if (current) activateSection(current.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 },
    );

    sections.forEach((section) => observer.observe(section));
  }

  /* ---------------------------------------------------------------
     Scroll state — one passive listener, one frame per scroll
     --------------------------------------------------------------- */

  let frame = 0;

  function updateScrollState() {
    frame = 0;

    const scrollTop = window.scrollY;
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight,
    );
    const ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));

    if (progress) progress.style.transform = `scaleX(${ratio})`;
    if (toTop) toTop.classList.toggle("is-visible", scrollTop > 480);
    if (header) header.classList.toggle("is-scrolled", scrollTop > 8);
  }

  function requestScrollUpdate() {
    if (!frame) frame = window.requestAnimationFrame(updateScrollState);
  }

  /* ---------------------------------------------------------------
     Below-the-fold reveal
     --------------------------------------------------------------- */

  function initReveal() {
    const items = document.querySelectorAll(".reveal");

    if (!items.length || reduceMotion.matches || !("IntersectionObserver" in window)) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.12 },
    );

    document.documentElement.classList.add("reveal-ready");
    items.forEach((item) => observer.observe(item));
  }

  /* ---------------------------------------------------------------
     Copy email
     --------------------------------------------------------------- */

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }

    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();

    const copied = document.execCommand("copy");
    field.remove();

    if (!copied) throw new Error("Copy command was rejected");
  }

  function initCopyEmail() {
    const button = document.querySelector("[data-copy-email]");
    if (!button) return;

    const label = button.querySelector("[data-copy-label]");
    const email = button.dataset.copyEmail;
    const defaultLabel = label ? label.textContent : "";
    let resetTimer = 0;

    button.addEventListener("click", async () => {
      try {
        await copyText(email);
      } catch {
        window.location.href = `mailto:${email}`;
        return;
      }

      button.classList.add("is-copied");
      if (label) label.textContent = "Copied";

      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        button.classList.remove("is-copied");
        if (label) label.textContent = defaultLabel;
      }, 2000);
    });
  }

  /* ---------------------------------------------------------------
     Init
     --------------------------------------------------------------- */

  initNavigation();
  initSectionObserver();
  initReveal();
  initCopyEmail();

  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate, { passive: true });
  updateScrollState();

  if (toTop) {
    toTop.addEventListener("click", () => {
      window.scrollTo({
        top: 0,
        behavior: reduceMotion.matches ? "auto" : "smooth",
      });
    });
  }

  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
