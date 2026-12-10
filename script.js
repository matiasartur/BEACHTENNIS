const root = document.documentElement;
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isDesktopPointer = window.matchMedia("(hover: hover) and (min-width: 761px)").matches;

function markPageLoaded() {
  root.classList.add("is-loaded");
}

function startEntranceWhenHeroIsReady() {
  const heroImage = document.querySelector(".hero-image");
  const fallbackDelay = 1400;

  if (!heroImage || heroImage.complete) {
    requestAnimationFrame(markPageLoaded);
    return;
  }

  heroImage.addEventListener("load", markPageLoaded, { once: true });
  heroImage.addEventListener("error", markPageLoaded, { once: true });
  setTimeout(markPageLoaded, fallbackDelay);
}

function setupHeaderScrollState() {
  const header = document.querySelector("[data-header]");
  const threshold = 40;

  function updateHeader() {
    header.classList.toggle("is-scrolled", window.scrollY > threshold);
  }

  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });
}

function setupMobileMenu() {
  const toggle = document.querySelector("[data-menu-toggle]");
  const nav = document.querySelector(".main-nav");
  const links = nav.querySelectorAll("a");

  function setMenuOpen(isOpen) {
    nav.classList.toggle("is-open", isOpen);
    document.body.classList.toggle("menu-open", isOpen);
    toggle.setAttribute("aria-expanded", String(isOpen));
    toggle.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
  }

  toggle.addEventListener("click", () => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    setMenuOpen(!isOpen);
  });

  links.forEach((link) => link.addEventListener("click", () => setMenuOpen(false)));

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setMenuOpen(false);
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 1100) {
      setMenuOpen(false);
    }
  });
}

function setupActiveNavLink() {
  const links = document.querySelectorAll(".nav-link");
  const sections = [...links]
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  function highlightLink(sectionId) {
    links.forEach((link) => {
      link.classList.toggle("is-active", link.getAttribute("href") === `#${sectionId}`);
    });
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach((entry) => highlightLink(entry.target.id));
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );

  sections.forEach((section) => observer.observe(section));
}

function assignRevealDelays(elements) {
  const staggerStep = 0.09;

  elements.forEach((element) => {
    const siblings = [...element.parentElement.children].filter((child) => child.hasAttribute("data-reveal"));
    const position = siblings.indexOf(element);
    element.style.setProperty("--reveal-delay", `${Math.min(position, 4) * staggerStep}s`);
  });
}

function setupScrollReveals() {
  const elements = document.querySelectorAll("[data-reveal]");

  if (prefersReducedMotion) {
    elements.forEach((element) => element.classList.add("is-visible"));
    return;
  }

  assignRevealDelays(elements);

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -6% 0px" }
  );

  elements.forEach((element) => observer.observe(element));
}

function splitTextIntoWords(element) {
  const words = element.textContent.trim().split(/\s+/);
  element.textContent = "";

  return words.map((word, index) => {
    const span = document.createElement("span");
    span.className = "word";
    span.textContent = word;
    element.append(span);

    if (index < words.length - 1) {
      element.append(" ");
    }

    return span;
  });
}

function getSectionProgress(element, startRatio, endRatio) {
  const rect = element.getBoundingClientRect();
  const viewportHeight = window.innerHeight;
  const start = viewportHeight * startRatio;
  const end = viewportHeight * endRatio;
  const progress = (start - rect.top) / (start - end + rect.height);

  return Math.min(Math.max(progress, 0), 1);
}

function setupWordFill() {
  const element = document.querySelector("[data-word-fill]");

  if (!element) {
    return;
  }

  const words = splitTextIntoWords(element);

  if (prefersReducedMotion) {
    words.forEach((word) => word.classList.add("is-filled"));
    return;
  }

  function updateFill() {
    const progress = getSectionProgress(element, 0.85, 0.35);
    const filledCount = Math.round(progress * words.length);

    words.forEach((word, index) => word.classList.toggle("is-filled", index < filledCount));
  }

  updateFill();
  window.addEventListener("scroll", updateFill, { passive: true });
  window.addEventListener("resize", updateFill);
}

