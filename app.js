// Milo — Consumer Product Experience, Live Personality & Bilingual (TR/EN) Engine

const EMOTION_COLORS = {
  neutral:    { primary: "#72DDF7", secondary: "#A7F3FF", glow: "rgba(114, 221, 247, 0.24)" },
  veryHappy:  { primary: "#FFE66D", secondary: "#FF9F1C", glow: "rgba(255, 230, 109, 0.24)" },
  happy:      { primary: "#00D4AA", secondary: "#55E6C1", glow: "rgba(0, 212, 170, 0.24)" },
  listening:  { primary: "#7AFBFF", secondary: "#00D4AA", glow: "rgba(122, 251, 255, 0.26)" },
  thoughtful: { primary: "#B794F4", secondary: "#7B61FF", glow: "rgba(183, 148, 244, 0.24)" },
  surprised:  { primary: "#FFB800", secondary: "#FFD166", glow: "rgba(255, 184, 0, 0.24)" },
  sad:        { primary: "#5B8FF9", secondary: "#9EC5FF", glow: "rgba(91, 143, 249, 0.22)" },
  angry:      { primary: "#FF4560", secondary: "#FF7A59", glow: "rgba(255, 69, 96, 0.24)" },
  sleeping:   { primary: "#3A4A6B", secondary: "#1A2340", glow: "rgba(58, 74, 107, 0.18)" }
};

function getNestedValue(obj, path) {
  return path.split(".").reduce((acc, part) => (acc !== undefined && acc !== null ? acc[part] : undefined), obj);
}

