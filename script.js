(() => {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  root.classList.add("js-ready");

  const header = document.querySelector(".site-header");
  const navToggle = document.querySelector(".nav-toggle");
  const navLinks = Array.from(document.querySelectorAll(".nav-list a"));
  const progress = document.querySelector(".scroll-progress");
  const toTop = document.querySelector(".to-top");

  /* ---------------------------------------------------------------
     Navigation
     --------------------------------------------------------------- */

  function isMenuOpen() {
    return header.classList.contains("is-open");
  }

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
    if (event.key === "Escape" && isMenuOpen()) {
      setMenu(false);
      navToggle.focus();
    }
  });

  document.addEventListener("click", (event) => {
    if (isMenuOpen() && !header.contains(event.target)) setMenu(false);
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 920 && isMenuOpen()) setMenu(false);
  });

  /* ---------------------------------------------------------------
     Active section indicator
     --------------------------------------------------------------- */

  const linksById = new Map();

  document.querySelectorAll("main section[id]").forEach((section) => {
    const link = document.querySelector(`.nav-list a[href="#${section.id}"]`);
    if (link) linksById.set(section.id, link);
  });

  function activateSection(id) {
    linksById.forEach((link, key) => {
      if (key === id) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function initSectionObserver() {
    if (!("IntersectionObserver" in window)) return null;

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

    document.querySelectorAll("main section[id]").forEach((section) => {
      observer.observe(section);
    });

    return observer;
  }

  const sectionObserver = initSectionObserver();

  function updateActiveFallback() {
    if (sectionObserver) return;

    let currentId = "";

    document.querySelectorAll("main section[id]").forEach((section) => {
      if (section.getBoundingClientRect().top <= window.innerHeight * 0.4) {
        currentId = section.id;
      }
    });

    if (currentId && linksById.has(currentId)) activateSection(currentId);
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
    header.classList.toggle("is-scrolled", scrollTop > 8);

    updateActiveFallback();
  }

  function requestScrollUpdate() {
    if (!frame) frame = window.requestAnimationFrame(updateScrollState);
  }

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

  /* ---------------------------------------------------------------
     Below-the-fold reveal
     --------------------------------------------------------------- */

  const revealItems = document.querySelectorAll(".reveal");

  if (revealItems.length) {
    if (reduceMotion.matches || !("IntersectionObserver" in window)) {
      revealItems.forEach((item) => item.classList.add("is-revealed"));
    } else {
      const revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-revealed");
            revealObserver.unobserve(entry.target);
          });
        },
        { rootMargin: "0px 0px -10% 0px", threshold: 0.12 },
      );

      revealItems.forEach((item) => revealObserver.observe(item));
    }
  }

  /* ---------------------------------------------------------------
     Copy email
     --------------------------------------------------------------- */

  const copyButton = document.querySelector("[data-copy-email]");
  const copyLabel = copyButton ? copyButton.querySelector("[data-copy-label]") : null;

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
    document.execCommand("copy");
    field.remove();
  }

  if (copyButton) {
    copyButton.addEventListener("click", async () => {
      const email = copyButton.dataset.copyEmail;

      try {
        await copyText(email);
        copyButton.classList.add("is-copied");
        if (copyLabel) copyLabel.textContent = "Copied";
      } catch {
        window.location.href = `mailto:${email}`;
        return;
      }

      window.setTimeout(() => {
        copyButton.classList.remove("is-copied");
        if (copyLabel) copyLabel.textContent = "Copy email";
      }, 2000);
    });
  }

  /* ---------------------------------------------------------------
     Footer year
     --------------------------------------------------------------- */

  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