function updateHeroParallax(heroMedia) {
  const offset = Math.min(window.scrollY, window.innerHeight) * 0.25;
  heroMedia.style.transform = `translate3d(0, ${offset}px, 0)`;
}

function updateImageFrameParallax(frames) {
  frames.forEach((frame) => {
    const rect = frame.getBoundingClientRect();
    const isOnScreen = rect.bottom > 0 && rect.top < window.innerHeight;

    if (!isOnScreen) {
      return;
    }

    const strength = Number(frame.dataset.parallax);
    const distanceFromCenter = rect.top + rect.height / 2 - window.innerHeight / 2;
    const offsetPercent = -8 + (distanceFromCenter / window.innerHeight) * strength * 100;
    frame.style.setProperty("--parallax-offset", `${offsetPercent}%`);
  });
}

function updateGalleryParallax(gallery, columns) {
  const rect = gallery.getBoundingClientRect();
  const distanceFromCenter = rect.top + rect.height / 2 - window.innerHeight / 2;

  const maxOffset = 90;

  columns.forEach((column) => {
    const speed = Number(column.dataset.parallaxColumn);
    const offset = Math.max(-maxOffset, Math.min(maxOffset, distanceFromCenter * speed));
    column.style.transform = `translate3d(0, ${offset}px, 0)`;
  });
}

function setupParallax() {
  if (prefersReducedMotion || !isDesktopPointer) {
    return;
  }

  const heroMedia = document.querySelector("[data-hero-media]");
  const frames = document.querySelectorAll("[data-parallax]");
  const gallery = document.querySelector(".gallery");
  const galleryColumns = document.querySelectorAll("[data-parallax-column]");
  let isFrameQueued = false;

  function renderParallax() {
    updateHeroParallax(heroMedia);
    updateImageFrameParallax(frames);
    updateGalleryParallax(gallery, galleryColumns);
    isFrameQueued = false;
  }

  function queueParallax() {
    if (isFrameQueued) {
      return;
    }

    isFrameQueued = true;
    requestAnimationFrame(renderParallax);
  }

  renderParallax();
  window.addEventListener("scroll", queueParallax, { passive: true });
  window.addEventListener("resize", queueParallax);
}

function setupLevelShortcuts() {
  const shortcuts = document.querySelectorAll("[data-level]");

  shortcuts.forEach((shortcut) => {
    shortcut.addEventListener("click", () => {
      const radio = document.querySelector(`input[name="level"][value="${shortcut.dataset.level}"]`);

      if (radio) {
        radio.checked = true;
      }
    });
  });
}

function validateRequiredField(field) {
  const isValid = field.checkValidity();
  field.setAttribute("aria-invalid", String(!isValid));
  return isValid;
}

function setupContactForm() {
  const form = document.querySelector("[data-contact-form]");
  const status = document.querySelector("[data-form-status]");
  const requiredFields = form.querySelectorAll("[required]");

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const results = [...requiredFields].map(validateRequiredField);
    const isFormValid = results.every(Boolean);

    if (!isFormValid) {
      status.textContent = "Preencha seu nome e um e-mail válido para continuar.";
      form.querySelector('[aria-invalid="true"]').focus();
      return;
    }

    const firstName = form.elements.name.value.trim().split(" ")[0];
    status.textContent = `Obrigado, ${firstName}! Em breve entraremos em contato.`;
    form.reset();
  });
}

function fillCurrentYear() {
  const yearElement = document.querySelector("[data-current-year]");
  yearElement.textContent = new Date().getFullYear();
}

startEntranceWhenHeroIsReady();
setupHeaderScrollState();
setupMobileMenu();
setupActiveNavLink();
setupScrollReveals();
setupWordFill();
setupParallax();
setupLevelShortcuts();
setupContactForm();
fillCurrentYear();