document.addEventListener("DOMContentLoaded", () => {
  const root = document.documentElement;
  const rigEl = document.getElementById("milo-3d-rig");
  const screenEl = document.getElementById("milo-screen");
  const shutterPulseEl = document.getElementById("shutter-ring-pulse");
  const emoTitleEl = document.getElementById("hud-emotion-title");
  const miloReplyEl = document.getElementById("hero-milo-reply");
  const userPromptEl = document.getElementById("hero-user-prompt");
  const motorAngleEl = document.getElementById("motor-angle-pill");
  const appCardEl = document.getElementById("hero-app-card");
  const appIconEl = document.getElementById("hero-app-icon");
  const appHeaderEl = document.getElementById("hero-app-header");
  const appPillEl = document.getElementById("hero-app-pill");
  const appTitleEl = document.getElementById("hero-app-title");
  const appMetaEl = document.getElementById("hero-app-meta");
  const leftCardEl = document.querySelector(".stage-float-card--left");
  const leftEye = document.getElementById("eye-left");
  const rightEye = document.getElementById("eye-right");
  const mouthPathEl = document.getElementById("milo-mouth-path");
  const scenarioDockEl = document.querySelector(".scenario-dock");

  const MOUTH_PATHS = {
    happy: "M 22 13 Q 48 30 74 13",
    veryHappy: "M 17 10 Q 48 35 79 10",
    neutral: "M 27 20 Q 48 24 69 20",
    thoughtful: "M 35 21 Q 50 23 64 20",
    sad: "M 24 27 Q 48 13 72 27",
    angry: "M 28 23 Q 48 19 68 21",
    sleeping: "M 37 21 Q 48 22 59 21"
  };
  const scenarioBtns = document.querySelectorAll(".scenario-btn");
  const autoCycleBtn = document.getElementById("toggle-autocycle-btn");
  const langToggleBtn = document.getElementById("lang-toggle");

  const promptButtons = document.querySelectorAll(".prompt-btn");
  const expMoment = document.getElementById("exp-moment");
  const expReply = document.getElementById("exp-reply");
  const expFace = document.getElementById("exp-face");
  const expBody = document.getElementById("exp-body");

  const wfTabs = document.querySelectorAll(".wf-tab");
  const wfPromptEl = document.getElementById("wf-prompt");
  const wfPipelineEl = document.getElementById("wf-pipeline");
  const wfImageEl = document.getElementById("wf-image");

  const galleryThumbs = document.querySelectorAll(".gallery-thumb");
  const galleryMainImg = document.getElementById("gallery-main-img");
  const galleryTitleEl = document.getElementById("gallery-title");
  const galleryDescEl = document.getElementById("gallery-desc");
  const galleryBadgeEl = document.getElementById("gallery-badge");

  const HERO_APP_SVGS = {
    calendar:
      '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="4" fill="#4285F4"/><path fill="#FFFFFF" d="M6 6h12v12H6z"/><path fill="#34A853" d="M18 6h4v12h-4z"/><path fill="#FBBC05" d="M6 18h12v4H6z"/><path fill="#EA4335" d="M18 18h4l-4 4z"/><text x="12" y="15.2" text-anchor="middle" font-size="8.2" font-weight="700" font-family="sans-serif" fill="#1A73E8">31</text></svg>',
    drive:
      '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#0066DA" d="M4.2 19.6L1.7 15.2a1.2 1.2 0 0 1 0-1.2L8.3 2.7a1.2 1.2 0 0 1 1-.6h5.4l-6.6 11.4-3.9 6.1z"/><path fill="#00AC47" d="M22.3 14a1.2 1.2 0 0 1 0 1.2l-2.5 4.4a1.2 1.2 0 0 1-1 .6H5.2a1.2 1.2 0 0 1-1-.6l3.9-6.1h14.2z"/><path fill="#FFBA00" d="M15.7 2.7a1.2 1.2 0 0 0-1-.6H9.3l6.6 11.4h6.4a1.2 1.2 0 0 0 0-.6L15.7 2.7z"/><path fill="#00832D" d="M8.1 13.5l-3.9 6.1a1.2 1.2 0 0 0 1 .6h5.1l2.2-3.8-4.4-2.9z"/><path fill="#2684FC" d="M8.1 13.5l4.4 2.9 3.4-2.9H8.1z"/></svg>',
    whatsapp:
      '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#25D366"/><path fill="#FFFFFF" d="M17.3 14.5c-.3-.15-1.7-.84-1.96-.94-.26-.1-.45-.15-.64.15-.19.29-.74.94-.91 1.13-.17.19-.34.21-.63.07-.3-.15-1.24-.46-2.36-1.46-.87-.78-1.46-1.74-1.63-2.03-.17-.3-.02-.45.13-.6.13-.13.3-.34.44-.51.15-.17.2-.29.3-.49.1-.19.05-.36-.02-.51-.07-.15-.64-1.54-.88-2.11-.23-.56-.47-.48-.64-.49h-.55c-.19 0-.5.07-.76.36-.26.29-1 1-1 2.43s1.02 2.82 1.17 3.01c.15.19 2.02 3.09 4.9 4.33.69.3 1.22.47 1.64.61.69.22 1.31.19 1.81.11.55-.08 1.7-.7 1.94-1.37.24-.67.24-1.24.17-1.37-.07-.12-.26-.19-.55-.34z"/></svg>',
    focus:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B794F4" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M10 2h4"/></svg>'
  };

  let currentLang = localStorage.getItem("milo-lang") === "en" ? "en" : "tr";
  let currentEmotionKey = "happy";
  let currentSceneIdx = 0;
  let currentMomentIdx = 0;
  let currentWfIdx = 0;
  let currentGalleryIdx = 0;
  let autoCycleTimer = null;
  let focusTickTimer = null;
  let shutterTimer = null;
  let isAutoCycling = true;
  let currentMotorDeg = 0;

  function t() {
    return window.MILO_I18N[currentLang];
  }

  function updateMotorReadout(deg) {
    currentMotorDeg = deg;
    if (!motorAngleEl) return;
    const heroDict = t().hero;
    if (Math.abs(deg) <= 2) {
      motorAngleEl.textContent = heroDict.motorCentered;
    } else if (deg < 0) {
      motorAngleEl.textContent = heroDict.motorLeft(deg);
    } else {
      motorAngleEl.textContent = heroDict.motorRight(deg);
    }
  }

  function applyLanguage(lang) {
    currentLang = lang;
    localStorage.setItem("milo-lang", lang);
    const dict = t();

    document.documentElement.lang = lang;
    document.title = dict.pageTitle;

    if (langToggleBtn) {
      langToggleBtn.textContent = lang === "tr" ? "EN" : "TR";
      langToggleBtn.setAttribute(
        "aria-label",
        lang === "tr" ? "Switch language to English" : "Dili Türkçeye çevir"
      );
    }

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const val = getNestedValue(dict, el.dataset.i18n);
      if (typeof val === "string") {
        el.textContent = val;
      }
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const val = getNestedValue(dict, el.dataset.i18nPlaceholder);
      if (typeof val === "string") {
        el.setAttribute("placeholder", val);
      }
    });

    // Update Hero scenario buttons
    scenarioBtns.forEach((btn, idx) => {
      const sc = dict.hero.scenes?.[idx];
      if (!sc) return;
      const titleEl = btn.querySelector(".scenario-title");
      const subEl = btn.querySelector(".scenario-sub");
      if (titleEl) titleEl.textContent = sc.tabTitle;
      if (subEl) subEl.textContent = sc.tabSub;
    });

    // Update prompt list items
    promptButtons.forEach((btn, idx) => {
      const m = dict.dialogue.moments[idx];
      if (!m) return;
      const utt = btn.querySelector(".prompt-utterance");
      const tag = btn.querySelector(".prompt-tag");
      if (utt) utt.textContent = m.utterance;
      if (tag) tag.textContent = m.tag;
    });

    const activeMoment = dict.dialogue.moments[currentMomentIdx];
    if (activeMoment) {
      if (expMoment) expMoment.textContent = activeMoment.moment;
      if (expReply) expReply.textContent = activeMoment.reply;
      if (expFace) expFace.textContent = activeMoment.faceReaction;
      if (expBody) expBody.textContent = activeMoment.bodyMovement;
    }

    wfTabs.forEach((tab, idx) => {
      const f = dict.workflows.flows[idx];
      if (f) tab.textContent = f.tab;
    });
    renderWorkflow(currentWfIdx);

    galleryThumbs.forEach((thumb, idx) => {
      const g = dict.gallery?.items?.[idx];
      const lbl = thumb.querySelector(".thumb-label");
      if (g && lbl) lbl.textContent = g.label;
    });
    renderGallery(currentGalleryIdx);

    updateAutoCycleButton();
    updateMotorReadout(currentMotorDeg);
    renderHeroScene(currentSceneIdx, false);
  }

  function setEmotionPalette(key) {
    const colors = EMOTION_COLORS[key];
    if (!colors || !screenEl) return;
    currentEmotionKey = key;
    root.style.setProperty("--emo-primary", colors.primary);
    root.style.setProperty("--emo-secondary", colors.secondary);
    root.style.setProperty("--emo-glow", colors.glow);
    screenEl.setAttribute("data-emotion", key);
    if (mouthPathEl && MOUTH_PATHS[key]) {
      mouthPathEl.setAttribute("d", MOUTH_PATHS[key]);
    }
  }

  function renderHeroScene(index, animateTransition = true) {
    const scenes = t().hero.scenes;
    const scene = scenes?.[index];
    if (!scene || !screenEl) return;
    currentSceneIdx = index;

    clearInterval(focusTickTimer);
    clearTimeout(shutterTimer);

    setEmotionPalette(scene.emotion);
    screenEl.classList.toggle("is-lens-mode", Boolean(scene.lensMode));

    if (shutterPulseEl) {
      shutterPulseEl.classList.remove("is-firing");
      if (scene.lensMode && !prefersReducedMotion) {
        shutterTimer = setTimeout(() => {
          shutterPulseEl.classList.add("is-firing");
          setTimeout(() => shutterPulseEl.classList.remove("is-firing"), 520);
        }, 420);
      }
    }

    scenarioBtns.forEach((btn, idx) => {
      const selected = idx === index;
      btn.setAttribute("aria-selected", selected ? "true" : "false");
      const prog = btn.querySelector(".scenario-progress");
      if (prog && selected) {
        prog.style.animation = "none";
        void prog.offsetWidth;
        prog.style.animation = "";
      }
    });

    const applyCardContent = () => {
      if (emoTitleEl) emoTitleEl.textContent = scene.statusBadge;
      if (userPromptEl) userPromptEl.textContent = scene.userPrompt;
      if (miloReplyEl) miloReplyEl.textContent = scene.miloReply;
      if (appIconEl) appIconEl.innerHTML = HERO_APP_SVGS[scene.appKey] || HERO_APP_SVGS.calendar;
      if (appHeaderEl) appHeaderEl.textContent = scene.appHeader;
      if (appPillEl) appPillEl.textContent = scene.appPill;
      if (appTitleEl) appTitleEl.textContent = scene.appTitle;
      if (appMetaEl) appMetaEl.textContent = scene.appMeta;

      if (scene.appKey === "focus" && appTitleEl) {
        let secsLeft = 24 * 60 + 59;
        focusTickTimer = setInterval(() => {
          secsLeft = Math.max(0, secsLeft - 1);
          const mm = String(Math.floor(secsLeft / 60)).padStart(2, "0");
          const ss = String(secsLeft % 60).padStart(2, "0");
          appTitleEl.textContent =
            currentLang === "en" ? `${mm}:${ss} Remaining` : `${mm}:${ss} Kalan Süre`;
        }, 1000);
      }
    };

    if (animateTransition && !prefersReducedMotion && appCardEl && leftCardEl) {
      appCardEl.classList.add("is-transitioning");
      leftCardEl.classList.add("is-transitioning");
      setTimeout(() => {
        applyCardContent();
        appCardEl.classList.remove("is-transitioning");
        leftCardEl.classList.remove("is-transitioning");
      }, 150);
    } else {
      applyCardContent();
    }
  }

  scenarioBtns.forEach((btn, idx) => {
    btn.addEventListener("click", () => {
      stopAutoCycle();
      renderHeroScene(idx, true);
    });
  });

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!prefersReducedMotion && leftEye && rightEye) {
    setInterval(() => {
      if (currentEmotionKey === "sleeping") return;
      if (!screenEl.classList.contains("is-lens-mode")) {
        leftEye.classList.add("blinking");
      }
      rightEye.classList.add("blinking");
      setTimeout(() => {
        leftEye.classList.remove("blinking");
        rightEye.classList.remove("blinking");
      }, 110);
    }, 3400);
  }

  const SCENE_DURATION_MS = 5800;

  function startAutoCycle() {
    if (prefersReducedMotion) {
      isAutoCycling = false;
      if (scenarioDockEl) scenarioDockEl.classList.remove("is-playing");
      updateAutoCycleButton();
      return;
    }
    isAutoCycling = true;
    if (scenarioDockEl) scenarioDockEl.classList.add("is-playing");
    renderHeroScene(currentSceneIdx, false);
    updateAutoCycleButton();
    clearInterval(autoCycleTimer);
    autoCycleTimer = setInterval(() => {
      const total = t().hero.scenes.length;
      renderHeroScene((currentSceneIdx + 1) % total, true);
    }, SCENE_DURATION_MS);
  }

  function stopAutoCycle() {
    isAutoCycling = false;
    clearInterval(autoCycleTimer);
    if (scenarioDockEl) scenarioDockEl.classList.remove("is-playing");
    updateAutoCycleButton();
  }

  function updateAutoCycleButton() {
    if (!autoCycleBtn) return;
    autoCycleBtn.textContent = isAutoCycling ? t().hud.pause : t().hud.play;
  }

  if (autoCycleBtn) {
    autoCycleBtn.addEventListener("click", () => {
      if (isAutoCycling) {
        stopAutoCycle();
      } else {
        startAutoCycle();
      }
    });
  }

  function renderMoment(index) {
    const item = t().dialogue.moments[index];
    if (!item) return;
    currentMomentIdx = index;

    promptButtons.forEach((b, idx) => {
      b.setAttribute("aria-selected", idx === index ? "true" : "false");
    });

    if (expMoment) expMoment.textContent = item.moment;
    if (expReply) expReply.textContent = item.reply;
    if (expFace) expFace.textContent = item.faceReaction;
    if (expBody) expBody.textContent = item.bodyMovement;
  }

  promptButtons.forEach((btn, idx) => {
    btn.addEventListener("click", () => renderMoment(idx));
  });

  const WF_BRAND_LOGOS = {
    camera: {
      type: "svg",
      stroke: true,
      markup: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>'
    },
    mic: {
      type: "svg",
      stroke: true,
      markup: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/>'
    },
    spark: {
      type: "svg",
      stroke: false,
      markup: '<defs><linearGradient id="wf-gemini-grad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#4E8EFF"/><stop offset="50%" stop-color="#9B72CB"/><stop offset="100%" stop-color="#D96570"/></linearGradient></defs><path fill="url(#wf-gemini-grad)" d="M12 2C12 7.52 7.52 12 2 12c5.52 0 10 4.48 10 10 0-5.52 4.48-10 10-10-5.52 0-10-4.48-10-10z"/>'
    },
    mail: {
      type: "svg",
      stroke: false,
      markup: '<path fill="#4285F4" d="M2 7.5V19c0 1.1.9 2 2 2h3v-8.5L2 8.7V7.5z"/><path fill="#34A853" d="M22 7.5V19c0 1.1-.9 2-2 2h-3v-8.5l5-3.8V7.5z"/><path fill="#FBBC05" d="M17 12.5V5.2l3.4-2.5A1.5 1.5 0 0 1 22 4v4.7l-5 3.8z"/><path fill="#EA4335" d="M7 12.5L12 16.3l5-3.8V5.2L12 9 7 5.2v7.3z"/><path fill="#C5221F" d="M2 4c0-1.2 1.4-1.9 2.4-1.2L7 5.2v7.3L2 8.7V4z"/>'
    },
    drive: {
      type: "svg",
      stroke: false,
      markup: '<path fill="#0066DA" d="M4.2 19.6L1.7 15.2a1.2 1.2 0 0 1 0-1.2L8.3 2.7a1.2 1.2 0 0 1 1-.6h5.4l-6.6 11.4-3.9 6.1z"/><path fill="#00AC47" d="M22.3 14a1.2 1.2 0 0 1 0 1.2l-2.5 4.4a1.2 1.2 0 0 1-1 .6H5.2a1.2 1.2 0 0 1-1-.6l3.9-6.1h14.2z"/><path fill="#EA4335" d="M19.8 19.6l2.5-4.4a1.2 1.2 0 0 0 0-1.2l-6.6-11.3a1.2 1.2 0 0 0-1-.6H9.3l6.6 11.4 3.9 6.1z" opacity="0"/><path fill="#FFBA00" d="M15.7 2.7a1.2 1.2 0 0 0-1-.6H9.3l6.6 11.4h6.4a1.2 1.2 0 0 0 0-.6L15.7 2.7z"/><path fill="#00832D" d="M8.1 13.5l-3.9 6.1a1.2 1.2 0 0 0 1 .6h5.1l2.2-3.8-4.4-2.9z"/><path fill="#2684FC" d="M8.1 13.5l4.4 2.9 3.4-2.9H8.1z"/>'
    },
    chat: {
      type: "svg",
      stroke: false,
      markup: '<circle cx="12" cy="12" r="11" fill="#25D366"/><path fill="#FFFFFF" d="M17.3 14.5c-.3-.15-1.7-.84-1.96-.94-.26-.1-.45-.15-.64.15-.19.29-.74.94-.91 1.13-.17.19-.34.21-.63.07-.3-.15-1.24-.46-2.36-1.46-.87-.78-1.46-1.74-1.63-2.03-.17-.3-.02-.45.13-.6.13-.13.3-.34.44-.51.15-.17.2-.29.3-.49.1-.19.05-.36-.02-.51-.07-.15-.64-1.54-.88-2.11-.23-.56-.47-.48-.64-.49h-.55c-.19 0-.5.07-.76.36-.26.29-1 1-1 2.43s1.02 2.82 1.17 3.01c.15.19 2.02 3.09 4.9 4.33.69.3 1.22.47 1.64.61.69.22 1.31.19 1.81.11.55-.08 1.7-.7 1.94-1.37.24-.67.24-1.24.17-1.37-.07-.12-.26-.19-.55-.34z"/>'
    },
    calendar: {
      type: "svg",
      stroke: false,
      markup: '<rect x="2" y="2" width="20" height="20" rx="4" fill="#4285F4"/><path fill="#FFFFFF" d="M6 6h12v12H6z"/><path fill="#34A853" d="M18 6h4v12h-4z"/><path fill="#FBBC05" d="M6 18h12v4H6z"/><path fill="#EA4335" d="M18 18h4l-4 4z"/><text x="12" y="15.2" text-anchor="middle" font-size="8.2" font-weight="700" font-family="sans-serif" fill="#1A73E8">31</text>'
    },
    phone: {
      type: "img",
      src: "assets/netgsm-logo.jpeg",
      alt: "NetGSM"
    }
  };

  function renderWorkflow(index) {
    const flow = t().workflows.flows[index];
    if (!flow || !wfPipelineEl) return;
    currentWfIdx = index;

    wfTabs.forEach((tab, idx) => {
      tab.setAttribute("aria-selected", idx === index ? "true" : "false");
    });

    if (wfPromptEl) wfPromptEl.textContent = flow.prompt;
    if (wfImageEl && flow.image) {
      wfImageEl.src = flow.image;
      wfImageEl.alt = flow.tab;
    }

    wfPipelineEl.innerHTML = "";
    flow.steps.forEach((step, idx) => {
      const card = document.createElement("div");
      card.className = "wf-step-card";

      const num = document.createElement("span");
      num.className = "wf-step-num";
      num.textContent = `0${idx + 1}`;

      const logoSpec = WF_BRAND_LOGOS[step.icon] || WF_BRAND_LOGOS.spark;
      let iconEl;
      if (logoSpec.type === "img") {
        iconEl = document.createElement("img");
        iconEl.src = logoSpec.src;
        iconEl.alt = logoSpec.alt || step.app;
        iconEl.width = 36;
        iconEl.height = 36;
        iconEl.className = "wf-step-img";
      } else {
        iconEl = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        iconEl.setAttribute("width", "36");
        iconEl.setAttribute("height", "36");
        iconEl.setAttribute("viewBox", "0 0 24 24");
        if (logoSpec.stroke) {
          iconEl.setAttribute("fill", "none");
          iconEl.setAttribute("stroke", "currentColor");
          iconEl.setAttribute("stroke-width", "1.6");
        }
        iconEl.setAttribute("class", "wf-step-icon");
        iconEl.setAttribute("aria-hidden", "true");
        iconEl.innerHTML = logoSpec.markup;
      }

      const h3 = document.createElement("h3");
      h3.textContent = step.app;

      const p = document.createElement("p");
      p.textContent = step.action;

      card.append(num, iconEl, h3, p);
      wfPipelineEl.appendChild(card);

      if (idx < flow.steps.length - 1) {
        const arrow = document.createElement("div");
        arrow.className = "wf-arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "→";
        wfPipelineEl.appendChild(arrow);
      }
    });
  }

  wfTabs.forEach((tab, idx) => {
    tab.addEventListener("click", () => renderWorkflow(idx));
  });

  function renderGallery(index) {
    const items = t().gallery?.items;
    const item = items?.[index];
    if (!item || !galleryMainImg) return;
    currentGalleryIdx = index;

    galleryThumbs.forEach((thumb, idx) => {
      thumb.setAttribute("aria-selected", idx === index ? "true" : "false");
    });

    galleryMainImg.src = item.src;
    galleryMainImg.alt = item.title;
    if (galleryTitleEl) galleryTitleEl.textContent = item.title;
    if (galleryDescEl) galleryDescEl.textContent = item.desc;
    if (galleryBadgeEl) galleryBadgeEl.textContent = `0${index + 1} / 0${items.length}`;
  }

  galleryThumbs.forEach((thumb, idx) => {
    thumb.addEventListener("click", () => renderGallery(idx));
  });

  const openModalBtns = document.querySelectorAll(".open-order-modal");
  const orderDialog = document.getElementById("order-dialog");
  if (orderDialog) {
    openModalBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        document.body.classList.add("is-modal-open");
        orderDialog.showModal();
      });
    });
    orderDialog.addEventListener("close", () => {
      document.body.classList.remove("is-modal-open");
    });
  }

  // Corporate Quote Dialog & Form
  const corpModalBtns = document.querySelectorAll(".open-corporate-modal");
  const corpDialog = document.getElementById("corporate-dialog");
  const corpForm = document.getElementById("corporate-form");
  const corpStatus = document.getElementById("corp-form-status");

  if (corpDialog) {
    corpModalBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (corpStatus) corpStatus.textContent = "";
        document.body.classList.add("is-modal-open");
        corpDialog.showModal();
      });
    });
    corpDialog.addEventListener("close", () => {
      document.body.classList.remove("is-modal-open");
    });
  }

  if (corpForm) {
    corpForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const company = document.getElementById("corp-company")?.value.trim() || (currentLang === "en" ? "Your company" : "Şirketiniz");
      if (corpStatus) {
        corpStatus.textContent = t().corpModal.success(company);
      }
      corpForm.reset();
    });
  }

  // Live dynamic USD -> TRY pricing badge on landing page
  const heroPricePill = document.getElementById("hero-live-price");
  const heroPriceText = document.getElementById("hero-live-price-text");
  const heroAppstoreNote = document.getElementById("hero-appstore-note");
  const modalCheckoutBtn = document.getElementById("modal-checkout-btn");
  let latestPricing = null;

  function renderLandingPricing() {
    if (heroAppstoreNote) {
      heroAppstoreNote.textContent =
        currentLang === "en" ? "iOS 16+ · Free Companion App" : "iOS 16+ · Ücretsiz Eşlikçi Uygulama";
    }
    if (modalCheckoutBtn) {
      modalCheckoutBtn.textContent = currentLang === "en" ? "Order Now ›" : "Siparişe Geç ›";
    }
    if (!heroPricePill || !heroPriceText || !latestPricing) return;
    const locale = currentLang === "en" ? "en-US" : "tr-TR";
    const formattedTry = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(latestPricing.unitPriceTry);
    const usdLabel = `$${latestPricing.basePriceUsd} USD`;
    heroPriceText.innerHTML =
      currentLang === "en"
        ? `Launch Price: <strong>${formattedTry} TL</strong> <span>(${usdLabel} · Live FX)</span>`
        : `Başlangıç Fiyatı: <strong>${formattedTry} TL</strong> <span>(${usdLabel} · Güncel Kur)</span>`;
    heroPricePill.hidden = false;
  }

  fetch("/api/pricing?qty=1", { cache: "no-store" })
    .then((r) => r.json())
    .then((data) => {
      if (data?.ok && data.pricing) {
        latestPricing = data.pricing;
        renderLandingPricing();
      }
    })
    .catch(() => {});

  if (langToggleBtn) {
    langToggleBtn.addEventListener("click", () => {
      applyLanguage(currentLang === "tr" ? "en" : "tr");
      renderLandingPricing();
    });
  }

  // Initialize language & auto-cycle
  applyLanguage(currentLang);
  renderLandingPricing();
  startAutoCycle();

  // Custom Large Cursor & Live Eye-Gaze Tracking
  const cursorEl = document.getElementById("milo-cursor");
  const faceCanvas = document.querySelector(".milo-face-canvas");
  const isFinePointer = window.matchMedia("(pointer: fine)").matches;

  if (isFinePointer && !prefersReducedMotion) {
    if (cursorEl) {
      document.body.classList.add("has-custom-cursor");
    }

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let curX = mouseX;
    let curY = mouseY;
    let gazeX = 0;
    let gazeY = 0;
    let rigYaw = 0;
    let rigPitch = 0;
    let lastShownDeg = 0;

    window.addEventListener("mousemove", (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (cursorEl && !cursorEl.classList.contains("is-visible")) {
        cursorEl.classList.add("is-visible");
      }
    }, { passive: true });

    document.addEventListener("mouseleave", () => {
      if (cursorEl) cursorEl.classList.remove("is-visible");
    });

    document.addEventListener("mousedown", () => {
      if (cursorEl) cursorEl.classList.add("is-pressed");
    });

    document.addEventListener("mouseup", () => {
      if (cursorEl) cursorEl.classList.remove("is-pressed");
    });

    document.addEventListener("mouseover", (e) => {
      if (!cursorEl) return;
      const interactive = e.target.closest("a, button, summary, input, [role='button'], [role='tab'], [role='option']");
      cursorEl.classList.toggle("is-hovering", Boolean(interactive));
    });

    function animateCursorAndGaze() {
      // Smooth cursor follow
      curX += (mouseX - curX) * 0.24;
      curY += (mouseY - curY) * 0.24;
      if (cursorEl) {
        cursorEl.style.transform = `translate3d(${curX}px, ${curY}px, 0)`;
      }

      // Smooth Milo eye gaze & 3D motorized chassis tracking toward cursor
      if (faceCanvas) {
        const rect = faceCanvas.getBoundingClientRect();
        const inView = rect.bottom > -80 && rect.top < window.innerHeight + 80;
        if (!inView || currentEmotionKey === "sleeping") {
          gazeX += (0 - gazeX) * 0.1;
          gazeY += (0 - gazeY) * 0.1;
          rigYaw += (0 - rigYaw) * 0.1;
          rigPitch += (0 - rigPitch) * 0.1;
        } else {
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const dx = mouseX - cx;
          const dy = mouseY - cy;
          const dist = Math.hypot(dx, dy) || 1;
          const maxDist = Math.max(window.innerWidth, window.innerHeight) * 0.52;
          const strength = Math.min(1, dist / maxDist);

          const targetX = (dx / dist) * 16 * strength;
          const targetY = (dy / dist) * 10 * strength;
          gazeX += (targetX - gazeX) * 0.14;
          gazeY += (targetY - gazeY) * 0.14;

          const normX = Math.max(-1, Math.min(1, dx / (window.innerWidth * 0.45)));
          const normY = Math.max(-1, Math.min(1, dy / (window.innerHeight * 0.45)));
          rigYaw += (normX * 7.5 - rigYaw) * 0.1;
          rigPitch += (-normY * 4.5 - rigPitch) * 0.1;

          const liveDeg = Math.round(normX * 18);
          if (liveDeg !== lastShownDeg) {
            lastShownDeg = liveDeg;
            updateMotorReadout(liveDeg);
          }
        }
        faceCanvas.style.setProperty("--gaze-x", `${gazeX.toFixed(2)}px`);
        faceCanvas.style.setProperty("--gaze-y", `${gazeY.toFixed(2)}px`);
        if (rigEl) {
          rigEl.style.setProperty("--rig-yaw", `${rigYaw.toFixed(2)}deg`);
          rigEl.style.setProperty("--rig-pitch", `${rigPitch.toFixed(2)}deg`);
        }
      }

      requestAnimationFrame(animateCursorAndGaze);
    }

    requestAnimationFrame(animateCursorAndGaze);
  }
});
