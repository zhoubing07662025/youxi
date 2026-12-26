(() => {
  "use strict";

  const STORAGE_KEY = "gold-rush-profile-v1";
  const profileScreen = document.getElementById("profileScreen");
  if (!profileScreen) return;

  const dom = {
    profileButton: document.getElementById("profileButton"),
    homeButton: document.getElementById("homeButton"),
    helpButton: document.getElementById("helpButton"),
    homeScreen: document.getElementById("homeScreen"),
    gameScreen: document.getElementById("gameScreen"),
    pauseButton: document.getElementById("pauseButton"),
    pauseLabel: document.getElementById("pauseLabel"),
    overlay: document.getElementById("overlay"),
    profileScreen,
    profileBackButton: document.getElementById("profileBackButton"),
    profileEyebrow: document.getElementById("profileEyebrow"),
    profileTitle: document.getElementById("profileTitle"),
    profileAvatar: document.getElementById("profileAvatar"),
    profileAvatarPicker: document.getElementById("profileAvatarPicker"),
    profileNicknameForm: document.getElementById("profileNicknameForm"),
    profileNicknameInput: document.getElementById("profileNicknameInput"),
    profileRankTitle: document.getElementById("profileRankTitle"),
    profileRankLevel: document.getElementById("profileRankLevel"),
    profileProgressBar: document.getElementById("profileProgressBar"),
    profileProgressText: document.getElementById("profileProgressText"),
    profileStats: document.getElementById("profileStats"),
    profileSummary: document.getElementById("profileSummary"),
    profileBadges: document.getElementById("profileBadges"),
    profileSaveHint: document.getElementById("profileSaveHint"),
    profileResetButton: document.getElementById("profileResetButton"),
    profileResetDialog: document.getElementById("profileResetDialog"),
    profileResetCancel: document.getElementById("profileResetCancel"),
    profileResetConfirm: document.getElementById("profileResetConfirm"),
    profileLiveStatus: document.getElementById("profileLiveStatus"),
  };

  const AVATARS = [
    { id: "miner", glyph: "⛏", label: "矿工帽" },
    { id: "diamond", glyph: "◆", label: "蓝钻" },
    { id: "star", glyph: "★", label: "幸运星" },
    { id: "volt", glyph: "ϟ", label: "电光" },
  ];

  const BADGES = [
    {
      id: "first-clear",
      icon: "01",
      title: "初次通关",
      description: "通过任意一个矿场关卡",
      unlocked: (stats) => stats.levelsCleared >= 1,
      progress: (stats) => `${Math.min(stats.levelsCleared, 1)} / 1`,
    },
    {
      id: "diamond-hunter",
      icon: "◆",
      title: "钻石猎手",
      description: "成功挖到一颗钻石",
      unlocked: (stats) => stats.diamonds >= 1,
      progress: (stats) => `${Math.min(stats.diamonds, 1)} / 1`,
    },
    {
      id: "collector",
      icon: "✦",
      title: "收藏家",
      description: "累计收集 10 件矿场物品",
      unlocked: (stats) => stats.collectedItems >= 10,
      progress: (stats) => `${Math.min(stats.collectedItems, 10)} / 10`,
    },
    {
      id: "gold-rush",
      icon: "G",
      title: "黄金狂潮",
      description: "累计挖到 1,500 金币",
      unlocked: (stats) => stats.lifetimeCoins >= 1500,
      progress: (stats) => `${Math.min(stats.lifetimeCoins, 1500).toLocaleString("zh-CN")} / 1,500`,
    },
    {
      id: "veteran",
      icon: "V",
      title: "矿场常客",
      description: "开始至少 3 局游戏",
      unlocked: (stats) => stats.gamesPlayed >= 3,
      progress: (stats) => `${Math.min(stats.gamesPlayed, 3)} / 3`,
    },
    {
      id: "mine-king",
      icon: "♛",
      title: "霓虹矿王",
      description: "完成全部 6 个关卡",
      unlocked: (stats) => stats.wins >= 1,
      progress: (stats) => `${stats.wins >= 1 ? 1 : Math.min(stats.levelsCleared, 5)} / 6`,
    },
  ];

  function createDefaultState() {
    return {
      nickname: "新矿工",
      avatar: "miner",
      stats: {
        gamesPlayed: 0,
        levelsCleared: 0,
        wins: 0,
        failures: 0,
        bestLevel: 1,
        bestRunScore: 0,
        lifetimeCoins: 0,
        diamonds: 0,
        tnt: 0,
        collectedItems: 0,
      },
    };
  }

  function nonNegativeInteger(value, fallback = 0) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(0, Math.round(number)) : fallback;
  }

  function normalizeState(raw) {
    const defaults = createDefaultState();
    if (!raw || typeof raw !== "object") return defaults;

    const nickname = typeof raw.nickname === "string" && raw.nickname.trim()
      ? raw.nickname.trim().slice(0, 12)
      : defaults.nickname;
    const avatar = AVATARS.some((item) => item.id === raw.avatar) ? raw.avatar : defaults.avatar;
    const sourceStats = raw.stats && typeof raw.stats === "object" ? raw.stats : {};

    return {
      nickname,
      avatar,
      stats: {
        gamesPlayed: nonNegativeInteger(sourceStats.gamesPlayed),
        levelsCleared: nonNegativeInteger(sourceStats.levelsCleared),
        wins: nonNegativeInteger(sourceStats.wins),
        failures: nonNegativeInteger(sourceStats.failures),
        bestLevel: Math.max(1, Math.min(6, nonNegativeInteger(sourceStats.bestLevel, 1))),
        bestRunScore: nonNegativeInteger(sourceStats.bestRunScore),
        lifetimeCoins: nonNegativeInteger(sourceStats.lifetimeCoins),
        diamonds: nonNegativeInteger(sourceStats.diamonds),
        tnt: nonNegativeInteger(sourceStats.tnt),
        collectedItems: nonNegativeInteger(sourceStats.collectedItems),
      },
    };
  }

  function loadState() {
    try {
      return normalizeState(JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"));
    } catch (error) {
      return createDefaultState();
    }
  }

  function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      // 隐私模式或禁用存储时，资料仍可在本次页面会话中正常使用。
    }
  }

  function avatarById(id) {
    return AVATARS.find((item) => item.id === id) || AVATARS[0];
  }

  function getRank(stats) {
    const step = 600;
    const level = Math.min(99, 1 + Math.floor(stats.lifetimeCoins / step));
    const currentFloor = (level - 1) * step;
    const nextFloor = level * step;
    const progress = level >= 99 ? 1 : Math.max(0, Math.min(1, (stats.lifetimeCoins - currentFloor) / step));

    let title = "新矿工";
    if (stats.wins > 0) title = "霓虹矿王";
    else if (stats.lifetimeCoins >= 3000) title = "黄金大亨";
    else if (stats.levelsCleared >= 3) title = "资深矿工";
    else if (stats.lifetimeCoins >= 600) title = "见习矿工";

    return {
      level,
      title,
      progress,
      remaining: Math.max(0, nextFloor - stats.lifetimeCoins),
      currentFloor,
      nextFloor,
    };
  }

  function formatNumber(value) {
    return Math.round(value).toLocaleString("zh-CN");
  }

  let state = loadState();
  let returnView = "home";
  let saveHintTimer = 0;

  function showSaveHint(message, isError = false) {
    dom.profileSaveHint.textContent = message;
    dom.profileSaveHint.classList.toggle("is-error", isError);
    dom.profileSaveHint.classList.add("is-visible");
    window.clearTimeout(saveHintTimer);
    saveHintTimer = window.setTimeout(() => {
      dom.profileSaveHint.classList.remove("is-visible");
    }, 1800);
  }

  function renderAvatarPicker() {
    const buttons = AVATARS.map((avatar) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "profile-avatar-option";
      button.dataset.avatar = avatar.id;
      button.setAttribute("aria-label", `选择${avatar.label}头像`);
      button.setAttribute("aria-pressed", String(state.avatar === avatar.id));

      const icon = document.createElement("span");
      icon.className = "profile-avatar-option__icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = avatar.glyph;
      const label = document.createElement("span");
      label.className = "profile-avatar-option__label";
      label.textContent = avatar.label;
      button.append(icon, label);
      return button;
    });
    dom.profileAvatarPicker.replaceChildren(...buttons);
  }

  function renderStats(stats) {
    const items = [
      { label: "已玩局数", value: formatNumber(stats.gamesPlayed), unit: "局" },
      { label: "通过关卡", value: formatNumber(stats.levelsCleared), unit: "关" },
      { label: "最高到达", value: `${stats.bestLevel} / 6`, unit: "" },
      { label: "单局最高奖金", value: formatNumber(stats.bestRunScore), unit: "金币" },
      { label: "累计挖矿金币", value: formatNumber(stats.lifetimeCoins), unit: "金币" },
      { label: "钻石收藏", value: formatNumber(stats.diamonds), unit: "颗" },
    ];

    const cards = items.map((item) => {
      const card = document.createElement("article");
      card.className = "profile-stat";
      const label = document.createElement("span");
      label.textContent = item.label;
      const valueRow = document.createElement("div");
      const strong = document.createElement("strong");
      strong.textContent = item.value;
      valueRow.append(strong);
      if (item.unit) {
        const unit = document.createElement("small");
        unit.textContent = item.unit;
        valueRow.append(unit);
      }
      card.append(label, valueRow);
      return card;
    });
    dom.profileStats.replaceChildren(...cards);
  }

  function renderBadges(stats) {
    const cards = BADGES.map((badge) => {
      const unlocked = badge.unlocked(stats);
      const card = document.createElement("article");
      card.className = `profile-badge${unlocked ? " is-unlocked" : " is-locked"}`;
      card.dataset.badge = badge.id;

      const icon = document.createElement("span");
      icon.className = "profile-badge__icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = unlocked ? badge.icon : "?";

      const copy = document.createElement("div");
      const title = document.createElement("h4");
      title.textContent = badge.title;
      const description = document.createElement("p");
      description.textContent = badge.description;
      const progress = document.createElement("span");
      progress.className = "profile-badge__progress";
      progress.textContent = unlocked ? "已解锁" : badge.progress(stats);
      copy.append(title, description, progress);
      card.append(icon, copy);
      return card;
    });
    dom.profileBadges.replaceChildren(...cards);
  }

  function renderProfile() {
    const avatar = avatarById(state.avatar);
    const stats = state.stats;
    const rank = getRank(stats);
    const isGameTheme = document.body.dataset.mode === "game";

    dom.profileEyebrow.textContent = isGameTheme ? "NEON MINER DATABASE // LOCAL SAVE" : "MINER STORYBOOK // LOCAL SAVE";
    dom.profileTitle.textContent = isGameTheme ? "矿工终端" : "矿工档案";
    dom.profileAvatar.textContent = avatar.glyph;
    dom.profileAvatar.dataset.avatar = avatar.id;
    dom.profileAvatar.setAttribute("aria-label", `当前头像：${avatar.label}`);
    dom.profileRankTitle.textContent = rank.title;
    dom.profileRankLevel.textContent = `LV.${String(rank.level).padStart(2, "0")}`;
    dom.profileProgressBar.style.width = `${Math.round(rank.progress * 100)}%`;
    dom.profileProgressText.textContent = rank.level >= 99
      ? "已达到最高等级"
      : `距离下一等级还差 ${formatNumber(rank.remaining)} 累计金币`;

    if (document.activeElement !== dom.profileNicknameInput) {
      dom.profileNicknameInput.value = state.nickname;
    }

    dom.profileSummary.textContent = `累计收集 ${formatNumber(stats.collectedItems)} 件物品 · 触发炸药 ${formatNumber(stats.tnt)} 次 · 完整通关 ${formatNumber(stats.wins)} 次`;
    renderAvatarPicker();
    renderStats(stats);
    renderBadges(stats);
    dom.profileButton.setAttribute("aria-label", `${state.nickname}的个人主页`);
  }

  function openProfile() {
    const gameVisible = !dom.gameScreen.hidden;
    returnView = gameVisible ? "game" : "home";

    if (gameVisible && !dom.pauseButton.disabled && dom.overlay.hidden) {
      dom.pauseButton.click();
    }

    dom.homeScreen.hidden = true;
    dom.gameScreen.hidden = true;
    dom.homeButton.hidden = true;
    dom.helpButton.hidden = true;
    dom.profileScreen.hidden = false;
    document.body.dataset.view = "profile";
    dom.profileButton.setAttribute("aria-pressed", "true");
    dom.profileResetDialog.hidden = true;
    renderProfile();
    dom.profileTitle.setAttribute("tabindex", "-1");
    dom.profileTitle.focus({ preventScroll: true });
    dom.profileLiveStatus.textContent = `已打开${state.nickname}的个人主页。`;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeProfile() {
    if (dom.profileScreen.hidden) return;
    dom.profileScreen.hidden = true;
    dom.profileResetDialog.hidden = true;
    dom.profileButton.setAttribute("aria-pressed", "false");
    document.body.dataset.view = returnView;

    if (returnView === "game") {
      dom.gameScreen.hidden = false;
      dom.homeButton.hidden = false;
    } else {
      dom.homeScreen.hidden = false;
      dom.homeButton.hidden = true;
    }
    dom.helpButton.hidden = false;
    dom.profileLiveStatus.textContent = "已关闭个人主页。";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openResetDialog() {
    dom.profileResetDialog.hidden = false;
    dom.profileResetCancel.focus({ preventScroll: true });
  }

  function closeResetDialog() {
    dom.profileResetDialog.hidden = true;
    dom.profileResetButton.focus({ preventScroll: true });
  }

  function resetProfile() {
    state = createDefaultState();
    persistState();
    dom.profileResetDialog.hidden = true;
    renderProfile();
    showSaveHint("个人资料和统计已清空");
    dom.profileLiveStatus.textContent = "个人资料和游戏统计已清空。";
  }

  dom.profileButton.addEventListener("click", () => {
    if (dom.profileScreen.hidden) openProfile();
    else closeProfile();
  });
  dom.profileBackButton.addEventListener("click", closeProfile);

  dom.profileAvatarPicker.addEventListener("click", (event) => {
    const button = event.target.closest("[data-avatar]");
    if (!button) return;
    state.avatar = button.dataset.avatar;
    persistState();
    renderProfile();
    showSaveHint("头像已更新");
  });

  dom.profileNicknameForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const nickname = dom.profileNicknameInput.value.trim().replace(/\s+/g, " ").slice(0, 12);
    if (!nickname) {
      showSaveHint("昵称不能为空", true);
      dom.profileNicknameInput.focus();
      return;
    }
    state.nickname = nickname;
    persistState();
    renderProfile();
    showSaveHint("昵称已保存");
  });

  dom.profileResetButton.addEventListener("click", openResetDialog);
  dom.profileResetCancel.addEventListener("click", closeResetDialog);
  dom.profileResetConfirm.addEventListener("click", resetProfile);
  dom.profileResetDialog.addEventListener("click", (event) => {
    if (event.target === dom.profileResetDialog) closeResetDialog();
  });

  // 捕获阶段拦截游戏快捷键，避免在个人主页里按 P/Escape 时误操作后台游戏。
  window.addEventListener("keydown", (event) => {
    if (dom.profileScreen.hidden) return;

    if (!dom.profileResetDialog.hidden) {
      if (event.code === "Escape") {
        event.preventDefault();
        closeResetDialog();
      }
      event.stopImmediatePropagation();
      return;
    }

    if (event.code === "Escape") {
      event.preventDefault();
      closeProfile();
    }
    event.stopImmediatePropagation();
  }, true);

  window.addEventListener("goldrush:game-start", () => {
    state.stats.gamesPlayed += 1;
    persistState();
    if (!dom.profileScreen.hidden) renderProfile();
  });

  window.addEventListener("goldrush:item-collected", (event) => {
    const detail = event.detail || {};
    const value = nonNegativeInteger(detail.value);
    const level = Math.max(1, Math.min(6, nonNegativeInteger(detail.level, 1)));
    state.stats.lifetimeCoins += value;
    state.stats.collectedItems += 1;
    state.stats.bestRunScore = Math.max(state.stats.bestRunScore, nonNegativeInteger(detail.totalScore));
    state.stats.bestLevel = Math.max(state.stats.bestLevel, level);
    if (detail.type === "diamond") state.stats.diamonds += 1;
    if (detail.type === "tnt") state.stats.tnt += 1;
    persistState();
    if (!dom.profileScreen.hidden) renderProfile();
  });

  window.addEventListener("goldrush:level-finished", (event) => {
    const detail = event.detail || {};
    const finishedLevel = Math.max(1, Math.min(6, nonNegativeInteger(detail.level, 1)));
    state.stats.bestRunScore = Math.max(state.stats.bestRunScore, nonNegativeInteger(detail.totalScore));

    if (detail.passed) {
      state.stats.levelsCleared += 1;
      state.stats.bestLevel = Math.max(state.stats.bestLevel, Math.min(6, finishedLevel + 1));
      if (detail.final) state.stats.wins += 1;
    } else {
      state.stats.failures += 1;
    }
    persistState();
    if (!dom.profileScreen.hidden) renderProfile();
  });

  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    state = loadState();
    if (!dom.profileScreen.hidden) renderProfile();
  });

  dom.profileButton.setAttribute("aria-pressed", "false");
  renderProfile();
})();
