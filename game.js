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

  const clouds = [
    { x: 30, y: 23, unit: 2, speed: 3.2 },
    { x: 148, y: 12, unit: 2, speed: 2.1 },
    { x: 302, y: 31, unit: 3, speed: 4.2 },
    { x: 335, y: 5, unit: 2, speed: 2.6 },
    { x: 520, y: 43, unit: 2, speed: 3.5 },
  ];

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
    if (levelScore >= target) {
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

  const INK = "#263840";

  function strokeCurrentPath(fillColor, strokeColor = INK, lineWidth = 1.6) {
    if (fillColor) {
      ctx.fillStyle = fillColor;
      ctx.fill();
    }
    if (strokeColor) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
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
    if (strokeWidth > 0) {
      strokeCurrentPath(fillColor, INK, strokeWidth);
    } else {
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
    const bend = Math.sin((x1 + x2) * 0.07 + (y1 + y2) * 0.051 + cloudTime * 0.025) * Math.min(1.15, length * 0.018);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = blockSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(
      (x1 + x2) / 2 + nx * bend,
      (y1 + y2) / 2 + ny * bend,
      x2,
      y2,
    );
    ctx.stroke();
    ctx.restore();
  }

  function drawCloud(cloud) {
    const x = Math.round(cloud.x);
    const y = Math.round(cloud.y + Math.sin(cloudTime * 0.72 + cloud.x * 0.035) * 1.2);
    const scale = cloud.unit === 3 ? 1.35 : 1;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(-14, 5);
    ctx.bezierCurveTo(-20, 3, -20, -3, -14, -5);
    ctx.bezierCurveTo(-13, -12, -4, -14, 1, -9);
    ctx.bezierCurveTo(6, -17, 17, -13, 18, -5);
    ctx.bezierCurveTo(26, -6, 30, 2, 24, 6);
    ctx.bezierCurveTo(14, 9, -6, 8, -14, 5);
    ctx.closePath();
    strokeCurrentPath("#fffdf5", "#486472", 1.3);

    ctx.beginPath();
    ctx.moveTo(-10, 3);
    ctx.bezierCurveTo(-2, 6, 12, 6, 21, 3);
    ctx.strokeStyle = "#b7d7e2";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  function drawSky() {
    const skyGradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y + 12);
    skyGradient.addColorStop(0, "#69afd1");
    skyGradient.addColorStop(0.58, "#a5d8e6");
    skyGradient.addColorStop(1, "#d9edf0");
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, W, GROUND_Y + 12);

    // 淡彩晕染，避免天空像一块完全均匀的纯色。
    ctx.save();
    ctx.fillStyle = "rgba(255, 248, 213, 0.16)";
    ctx.beginPath();
    ctx.ellipse(360, 44, 115, 42, -0.15, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(68, 130, 170, 0.1)";
    ctx.beginPath();
    ctx.ellipse(88, 38, 90, 30, 0.08, 0, TAU);
    ctx.fill();
    ctx.restore();

    // 手绘太阳
    ctx.save();
    ctx.translate(431, 25);
    ctx.lineCap = "round";
    ctx.strokeStyle = "#cf792e";
    ctx.lineWidth = 1.8;
    for (let index = 0; index < 10; index += 1) {
      const angle = (index / 10) * TAU + 0.08;
      const inner = index % 2 === 0 ? 17 : 16;
      const outer = index % 2 === 0 ? 23 : 21;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
      ctx.lineTo(Math.cos(angle + 0.03) * outer, Math.sin(angle + 0.03) * outer);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, 14.5, 13.5, -0.08, 0, TAU);
    strokeCurrentPath("#ffd568", "#263840", 1.7);
    ctx.beginPath();
    ctx.arc(-4, -4, 4, 0, TAU);
    ctx.fillStyle = "rgba(255, 247, 197, 0.78)";
    ctx.fill();
    ctx.restore();

    clouds.forEach(drawCloud);

    // 水彩远山：用柔和的曲线代替像素台阶。
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let x = 0; x <= W; x += 8) {
      const y = GROUND_Y - (11 + Math.sin(x * 0.025 + 0.8) * 6 + Math.sin(x * 0.061) * 2.5);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, GROUND_Y + 3);
    ctx.lineTo(0, GROUND_Y + 3);
    ctx.closePath();
    strokeCurrentPath("#72a97a", "#3d6757", 1.1);

    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y + 1);
    for (let x = 0; x <= W; x += 7) {
      const y = GROUND_Y - (5 + Math.sin(x * 0.04 + 3.7) * 3.5);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, GROUND_Y + 4);
    ctx.lineTo(0, GROUND_Y + 4);
    ctx.closePath();
    strokeCurrentPath("#4f8b68", "#31584d", 1);
    ctx.restore();
  }

  function drawUnderground() {
    const soilGradient = ctx.createLinearGradient(0, GROUND_Y, 0, H);
    soilGradient.addColorStop(0, "#c1885b");
    soilGradient.addColorStop(0.38, "#a66d4a");
    soilGradient.addColorStop(0.72, "#87543f");
    soilGradient.addColorStop(1, "#623d35");
    ctx.fillStyle = soilGradient;
    ctx.fillRect(0, GROUND_Y + 2, W, H - GROUND_Y);

    const layers = [
      { y: 132, color: "rgba(121, 73, 50, 0.2)", line: "rgba(79, 48, 38, 0.25)", phase: 0.4 },
      { y: 172, color: "rgba(92, 55, 43, 0.2)", line: "rgba(62, 38, 34, 0.26)", phase: 2.1 },
      { y: 214, color: "rgba(62, 39, 37, 0.23)", line: "rgba(47, 29, 31, 0.28)", phase: 4.3 },
      { y: 250, color: "rgba(45, 30, 34, 0.25)", line: "rgba(35, 23, 27, 0.3)", phase: 1.6 },
    ];

    layers.forEach((layer) => {
      ctx.beginPath();
      ctx.moveTo(0, layer.y + Math.sin(layer.phase) * 2);
      for (let x = 8; x <= W; x += 8) {
        ctx.lineTo(x, layer.y + Math.sin(x * 0.035 + layer.phase) * 2.4);
      }
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fillStyle = layer.color;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, layer.y + Math.sin(layer.phase) * 2);
      for (let x = 8; x <= W; x += 8) {
        ctx.lineTo(x, layer.y + Math.sin(x * 0.035 + layer.phase) * 2.4);
      }
      ctx.strokeStyle = layer.line;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    });

    soilCracks.forEach((crack, index) => {
      ctx.save();
      ctx.strokeStyle = "rgba(64, 39, 33, 0.24)";
      ctx.lineWidth = 1;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(crack.x, crack.y);
      ctx.bezierCurveTo(
        crack.x + crack.w * 0.35,
        crack.y + (index % 2 === 0 ? -2 : 2),
        crack.x + crack.w * 0.68,
        crack.y + (index % 2 === 0 ? 2 : -1),
        crack.x + crack.w,
        crack.y,
      );
      ctx.stroke();
      ctx.restore();
    });

    soilSpecks.forEach((speck, index) => {
      ctx.fillStyle = speck.color;
      ctx.beginPath();
      ctx.ellipse(speck.x, speck.y, speck.w * 0.55, speck.h * 0.7 + 0.4, index * 0.37, 0, TAU);
      ctx.fill();
    });

    // 草皮边缘和铅笔勾线
    ctx.fillStyle = "#4f8761";
    ctx.fillRect(0, GROUND_Y, W, 5);
    ctx.strokeStyle = "#254239";
    ctx.lineWidth = 1.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y + 1);
    for (let x = 6; x <= W; x += 6) {
      ctx.lineTo(x, GROUND_Y + 1 + Math.sin(x * 0.12) * 0.7);
    }
    ctx.stroke();

    for (let x = 3; x < W; x += 9) {
      const height = 2 + ((x / 9) % 3);
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y);
      ctx.quadraticCurveTo(x - 2, GROUND_Y - height, x - 4, GROUND_Y - height - 1);
      ctx.moveTo(x, GROUND_Y);
      ctx.quadraticCurveTo(x + 1, GROUND_Y - height, x + 3, GROUND_Y - height - 1);
      ctx.strokeStyle = "#315c47";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y + 6);
    for (let x = 7; x <= W; x += 7) {
      ctx.lineTo(x, GROUND_Y + 6 + Math.sin(x * 0.075) * 1.1);
    }
    ctx.strokeStyle = "rgba(42, 28, 27, 0.58)";
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  function drawGoldNugget(radius) {
    const r = radius;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(1.6, r * 0.5, r * 1.08, r * 0.5, 0, 0, TAU);
    ctx.fillStyle = "rgba(47, 36, 31, 0.2)";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-r * 0.94, -r * 0.08);
    ctx.bezierCurveTo(-r * 0.86, -r * 0.7, -r * 0.35, -r * 0.98, r * 0.08, -r * 0.9);
    ctx.bezierCurveTo(r * 0.62, -r * 0.86, r * 0.98, -r * 0.38, r * 0.93, r * 0.16);
    ctx.bezierCurveTo(r * 0.88, r * 0.72, r * 0.3, r * 0.94, -r * 0.24, r * 0.86);
    ctx.bezierCurveTo(-r * 0.72, r * 0.8, -r, r * 0.38, -r * 0.94, -r * 0.08);
    ctx.closePath();
    strokeCurrentPath("#f1b43c", INK, Math.max(1.35, r * 0.12));

    ctx.beginPath();
    ctx.moveTo(-r * 0.65, -r * 0.18);
    ctx.bezierCurveTo(-r * 0.55, -r * 0.62, -r * 0.18, -r * 0.72, r * 0.11, -r * 0.63);
    ctx.bezierCurveTo(-r * 0.08, -r * 0.42, -r * 0.38, -r * 0.3, -r * 0.65, -r * 0.18);
    ctx.closePath();
    ctx.fillStyle = "#ffe27a";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(r * 0.14, r * 0.64);
    ctx.quadraticCurveTo(r * 0.7, r * 0.5, r * 0.74, r * 0.05);
    ctx.strokeStyle = "#cf7d27";
    ctx.lineWidth = Math.max(1.2, r * 0.13);
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 247, 190, 0.88)";
    ctx.lineWidth = Math.max(1, r * 0.09);
    ctx.beginPath();
    ctx.arc(-r * 0.35, -r * 0.22, r * 0.27, Math.PI * 1.02, Math.PI * 1.55);
    ctx.stroke();
    ctx.restore();
  }

  function drawDiamond(radius, rotation) {
    const r = radius;
    ctx.save();
    ctx.rotate(Math.sin(rotation) * 0.06);
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.9);
    ctx.quadraticCurveTo(0, -r * 1.02, r * 0.55, -r * 0.9);
    ctx.lineTo(r * 0.98, -r * 0.2);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.98, -r * 0.2);
    ctx.closePath();
    strokeCurrentPath("#79c9d8", INK, 1.5);

    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.9);
    ctx.lineTo(r * 0.55, -r * 0.9);
    ctx.lineTo(r * 0.3, -r * 0.2);
    ctx.lineTo(-r * 0.3, -r * 0.2);
    ctx.closePath();
    ctx.fillStyle = "#d4f4f5";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-r * 0.98, -r * 0.2);
    ctx.lineTo(-r * 0.3, -r * 0.2);
    ctx.lineTo(0, r);
    ctx.closePath();
    ctx.fillStyle = "#4aa6be";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(r * 0.98, -r * 0.2);
    ctx.lineTo(r * 0.3, -r * 0.2);
    ctx.lineTo(0, r);
    ctx.closePath();
    ctx.fillStyle = "#2990ab";
    ctx.fill();

    ctx.strokeStyle = "rgba(38, 56, 64, 0.58)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.9);
    ctx.lineTo(-r * 0.3, -r * 0.2);
    ctx.lineTo(0, r);
    ctx.moveTo(r * 0.55, -r * 0.9);
    ctx.lineTo(r * 0.3, -r * 0.2);
    ctx.moveTo(-r * 0.3, -r * 0.2);
    ctx.lineTo(r * 0.3, -r * 0.2);
    ctx.stroke();

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(r * 0.94, -r * 1.08);
    ctx.lineTo(r * 0.94, -r * 0.82);
    ctx.moveTo(r * 0.8, -r * 0.95);
    ctx.lineTo(r * 1.08, -r * 0.95);
    ctx.stroke();
    ctx.restore();
  }

  function drawRock(radius, rotation) {
    const r = radius;
    ctx.save();
    ctx.rotate(Math.sin(rotation) * 0.045);
    ctx.beginPath();
    ctx.ellipse(1.4, r * 0.58, r, r * 0.36, 0, 0, TAU);
    ctx.fillStyle = "rgba(45, 38, 37, 0.2)";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-r * 0.86, -r * 0.05);
    ctx.lineTo(-r * 0.58, -r * 0.72);
    ctx.quadraticCurveTo(-r * 0.12, -r * 0.96, r * 0.28, -r * 0.78);
    ctx.lineTo(r * 0.87, -r * 0.25);
    ctx.lineTo(r * 0.78, r * 0.53);
    ctx.quadraticCurveTo(0, r * 0.8, -r * 0.72, r * 0.52);
    ctx.closePath();
    strokeCurrentPath("#84949a", INK, Math.max(1.35, r * 0.12));

    ctx.beginPath();
    ctx.moveTo(-r * 0.56, -r * 0.62);
    ctx.lineTo(-r * 0.12, -r * 0.76);
    ctx.lineTo(r * 0.05, -r * 0.42);
    ctx.lineTo(-r * 0.3, -r * 0.22);
    ctx.closePath();
    ctx.fillStyle = "#bac6c8";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-r * 0.27, -r * 0.2);
    ctx.lineTo(r * 0.12, -r * 0.38);
    ctx.lineTo(r * 0.48, -r * 0.1);
    ctx.lineTo(r * 0.3, r * 0.33);
    ctx.strokeStyle = "#4d5d65";
    ctx.lineWidth = Math.max(1, r * 0.09);
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();
  }

  function drawBone(radius, rotation) {
    const half = radius * 0.72;
    ctx.save();
    ctx.rotate(Math.sin(rotation) * 0.14);
    ctx.lineCap = "round";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-half, 0);
    ctx.lineTo(half, 0);
    ctx.stroke();
    ctx.strokeStyle = "#fff9e9";
    ctx.lineWidth = 3.2;
    ctx.stroke();

    [-half, half].forEach((endX) => {
      [-2.3, 2.3].forEach((offsetY) => {
        drawInkCircle(endX, offsetY, 2.9, "#fff9e9", 1.25);
      });
    });
    ctx.restore();
  }

  function drawBag(radius, rotation) {
    const r = radius;
    ctx.save();
    ctx.rotate(Math.sin(rotation) * 0.04);
    ctx.beginPath();
    ctx.moveTo(-r * 0.38, -r * 0.82);
    ctx.lineTo(r * 0.38, -r * 0.82);
    ctx.lineTo(r * 0.58, -r * 0.28);
    ctx.bezierCurveTo(r * 1.14, r * 0.12, r * 0.94, r * 0.92, r * 0.2, r * 0.94);
    ctx.bezierCurveTo(-r * 0.7, r, -r * 1.14, r * 0.28, -r * 0.58, -r * 0.28);
    ctx.closePath();
    strokeCurrentPath("#9f5979", INK, 1.45);

    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.56);
    ctx.quadraticCurveTo(0, -r * 0.36, r * 0.55, -r * 0.56);
    ctx.strokeStyle = "#4c313e";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-r * 0.48, r * 0.12);
    ctx.quadraticCurveTo(-r * 0.5, r * 0.7, -r * 0.15, r * 0.72);
    ctx.strokeStyle = "rgba(255, 220, 231, 0.42)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = "900 11px 'Kaiti SC', 'Comic Sans MS', cursive";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = "#573243";
    ctx.strokeText("?", 0, r * 0.28);
    ctx.fillStyle = "#ffe28a";
    ctx.fillText("?", 0, r * 0.28);
    ctx.restore();
  }

  function drawTnt(radius, rotation) {
    const r = radius;
    ctx.save();
    ctx.rotate(Math.sin(rotation) * 0.04);
    traceRoundedRect(-r * 0.65, -r * 0.55, r * 1.3, r * 1.55, 2.2);
    strokeCurrentPath("#dd5846", INK, 1.45);

    ctx.fillStyle = "#f8e7c4";
    ctx.fillRect(-r * 0.64, -r * 0.08, r * 1.28, r * 0.45);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.strokeRect(-r * 0.64, -r * 0.08, r * 1.28, r * 0.45);

    ctx.font = "900 6px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#3c3033";
    ctx.fillText("TNT", 0, r * 0.15);

    ctx.beginPath();
    ctx.moveTo(r * 0.08, -r * 0.58);
    ctx.bezierCurveTo(r * 0.2, -r * 0.98, r * 0.62, -r * 1.02, r * 0.6, -r * 0.76);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.6, -r * 0.76, 1.6, 0, TAU);
    ctx.fillStyle = "#ffd568";
    ctx.fill();
    ctx.restore();
  }

  function drawObject(object, overrideX, overrideY) {
    const spec = OBJECT_TYPES[object.type];
    const x = overrideX ?? object.x;
    const y = overrideY ?? object.y;

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (object.type === "goldS" || object.type === "goldM" || object.type === "goldL") {
      drawGoldNugget(spec.radius);
    } else if (object.type === "diamond") {
      drawDiamond(spec.radius, object.wobble);
    } else if (object.type === "rockS" || object.type === "rockL") {
      drawRock(spec.radius, object.wobble);
    } else if (object.type === "bone") {
      drawBone(spec.radius, object.wobble);
    } else if (object.type === "bag") {
      drawBag(spec.radius, object.wobble);
    } else if (object.type === "tnt") {
      drawTnt(spec.radius, object.wobble);
    }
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

    drawPixelLine(ANCHOR_X + 1.2, ANCHOR_Y + 1.2, hook.x + 1.2, hook.y + 1.2, "rgba(38, 56, 64, 0.5)", 2.4);
    drawPixelLine(ANCHOR_X, ANCHOR_Y, hook.x, hook.y, "#f7edd6", 2.1);

    if (rope.caught) {
      drawObject(rope.caught, hook.x + dx * 3, hook.y + dy * 3);
    }

    const baseX = hook.x - dx * 2;
    const baseY = hook.y - dy * 2;
    const leftX = baseX + nx * 4;
    const leftY = baseY + ny * 4;
    const rightX = baseX - nx * 4;
    const rightY = baseY - ny * 4;

    drawPixelLine(baseX, baseY, leftX, leftY, INK, 3.2);
    drawPixelLine(baseX, baseY, rightX, rightY, INK, 3.2);
    drawPixelLine(leftX, leftY, leftX + dx * 3, leftY + dy * 3, INK, 3.2);
    drawPixelLine(rightX, rightY, rightX + dx * 3, rightY + dy * 3, INK, 3.2);

    drawPixelLine(baseX, baseY, leftX, leftY, "#b9c6c7", 1.5);
    drawPixelLine(baseX, baseY, rightX, rightY, "#b9c6c7", 1.5);
    drawPixelLine(leftX, leftY, leftX + dx * 3, leftY + dy * 3, "#b9c6c7", 1.5);
    drawPixelLine(rightX, rightY, rightX + dx * 3, rightY + dy * 3, "#b9c6c7", 1.5);

    drawInkCircle(baseX, baseY, 2.8, "#dce5e5", 1.2);
    drawInkCircle(leftX + dx * 2.4, leftY + dy * 2.4, 1.7, "#dce5e5", 1);
    drawInkCircle(rightX + dx * 2.4, rightY + dy * 2.4, 1.7, "#dce5e5", 1);

    // 卷线器到绳锚之间的导向绳
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(ANCHOR_X, 92);
    ctx.lineTo(ANCHOR_X, 102);
    ctx.stroke();
    ctx.strokeStyle = "#dce5e5";
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();
  }

  function drawMiner() {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 地面投影
    ctx.beginPath();
    ctx.ellipse(232, 102, 39, 5.5, 0, 0, TAU);
    ctx.fillStyle = "rgba(34, 48, 45, 0.18)";
    ctx.fill();

    // 裤腿与靴子
    traceRoundedRect(208, 92, 8, 9, 3);
    strokeCurrentPath("#385b72", INK, 1.4);
    traceRoundedRect(222, 92, 8, 9, 3);
    strokeCurrentPath("#385b72", INK, 1.4);
    traceRoundedRect(204, 98, 13, 4.5, 2);
    strokeCurrentPath("#2d3842", INK, 1.3);
    traceRoundedRect(219, 98, 13, 4.5, 2);
    strokeCurrentPath("#2d3842", INK, 1.3);

    // 红衬衫和背带裤
    ctx.beginPath();
    ctx.moveTo(207, 84);
    ctx.quadraticCurveTo(219, 78, 231, 84);
    ctx.lineTo(233, 95);
    ctx.quadraticCurveTo(219, 100, 205, 95);
    ctx.closePath();
    strokeCurrentPath("#df6748", INK, 1.6);

    ctx.beginPath();
    ctx.moveTo(212, 86);
    ctx.lineTo(226, 86);
    ctx.lineTo(228, 97);
    ctx.quadraticCurveTo(220, 99, 212, 97);
    ctx.closePath();
    strokeCurrentPath("#3f7896", INK, 1.25);
    ctx.beginPath();
    ctx.moveTo(212, 86);
    ctx.lineTo(212, 82);
    ctx.moveTo(226, 86);
    ctx.lineTo(226, 82);
    ctx.strokeStyle = "#315f79";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#f3c54d";
    ctx.beginPath();
    ctx.arc(213, 88, 1.3, 0, TAU);
    ctx.arc(225, 88, 1.3, 0, TAU);
    ctx.fill();

    // 伸向卷线器的手臂
    ctx.beginPath();
    ctx.moveTo(229, 86);
    ctx.quadraticCurveTo(239, 83, 247, 86);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6.5;
    ctx.stroke();
    ctx.strokeStyle = "#df6748";
    ctx.lineWidth = 4.2;
    ctx.stroke();
    drawInkCircle(247, 86.5, 3, "#f1b78d", 1.2);

    // 头、耳朵和鼻子
    drawInkCircle(218.5, 78.5, 7.7, "#f2ba90", 1.55);
    drawInkCircle(210, 79.5, 2.2, "#edac82", 1.1);
    ctx.beginPath();
    ctx.ellipse(225.5, 80, 2.2, 2.7, 0, 0, TAU);
    strokeCurrentPath("#eba47c", INK, 1);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(215.5, 77.5, 1.05, 0, TAU);
    ctx.arc(221.5, 77.5, 1.05, 0, TAU);
    ctx.fill();

    // 白胡子和胡子
    ctx.beginPath();
    ctx.moveTo(210.5, 82);
    ctx.quadraticCurveTo(218, 86, 226.5, 82);
    ctx.quadraticCurveTo(224, 89, 218, 88.5);
    ctx.quadraticCurveTo(212, 88.5, 210.5, 82);
    ctx.closePath();
    strokeCurrentPath("#fffaf0", INK, 1.15);

    // 安全帽
    ctx.beginPath();
    ctx.moveTo(208, 73);
    ctx.quadraticCurveTo(208, 64, 218, 63.5);
    ctx.quadraticCurveTo(229, 64, 230, 73);
    ctx.closePath();
    strokeCurrentPath("#f2c34b", INK, 1.55);
    ctx.beginPath();
    ctx.moveTo(204.5, 73.5);
    ctx.quadraticCurveTo(219, 69.5, 233, 73.5);
    ctx.quadraticCurveTo(219, 76.5, 204.5, 73.5);
    strokeCurrentPath("#f2c34b", INK, 1.4);

    ctx.beginPath();
    ctx.arc(216, 68, 3, 0, TAU);
    strokeCurrentPath("#fff5c4", INK, 1.2);
    ctx.beginPath();
    ctx.arc(215.3, 67.3, 1.1, 0, TAU);
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    // 手绘卷线器
    traceRoundedRect(242, 80, 26, 21, 5);
    strokeCurrentPath("#4f8393", INK, 1.65);
    traceRoundedRect(246, 83.5, 18, 13, 3.5);
    strokeCurrentPath("#e7b743", INK, 1.25);
    drawInkCircle(255, 90, 5.5, "#fff0b1", 1.25);
    drawInkCircle(255, 90, 2, INK, 0);
    ctx.beginPath();
    ctx.moveTo(247, 101);
    ctx.lineTo(247, 98);
    ctx.moveTo(263, 101);
    ctx.lineTo(263, 98);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function drawParticles() {
    particles.forEach((particle) => {
      ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.ellipse(particle.x, particle.y, particle.size * 0.75, particle.size * 0.65, 0, 0, TAU);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawFloaters() {
    floaters.forEach((floater) => {
      const alpha = clamp(floater.life / floater.maxLife, 0, 1);
      const x = Math.round(floater.x);
      const y = Math.round(floater.y);
      ctx.globalAlpha = Math.min(1, alpha * 2.2);
      ctx.font = "900 11px 'Kaiti SC', 'Comic Sans MS', cursive";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#263840";
      ctx.fillText(floater.text, x + 1, y + 1.2);
      ctx.fillStyle = floater.color;
      ctx.fillText(floater.text, x, y);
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

    clouds.forEach((cloud) => {
      cloud.x += cloud.speed * dt;
      if (cloud.x > W + 55) cloud.x = -62;
    });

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

  updateSoundUi();
  setupLevel(1);
  mode = "home";
  hideOverlay();
  dom.homeScreen.hidden = false;
  dom.gameScreen.hidden = true;
  dom.homeButton.hidden = true;
  updateUi();
  render();
  window.requestAnimationFrame(frame);
})();
