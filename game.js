(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const W = canvas.width;
  const H = canvas.height;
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

  const SPRITES = {
    gold: {
      palette: { a: "#8c4a0d", b: "#f4ae20", c: "#ffe36a", d: "#cf7815" },
      rows: [
        "..aaaaaa..",
        ".abbbbbba.",
        "abccbbbbda",
        "abccbbbbda",
        "abbbbbbdda",
        "adbbbbddda",
        "addddddda.",
        ".aaaaaaa..",
      ],
    },
    diamond: {
      palette: { a: "#155a76", b: "#4bd4e8", c: "#d7fbff", d: "#2599ba", w: "#ffffff" },
      rows: [
        "....aa....",
        "...awba...",
        "..abccba..",
        ".abcwdcba.",
        "abcddddcba",
        ".abcddcba.",
        "..abcdca..",
        "...adca...",
        "....aa....",
      ],
    },
    rock: {
      palette: { a: "#293740", b: "#65757d", c: "#9baab0", d: "#485960" },
      rows: [
        "...aaaaaa...",
        "..abbbbbba..",
        ".abcbabbdba.",
        "abcbbabddbda",
        "abbabbbdddda",
        "adbbabddddda",
        "addbdddddda.",
        ".adddddddda.",
        "..aaaaaaaa..",
      ],
    },
    bone: {
      palette: { a: "#515b60", b: "#f4f0df", c: "#ffffff", d: "#cfcaba" },
      rows: [
        "..aaa.....aaa..",
        ".abbba...abbba.",
        "abbbbbbbbbbbbba",
        "abbbcbbbbbcbbba",
        "abbbbbbbbbbbbba",
        ".abbba...abbba.",
        "..aaa.....aaa..",
      ],
    },
    bag: {
      palette: { a: "#412a32", b: "#a65072", c: "#f1c247", d: "#74354f", e: "#d17a96" },
      rows: [
        "....aa......",
        "...aeea.....",
        "..aaeeaa....",
        ".abbbbbbba..",
        "abbbbbbbbba.",
        "abcebbbcbba.",
        "abcebbbcbba.",
        "abbbbcbbbba.",
        "abbbbcbbbba.",
        "abbbbcbbbba.",
        "abbdbbbdbba.",
        "addddddddda.",
        ".aaaaaaaaa..",
      ],
    },
    tnt: {
      palette: { a: "#3a1e24", b: "#d9433e", c: "#ff7165", d: "#a72b34", w: "#fff2cf" },
      rows: [
        "......ab....",
        ".....ab.....",
        ".aaaaaaaaaa.",
        "abbbbbbbbbca",
        "abbwwwwwbbca",
        "abbwbbbwbbca",
        "abbwbbbwbbca",
        "abbwbbbwbbca",
        "abbwwwwwbbca",
        "abbbbbbbbbca",
        ".addddddddda",
        "..aaaaaaaa..",
      ],
    },
  };

  const SKY_BANDS = [
    "#06101f",
    "#091729",
    "#0c1e34",
    "#10263e",
    "#142e47",
    "#193650",
    "#1e3e57",
    "#24465d",
    "#2b4e63",
    "#325669",
    "#385d6e",
  ];

  const clouds = [
    { x: 30, y: 23, unit: 2, speed: 3.2 },
    { x: 148, y: 12, unit: 2, speed: 2.1 },
    { x: 302, y: 31, unit: 3, speed: 4.2 },
    { x: 335, y: 5, unit: 2, speed: 2.6 },
    { x: 520, y: 43, unit: 2, speed: 3.5 },
  ];

  const starRandom = mulberry32(0x57a75);
  const stars = Array.from({ length: 54 }, () => {
    const x = 6 + Math.floor(starRandom() * (W - 12));
    let y = 5 + Math.floor(starRandom() * 54);
    if (x > 402 && x < 462 && y < 42) y = 48 + Math.floor(starRandom() * 10);
    return {
      x,
      y,
      size: starRandom() > 0.82 ? 2 : 1,
      phase: starRandom() * TAU,
      speed: 1.2 + starRandom() * 2.2,
      color: starRandom() > 0.72 ? "#fff1bd" : "#cfe5ff",
    };
  });

  let mode = "title";
  let helpReturnMode = "title";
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
      color: light ? "rgba(226, 164, 106, 0.12)" : "rgba(2, 7, 13, 0.34)",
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

    if (kind === "title") {
      dom.overlayEyebrow.textContent = "PIXEL GOLD RUSH";
      dom.overlayTitle.textContent = "黄金矿工";
      dom.overlayText.textContent = "看准钩爪摆动的角度，一钩挖出闪亮黄金。限时内达到本关目标分数即可过关。";
      dom.primaryButton.textContent = "开始挖矿";
      dom.overlayHint.textContent = "空格 / 点击画面放钩 · P 暂停 · M 音效";
      setOverlayStats([]);
    } else if (kind === "levelClear") {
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

  function startNewGame() {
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

    if (mode === "playing" || mode === "paused" || mode === "title") {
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
      mode = "title";
      renderOverlay("title");
    }
    playSound("ui");
    updateUi();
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

  function drawPixelLine(x1, y1, x2, y2, color, blockSize = 2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const distance = Math.max(Math.abs(dx), Math.abs(dy));
    const steps = Math.max(1, Math.ceil(distance / Math.max(1, blockSize * 0.55)));
    ctx.fillStyle = color;
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      ctx.fillRect(
        Math.round(x1 + dx * t - blockSize / 2),
        Math.round(y1 + dy * t - blockSize / 2),
        blockSize,
        blockSize,
      );
    }
  }

  function drawCloud(cloud) {
    const x = Math.round(cloud.x);
    const y = Math.round(cloud.y);
    const u = cloud.unit;

    ctx.fillStyle = "#3d6687";
    ctx.fillRect(x - 11 * u, y + 2 * u, 27 * u, 3 * u);
    ctx.fillRect(x - 15 * u, y + u, 36 * u, 2 * u);
    ctx.fillRect(x - 7 * u, y - 2 * u, 9 * u, 2 * u);
    ctx.fillRect(x + 3 * u, y - 4 * u, 9 * u, 3 * u);

    ctx.fillStyle = "#aec7df";
    ctx.fillRect(x - 14 * u, y, 30 * u, 3 * u);
    ctx.fillRect(x - 9 * u, y - u, 15 * u, 2 * u);
    ctx.fillRect(x - u, y - 4 * u, 9 * u, 6 * u);
    ctx.fillRect(x + 8 * u, y - 2 * u, 8 * u, 4 * u);
    ctx.fillRect(x + 14 * u, y, 5 * u, 2 * u);
    ctx.fillRect(x - 16 * u, y + 2 * u, 8 * u, u);

    ctx.fillStyle = "#d9e9f8";
    ctx.fillRect(x - 11 * u, y - 2 * u, 7 * u, 2 * u);
    ctx.fillRect(x + 10 * u, y - 3 * u, 5 * u, 2 * u);
    ctx.fillStyle = "#7fa3c2";
    ctx.fillRect(x - 7 * u, y + 3 * u, 21 * u, u);
  }

  function drawSky() {
    const bandHeight = Math.ceil(GROUND_Y / SKY_BANDS.length);
    SKY_BANDS.forEach((color, index) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, index * bandHeight, W, bandHeight + 1);
    });

    // 夜空星点：逐颗改变透明度，形成轻微的像素闪烁。
    stars.forEach((star) => {
      const glow = 0.42 + (Math.sin(cloudTime * star.speed + star.phase) + 1) * 0.29;
      ctx.globalAlpha = glow;
      ctx.fillStyle = star.color;
      ctx.fillRect(star.x, star.y, star.size, star.size);
      if (star.size === 2) {
        ctx.fillRect(star.x - 1, star.y + 1, 1, 1);
        ctx.fillRect(star.x + 2, star.y, 1, 1);
      }
    });
    ctx.globalAlpha = 1;

    // 冷色像素月亮与柔和的方形月晕。
    ctx.fillStyle = "rgba(137, 184, 220, 0.1)";
    ctx.fillRect(414, 8, 36, 30);
    ctx.fillRect(418, 4, 28, 40);
    ctx.fillStyle = "#8ea9c1";
    ctx.fillRect(421, 12, 24, 22);
    ctx.fillRect(417, 17, 32, 12);
    ctx.fillStyle = "#d7e8f8";
    ctx.fillRect(422, 11, 22, 22);
    ctx.fillRect(418, 16, 30, 12);
    ctx.fillStyle = "#f5f9ff";
    ctx.fillRect(422, 12, 10, 7);
    ctx.fillRect(420, 17, 5, 5);
    ctx.fillStyle = "#9cb6cf";
    ctx.fillRect(438, 14, 4, 4);
    ctx.fillRect(432, 25, 6, 3);
    ctx.fillRect(441, 22, 3, 3);

    clouds.forEach(drawCloud);

    // 远山：用一列列方块拼出阶梯轮廓。
    for (let x = 0; x < W; x += 6) {
      const farHeight = 10 + Math.sin(x * 0.022 + 0.7) * 7 + Math.sin(x * 0.057) * 3;
      const far = Math.max(5, Math.round(farHeight / 2) * 2);
      ctx.fillStyle = "#173d4b";
      ctx.fillRect(x, GROUND_Y - far, 6, far);
      ctx.fillStyle = "#2b5a68";
      ctx.fillRect(x, GROUND_Y - far, 3, 2);

      const nearHeight = 5 + Math.sin(x * 0.035 + 4.2) * 4;
      const near = Math.max(3, Math.round(nearHeight / 2) * 2);
      ctx.fillStyle = "#102e3d";
      ctx.fillRect(x, GROUND_Y - near, 6, near);
    }
  }

  function drawUnderground() {
    ctx.fillStyle = "#3b2928";
    ctx.fillRect(0, GROUND_Y + 2, W, H - GROUND_Y);

    const layers = [
      { y: 106, h: 36, color: "#3b2928", edge: "#523736" },
      { y: 142, h: 38, color: "#332225", edge: "#472f30" },
      { y: 180, h: 38, color: "#2b1d22", edge: "#3b282b" },
      { y: 218, h: 36, color: "#23181e", edge: "#322227" },
      { y: 254, h: 16, color: "#181218", edge: "#261b22" },
    ];

    layers.forEach((layer, index) => {
      ctx.fillStyle = layer.color;
      ctx.fillRect(0, layer.y, W, layer.h);
      ctx.fillStyle = layer.edge;
      ctx.fillRect(0, layer.y, W, 2);
      if (index % 2 === 0) {
        ctx.fillStyle = "rgba(2, 7, 13, 0.26)";
        ctx.fillRect(0, layer.y + layer.h - 2, W, 2);
      }
    });

    soilCracks.forEach((crack) => {
      ctx.fillStyle = "rgba(2, 7, 13, 0.34)";
      ctx.fillRect(crack.x, crack.y, crack.w, 2);
      ctx.fillRect(crack.x + Math.floor(crack.w * 0.55), crack.y + 2, Math.floor(crack.w * 0.45), 2);
    });

    soilSpecks.forEach((speck) => {
      ctx.fillStyle = speck.color;
      ctx.fillRect(speck.x, speck.y, speck.w, speck.h);
    });

    // 顶部草皮与土壤边缘
    ctx.fillStyle = "#1d4b46";
    ctx.fillRect(0, GROUND_Y, W, 4);
    ctx.fillStyle = "#38766b";
    for (let x = 0; x < W; x += 8) {
      ctx.fillRect(x, GROUND_Y - 1, 5, 2);
      if ((x / 8) % 3 === 0) ctx.fillRect(x + 2, GROUND_Y - 3, 2, 2);
    }
    ctx.fillStyle = "#171017";
    ctx.fillRect(0, GROUND_Y + 4, W, 3);
    ctx.fillStyle = "#070c13";
    ctx.fillRect(0, GROUND_Y + 4, 5, H - GROUND_Y);
    ctx.fillRect(W - 5, GROUND_Y + 4, 5, H - GROUND_Y);
  }

  function drawSprite(spriteName, x, y, scale = 1) {
    const definition = SPRITES[spriteName];
    const { rows, palette } = definition;
    const width = rows[0].length;
    const height = rows.length;
    const originX = Math.round(x - (width * scale) / 2);
    const originY = Math.round(y - (height * scale) / 2);

    for (let row = 0; row < height; row += 1) {
      const pixels = rows[row];
      for (let col = 0; col < pixels.length; col += 1) {
        const color = palette[pixels[col]];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(originX + col * scale, originY + row * scale, scale, scale);
      }
    }
  }

  function drawObject(object, overrideX, overrideY) {
    const spec = OBJECT_TYPES[object.type];
    const x = overrideX ?? object.x;
    const y = overrideY ?? object.y;
    drawSprite(spec.sprite, x, y, spec.scale);

    if (object.type === "diamond") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(x) - 3, Math.round(y) - 5, 2, 2);
    }
    if (object.type === "bag") {
      ctx.fillStyle = "#ffe36a";
      ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 2, 7);
      ctx.fillRect(Math.round(x), Math.round(y) - 2, 4, 2);
      ctx.fillRect(Math.round(x) + 2, Math.round(y), 2, 3);
      ctx.fillRect(Math.round(x), Math.round(y) + 2, 4, 2);
      ctx.fillRect(Math.round(x), Math.round(y) + 4, 2, 2);
    }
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

    drawPixelLine(ANCHOR_X + 1, ANCHOR_Y + 1, hook.x + 1, hook.y + 1, "#030810", 2);
    drawPixelLine(ANCHOR_X, ANCHOR_Y, hook.x, hook.y, "#dce3d7", 2);

    if (rope.caught) {
      drawObject(rope.caught, hook.x + dx * 3, hook.y + dy * 3);
    }

    const baseX = hook.x - dx * 2;
    const baseY = hook.y - dy * 2;
    const leftX = baseX + nx * 4;
    const leftY = baseY + ny * 4;
    const rightX = baseX - nx * 4;
    const rightY = baseY - ny * 4;

    drawPixelLine(baseX, baseY, leftX, leftY, "#4d687b", 3);
    drawPixelLine(baseX, baseY, rightX, rightY, "#4d687b", 3);
    drawPixelLine(leftX, leftY, leftX + dx * 3, leftY + dy * 3, "#4d687b", 3);
    drawPixelLine(rightX, rightY, rightX + dx * 3, rightY + dy * 3, "#4d687b", 3);

    ctx.fillStyle = "#e1ebf0";
    ctx.fillRect(Math.round(baseX) - 2, Math.round(baseY) - 2, 3, 3);
    ctx.fillRect(Math.round(leftX + dx * 2) - 1, Math.round(leftY + dy * 2) - 1, 2, 2);
    ctx.fillRect(Math.round(rightX + dx * 2) - 1, Math.round(rightY + dy * 2) - 1, 2, 2);

    // 卷线器到绳锚之间的一小段金属导向绳
    ctx.fillStyle = "#cbd5d9";
    ctx.fillRect(ANCHOR_X - 1, 92, 2, 10);
    ctx.fillStyle = "#738a98";
    ctx.fillRect(ANCHOR_X + 1, 93, 1, 9);
  }

  function drawMiner() {
    // 靴子与裤腿
    ctx.fillStyle = "#31445e";
    ctx.fillRect(207, 93, 8, 7);
    ctx.fillRect(219, 93, 8, 7);
    ctx.fillStyle = "#1a293b";
    ctx.fillRect(204, 98, 12, 4);
    ctx.fillRect(218, 98, 12, 4);
    ctx.fillStyle = "#52718a";
    ctx.fillRect(207, 94, 3, 4);
    ctx.fillRect(219, 94, 3, 4);

    // 红色衬衫与蓝色背带裤
    ctx.fillStyle = "#cf493d";
    ctx.fillRect(208, 82, 19, 13);
    ctx.fillRect(204, 86, 6, 8);
    ctx.fillRect(225, 86, 6, 7);
    ctx.fillStyle = "#2d6f9f";
    ctx.fillRect(211, 87, 14, 10);
    ctx.fillRect(211, 82, 3, 8);
    ctx.fillRect(222, 82, 3, 8);
    ctx.fillStyle = "#73b4d3";
    ctx.fillRect(212, 83, 1, 5);
    ctx.fillRect(223, 83, 1, 5);
    ctx.fillStyle = "#f4c441";
    ctx.fillRect(212, 88, 2, 2);
    ctx.fillRect(222, 88, 2, 2);

    // 手臂伸向卷线器
    ctx.fillStyle = "#cf493d";
    ctx.fillRect(226, 86, 17, 5);
    ctx.fillStyle = "#f0b17c";
    ctx.fillRect(240, 86, 7, 5);
    ctx.fillRect(244, 87, 5, 2);

    // 头和耳朵
    ctx.fillStyle = "#efb07a";
    ctx.fillRect(210, 72, 14, 11);
    ctx.fillRect(224, 77, 3, 4);
    ctx.fillRect(207, 76, 4, 4);
    ctx.fillStyle = "#d88f62";
    ctx.fillRect(211, 80, 9, 3);

    // 白胡子、眼睛和鼻子
    ctx.fillStyle = "#fff7e7";
    ctx.fillRect(210, 81, 13, 4);
    ctx.fillRect(214, 79, 5, 3);
    ctx.fillStyle = "#1a293b";
    ctx.fillRect(212, 76, 2, 2);
    ctx.fillRect(219, 76, 2, 2);
    ctx.fillStyle = "#e6a170";
    ctx.fillRect(222, 77, 3, 3);

    // 黄色矿工安全帽与矿灯
    ctx.fillStyle = "#d28a22";
    ctx.fillRect(205, 72, 24, 3);
    ctx.fillStyle = "#f4c441";
    ctx.fillRect(207, 69, 19, 5);
    ctx.fillRect(211, 66, 11, 4);
    ctx.fillStyle = "#ffe378";
    ctx.fillRect(212, 67, 8, 2);
    ctx.fillRect(208, 70, 8, 2);
    ctx.fillStyle = "#714c26";
    ctx.fillRect(214, 65, 7, 2);
    ctx.fillStyle = "#fff9d0";
    ctx.fillRect(215, 67, 4, 4);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(216, 68, 2, 2);

    // 卷线器
    ctx.fillStyle = "#1c2d3b";
    ctx.fillRect(243, 81, 25, 19);
    ctx.fillStyle = "#537c94";
    ctx.fillRect(246, 84, 19, 13);
    ctx.fillStyle = "#f4c441";
    ctx.fillRect(249, 86, 13, 9);
    ctx.fillStyle = "#ffe378";
    ctx.fillRect(250, 87, 7, 2);
    ctx.fillStyle = "#1c2d3b";
    ctx.fillRect(253, 89, 5, 5);
    ctx.fillStyle = "#d5e0e2";
    ctx.fillRect(255, 90, 2, 2);
    ctx.fillStyle = "#7d96a4";
    ctx.fillRect(246, 96, 19, 3);
    ctx.fillStyle = "#304757";
    ctx.fillRect(246, 99, 4, 3);
    ctx.fillRect(261, 99, 4, 3);
  }

  function drawParticles() {
    particles.forEach((particle) => {
      ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
      ctx.fillStyle = particle.color;
      ctx.fillRect(Math.round(particle.x), Math.round(particle.y), particle.size, particle.size);
    });
    ctx.globalAlpha = 1;
  }

  function drawFloaters() {
    floaters.forEach((floater) => {
      const alpha = clamp(floater.life / floater.maxLife, 0, 1);
      const x = Math.round(floater.x);
      const y = Math.round(floater.y);
      ctx.globalAlpha = Math.min(1, alpha * 2.2);
      ctx.font = "bold 10px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#172a3a";
      ctx.fillText(floater.text, x + 1, y + 1);
      ctx.fillStyle = floater.color;
      ctx.fillText(floater.text, x, y);
    });
    ctx.globalAlpha = 1;
    ctx.textAlign = "start";
    ctx.textBaseline = "alphabetic";
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    ctx.save();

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
    if (mode === "title" || mode === "win") {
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
  mode = "title";
  renderOverlay("title");
  updateUi();
  render();
  window.requestAnimationFrame(frame);
})();
