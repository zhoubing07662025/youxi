(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;

  const W = 480;
  const H = 270;
  const RENDER_SCALE = canvas.width / W;
  const GROUND_Y = 101;
  const ANCHOR_X = 255;
  const ANCHOR_Y = 102;
  const SWING_RADIUS = 17;
  const MAX_ANGLE = 1.22;
  const TAU = Math.PI * 2;
  const SWING_SPEED = 2.12;
  const EXTEND_SPEED = 178;
  const EMPTY_RETRACT_SPEED = 238;

  const dom = {
    homeScreen: document.getElementById("homeScreen"),
    gameScreen: document.getElementById("gameScreen"),
    homeStartButton: document.getElementById("homeStartButton"),
    homeLearnButton: document.getElementById("homeLearnButton"),
    homeHowTo: document.getElementById("homeHowTo"),
    homeButton: document.getElementById("homeButton"),
    levelValue: document.getElementById("levelValue"),
    levelScore: document.getElementById("levelScore"),
    targetScore: document.getElementById("targetScore"),
    totalScore: document.getElementById("totalScore"),
    timeValue: document.getElementById("timeValue"),
    scoreProgress: document.getElementById("scoreProgress"),
    timeProgress: document.getElementById("timeProgress"),
    scoreCard: document.getElementById("scoreCard"),
    timeCard: document.getElementById("timeCard"),
    toast: document.getElementById("toast"),
    overlay: document.getElementById("overlay"),
    overlayEyebrow: document.getElementById("overlayEyebrow"),
    overlayTitle: document.getElementById("overlayTitle"),
    overlayText: document.getElementById("overlayText"),
    overlayStats: document.getElementById("overlayStats"),
    overlayHint: document.getElementById("overlayHint"),
    primaryButton: document.getElementById("primaryButton"),
    secondaryButton: document.getElementById("secondaryButton"),
    launchButton: document.getElementById("launchButton"),
    launchLabel: document.getElementById("launchLabel"),
    pauseButton: document.getElementById("pauseButton"),
    pauseLabel: document.getElementById("pauseLabel"),
    restartButton: document.getElementById("restartButton"),
    soundButton: document.getElementById("soundButton"),
    soundIcon: document.getElementById("soundIcon"),
    soundLabel: document.getElementById("soundLabel"),
    helpButton: document.getElementById("helpButton"),
    liveStatus: document.getElementById("liveStatus"),
  };

  const LEVELS = [
    {
      target: 280,
      time: 55,
      items: { goldS: 5, goldM: 3, goldL: 1, rockS: 2, rockL: 0, bone: 1, bag: 1, diamond: 0, tnt: 0 },
    },
    {
      target: 400,
      time: 52,
      items: { goldS: 4, goldM: 4, goldL: 1, rockS: 3, rockL: 0, bone: 1, bag: 1, diamond: 1, tnt: 0 },
    },
    {
      target: 520,
      time: 50,
      items: { goldS: 5, goldM: 4, goldL: 2, rockS: 3, rockL: 1, bone: 1, bag: 2, diamond: 1, tnt: 1 },
    },
    {
      target: 680,
      time: 48,
      items: { goldS: 5, goldM: 5, goldL: 2, rockS: 4, rockL: 1, bone: 1, bag: 2, diamond: 2, tnt: 1 },
    },
    {
      target: 850,
      time: 46,
      items: { goldS: 6, goldM: 5, goldL: 2, rockS: 4, rockL: 2, bone: 2, bag: 2, diamond: 2, tnt: 2 },
    },
    {
      target: 1050,
      time: 45,
      items: { goldS: 6, goldM: 6, goldL: 3, rockS: 3, rockL: 2, bone: 2, bag: 2, diamond: 3, tnt: 2 },
    },
  ];

  const OBJECT_TYPES = {
    goldS: { sprite: "gold", scale: 1, radius: 7, value: 55, weight: 0.9, name: "小金块" },
    goldM: { sprite: "gold", scale: 2, radius: 12, value: 95, weight: 1.35, name: "中金块" },
    goldL: { sprite: "gold", scale: 3, radius: 18, value: 155, weight: 2.05, name: "大金块" },
    diamond: { sprite: "diamond", scale: 2, radius: 10, value: 320, weight: 0.78, name: "钻石" },
    rockS: { sprite: "rock", scale: 1, radius: 8, value: 15, weight: 1.55, name: "小石头" },
    rockL: { sprite: "rock", scale: 2, radius: 13, value: 25, weight: 2.35, name: "大石头" },
    bone: { sprite: "bone", scale: 1, radius: 8, value: 10, weight: 0.68, name: "骨头" },
    bag: { sprite: "bag", scale: 1, radius: 9, value: 110, weight: 1.0, name: "神秘袋" },
    tnt: { sprite: "tnt", scale: 1, radius: 9, value: 160, weight: 1.12, name: "炸药" },
  };

  let mode = "home";
  let helpReturnMode = "home";
  let level = 1;
  let target = LEVELS[0].target;
  let timeLeft = LEVELS[0].time;
  let levelTimeLimit = LEVELS[0].time;
  let levelScore = 0;
  let totalScore = 0;
  let scoreAtLevelStart = 0;
  let targetReached = false;
  let objects = [];
  let particles = [];
  let floaters = [];
  let screenShake = 0;
  let cloudTime = 0;
  let lastFrame = performance.now();
  let toastTimeout = 0;
  let soundEnabled = true;
  let audioContext = null;
  let resumeAfterTreasure = false;
  let runStats = { diamonds: 0, tnt: 0 };
  let runStatsAtLevelStart = { diamonds: 0, tnt: 0 };

  const rope = {
    state: "swing",
    len: SWING_RADIUS,
    angle: 0,
    phase: 0,
    caught: null,
  };

  function mulberry32(seed) {
    let value = seed >>> 0;
    return () => {
      value += 0x6d2b79f5;
      let t = value;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const soilRandom = mulberry32(0x51f15e);
  const soilSpecks = Array.from({ length: 175 }, () => {
    const light = soilRandom() > 0.46;
    return {
      x: Math.floor(soilRandom() * W),
      y: 108 + Math.floor(soilRandom() * (H - 112)),
      w: 2 + Math.floor(soilRandom() * 5),
      h: 1 + Math.floor(soilRandom() * 2),
      color: light ? "rgba(249, 225, 173, 0.24)" : "rgba(70, 42, 31, 0.22)",
    };
  });

  const soilCracks = Array.from({ length: 24 }, () => ({
    x: Math.floor(soilRandom() * W),
    y: 120 + Math.floor(soilRandom() * (H - 134)),
    w: 8 + Math.floor(soilRandom() * 20),
  }));

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function formatTime(seconds) {
    const safe = Math.max(0, Math.ceil(seconds));
    return `00:${String(safe).padStart(2, "0")}`;
  }

  function shuffle(list, random) {
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function generateObjects(levelIndex) {
    const random = mulberry32(0x9e3779b9 + levelIndex * 7919);
    const queue = [];

    Object.entries(LEVELS[levelIndex - 1].items).forEach(([type, count]) => {
      for (let i = 0; i < count; i += 1) queue.push(type);
    });
    shuffle(queue, random);

    const bagValues = [60, 100, 150, 220, 40];
    const placed = [];

    queue.forEach((type, index) => {
      const spec = OBJECT_TYPES[type];
      let chosen = null;
      let fallback = null;
      let fallbackDistance = -1;

      for (let attempt = 0; attempt < 900; attempt += 1) {
        const depth = 31 + Math.pow(random(), 0.86) * 117;
        const y = GROUND_Y + depth;
        const cone = Math.max(48, depth * Math.tan(MAX_ANGLE) * 0.93);
        const x = clamp(ANCHOR_X + (random() * 2 - 1) * cone, 16 + spec.radius, W - 16 - spec.radius);

        let nearest = Infinity;
        let overlaps = false;
        for (const other of placed) {
          const distance = Math.hypot(x - other.x, y - other.y);
          nearest = Math.min(nearest, distance - other.radius - spec.radius);
          if (distance < other.radius + spec.radius + 5) {
            overlaps = true;
            break;
          }
        }

        const candidate = { type, x: Math.round(x), y: Math.round(y), radius: spec.radius };
        if (!overlaps) {
          chosen = candidate;
          break;
        }
        if (nearest > fallbackDistance) {
          fallbackDistance = nearest;
          fallback = candidate;
        }
      }

      const pos = chosen || fallback;
      const value = type === "bag" ? bagValues[Math.floor(random() * bagValues.length)] : spec.value;
      placed.push({
        ...pos,
        id: `${levelIndex}-${index}-${type}`,
        value,
        weight: spec.weight,
        collected: false,
        caught: false,
        wobble: random() * TAU,
      });
    });

    return placed;
  }

  function loadSoundPreference() {
    try {
      return localStorage.getItem("pixel-gold-rush-sound") !== "off";
    } catch (error) {
      return true;
    }
  }

  soundEnabled = loadSoundPreference();

  function updateSoundUi() {
    dom.soundButton.setAttribute("aria-pressed", String(soundEnabled));
    dom.soundButton.setAttribute("aria-label", soundEnabled ? "关闭音效" : "打开音效");
    dom.soundIcon.textContent = soundEnabled ? "♪" : "×";
    dom.soundLabel.textContent = soundEnabled ? "音效 开" : "音效 关";
  }

  function emitGameEvent(name, detail) {
    if (typeof window.dispatchEvent !== "function" || typeof CustomEvent !== "function") return;
    window.dispatchEvent(new CustomEvent(name, { detail }));
  }

  function ensureAudio() {
    if (!soundEnabled) return null;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    if (!audioContext) audioContext = new AudioCtor();
    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => {});
    }
    return audioContext;
  }

  function tone(frequency, duration, options = {}) {
    const audio = ensureAudio();
    if (!audio) return;

    const start = audio.currentTime + (options.delay || 0);
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const endFrequency = options.endFrequency || frequency;
    const volume = options.volume || 0.035;

    oscillator.type = options.type || "square";
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== frequency) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.025);
  }

  function playSound(name) {
    if (!soundEnabled) return;

    switch (name) {
      case "launch":
        tone(620, 0.1, { endFrequency: 250, type: "square", volume: 0.032 });
        break;
      case "catch":
        tone(170, 0.11, { endFrequency: 285, type: "triangle", volume: 0.04 });
        break;
      case "empty":
        tone(145, 0.08, { endFrequency: 105, type: "triangle", volume: 0.025 });
        break;
      case "score":
        tone(660, 0.065, { volume: 0.03 });
        tone(880, 0.075, { volume: 0.03, delay: 0.065 });
        tone(1100, 0.09, { volume: 0.028, delay: 0.13 });
        break;
      case "diamond":
        tone(880, 0.07, { volume: 0.028 });
        tone(1175, 0.075, { volume: 0.028, delay: 0.055 });
        tone(1568, 0.12, { volume: 0.026, delay: 0.11 });
        break;
      case "bag":
        tone(520, 0.07, { type: "triangle", volume: 0.035 });
        tone(780, 0.1, { type: "triangle", volume: 0.035, delay: 0.08 });
        break;
      case "boom":
        tone(115, 0.28, { endFrequency: 38, type: "sawtooth", volume: 0.065 });
        tone(70, 0.3, { endFrequency: 32, type: "square", volume: 0.035, delay: 0.03 });
        break;
      case "tick":
        tone(760, 0.035, { volume: 0.018 });
        break;
      case "target":
        tone(784, 0.08, { type: "triangle", volume: 0.035 });
        tone(988, 0.1, { type: "triangle", volume: 0.035, delay: 0.08 });
        break;
      case "level":
        tone(523, 0.09, { type: "triangle", volume: 0.04 });
        tone(659, 0.09, { type: "triangle", volume: 0.04, delay: 0.09 });
        tone(784, 0.09, { type: "triangle", volume: 0.04, delay: 0.18 });
        tone(1047, 0.2, { type: "triangle", volume: 0.04, delay: 0.27 });
        break;
      case "fail":
        tone(330, 0.13, { type: "sawtooth", volume: 0.028 });
        tone(247, 0.15, { type: "sawtooth", volume: 0.028, delay: 0.13 });
        tone(165, 0.24, { type: "sawtooth", volume: 0.028, delay: 0.28 });
        break;
      case "win":
        [523, 659, 784, 1047, 784, 1047, 1319].forEach((note, index) => {
          tone(note, index === 6 ? 0.3 : 0.1, { type: "triangle", volume: 0.04, delay: index * 0.11 });
        });
        break;
      case "pause":
        tone(420, 0.06, { endFrequency: 310, type: "triangle", volume: 0.028 });
        break;
      case "ui":
        tone(560, 0.055, { type: "triangle", volume: 0.025 });
        break;
      default:
        break;
    }
  }

  function setOverlayStats(items) {
    if (!items.length) {
      dom.overlayStats.hidden = true;
      dom.overlayStats.replaceChildren();
      return;
    }

    dom.overlayStats.hidden = false;
    dom.overlayStats.replaceChildren(
      ...items.map(([label, value]) => {
        const cell = document.createElement("div");
        cell.className = "overlay-stat";
        const small = document.createElement("span");
        small.textContent = label;
        const strong = document.createElement("strong");
        strong.textContent = value;
        cell.append(small, strong);
        return cell;
      }),
    );
  }

  function hideOverlay() {
    dom.overlay.hidden = true;
  }

  function renderOverlay(kind) {
    dom.overlay.hidden = false;
    dom.secondaryButton.hidden = true;
    dom.overlayText.style.display = "";

    if (kind === "levelClear") {
      dom.overlayEyebrow.textContent = `LEVEL ${String(level).padStart(2, "0")} CLEAR`;
      dom.overlayTitle.textContent = `第 ${level} 关完成！`;
      dom.overlayText.textContent = "金矿大丰收！下一关矿层会更深，目标也更高。";
      dom.primaryButton.textContent = level === LEVELS.length ? "领取矿王奖杯" : "进入下一关";
      dom.overlayHint.textContent = "下一关倒计时：45—52 秒";
      setOverlayStats([
        ["本关奖金", String(levelScore)],
        ["本关目标", String(target)],
        ["累计奖金", String(totalScore)],
      ]);
    } else if (kind === "gameOver") {
      dom.overlayEyebrow.textContent = "TIME UP";
      dom.overlayTitle.textContent = "时间到！";
      const missing = Math.max(0, target - levelScore);
      dom.overlayText.textContent = `还差 ${missing} 金币达标。记住大金块更重、回收更慢，下次先挑近处的好货！`;
      dom.primaryButton.textContent = "重试本关";
      dom.secondaryButton.textContent = "从头开始";
      dom.secondaryButton.hidden = false;
      dom.overlayHint.textContent = "重试会恢复进入本关前的累计奖金";
      setOverlayStats([
        ["本关奖金", String(levelScore)],
        ["过关目标", String(target)],
        ["累计奖金", String(totalScore)],
      ]);
    } else if (kind === "win") {
      dom.overlayEyebrow.textContent = "GOLD KING";
      dom.overlayTitle.textContent = "矿王诞生！";
      dom.overlayText.textContent = "六座矿场全部通关，你把整片矿山都挖亮了！";
      dom.primaryButton.textContent = "再挖一轮";
      dom.overlayHint.textContent = "试试用更少的空钩刷新你的奖金纪录";
      setOverlayStats([
        ["最终奖金", String(totalScore)],
        ["打通关卡", `${LEVELS.length} / ${LEVELS.length}`],
        ["挖到钻石", `${runStats.diamonds} 颗`],
      ]);
    } else if (kind === "paused") {
      dom.overlayEyebrow.textContent = "PAUSED";
      dom.overlayTitle.textContent = "暂停中";
      dom.overlayText.textContent = "喝口水，钩爪等你回来。";
      dom.primaryButton.textContent = "继续挖矿";
      dom.secondaryButton.textContent = "重开本关";
      dom.secondaryButton.hidden = false;
      dom.overlayHint.textContent = "按 P 或 Esc 也可以继续";
      setOverlayStats([]);
    } else if (kind === "help") {
      dom.overlayEyebrow.textContent = "HOW TO PLAY";
      dom.overlayTitle.textContent = "怎么挖？";
      dom.overlayText.innerHTML =
        "1. 看准钩爪方向，按空格或点击画面放钩。<br>2. 钩爪抓住物品会自动回收；物品越重，收得越慢。<br>3. 时间结束前达到目标分数即可过关。";
      dom.primaryButton.textContent = "知道了";
      dom.overlayHint.textContent = "钩爪回收后才能再次放钩";
      setOverlayStats([
        ["放钩", "空格 / 点击"],
        ["暂停", "P / Esc"],
        ["音效", "M"],
      ]);
    }

    dom.overlay.hidden = false;
  }

  function showToast(message, duration = 1700) {
    dom.toast.textContent = message;
    dom.toast.classList.add("is-visible");
    window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => {
      dom.toast.classList.remove("is-visible");
    }, duration);
  }

  function setupLevel(levelIndex) {
    level = levelIndex;
    const config = LEVELS[level - 1];
    target = config.target;
    timeLeft = config.time;
    levelTimeLimit = config.time;
    levelScore = 0;
    totalScore = Math.round(totalScore);
    scoreAtLevelStart = totalScore;
    runStatsAtLevelStart = { ...runStats };
    targetReached = false;
    objects = generateObjects(level);
    particles = [];
    floaters = [];
    screenShake = 0;
    rope.state = "swing";
    rope.len = SWING_RADIUS;
    rope.angle = 0;
    rope.phase = 0;
    rope.caught = null;
    dom.scoreCard.classList.remove("is-reached");
    dom.timeCard.classList.remove("is-urgent");
    dom.timeProgress.classList.remove("is-urgent");
  }

  function showGameScreen() {
    dom.homeScreen.hidden = true;
    dom.gameScreen.hidden = false;
    dom.homeButton.hidden = false;
    document.body.dataset.mode = "game";
  }

  function startNewGame() {
    showGameScreen();
    totalScore = 0;
    runStats = { diamonds: 0, tnt: 0 };
    setupLevel(1);
    mode = "playing";
    hideOverlay();
    dom.liveStatus.textContent = "第 1 关开始，目标 280 金币。";
    playSound("ui");
    updateUi();
    emitGameEvent("goldrush:game-start", { level: 1 });
  }

  function startNextLevel() {
    showGameScreen();
    if (level >= LEVELS.length) {
      mode = "win";
      renderOverlay("win");
      return;
    }
    setupLevel(level + 1);
    mode = "playing";
    hideOverlay();
    dom.liveStatus.textContent = `第 ${level} 关开始，目标 ${target} 金币。`;
    playSound("ui");
    updateUi();
  }

  function retryLevel() {
    showGameScreen();
    totalScore = scoreAtLevelStart;
    runStats = { ...runStatsAtLevelStart };
    const retryIndex = level;
    setupLevel(retryIndex);
    mode = "playing";
    hideOverlay();
    dom.liveStatus.textContent = `重新开始第 ${level} 关。`;
    playSound("ui");
    updateUi();
  }

  function pauseGame() {
    if (mode !== "playing") return;
    mode = "paused";
    renderOverlay("paused");
    playSound("pause");
    dom.liveStatus.textContent = "游戏已暂停。";
    updateUi();
  }

  function resumeGame() {
    if (mode !== "paused") return;
    mode = "playing";
    hideOverlay();
    playSound("ui");
    dom.liveStatus.textContent = "继续挖矿。";
    updateUi();
  }

  function togglePause() {
    if (mode === "playing") pauseGame();
    else if (mode === "paused") resumeGame();
  }

  function toggleHelp() {
    if (mode === "help") {
      closeHelp();
      return;
    }

    if (mode === "home") {
      playSound("ui");
      dom.homeHowTo.classList.add("is-highlighted");
      dom.homeHowTo.scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => dom.homeHowTo.classList.remove("is-highlighted"), 1300);
      return;
    }

    if (mode === "playing" || mode === "paused") {
      helpReturnMode = mode;
      mode = "help";
      renderOverlay("help");
      playSound("ui");
      return;
    }

    showToast("玩法：空格或点击放钩，P 暂停，M 开关音效");
  }

  function closeHelp() {
    if (helpReturnMode === "playing") {
      mode = "playing";
      hideOverlay();
    } else if (helpReturnMode === "paused") {
      mode = "paused";
      renderOverlay("paused");
    } else {
      mode = "home";
      hideOverlay();
    }
    playSound("ui");
    updateUi();
  }

  function goHome() {
    totalScore = 0;
    runStats = { diamonds: 0, tnt: 0 };
    setupLevel(1);
    mode = "home";
    hideOverlay();
    dom.gameScreen.hidden = true;
    dom.homeScreen.hidden = false;
    dom.homeButton.hidden = true;
    document.body.dataset.mode = "home";
    dom.homeHowTo.classList.remove("is-highlighted");
    dom.liveStatus.textContent = "已返回首页。";
    playSound("ui");
    updateUi();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function toggleSound() {
    soundEnabled = !soundEnabled;
    try {
      localStorage.setItem("pixel-gold-rush-sound", soundEnabled ? "on" : "off");
    } catch (error) {
      // 本地文件或隐私模式下可能禁用存储，不影响游戏运行。
    }
    updateSoundUi();
    if (soundEnabled) {
      ensureAudio();
      playSound("ui");
      showToast("音效已打开", 1000);
    } else {
      showToast("音效已关闭", 1000);
    }
  }

  function getMaxRopeLength(angle) {
    const dx = Math.sin(angle);
    const dy = Math.cos(angle);
    const bottomLimit = (H - 7 - ANCHOR_Y) / dy;
    const sideLimit = dx >= 0 ? (W - 8 - ANCHOR_X) / dx : (ANCHOR_X - 8) / -dx;
    return Math.min(bottomLimit, sideLimit);
  }

  function getHookPosition() {
    return {
      x: ANCHOR_X + Math.sin(rope.angle) * rope.len,
      y: ANCHOR_Y + Math.cos(rope.angle) * rope.len,
    };
  }

  function launchHook() {
    if (mode !== "playing" || rope.state !== "swing") return;
    rope.state = "extend";
    rope.len = SWING_RADIUS;
    playSound("launch");
    updateUi();
  }

  function findCollision(x, y) {
    let closest = null;
    let closestDistance = Infinity;

    for (const object of objects) {
      if (object.collected || object.caught) continue;
      const distance = Math.hypot(object.x - x, object.y - y);
      if (distance <= object.radius + 5 && distance < closestDistance) {
        closest = object;
        closestDistance = distance;
      }
    }

    return closest;
  }

  function addParticle(x, y, options = {}) {
    particles.push({
      x,
      y,
      vx: options.vx ?? (Math.random() * 2 - 1) * 42,
      vy: options.vy ?? -18 - Math.random() * 42,
      gravity: options.gravity ?? 92,
      life: options.life ?? 0.55,
      maxLife: options.life ?? 0.55,
      size: options.size ?? 2,
      color: options.color ?? "#ffe36a",
    });
  }

  function spawnBurst(x, y, colors, count, power = 52) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * TAU;
      const speed = power * (0.35 + Math.random() * 0.75);
      addParticle(x, y, {
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        color: colors[i % colors.length],
        size: Math.random() > 0.55 ? 3 : 2,
        life: 0.48 + Math.random() * 0.36,
      });
    }
  }

  function addFloater(x, y, text, color = "#ffe36a") {
    floaters.push({ x, y, text, color, life: 1.05, maxLife: 1.05 });
  }

  function collectCaught() {
    const object = rope.caught;
    if (!object) return;

    object.collected = true;
    object.caught = false;
    rope.caught = null;

    levelScore += object.value;
    totalScore += object.value;
    if (object.type === "diamond") runStats.diamonds += 1;
    if (object.type === "tnt") runStats.tnt += 1;

    emitGameEvent("goldrush:item-collected", {
      type: object.type,
      value: object.value,
      weight: object.weight,
      level,
      levelScore,
      totalScore,
      runStats: { ...runStats },
    });

    const hook = getHookPosition();
    const spec = OBJECT_TYPES[object.type];
    const colorsByType = {
      goldS: ["#ffe36a", "#f4ae20", "#ffffff"],
      goldM: ["#ffe36a", "#f4ae20", "#ffffff"],
      goldL: ["#ffe36a", "#f4ae20", "#ffffff"],
      diamond: ["#d7fbff", "#4bd4e8", "#ffffff"],
      rockS: ["#9baab0", "#65757d", "#cfd8dc"],
      rockL: ["#9baab0", "#65757d", "#cfd8dc"],
      bone: ["#ffffff", "#f4f0df", "#cfcaba"],
      bag: ["#f1c247", "#d17a96", "#ffffff"],
      tnt: ["#ff7165", "#ffc83d", "#fff2cf"],
    };

    if (object.type === "tnt") {
      screenShake = 3.4;
      spawnBurst(hook.x, hook.y, colorsByType.tnt, 28, 82);
      playSound("boom");
      addFloater(hook.x, hook.y - 13, `+${object.value} 轰！`, "#ffb35c");
    } else {
      spawnBurst(hook.x, hook.y, colorsByType[object.type], 12, 46);
      if (object.type === "diamond") playSound("diamond");
      else if (object.type === "bag") playSound("bag");
      else playSound("score");
      addFloater(hook.x, hook.y - 11, `+${object.value}`, object.type === "diamond" ? "#d7fbff" : "#ffe36a");
    }

    if (!targetReached && levelScore >= target) {
      targetReached = true;
      playSound("target");
      showToast("达标！继续挖矿，时间到自动结算", 2200);
      dom.liveStatus.textContent = `已达到本关目标 ${target} 金币，可以继续挖矿。`;
    }

    dom.liveStatus.textContent = `获得 ${spec.name}，加 ${object.value} 金币。`;
    if (typeof CustomEvent === "function" && typeof document.dispatchEvent === "function") {
      document.dispatchEvent(new CustomEvent("goldminer:collect", { detail: { type: object.type } }));
    }
  }

  function updateEffects(dt) {
    for (const particle of particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += particle.gravity * dt;
      particle.life -= dt;
    }
    particles = particles.filter((particle) => particle.life > 0);

    for (const floater of floaters) {
      floater.y -= 20 * dt;
      floater.life -= dt;
    }
    floaters = floaters.filter((floater) => floater.life > 0);
    screenShake = Math.max(0, screenShake - dt * 15);
  }

  function finishLevel() {
    rope.caught = null;
    const passed = levelScore >= target;
    const final = passed && level >= LEVELS.length;
    emitGameEvent("goldrush:level-finished", {
      level,
      levelScore,
      target,
      totalScore,
      passed,
      final,
      runStats: { ...runStats },
    });

    if (passed) {
      if (level >= LEVELS.length) {
        mode = "win";
        playSound("win");
        renderOverlay("win");
        dom.liveStatus.textContent = `恭喜通关，最终奖金 ${totalScore}。`;
      } else {
        mode = "levelClear";
        playSound("level");
        renderOverlay("levelClear");
        dom.liveStatus.textContent = `第 ${level} 关完成。`;
      }
    } else {
      mode = "gameOver";
      playSound("fail");
      renderOverlay("gameOver");
      dom.liveStatus.textContent = `时间到，本关得到 ${levelScore}，目标是 ${target}。`;
    }
    updateUi();
  }

  function update(dt) {
    updateEffects(dt);

    const previousSecond = Math.ceil(timeLeft);
    timeLeft = Math.max(0, timeLeft - dt);
    if (timeLeft <= 10 && timeLeft > 0 && Math.ceil(timeLeft) !== previousSecond) {
      playSound("tick");
    }

    if (timeLeft <= 0) {
      finishLevel();
      return;
    }

    if (rope.state === "swing") {
      rope.phase += dt * SWING_SPEED;
      if (rope.phase >= TAU) rope.phase -= TAU;
      rope.angle = Math.sin(rope.phase) * MAX_ANGLE;
      rope.len = SWING_RADIUS;
      return;
    }

    if (rope.state === "extend") {
      rope.len += EXTEND_SPEED * dt;
      const maxLength = getMaxRopeLength(rope.angle);
      if (rope.len >= maxLength) rope.len = maxLength;

      const hook = getHookPosition();
      const hit = findCollision(hook.x, hook.y);
      if (hit) {
        hit.caught = true;
        rope.caught = hit;
        rope.state = "retract";
        spawnBurst(hook.x, hook.y, ["#fff7dc", "#e6d7b7", "#ffe36a"], 6, 28);
        playSound("catch");
      } else if (rope.len >= maxLength) {
        rope.state = "retract";
        playSound("empty");
      }
      return;
    }

    if (rope.state === "retract") {
      const speed = rope.caught ? Math.max(36, 128 / rope.caught.weight) : EMPTY_RETRACT_SPEED;
      rope.len -= speed * dt;

      if (rope.len <= SWING_RADIUS) {
        rope.len = SWING_RADIUS;
        if (rope.caught) collectCaught();
        rope.state = "swing";
      }
    }
  }

  const INK = "#58f4ff";
  const CYAN = "#00efff";
  const MAGENTA = "#ff2bd6";
  const VIOLET = "#9068ff";
  const NEON_YELLOW = "#ffd84a";
  const NEON_RED = "#ff486b";

  function strokeCurrentPath(fillColor, strokeColor = INK, lineWidth = 1.6) {
    if (fillColor) {
      ctx.fillStyle = fillColor;
      ctx.fill();
    }
    if (strokeColor && lineWidth > 0) {
      ctx.save();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineWidth;
      if (strokeColor === INK || strokeColor === CYAN || strokeColor === MAGENTA || strokeColor === NEON_YELLOW) {
        ctx.shadowColor = strokeColor;
        ctx.shadowBlur = 4;
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  function traceRoundedRect(x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawInkCircle(x, y, radius, fillColor, strokeWidth = 1.5) {
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 1.03, radius * 0.96, 0, 0, TAU);
    if (strokeWidth > 0) strokeCurrentPath(fillColor, INK, strokeWidth);
    else {
      ctx.fillStyle = fillColor;
      ctx.fill();
    }
  }

  function drawPixelLine(x1, y1, x2, y2, color, blockSize = 2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.hypot(dx, dy);
    if (length < 0.01) return;
    const nx = -dy / length;
    const ny = dx / length;
    const bend = Math.sin((x1 + x2) * 0.08 + (y1 + y2) * 0.06 + cloudTime * 0.03) * Math.min(0.9, length * 0.012);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = blockSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (color === CYAN || color === MAGENTA || color === NEON_YELLOW) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 5;
    }
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2 + nx * bend, (y1 + y2) / 2 + ny * bend, x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function drawSky() {
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y + 12);
    sky.addColorStop(0, "#03010c");
    sky.addColorStop(0.42, "#0c082a");
    sky.addColorStop(0.78, "#25104f");
    sky.addColorStop(1, "#59185f");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, GROUND_Y + 12);

    // 数字星点
    for (let index = 0; index < 58; index += 1) {
      const x = (index * 83 + 17) % W;
      const y = 5 + ((index * 37 + 11) % 58);
      const twinkle = 0.35 + (Math.sin(cloudTime * (1.2 + (index % 5) * 0.35) + index * 1.7) + 1) * 0.28;
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = index % 7 === 0 ? MAGENTA : index % 5 === 0 ? NEON_YELLOW : "#bfefff";
      ctx.fillRect(x, y, index % 9 === 0 ? 2 : 1, index % 9 === 0 ? 2 : 1);
    }
    ctx.globalAlpha = 1;

    // 霓虹环状行星
    const planetGlow = ctx.createRadialGradient(431, 25, 3, 431, 25, 42);
    planetGlow.addColorStop(0, "rgba(255, 66, 210, 0.38)");
    planetGlow.addColorStop(0.54, "rgba(117, 78, 255, 0.16)");
    planetGlow.addColorStop(1, "rgba(117, 78, 255, 0)");
    ctx.fillStyle = planetGlow;
    ctx.fillRect(389, -17, 84, 84);

    ctx.save();
    ctx.beginPath();
    ctx.arc(431, 25, 14, 0, TAU);
    const planet = ctx.createLinearGradient(415, 10, 446, 40);
    planet.addColorStop(0, "#ffdc6c");
    planet.addColorStop(0.45, "#ff63ca");
    planet.addColorStop(1, "#6b41ff");
    ctx.fillStyle = planet;
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = "rgba(54, 12, 115, 0.46)";
    ctx.fillRect(412, 16, 38, 2);
    ctx.fillRect(412, 24, 38, 3);
    ctx.fillRect(412, 32, 38, 2);
    ctx.restore();

    ctx.save();
    ctx.translate(431, 25);
    ctx.rotate(-0.25);
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 2;
    ctx.shadowColor = CYAN;
    ctx.shadowBlur = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 8, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // 远景霓虹都市
    const farBuildings = [
      [6, 72, 24, 30], [34, 64, 29, 38], [68, 76, 19, 26], [94, 58, 32, 44],
      [132, 73, 23, 29], [160, 62, 35, 40], [200, 78, 20, 24], [226, 66, 28, 36],
      [304, 70, 25, 32], [334, 59, 31, 43], [370, 75, 21, 27], [396, 66, 35, 36],
      [438, 78, 21, 24], [463, 61, 26, 41], [494, 72, 24, 30],
    ];
    farBuildings.forEach(([x, y, width, height], index) => {
      ctx.fillStyle = index % 2 === 0 ? "#0a0d28" : "#101133";
      ctx.fillRect(x, y, width, height);
      ctx.strokeStyle = index % 3 === 0 ? "rgba(255, 43, 214, 0.42)" : "rgba(0, 239, 255, 0.34)";
      ctx.lineWidth = 0.8;
      ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
      for (let row = 0; row < Math.floor(height / 8); row += 1) {
        for (let col = 0; col < Math.floor(width / 7); col += 1) {
          if ((row + col + index) % 3 !== 0) continue;
          ctx.fillStyle = (row + index) % 2 === 0 ? "rgba(0, 239, 255, 0.56)" : "rgba(255, 216, 74, 0.55)";
          ctx.fillRect(x + 3 + col * 7, y + 5 + row * 8, 2, 3);
        }
      }
    });

    // 地平线霓虹
    const horizon = ctx.createLinearGradient(0, 0, W, 0);
    horizon.addColorStop(0, "rgba(0, 239, 255, 0)");
    horizon.addColorStop(0.2, CYAN);
    horizon.addColorStop(0.52, MAGENTA);
    horizon.addColorStop(0.82, NEON_YELLOW);
    horizon.addColorStop(1, "rgba(255, 216, 74, 0)");
    ctx.save();
    ctx.strokeStyle = horizon;
    ctx.lineWidth = 1.2;
    ctx.shadowColor = MAGENTA;
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y - 0.5);
    ctx.lineTo(W, GROUND_Y - 0.5);
    ctx.stroke();
    ctx.restore();
  }

  function drawUnderground() {
    const ground = ctx.createLinearGradient(0, GROUND_Y, 0, H);
    ground.addColorStop(0, "#15122f");
    ground.addColorStop(0.34, "#0b0b21");
    ground.addColorStop(0.72, "#090a1a");
    ground.addColorStop(1, "#04040d");
    ctx.fillStyle = ground;
    ctx.fillRect(0, GROUND_Y + 2, W, H - GROUND_Y);

    // 赛博网格矿层
    ctx.save();
    for (let y = GROUND_Y + 20; y < H; y += 22) {
      ctx.strokeStyle = (Math.floor((y - GROUND_Y) / 22) % 3 === 0) ? "rgba(255, 43, 214, 0.18)" : "rgba(0, 239, 255, 0.13)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(W, y + 0.5);
      ctx.stroke();
    }
    for (let index = -6; index <= 6; index += 1) {
      ctx.strokeStyle = index % 2 === 0 ? "rgba(0, 239, 255, 0.1)" : "rgba(255, 43, 214, 0.09)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(ANCHOR_X + index * 9, GROUND_Y + 4);
      ctx.lineTo(ANCHOR_X + index * 42, H);
      ctx.stroke();
    }
    ctx.restore();

    // 电路裂纹
    soilCracks.forEach((crack, index) => {
      ctx.save();
      ctx.strokeStyle = index % 3 === 0 ? "rgba(255, 43, 214, 0.34)" : "rgba(0, 239, 255, 0.26)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(crack.x, crack.y);
      ctx.lineTo(crack.x + crack.w * 0.35, crack.y);
      ctx.lineTo(crack.x + crack.w * 0.48, crack.y + 3);
      ctx.lineTo(crack.x + crack.w, crack.y + 3);
      ctx.stroke();
      ctx.restore();
    });

    // 数据碎屑
    soilSpecks.forEach((speck, index) => {
      ctx.fillStyle = index % 7 === 0 ? "rgba(255, 216, 74, 0.42)" : index % 3 === 0 ? "rgba(255, 43, 214, 0.3)" : "rgba(0, 239, 255, 0.28)";
      ctx.fillRect(speck.x, speck.y, speck.w > 4 ? 3 : 2, 1.2);
    });

    // 地表能量带
    const strip = ctx.createLinearGradient(0, 0, W, 0);
    strip.addColorStop(0, "#00efff");
    strip.addColorStop(0.5, "#755cff");
    strip.addColorStop(1, "#ff2bd6");
    ctx.fillStyle = strip;
    ctx.fillRect(0, GROUND_Y, W, 3);
    ctx.fillStyle = "rgba(5, 8, 22, 0.95)";
    ctx.fillRect(0, GROUND_Y + 3, W, 3);

    ctx.fillStyle = "rgba(0, 239, 255, 0.38)";
    for (let x = 7; x < W; x += 17) {
      ctx.fillRect(x, GROUND_Y + 1, 5, 1);
      ctx.fillRect(x + 8, GROUND_Y + 3, 2, 2);
    }
  }

  function drawCyberGold(radius) {
    const r = radius;
    ctx.save();
    ctx.shadowColor = NEON_YELLOW;
    ctx.shadowBlur = Math.max(5, r * 0.65);

    ctx.beginPath();
    ctx.moveTo(-r * 0.98, -r * 0.16);
    ctx.lineTo(-r * 0.66, -r * 0.86);
    ctx.lineTo(-r * 0.08, -r);
    ctx.lineTo(r * 0.72, -r * 0.72);
    ctx.lineTo(r, -r * 0.08);
    ctx.lineTo(r * 0.78, r * 0.66);
    ctx.lineTo(r * 0.08, r);
    ctx.lineTo(-r * 0.76, r * 0.64);
    ctx.closePath();
    const gold = ctx.createLinearGradient(-r, -r, r, r);
    gold.addColorStop(0, "#fff8a8");
    gold.addColorStop(0.34, "#ffd43b");
    gold.addColorStop(0.74, "#f18b19");
    gold.addColorStop(1, "#9b410d");
    ctx.fillStyle = gold;
    ctx.fill();
    ctx.strokeStyle = "#fff29a";
    ctx.lineWidth = Math.max(1.2, r * 0.1);
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(-r * 0.66, -r * 0.24);
    ctx.lineTo(-r * 0.4, -r * 0.68);
    ctx.lineTo(r * 0.06, -r * 0.72);
    ctx.lineTo(-r * 0.08, -r * 0.28);
    ctx.closePath();
    ctx.fillStyle = "rgba(255, 251, 206, 0.72)";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r * 0.08, -r * 0.28);
    ctx.lineTo(r * 0.62, -r * 0.48);
    ctx.lineTo(r * 0.68, r * 0.04);
    ctx.lineTo(r * 0.08, r * 0.28);
    ctx.closePath();
    ctx.fillStyle = "rgba(255, 238, 120, 0.45)";
    ctx.fill();
    ctx.strokeStyle = "rgba(109, 48, 10, 0.55)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, r * 0.42);
    ctx.lineTo(0, r * 0.18);
    ctx.lineTo(r * 0.55, r * 0.4);
    ctx.stroke();
    ctx.restore();
  }

  function drawCyberDiamond(radius, rotation) {
    const r = radius;
    ctx.save();
    ctx.rotate(Math.sin(rotation) * 0.05);
    ctx.shadowColor = CYAN;
    ctx.shadowBlur = 9;
    ctx.beginPath();
    ctx.moveTo(-r * 0.56, -r);
    ctx.lineTo(r * 0.56, -r);
    ctx.lineTo(r, -r * 0.18);
    ctx.lineTo(0, r);
    ctx.lineTo(-r, -r * 0.18);
    ctx.closePath();
    ctx.fillStyle = "#1469d9";
    ctx.fill();
    ctx.strokeStyle = "#a8ffff";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(-r * 0.56, -r);
    ctx.lineTo(r * 0.56, -r);
    ctx.lineTo(r * 0.3, -r * 0.18);
    ctx.lineTo(-r * 0.3, -r * 0.18);
    ctx.closePath();
    ctx.fillStyle = "#a8ffff";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-r, -r * 0.18);
    ctx.lineTo(-r * 0.3, -r * 0.18);
    ctx.lineTo(0, r);
    ctx.closePath();
    ctx.fillStyle = "#35b9ff";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(r, -r * 0.18);
    ctx.lineTo(r * 0.3, -r * 0.18);
    ctx.lineTo(0, r);
    ctx.closePath();
    ctx.fillStyle = MAGENTA;
    ctx.globalAlpha = 0.72;
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = "rgba(225, 255, 255, 0.78)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-r * 0.56, -r);
    ctx.lineTo(-r * 0.3, -r * 0.18);
    ctx.lineTo(0, r);
    ctx.moveTo(r * 0.56, -r);
    ctx.lineTo(r * 0.3, -r * 0.18);
    ctx.moveTo(-r * 0.3, -r * 0.18);
    ctx.lineTo(r * 0.3, -r * 0.18);
    ctx.stroke();
    ctx.restore();
  }

  function drawCyberRock(radius, rotation) {
    const r = radius;
    ctx.save();
    ctx.rotate(Math.sin(rotation) * 0.04);
    ctx.beginPath();
    ctx.moveTo(-r * 0.92, -r * 0.04);
    ctx.lineTo(-r * 0.58, -r * 0.82);
    ctx.lineTo(r * 0.08, -r);
    ctx.lineTo(r * 0.86, -r * 0.42);
    ctx.lineTo(r * 0.78, r * 0.54);
    ctx.lineTo(0, r * 0.82);
    ctx.lineTo(-r * 0.76, r * 0.48);
    ctx.closePath();
    const rock = ctx.createLinearGradient(-r, -r, r, r);
    rock.addColorStop(0, "#514c8f");
    rock.addColorStop(0.46, "#27284f");
    rock.addColorStop(1, "#101126");
    ctx.fillStyle = rock;
    ctx.fill();
    ctx.strokeStyle = VIOLET;
    ctx.lineWidth = 1.3;
    ctx.shadowColor = VIOLET;
    ctx.shadowBlur = 4;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(-r * 0.48, -r * 0.58);
    ctx.lineTo(-r * 0.04, -r * 0.72);
    ctx.lineTo(r * 0.14, -r * 0.34);
    ctx.lineTo(-r * 0.26, -r * 0.12);
    ctx.closePath();
    ctx.fillStyle = "rgba(133, 126, 255, 0.45)";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, -r * 0.08);
    ctx.lineTo(r * 0.18, -r * 0.34);
    ctx.lineTo(r * 0.48, r * 0.02);
    ctx.strokeStyle = MAGENTA;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawCyberBone(radius, rotation) {
    const half = radius * 0.7;
    ctx.save();
    ctx.rotate(Math.sin(rotation) * 0.12);
    ctx.lineCap = "round";
    ctx.shadowColor = CYAN;
    ctx.shadowBlur = 5;
    ctx.strokeStyle = "#7eeeff";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-half, 0);
    ctx.lineTo(half, 0);
    ctx.stroke();
    ctx.strokeStyle = "#e6fdff";
    ctx.lineWidth = 2.3;
    ctx.stroke();
    [-half, half].forEach((endX) => {
      [-2.2, 2.2].forEach((offsetY) => {
        ctx.beginPath();
        ctx.arc(endX, offsetY, 2.7, 0, TAU);
        ctx.fillStyle = "#e6fdff";
        ctx.fill();
      });
    });
    ctx.restore();
  }

  function drawCyberBag(radius, rotation) {
    const r = radius;
    ctx.save();
    ctx.rotate(Math.sin(rotation) * 0.035);
    ctx.shadowColor = MAGENTA;
    ctx.shadowBlur = 7;
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.86);
    ctx.lineTo(r * 0.42, -r * 0.86);
    ctx.lineTo(r * 0.62, -r * 0.3);
    ctx.bezierCurveTo(r * 1.06, r * 0.05, r * 0.96, r * 0.9, r * 0.1, r * 0.94);
    ctx.bezierCurveTo(-r * 0.84, r * 0.94, -r * 1.08, r * 0.18, -r * 0.62, -r * 0.3);
    ctx.closePath();
    const bag = ctx.createLinearGradient(-r, -r, r, r);
    bag.addColorStop(0, "#d07aff");
    bag.addColorStop(0.48, "#8537b6");
    bag.addColorStop(1, "#311450");
    ctx.fillStyle = bag;
    ctx.fill();
    ctx.strokeStyle = "#ff9cf0";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ffd84a";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.55);
    ctx.lineTo(r * 0.55, -r * 0.55);
    ctx.stroke();
    ctx.font = "900 11px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = NEON_YELLOW;
    ctx.shadowBlur = 5;
    ctx.fillStyle = NEON_YELLOW;
    ctx.fillText("?", 0, r * 0.28);
    ctx.restore();
  }

  function drawCyberTnt(radius, rotation) {
    const r = radius;
    ctx.save();
    ctx.rotate(Math.sin(rotation) * 0.04);
    ctx.shadowColor = NEON_RED;
    ctx.shadowBlur = 7;
    traceRoundedRect(-r * 0.68, -r * 0.5, r * 1.36, r * 1.52, 3);
    const body = ctx.createLinearGradient(-r, -r, r, r);
    body.addColorStop(0, "#ff7189");
    body.addColorStop(0.5, "#e52e58");
    body.addColorStop(1, "#681334");
    ctx.fillStyle = body;
    ctx.fill();
    ctx.strokeStyle = "#ff9caf";
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffd84a";
    ctx.fillRect(-r * 0.66, -r * 0.06, r * 1.32, r * 0.42);
    ctx.fillStyle = "#211227";
    ctx.font = "900 6px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("TNT", 0, r * 0.15);
    ctx.shadowColor = NEON_YELLOW;
    ctx.shadowBlur = 4;
    ctx.strokeStyle = NEON_YELLOW;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(r * 0.08, -r * 0.52);
    ctx.bezierCurveTo(r * 0.18, -r * 0.96, r * 0.62, -r * 0.98, r * 0.61, -r * 0.72);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.61, -r * 0.72, 1.8, 0, TAU);
    ctx.fillStyle = "#fff5af";
    ctx.fill();
    ctx.restore();
  }

  function drawObject(object, overrideX, overrideY) {
    const spec = OBJECT_TYPES[object.type];
    const x = overrideX ?? object.x;
    const y = overrideY ?? object.y;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (object.type === "goldS" || object.type === "goldM" || object.type === "goldL") drawCyberGold(spec.radius);
    else if (object.type === "diamond") drawCyberDiamond(spec.radius, object.wobble);
    else if (object.type === "rockS" || object.type === "rockL") drawCyberRock(spec.radius, object.wobble);
    else if (object.type === "bone") drawCyberBone(spec.radius, object.wobble);
    else if (object.type === "bag") drawCyberBag(spec.radius, object.wobble);
    else if (object.type === "tnt") drawCyberTnt(spec.radius, object.wobble);
    ctx.restore();
  }

  function drawObjects() {
    const ordered = [...objects].sort((a, b) => a.y - b.y);
    ordered.forEach((object) => {
      if (!object.collected && !object.caught) drawObject(object);
    });
  }

  function drawHookAndRope() {
    const hook = getHookPosition();
    const dx = Math.sin(rope.angle);
    const dy = Math.cos(rope.angle);
    const nx = dy;
    const ny = -dx;

    drawPixelLine(ANCHOR_X + 1, ANCHOR_Y + 1, hook.x + 1, hook.y + 1, "rgba(255, 43, 214, 0.32)", 3.2);
    drawPixelLine(ANCHOR_X, ANCHOR_Y, hook.x, hook.y, CYAN, 2);

    const pulseCount = Math.max(1, Math.floor(rope.len / 15));
    for (let index = 1; index < pulseCount; index += 1) {
      const t = index / pulseCount;
      const px = ANCHOR_X + (hook.x - ANCHOR_X) * t;
      const py = ANCHOR_Y + (hook.y - ANCHOR_Y) * t;
      ctx.fillStyle = index % 2 === 0 ? NEON_YELLOW : MAGENTA;
      ctx.fillRect(Math.round(px) - 1, Math.round(py) - 1, 2, 2);
    }

    if (rope.caught) drawObject(rope.caught, hook.x + dx * 3, hook.y + dy * 3);

    const baseX = hook.x - dx * 2;
    const baseY = hook.y - dy * 2;
    const leftX = baseX + nx * 4;
    const leftY = baseY + ny * 4;
    const rightX = baseX - nx * 4;
    const rightY = baseY - ny * 4;

    drawPixelLine(baseX, baseY, leftX, leftY, MAGENTA, 3.1);
    drawPixelLine(baseX, baseY, rightX, rightY, MAGENTA, 3.1);
    drawPixelLine(leftX, leftY, leftX + dx * 3, leftY + dy * 3, NEON_YELLOW, 3.1);
    drawPixelLine(rightX, rightY, rightX + dx * 3, rightY + dy * 3, NEON_YELLOW, 3.1);

    ctx.save();
    ctx.shadowColor = CYAN;
    ctx.shadowBlur = 5;
    ctx.fillStyle = "#e6ffff";
    ctx.beginPath();
    ctx.arc(baseX, baseY, 2.7, 0, TAU);
    ctx.arc(leftX + dx * 2.4, leftY + dy * 2.4, 1.6, 0, TAU);
    ctx.arc(rightX + dx * 2.4, rightY + dy * 2.4, 1.6, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawMiner() {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.ellipse(232, 102, 43, 6, 0, 0, TAU);
    ctx.fillStyle = "rgba(0, 239, 255, 0.13)";
    ctx.shadowColor = CYAN;
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.shadowBlur = 0;

    // 机械靴与裤腿
    traceRoundedRect(207, 91, 9, 10, 2.5);
    strokeCurrentPath("#25355e", "#7e79ff", 1.3);
    traceRoundedRect(221, 91, 9, 10, 2.5);
    strokeCurrentPath("#25355e", "#7e79ff", 1.3);
    traceRoundedRect(203, 98, 14, 5, 2);
    strokeCurrentPath("#11172d", CYAN, 1.2);
    traceRoundedRect(219, 98, 14, 5, 2);
    strokeCurrentPath("#11172d", CYAN, 1.2);

    // 霓虹工装夹克
    ctx.beginPath();
    ctx.moveTo(207, 84);
    ctx.quadraticCurveTo(219, 78, 231, 84);
    ctx.lineTo(233, 96);
    ctx.quadraticCurveTo(220, 100, 205, 96);
    ctx.closePath();
    const jacket = ctx.createLinearGradient(204, 80, 233, 99);
    jacket.addColorStop(0, "#ff8f45");
    jacket.addColorStop(0.52, "#e24c4d");
    jacket.addColorStop(1, "#852559");
    ctx.fillStyle = jacket;
    ctx.fill();
    strokeCurrentPath(null, MAGENTA, 1.5);

    ctx.beginPath();
    ctx.moveTo(211, 85);
    ctx.lineTo(226, 85);
    ctx.lineTo(228, 97);
    ctx.lineTo(211, 97);
    ctx.closePath();
    strokeCurrentPath("#162644", CYAN, 1);
    ctx.fillStyle = NEON_YELLOW;
    ctx.fillRect(218, 84, 2, 13);
    ctx.fillStyle = MAGENTA;
    ctx.fillRect(212, 89, 5, 1.5);
    ctx.fillRect(223, 89, 5, 1.5);

    // 操作卷线器的手臂
    ctx.beginPath();
    ctx.moveTo(229, 86);
    ctx.quadraticCurveTo(239, 82, 247, 86);
    ctx.strokeStyle = "#72205d";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = "#ff5d7d";
    ctx.lineWidth = 4.2;
    ctx.stroke();
    drawInkCircle(247, 86.5, 3, "#f0a16f", 1.2);

    // 头部与护目镜
    drawInkCircle(218.5, 78.5, 7.8, "#e9a578", 1.35);
    drawInkCircle(210, 79.5, 2.2, "#d98b64", 1);
    ctx.save();
    ctx.shadowColor = CYAN;
    ctx.shadowBlur = 6;
    traceRoundedRect(210, 74.5, 17, 5.5, 2.6);
    ctx.fillStyle = "#07172d";
    ctx.fill();
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = CYAN;
    ctx.fillRect(213, 76, 5, 1.5);
    ctx.fillRect(221, 76, 4, 1.5);
    ctx.restore();
    ctx.fillStyle = "#11172d";
    ctx.beginPath();
    ctx.ellipse(219, 83.2, 5, 2.2, 0, 0, TAU);
    ctx.fill();

    // 霓虹安全帽
    ctx.beginPath();
    ctx.moveTo(207, 73);
    ctx.quadraticCurveTo(208, 63, 218, 62.5);
    ctx.quadraticCurveTo(229, 63, 231, 73);
    ctx.closePath();
    const helmet = ctx.createLinearGradient(208, 63, 230, 75);
    helmet.addColorStop(0, "#fff39a");
    helmet.addColorStop(0.5, "#ffc72e");
    helmet.addColorStop(1, "#e36e16");
    ctx.fillStyle = helmet;
    ctx.fill();
    strokeCurrentPath(null, NEON_YELLOW, 1.4);
    traceRoundedRect(204.5, 71.5, 28.5, 3.8, 2);
    strokeCurrentPath("#f4b72a", NEON_YELLOW, 1.1);
    ctx.save();
    ctx.shadowColor = CYAN;
    ctx.shadowBlur = 8;
    drawInkCircle(216, 67, 3.2, "#9ef8ff", 0);
    ctx.restore();

    // 赛博卷线器
    ctx.save();
    ctx.shadowColor = CYAN;
    ctx.shadowBlur = 7;
    traceRoundedRect(242, 80, 26, 21, 4.5);
    const winch = ctx.createLinearGradient(242, 80, 268, 101);
    winch.addColorStop(0, "#264d90");
    winch.addColorStop(1, "#0d1735");
    ctx.fillStyle = winch;
    ctx.fill();
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
    traceRoundedRect(246, 83.5, 18, 13, 3);
    strokeCurrentPath("#1a2546", MAGENTA, 1.2);
    ctx.save();
    ctx.shadowColor = NEON_YELLOW;
    ctx.shadowBlur = 6;
    drawInkCircle(255, 90, 5.3, NEON_YELLOW, 0);
    drawInkCircle(255, 90, 2.1, "#35214e", 0);
    ctx.restore();
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(247, 101);
    ctx.lineTo(247, 98);
    ctx.moveTo(263, 101);
    ctx.lineTo(263, 98);
    ctx.stroke();

    ctx.restore();
  }

  function drawCyberOverlay() {
    ctx.save();
    ctx.globalAlpha = 0.085;
    ctx.fillStyle = "#8df7ff";
    for (let y = 1; y < H; y += 4) ctx.fillRect(0, y, W, 0.7);
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = MAGENTA;
    ctx.fillRect(0, 0, 2, H);
    ctx.fillStyle = CYAN;
    ctx.fillRect(W - 2, 0, 2, H);
    ctx.restore();
  }

  function drawParticles() {
    particles.forEach((particle) => {
      ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
      ctx.fillStyle = particle.color;
      ctx.shadowColor = particle.color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.ellipse(particle.x, particle.y, particle.size * 0.75, particle.size * 0.65, 0, 0, TAU);
      ctx.fill();
    });
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  function drawFloaters() {
    floaters.forEach((floater) => {
      const alpha = clamp(floater.life / floater.maxLife, 0, 1);
      const x = Math.round(floater.x);
      const y = Math.round(floater.y);
      ctx.globalAlpha = Math.min(1, alpha * 2.2);
      ctx.font = "900 11px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#03010c";
      ctx.fillText(floater.text, x + 1, y + 1.5);
      ctx.shadowColor = floater.color;
      ctx.shadowBlur = 5;
      ctx.fillStyle = floater.color;
      ctx.fillText(floater.text, x, y);
      ctx.shadowBlur = 0;
    });
    ctx.globalAlpha = 1;
    ctx.textAlign = "start";
    ctx.textBaseline = "alphabetic";
  }

  function render() {
    ctx.save();
    ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();

    if (screenShake > 0) {
      const shakeX = Math.round((Math.random() * 2 - 1) * Math.min(3, screenShake));
      const shakeY = Math.round((Math.random() * 2 - 1) * Math.min(3, screenShake));
      ctx.translate(shakeX, shakeY);
    }

    drawSky();
    drawUnderground();
    drawObjects();
    drawHookAndRope();
    drawMiner();
    drawParticles();
    drawFloaters();
    drawCyberOverlay();
    ctx.restore();
  }

  function updateUi() {
    dom.levelValue.textContent = String(level).padStart(2, "0");
    dom.levelScore.textContent = String(Math.round(levelScore));
    dom.targetScore.textContent = String(target);
    dom.totalScore.textContent = String(Math.round(totalScore));
    dom.timeValue.textContent = formatTime(timeLeft);

    const scoreRatio = clamp(levelScore / target, 0, 1);
    dom.scoreProgress.style.width = `${Math.round(scoreRatio * 100)}%`;
    dom.scoreCard.classList.toggle("is-reached", levelScore >= target);

    const timeRatio = clamp(timeLeft / levelTimeLimit, 0, 1);
    dom.timeProgress.style.width = `${Math.round(timeRatio * 100)}%`;
    const urgent = mode === "playing" && timeLeft <= 10;
    dom.timeCard.classList.toggle("is-urgent", urgent);
    dom.timeProgress.classList.toggle("is-urgent", urgent);

    const canLaunch = mode === "playing" && rope.state === "swing";
    dom.launchButton.disabled = !canLaunch;
    if (mode !== "playing") {
      dom.launchLabel.textContent = "开始游戏后放钩";
    } else if (rope.state === "swing") {
      dom.launchLabel.textContent = "放钩！";
    } else if (rope.state === "extend") {
      dom.launchLabel.textContent = "钩爪下探中…";
    } else {
      dom.launchLabel.textContent = "正在回收…";
    }

    const canPause = mode === "playing" || mode === "paused";
    dom.pauseButton.disabled = !canPause;
    dom.pauseLabel.textContent = mode === "paused" ? "继续" : "暂停";
    dom.restartButton.disabled = !(mode === "playing" || mode === "paused");
  }

  function frame(timestamp) {
    const dt = Math.min(0.05, Math.max(0, (timestamp - lastFrame) / 1000));
    lastFrame = timestamp;
    cloudTime += dt;

    if (mode === "playing") {
      update(dt);
    } else if (screenShake > 0) {
      screenShake = Math.max(0, screenShake - dt * 15);
    }

    render();
    updateUi();
    window.requestAnimationFrame(frame);
  }

  dom.primaryButton.addEventListener("click", () => {
    if (mode === "win") {
      startNewGame();
    } else if (mode === "levelClear") {
      startNextLevel();
    } else if (mode === "gameOver") {
      retryLevel();
    } else if (mode === "paused") {
      resumeGame();
    } else if (mode === "help") {
      closeHelp();
    }
  });

  dom.secondaryButton.addEventListener("click", () => {
    if (mode === "gameOver") startNewGame();
    else if (mode === "paused") retryLevel();
  });

  dom.launchButton.addEventListener("click", launchHook);
  dom.pauseButton.addEventListener("click", togglePause);
  dom.restartButton.addEventListener("click", retryLevel);
  dom.soundButton.addEventListener("click", toggleSound);
  dom.helpButton.addEventListener("click", toggleHelp);
  dom.homeButton.addEventListener("click", goHome);
  dom.homeStartButton.addEventListener("click", startNewGame);
  dom.homeLearnButton.addEventListener("click", () => {
    dom.homeHowTo.scrollIntoView({ behavior: "smooth", block: "center" });
    dom.homeHowTo.classList.add("is-highlighted");
    window.setTimeout(() => dom.homeHowTo.classList.remove("is-highlighted"), 1300);
    playSound("ui");
  });

  canvas.addEventListener("pointerdown", (event) => {
    if (mode !== "playing") return;
    event.preventDefault();
    launchHook();
  });

  window.addEventListener("keydown", (event) => {
    if (event.repeat) return;

    if (event.code === "KeyM") {
      event.preventDefault();
      toggleSound();
      return;
    }

    if (mode === "help" && (event.code === "Escape" || event.code === "KeyP")) {
      event.preventDefault();
      closeHelp();
      return;
    }

    if (mode === "home") {
      if (event.code === "Enter" || event.code === "Space") {
        if (event.target instanceof HTMLButtonElement) return;
        event.preventDefault();
        dom.homeStartButton.click();
      }
      return;
    }

    if (mode === "playing") {
      if (event.code === "Space" || event.code === "ArrowDown") {
        event.preventDefault();
        launchHook();
      } else if (event.code === "KeyP" || event.code === "Escape") {
        event.preventDefault();
        pauseGame();
      }
      return;
    }

    if (mode === "paused" && (event.code === "KeyP" || event.code === "Escape")) {
      event.preventDefault();
      resumeGame();
      return;
    }

    if ((event.code === "Space" || event.code === "Enter") && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault();
      dom.primaryButton.click();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && mode === "playing") pauseGame();
  });

  document.addEventListener("goldminer:treasure-open", () => {
    if (mode === "playing") {
      resumeAfterTreasure = true;
      pauseGame();
    }
  });

  document.addEventListener("goldminer:treasure-close", () => {
    if (resumeAfterTreasure && mode === "paused") resumeGame();
    resumeAfterTreasure = false;
  });

  updateSoundUi();
  setupLevel(1);
  mode = "home";
  hideOverlay();
  dom.homeScreen.hidden = false;
  dom.gameScreen.hidden = true;
  dom.homeButton.hidden = true;
  document.body.dataset.mode = "home";
  updateUi();
  render();
  window.requestAnimationFrame(frame);
})();
