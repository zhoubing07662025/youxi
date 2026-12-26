(() => {
  "use strict";

  const STORAGE_KEY = "gold-miner-treasure-catalog-v1";

  const TREASURES = [
    {
      id: "goldS",
      name: "小金块",
      category: "黄金",
      rarity: "常见",
      rarityKey: "common",
      value: 55,
      weight: 0.9,
      accent: "#ffd84a",
      accent2: "#ff8f2d",
      description: "圆滚滚的一小块亮金，分量轻、回绳快，是矿工最先熟悉的好朋友。",
    },
    {
      id: "goldM",
      name: "中金块",
      category: "黄金",
      rarity: "常见",
      rarityKey: "common",
      value: 95,
      weight: 1.35,
      accent: "#ffcf3f",
      accent2: "#f17922",
      description: "个头扎实、成色漂亮，回收时会比小金块多花一点力气。",
    },
    {
      id: "goldL",
      name: "巨型金块",
      category: "黄金",
      rarity: "稀有",
      rarityKey: "rare",
      value: 155,
      weight: 2.05,
      accent: "#ffe56a",
      accent2: "#e86717",
      description: "矿山里最耀眼的大家伙。分值很高，但沉重得会让卷线器嗡嗡作响。",
    },
    {
      id: "diamond",
      name: "星蓝钻石",
      category: "宝石",
      rarity: "史诗",
      rarityKey: "epic",
      value: 320,
      weight: 0.78,
      accent: "#75f4ff",
      accent2: "#476cff",
      description: "几乎感觉不到重量的蓝色宝石，切面像霓虹星环一样明亮。",
    },
    {
      id: "rockS",
      name: "路边石块",
      category: "杂物",
      rarity: "普通",
      rarityKey: "ordinary",
      value: 15,
      weight: 1.55,
      accent: "#a995ff",
      accent2: "#5a4da5",
      description: "不值几个钱，却比看起来更沉。空钩前最好先看清它和黄金的位置。",
    },
    {
      id: "rockL",
      name: "沉重岩块",
      category: "杂物",
      rarity: "普通",
      rarityKey: "ordinary",
      value: 25,
      weight: 2.35,
      accent: "#8177d9",
      accent2: "#39336f",
      description: "矿层里的大块头，回收慢得让人着急。避开它，把钩子留给真正的宝藏。",
    },
    {
      id: "bone",
      name: "古老骨头",
      category: "杂物",
      rarity: "普通",
      rarityKey: "ordinary",
      value: 10,
      weight: 0.68,
      accent: "#d9fbff",
      accent2: "#6aa2c5",
      description: "轻飘飘的旧骨头，回收很快，可惜几乎换不到金币。",
    },
    {
      id: "bag",
      name: "神秘福袋",
      category: "奇物",
      rarity: "稀有",
      rarityKey: "rare",
      value: "40–220",
      weight: 1,
      accent: "#ff83e5",
      accent2: "#7d3bd1",
      description: "袋口系得严严实实，只有真正拉回地面，才知道里面藏着多少金币。",
    },
    {
      id: "tnt",
      name: "高能炸药",
      category: "奇物",
      rarity: "史诗",
      rarityKey: "epic",
      value: 160,
      weight: 1.12,
      accent: "#ff6b7f",
      accent2: "#b51f52",
      description: "引线还在滋滋冒光！成功回收会得到奖金，也会让整座矿场震上一震。",
    },
  ];

  const TREASURE_BY_ID = new Map(TREASURES.map((item) => [item.id, item]));

  const dom = {
    entryButton: document.getElementById("treasureButton"),
    entryCount: document.getElementById("treasureButtonCount"),
    homeButton: document.getElementById("homeTreasureButton"),
    homeCount: document.getElementById("homeTreasureCount"),
    modal: document.getElementById("treasureModal"),
    panel: document.querySelector(".treasure-panel"),
    closeButton: document.getElementById("treasureCloseButton"),
    doneButton: document.getElementById("treasureDoneButton"),
    grid: document.getElementById("treasureGrid"),
    progressText: document.getElementById("treasureProgressText"),
    progressFill: document.getElementById("treasureProgressFill"),
    toast: document.getElementById("treasureUnlockToast"),
  };

  const state = {
    discovered: loadDiscovered(),
    fresh: new Set(),
    modalOpen: false,
    previousFocus: null,
    toastTimer: 0,
  };

  function loadDiscovered() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return new Set();
      return new Set(parsed.filter((id) => TREASURE_BY_ID.has(id)));
    } catch (error) {
      return new Set();
    }
  }

  function saveDiscovered() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...state.discovered]));
    } catch (error) {
      // 隐私模式或本地文件禁用存储时，图鉴仍在当前页面会话内生效。
    }
  }

  function recoverySpeed(weight) {
    return Math.round(Math.max(36, 128 / weight));
  }

  function weightLabel(weight) {
    if (weight <= 0.85) return "轻盈";
    if (weight <= 1.15) return "适中";
    if (weight <= 1.75) return "偏重";
    return "沉重";
  }

  function speedPercent(weight) {
    const speed = recoverySpeed(weight);
    return Math.round(Math.min(100, Math.max(28, (speed / 190) * 100)));
  }

  function treasureIcon(id) {
    const gradientId = `treasure-gradient-${id}`;
    const highlightId = `treasure-highlight-${id}`;
    const defs = `
      <defs>
        <linearGradient id="${gradientId}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fff5b0" />
          <stop offset="44%" stop-color="#ffd03e" />
          <stop offset="100%" stop-color="#d36a16" />
        </linearGradient>
        <linearGradient id="${highlightId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff" stop-opacity=".95" />
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
        </linearGradient>
      </defs>`;

    if (id === "goldS" || id === "goldM" || id === "goldL") {
      const scale = id === "goldS" ? 0.78 : id === "goldM" ? 0.92 : 1.08;
      return `<svg class="treasure-icon" viewBox="0 0 96 96" aria-hidden="true">${defs}<g transform="translate(48 49) scale(${scale}) translate(-48 -49)"><path d="M19 48L27 25L47 17L71 25L82 48L71 70L47 80L24 69Z" fill="url(#${gradientId})" stroke="#7a3b0d" stroke-width="3"/><path d="M27 42L34 27L52 23L45 44Z" fill="url(#${highlightId})"/><path d="M46 45L69 35L74 51L56 63L44 57Z" fill="#ffe77a" opacity=".58"/><path d="M28 63L48 58L67 65" fill="none" stroke="#9c4a10" stroke-width="4" stroke-linecap="round" opacity=".5"/></g></svg>`;
    }

    if (id === "diamond") {
      return `<svg class="treasure-icon" viewBox="0 0 96 96" aria-hidden="true"><defs><linearGradient id="${gradientId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e8ffff"/><stop offset="40%" stop-color="#66ecff"/><stop offset="100%" stop-color="#2550d9"/></linearGradient></defs><path d="M26 18H70L85 39L48 83L11 39Z" fill="url(#${gradientId})" stroke="#b9fbff" stroke-width="3"/><path d="M26 18L38 39H58L70 18Z" fill="#d5ffff" opacity=".8"/><path d="M11 39H38L48 83Z" fill="#248edb" opacity=".76"/><path d="M85 39H58L48 83Z" fill="#ff4bbf" opacity=".56"/><path d="M26 18L38 39L48 83M70 18L58 39M38 39H58" fill="none" stroke="#eaffff" stroke-width="2" opacity=".75"/></svg>`;
    }

    if (id === "rockS" || id === "rockL") {
      const scale = id === "rockS" ? 0.82 : 1.05;
      return `<svg class="treasure-icon" viewBox="0 0 96 96" aria-hidden="true"><g transform="translate(48 49) scale(${scale}) translate(-48 -49)"><path d="M14 47L24 23L47 12L76 24L84 52L69 75L30 79L14 63Z" fill="#4b4a88" stroke="#b8a8ff" stroke-width="3"/><path d="M25 31L45 20L54 40L34 51L19 46Z" fill="#8c82df" opacity=".72"/><path d="M52 41L73 31L77 51L60 63L48 53Z" fill="#292b62"/><path d="M31 56L48 50L61 64" fill="none" stroke="#ff49d1" stroke-width="3" stroke-linecap="round"/></g></svg>`;
    }

    if (id === "bone") {
      return `<svg class="treasure-icon" viewBox="0 0 96 96" aria-hidden="true"><g transform="rotate(-26 48 48)"><path d="M28 48H68" stroke="#46627e" stroke-width="16" stroke-linecap="round"/><path d="M28 48H68" stroke="#e8fbff" stroke-width="10" stroke-linecap="round"/><circle cx="26" cy="39" r="11" fill="#e8fbff" stroke="#46627e" stroke-width="3"/><circle cx="26" cy="57" r="11" fill="#e8fbff" stroke="#46627e" stroke-width="3"/><circle cx="70" cy="39" r="11" fill="#e8fbff" stroke="#46627e" stroke-width="3"/><circle cx="70" cy="57" r="11" fill="#e8fbff" stroke="#46627e" stroke-width="3"/></g></svg>`;
    }

    if (id === "bag") {
      return `<svg class="treasure-icon" viewBox="0 0 96 96" aria-hidden="true"><defs><linearGradient id="${gradientId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#d98aff"/><stop offset="50%" stop-color="#8e42cc"/><stop offset="100%" stop-color="#3f185f"/></linearGradient></defs><path d="M35 18H61L67 34C84 43 87 67 72 78C58 88 38 88 24 78C9 67 12 43 29 34Z" fill="url(#${gradientId})" stroke="#ffb3f4" stroke-width="3"/><path d="M30 35C40 41 56 41 66 35" fill="none" stroke="#ffd84a" stroke-width="5" stroke-linecap="round"/><text x="48" y="67" text-anchor="middle" font-size="31" font-weight="900" fill="#ffd84a" stroke="#54246c" stroke-width="2">?</text></svg>`;
    }

    return `<svg class="treasure-icon" viewBox="0 0 96 96" aria-hidden="true"><defs><linearGradient id="${gradientId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff8ba0"/><stop offset="52%" stop-color="#e52f59"/><stop offset="100%" stop-color="#77183b"/></linearGradient></defs><rect x="25" y="28" width="46" height="55" rx="8" fill="url(#${gradientId})" stroke="#ffb3c0" stroke-width="3"/><rect x="26" y="47" width="44" height="17" fill="#ffd84a"/><text x="48" y="60" text-anchor="middle" font-family="monospace" font-size="11" font-weight="900" fill="#32142c">TNT</text><path d="M52 28C53 15 64 10 69 18" fill="none" stroke="#ffd84a" stroke-width="4" stroke-linecap="round"/><circle cx="69" cy="18" r="4" fill="#fff4ad"/></svg>`;
  }

  function updateEntryBadges() {
    const count = state.discovered.size;
    const total = TREASURES.length;
    const text = `${count}/${total}`;
    dom.entryCount.textContent = text;
    dom.homeCount.textContent = text;
    dom.entryButton.setAttribute("aria-label", `打开宝藏图鉴，已发现 ${count} / ${total}`);
    dom.entryButton.classList.toggle("has-progress", count > 0);
    dom.entryButton.classList.toggle("is-complete", count === total);
    dom.homeButton.classList.toggle("is-complete", count === total);
  }

  function cardTemplate(item, index) {
    const unlocked = state.discovered.has(item.id);
    const number = String(index + 1).padStart(2, "0");

    if (!unlocked) {
      return `
        <article class="treasure-card is-locked" aria-label="未发现的宝藏，第 ${index + 1} 号">
          <div class="treasure-card__top">
            <span class="treasure-rarity rarity--locked">未发现</span>
            <span class="treasure-category">NO. ${number}</span>
          </div>
          <div class="treasure-art" style="--accent: #79839f; --accent2: #33384f;">
            ${treasureIcon(item.id)}
            <span class="treasure-lock" aria-hidden="true"><i></i></span>
          </div>
          <div class="treasure-card__body">
            <div class="treasure-card__title">
              <h3>未知宝藏</h3>
              <span>#${number}</span>
            </div>
            <p class="treasure-description">继续挖矿，成功回收它以后就会解锁完整档案。</p>
            <dl class="treasure-stats">
              <div><dt>分值</dt><dd>？？</dd></div>
              <div><dt>重量</dt><dd>？？</dd></div>
              <div><dt>回收</dt><dd>？？</dd></div>
            </dl>
          </div>
        </article>`;
    }

    const isNew = state.fresh.has(item.id);
    const speed = recoverySpeed(item.weight);
    const speedWidth = speedPercent(item.weight);
    return `
      <article class="treasure-card is-unlocked rarity-card--${item.rarityKey}" data-treasure-id="${item.id}" aria-label="${item.name}，${item.rarity}，分值 ${item.value}" style="--accent: ${item.accent}; --accent2: ${item.accent2};">
        <div class="treasure-card__top">
          <span class="treasure-rarity rarity--${item.rarityKey}">${item.rarity}</span>
          <span class="treasure-category">${item.category} · NO. ${number}</span>
        </div>
        <div class="treasure-art">
          ${treasureIcon(item.id)}
          ${isNew ? "<span class=\"treasure-new-badge\">NEW</span>" : ""}
        </div>
        <div class="treasure-card__body">
          <div class="treasure-card__title">
            <h3>${item.name}</h3>
            <span>#${number}</span>
          </div>
          <p class="treasure-description">${item.description}</p>
          <dl class="treasure-stats">
            <div><dt>分值</dt><dd>+${item.value}</dd></div>
            <div><dt>重量</dt><dd>${item.weight.toFixed(2)}</dd></div>
            <div><dt>回收</dt><dd>${speed}</dd></div>
          </dl>
          <div class="treasure-speed" aria-label="${weightLabel(item.weight)}回收，速度 ${speed}">
            <span><i style="width: ${speedWidth}%"></i></span>
            <small>${weightLabel(item.weight)}回收 · ${speed} px/s</small>
          </div>
        </div>
      </article>`;
  }

  function renderCatalog() {
    const count = state.discovered.size;
    const total = TREASURES.length;
    dom.progressText.textContent = `已发现 ${count} / ${total}`;
    dom.progressFill.style.width = `${Math.round((count / total) * 100)}%`;
    dom.grid.innerHTML = TREASURES.map(cardTemplate).join("");
  }

  function openCatalog() {
    if (state.modalOpen) return;
    state.modalOpen = true;
    dom.toast.classList.remove("is-visible");
    state.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    renderCatalog();
    dom.modal.hidden = false;
    document.body.classList.add("treasure-open");
    document.dispatchEvent(new CustomEvent("goldminer:treasure-open"));
    window.requestAnimationFrame(() => dom.closeButton.focus({ preventScroll: true }));
  }

  function closeCatalog() {
    if (!state.modalOpen) return;
    state.modalOpen = false;
    dom.modal.hidden = true;
    document.body.classList.remove("treasure-open");
    state.fresh.clear();
    document.dispatchEvent(new CustomEvent("goldminer:treasure-close"));
    if (state.previousFocus && document.contains(state.previousFocus)) {
      state.previousFocus.focus({ preventScroll: true });
    }
    state.previousFocus = null;
  }

  function showUnlockToast(item) {
    dom.toast.innerHTML = `<span>NEW ARCHIVE</span><strong>图鉴解锁</strong><b>${item.name}</b>`;
    dom.toast.classList.add("is-visible");
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => {
      dom.toast.classList.remove("is-visible");
    }, 2600);
  }

  function handleCollected(event) {
    const type = event.detail && event.detail.type;
    const item = TREASURE_BY_ID.get(type);
    if (!item || state.discovered.has(type)) return;

    state.discovered.add(type);
    state.fresh.add(type);
    saveDiscovered();
    updateEntryBadges();
    showUnlockToast(item);
    if (state.modalOpen) renderCatalog();
  }

  function trapFocus(event) {
    const focusable = [...dom.panel.querySelectorAll("button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex='-1'])")].filter(
      (element) => !element.hidden && element.offsetParent !== null,
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  dom.entryButton.addEventListener("click", openCatalog);
  dom.homeButton.addEventListener("click", openCatalog);
  dom.closeButton.addEventListener("click", closeCatalog);
  dom.doneButton.addEventListener("click", closeCatalog);
  dom.modal.addEventListener("click", (event) => {
    if (event.target.closest("[data-treasure-close]")) closeCatalog();
  });
  document.addEventListener("goldminer:collect", handleCollected);

  window.addEventListener(
    "keydown",
    (event) => {
      if (state.modalOpen) {
        if (event.code === "Escape" || event.code === "KeyT") {
          event.preventDefault();
          event.stopImmediatePropagation();
          closeCatalog();
          return;
        }
        if (event.code === "Tab") trapFocus(event);
        return;
      }

      if (event.code === "KeyT" && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) {
        const target = event.target;
        const isTyping = target instanceof HTMLElement && (target.matches("input, textarea, select") || target.isContentEditable);
        if (!isTyping) {
          event.preventDefault();
          event.stopImmediatePropagation();
          openCatalog();
        }
      }
    },
    true,
  );

  updateEntryBadges();
})();
