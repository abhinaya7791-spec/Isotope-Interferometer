"use strict";

 

/* =========================================

   G0692 - ISOTOPE INTERFEROMETER

   LEVEL 1: SINGLE CHANNEL CALIBRATION

   LEVEL 2: DUAL CHANNEL CRITICAL DECAY

========================================= */

 

const Game = {

    canvas: null,

    ctx: null,

    elements: {},

 

    level2Unlocked: false,

 

    state: {

        running: false,

        paused: false,

        level: 1,

        pressure: 15,

        interference: 100,

        timer: 90,

        lastTime: 0,

        animationId: null,

        completed: false,

        activeChannel: 0,

        channels: [],

        trails: [],

        elapsed: 0,

        alignmentCompleteAt: null

    },

 

    init() {

        this.canvas = document.getElementById("gameCanvas");

 

        if (!this.canvas) {

            console.error("Game canvas not found.");

            return;

        }

 

        this.ctx = this.canvas.getContext("2d");

 

        const ids = [

            "startButton",

            "briefingButton",

            "backToMenuButton",

            "pauseButton",

            "restartButton",

            "exitGameButton",

            "pressureValue",

            "pressureBar",

            "interferenceValue",

            "timerValue",

            "chamberStatus",

            "gameOverlay",

            "overlayTitle",

            "overlayMessage",

            "overlayActionButton",

            "backHomeButton",

            "gameNotification"

        ];

 

        ids.forEach(id => {

            this.elements[id] = document.getElementById(id);

        });

 

        this.bindEvents();

        this.showScreen("main");

        this.updateLevelSelection();

    },

 

    bindEvents() {

        this.elements.startButton?.addEventListener("click", () => {

            this.showScreen("levelSelect");

        });

 

        this.elements.briefingButton?.addEventListener("click", () => {

            alert(

                "MISSION G0692\n\n" +

                "Stabilize the isotope interferometer.\n" +

                "Align the wave splitters to cancel destructive interference.\n\n" +

                "LEVEL 1: Calibrate one channel.\n" +

                "LEVEL 2: Stabilize two channels while avoiding moving particle trails."

            );

        });

 

        this.elements.backToMenuButton?.addEventListener("click", () => {

            this.showScreen("main");

        });

 

        document.querySelectorAll(".level-play-button").forEach(button => {

            button.addEventListener("click", () => {

                const level = Number(button.dataset.level);

 

                if (!button.disabled) {

                    this.startLevel(level);

                }

            });

        });

 

        this.elements.pauseButton?.addEventListener("click", () => {

            this.togglePause();

        });

 

        this.elements.restartButton?.addEventListener("click", () => {

            this.startLevel(this.state.level);

        });

 

        this.elements.exitGameButton?.addEventListener("click", () => {

            this.stopLoop();

            this.state.running = false;

            this.state.paused = false;

            this.hideOverlay();

            this.showScreen("levelSelect");

        });

 

        this.elements.overlayActionButton?.addEventListener("click", () => {

            if (this.state.completed && this.state.level === 1) {

                this.startLevel(2);

                return;

            }

 

            if (this.state.paused) {

                this.togglePause();

                return;

            }

 

            this.startLevel(this.state.level);

        });

 

        this.elements.backHomeButton?.addEventListener("click", () => {

            this.stopLoop();

 

            this.state.running = false;

            this.state.paused = false;

            this.state.completed = false;

 

            this.hideOverlay();

            this.showScreen("main");

        });

 

        document.addEventListener("keydown", event => {

            if (!this.state.running || this.state.paused) return;

 

            const key = event.key.toLowerCase();

 

            if (key === "arrowleft" || key === "a") {

                event.preventDefault();

                this.moveSplitter(-1);

            }

 

            if (key === "arrowright" || key === "d") {

                event.preventDefault();

                this.moveSplitter(1);

            }

 

            if (key === "q" || key === "e" || key === "tab") {

                event.preventDefault();

                this.selectChannel(

                    this.state.activeChannel === 0 ? 1 : 0

                );

            }

        });

 

        document.getElementById("moveLeftButton")

            ?.addEventListener("click", () => this.moveSplitter(-1));

 

        document.getElementById("moveRightButton")

            ?.addEventListener("click", () => this.moveSplitter(1));

    },

 

    showScreen(screen) {

        const screens = {

            main: document.querySelector(".main-container"),

            levelSelect: document.getElementById("levelSelectScreen"),

            game: document.getElementById("gameScreen")

        };

 

        Object.entries(screens).forEach(([name, element]) => {

            if (element) {

                element.classList.toggle("hidden", name !== screen);

            }

        });

    },

 

    updateLevelSelection() {

        const levelTwoButton = document.querySelector(

            '.level-play-button[data-level="2"]'

        );

 

        const levelTwoCard = document.querySelector(".level-two");

        const levelTwoStatus = levelTwoCard?.querySelector(".level-status");

 

        if (!levelTwoButton) return;

 

        levelTwoButton.disabled = !this.level2Unlocked;

 

        if (this.level2Unlocked) {

            levelTwoButton.textContent = "ENTER CHAMBER ↗";

            levelTwoCard?.classList.remove("locked");

 

            if (levelTwoStatus) {

                levelTwoStatus.textContent = "UNLOCKED";

            }

        } else {

            levelTwoButton.textContent = "COMPLETE LEVEL 01 FIRST";

            levelTwoCard?.classList.add("locked");

 

            if (levelTwoStatus) {

                levelTwoStatus.textContent = "LOCKED";

            }

        }

    },

 

    startLevel(level) {

        this.stopLoop();

 

        const s = this.state;

 

        s.level = level;

        s.running = true;

        s.paused = false;

        s.completed = false;

        s.elapsed = 0;

        s.alignmentCompleteAt = null;

        s.activeChannel = 0;

 

        s.pressure = level === 1 ? 15 : 35;

        s.interference = 100;

        s.timer = level === 1 ? 90 : 50;

 

        if (level === 1) {

            s.channels = [

                {

                    name: "CHANNEL ALPHA",

                    x: 170,

                    target: 500,

                    y: 260,

                    aligned: false

                }

            ];

 

            s.trails = [];

        } else {

            s.channels = [

                {

                    name: "CHANNEL ALPHA",

                    x: 160,

                    target: 380,

                    y: 195,

                    aligned: false

                },

                {

                    name: "CHANNEL BETA",

                    x: 840,

                    target: 620,

                    y: 325,

                    aligned: false

                }

            ];

 

            s.trails = [

                {

                    x: 0,

                    y: 195,

                    speed: 230,

                    width: 75,

                    direction: 1

                },

                {

                    x: 1000,

                    y: 325,

                    speed: 270,

                    width: 90,

                    direction: -1

                },

                {

                    x: 300,

                    y: 260,

                    speed: 195,

                    width: 65,

                    direction: 1

                }

            ];

        }

 

        this.hideOverlay();

        this.showScreen("game");

 

        const heading = document.querySelector(".game-topbar h2");

 

        if (heading) {

            heading.innerHTML = level === 1

                ? 'CALIBRATION <span>CHAMBER</span>'

                : 'CRITICAL <span>DECAY</span>';

        }

 

        const chamberHeading = document.querySelector(".chamber-heading span");

 

        if (chamberHeading) {

            chamberHeading.textContent = level === 1

                ? "EXPERIMENTAL CONTAINMENT UNIT / 01"

                : "DUAL CONTAINMENT UNIT / CRITICAL";

        }

 

        const objective = document.querySelector(

            ".chamber-instructions div:first-child p"

        );

 

        if (objective) {

            objective.textContent = level === 1

                ? "Align the single wave-splitter to cancel destructive ripples."

                : "Align BOTH channels while avoiding moving particle trails.";

        }

 

        const controlsText = document.querySelector(

            ".chamber-instructions div:last-child p"

        );

 

        if (controlsText) {

            controlsText.textContent = level === 1

                ? "Use LEFT / RIGHT arrows or the controls below."

                : "Use LEFT / RIGHT to move. Press Q or E to switch channels.";

        }

 

        this.createChannelSelector();

        this.updateHUD();

 

        s.lastTime = performance.now();

        this.loop();

    },

 

    createChannelSelector() {

        const controls = document.querySelector(".splitter-controls");

 

        if (!controls) return;

 

        controls.querySelectorAll(".channel-selector").forEach(button => {

            button.remove();

        });

 

        if (this.state.level !== 2) return;

 

        const selector = document.createElement("button");

        selector.className = "channel-selector";

        selector.textContent = "SELECT CHANNEL: ALPHA";

        selector.type = "button";

 

        selector.style.border = "1px solid #00dfff";

        selector.style.color = "#b8f5ff";

        selector.style.background = "rgba(0, 100, 150, 0.2)";

        selector.style.padding = "12px 18px";

        selector.style.cursor = "pointer";

 

        selector.addEventListener("click", () => {

            this.selectChannel(

                this.state.activeChannel === 0 ? 1 : 0

            );

        });

 

        controls.appendChild(selector);

    },

 

    selectChannel(index) {

        if (this.state.level !== 2) return;

 

        this.state.activeChannel = index;

 

        const selector = document.querySelector(".channel-selector");

 

        if (selector) {

            selector.textContent = index === 0

                ? "SELECT CHANNEL: ALPHA"

                : "SELECT CHANNEL: BETA";

        }

 

        this.updateHUD();

    },

 

    moveSplitter(direction) {

        const s = this.state;

 

        if (!s.running || s.paused) return;

 

        const channel = s.channels[s.activeChannel];

 

        if (!channel) return;

 

        const step = s.level === 1 ? 14 : 17;

 

        channel.x += direction * step;

        channel.x = Math.max(70, Math.min(930, channel.x));

 

        this.calculateInterference();

        this.updateHUD();

    },

 

    calculateInterference() {

        const s = this.state;

 

        let total = 0;

 

        s.channels.forEach(channel => {

            const difference = Math.abs(channel.x - channel.target);

 

            const wasAligned = channel.aligned;

            channel.aligned = difference <= (s.level === 1 ? 14 : 8);

 

            if (channel.aligned && !wasAligned) {

                channel.alignedAt = s.elapsed;

            }

 

            total += Math.min(100, Math.round(difference / 3));

        });

 

        s.interference = Math.min(

            100,

            Math.round(total / s.channels.length)

        );

    },

 

    loop() {

        if (!this.state.running) return;

 

        const now = performance.now();

 

        const delta = Math.min(

            (now - this.state.lastTime) / 1000,

            0.1

        );

 

        this.state.lastTime = now;

 

        if (!this.state.paused) {

            this.update(delta);

        }

 

        this.draw();

 

        if (this.state.running) {

            this.state.animationId = requestAnimationFrame(

                () => this.loop()

            );

        }

    },

 

    update(delta) {

        const s = this.state;

 

        s.elapsed += delta;

 

        this.calculateInterference();

 

        const difficultyMultiplier = s.level === 1 ? 1 : 2.5;

 

        s.pressure += delta * (

            0.55 + s.interference * 0.014

        ) * difficultyMultiplier;

 

        s.timer -= delta;

 

        if (s.level === 2) {

            this.updateParticleTrails(delta);

        }

 

        this.updateHUD();

 

        const allAligned = s.channels.every(channel => channel.aligned);

 

        if (allAligned) {

            if (s.alignmentCompleteAt === null) {

                s.alignmentCompleteAt = s.elapsed;

            }

 

            // Briefly hold the aligned state so the success pulse is visible.

            if (s.elapsed - s.alignmentCompleteAt >= 0.85) {

                this.winLevel();

                return;

            }

        } else {

            s.alignmentCompleteAt = null;

        }

 

        if (s.pressure >= 100 || s.timer <= 0) {

            this.loseLevel();

        }

    },

 

    updateParticleTrails(delta) {

        const s = this.state;

 

        s.trails.forEach(trail => {

            trail.x += trail.speed * trail.direction * delta;

 

            if (trail.x > 1080) {

                trail.x = -80;

            }

 

            if (trail.x < -100) {

                trail.x = 1080;

            }

 

            s.channels.forEach(channel => {

                const closeToSplitter =

                    Math.abs(channel.x - trail.x) < trail.width / 2 + 12;

 

                const closeToLane =

                    Math.abs(channel.y - trail.y) < 32;

 

                if (closeToSplitter && closeToLane) {

                    s.pressure += delta * 22;

                }

            });

        });

    },

 

    updateHUD() {

        const s = this.state;

 

        const pressurePercent = Math.max(0, Math.min(100, s.pressure));

        if (this.elements.pressureBar) {

            this.elements.pressureBar.style.width = `${pressurePercent}%`;

            this.elements.pressureBar.classList.toggle(

                "pressure-warning",

                pressurePercent >= 60 && pressurePercent < 80

            );

            this.elements.pressureBar.classList.toggle(

                "pressure-critical",

                pressurePercent >= 80

            );

        }

        if (this.elements.pressureValue) {

            this.elements.pressureValue.textContent = `${Math.round(s.pressure)}%`;

            this.elements.pressureValue.classList.toggle(

                "pressure-warning",

                pressurePercent >= 60 && pressurePercent < 80

            );

            this.elements.pressureValue.classList.toggle(

                "pressure-critical",

                pressurePercent >= 80

            );

        }

 

        if (this.elements.interferenceValue) {

            this.elements.interferenceValue.textContent =

                `${Math.round(s.interference)}%`;

        }

 

        if (this.elements.timerValue) {

            const seconds = Math.max(0, Math.ceil(s.timer));

            const minutes = Math.floor(seconds / 60);

            const remaining = seconds % 60;

 

            this.elements.timerValue.textContent =

                `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;

 

            // Level 2 countdown urgency; Level 1 keeps its normal HUD style.

            if (s.level === 2 && s.timer <= 8) {

                this.elements.timerValue.style.color = "#ff405d";

                this.elements.timerValue.style.textShadow = "0 0 12px rgba(255, 64, 93, 0.9)";

            } else if (s.level === 2 && s.timer <= 15) {

                this.elements.timerValue.style.color = "#ffd166";

                this.elements.timerValue.style.textShadow = "0 0 10px rgba(255, 209, 102, 0.7)";

            } else {

                this.elements.timerValue.style.color = "";

                this.elements.timerValue.style.textShadow = "";

            }

        }

 

        if (this.elements.chamberStatus) {

            if (s.level === 2) {

                const alignedCount = s.channels.filter(

                    channel => channel.aligned

                ).length;

 

                this.elements.chamberStatus.textContent =

                    `${alignedCount}/2 CHANNELS ALIGNED`;

            } else {

                this.elements.chamberStatus.textContent =

                    s.channels[0]?.aligned

                        ? "WAVE CANCELLED"

                        : "CALIBRATION REQUIRED";

            }

        }

    },

 

    draw() {

        const ctx = this.ctx;

        const s = this.state;

 

        ctx.clearRect(0, 0, 1000, 520);

 

        const background = ctx.createLinearGradient(

            0, 0, 1000, 520

        );

 

        background.addColorStop(0, "#071322");

        background.addColorStop(1, "#101d38");

 

        ctx.fillStyle = background;

        ctx.fillRect(0, 0, 1000, 520);

 

        this.drawGrid(ctx);

        this.drawReactor(ctx);

 

        if (s.level === 1) {

            this.drawSingleChannel(ctx);

        } else {

            this.drawDualChannels(ctx);

            this.drawParticleTrails(ctx);

        }

 

        this.drawGameLabels(ctx);

    },

 

    drawGrid(ctx) {

        ctx.save();

 

        ctx.strokeStyle = "rgba(66, 190, 255, 0.08)";

        ctx.lineWidth = 1;

 

        for (let x = 0; x <= 1000; x += 40) {

            ctx.beginPath();

            ctx.moveTo(x, 0);

            ctx.lineTo(x, 520);

            ctx.stroke();

        }

 

        for (let y = 0; y <= 520; y += 40) {

            ctx.beginPath();

            ctx.moveTo(0, y);

            ctx.lineTo(1000, y);

            ctx.stroke();

        }

 

        ctx.restore();

    },

 

    drawReactor(ctx) {

        ctx.save();

 

        ctx.translate(500, 260);

 

        for (let radius = 65; radius <= 125; radius += 30) {

            ctx.beginPath();

            ctx.arc(0, 0, radius, 0, Math.PI * 2);

            ctx.strokeStyle = "rgba(0, 220, 255, 0.22)";

            ctx.lineWidth = 2;

            ctx.stroke();

        }

 

        const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, 60);

 

        glow.addColorStop(0, "#b5ffff");

        glow.addColorStop(0.3, "#00c8ff");

        glow.addColorStop(1, "rgba(0, 90, 255, 0)");

 

        ctx.fillStyle = glow;

        ctx.beginPath();

        ctx.arc(0, 0, 60, 0, Math.PI * 2);

        ctx.fill();

 

        ctx.restore();

    },

 

    drawSingleChannel(ctx) {

        const channel = this.state.channels[0];

 

        this.drawLane(ctx, channel, "CHANNEL ALPHA");

        this.drawSplitter(ctx, channel);

        this.drawTarget(ctx, channel);

        this.drawWaves(ctx, channel.y);

    },

 

    drawDualChannels(ctx) {

        const s = this.state;

 

        s.channels.forEach((channel, index) => {

            this.drawLane(

                ctx,

                channel,

                index === 0 ? "CHANNEL ALPHA" : "CHANNEL BETA"

            );

 

            this.drawSplitter(ctx, channel);

            this.drawTarget(ctx, channel);

            this.drawWaves(ctx, channel.y);

 

            if (index === s.activeChannel) {

                ctx.save();

                ctx.strokeStyle = "#ffffff";

                ctx.lineWidth = 2;

                ctx.setLineDash([5, 5]);

 

                ctx.strokeRect(

                    30,

                    channel.y - 52,

                    940,

                    104

                );

 

                ctx.restore();

            }

        });

    },

 

    drawLane(ctx, channel, label) {

        ctx.save();

 

        ctx.fillStyle = "rgba(0, 160, 220, 0.06)";

        ctx.fillRect(35, channel.y - 48, 930, 96);

 

        ctx.strokeStyle = "rgba(0, 210, 255, 0.24)";

        ctx.lineWidth = 1;

 

        ctx.strokeRect(35, channel.y - 48, 930, 96);

 

        ctx.fillStyle = "#9edfff";

        ctx.font = "12px monospace";

        ctx.fillText(label, 45, channel.y - 30);

 

        ctx.restore();

    },

 

    drawWaves(ctx, yPosition) {

        const s = this.state;

        const phase = s.elapsed * 2.4;

        const alignedChannel = s.channels.find(channel =>

            Math.abs(channel.y - yPosition) < 1

        );

        const isAligned = Boolean(alignedChannel && alignedChannel.aligned);

        const strength = Math.max(0.12, Math.min(1, s.interference / 100));

 

        ctx.save();

 

        // Two counter-propagating wave fronts show the interference pattern.

        const waveAmplitude = isAligned ? 3.5 : 7 + strength * 15;

        const waveLength = 0.025;

        const waveSpeed = 1.8;

 

        for (let wave = 0; wave < 2; wave++) {

            ctx.beginPath();

 

            for (let x = 50; x <= 950; x += 4) {

                const direction = wave === 0 ? 1 : -1;

                const wavePhase =

                    (x * waveLength) - (phase * waveSpeed * direction) +

                    (wave * Math.PI);

 

                const y = yPosition +

                    Math.sin(wavePhase) * waveAmplitude;

 

                if (x === 50) {

                    ctx.moveTo(x, y);

                } else {

                    ctx.lineTo(x, y);

                }

            }

 

            ctx.strokeStyle = wave === 0

                ? "rgba(80, 234, 255, 0.48)"

                : "rgba(167, 123, 255, 0.42)";

            ctx.lineWidth = 1.5;

            ctx.shadowColor = wave === 0 ? "#50eaff" : "#a77bff";

            ctx.shadowBlur = 7;

            ctx.stroke();

        }

 

        // Resultant wave: reduced amplitude when the splitter is aligned.

        ctx.beginPath();

 

        for (let x = 50; x <= 950; x += 4) {

            const envelope = 0.35 + 0.65 *

                Math.abs(Math.sin((x - 500) * 0.004));

            const resultant =

                Math.sin((x * waveLength) - phase * waveSpeed) *

                waveAmplitude * (isAligned ? 0.12 : envelope);

 

            const y = yPosition + resultant;

 

            if (x === 50) {

                ctx.moveTo(x, y);

            } else {

                ctx.lineTo(x, y);

            }

        }

 

        ctx.strokeStyle = isAligned

            ? "rgba(85, 255, 174, 0.95)"

            : "rgba(205, 246, 255, 0.82)";

        ctx.lineWidth = isAligned ? 2.5 : 2;

        ctx.shadowColor = isAligned ? "#55ffae" : "#50eaff";

        ctx.shadowBlur = isAligned ? 13 : 9;

        ctx.stroke();

 

        // Small travelling markers make the wave direction readable.

        for (let marker = 0; marker < 6; marker++) {

            const x = 70 + ((marker * 145 + phase * 34) % 860);

            const y = yPosition +

                Math.sin((x * waveLength) - phase * waveSpeed) *

                waveAmplitude * (isAligned ? 0.12 : 0.55);

 

            ctx.beginPath();

            ctx.arc(x, y, isAligned ? 2 : 2.5, 0, Math.PI * 2);

            ctx.fillStyle = isAligned ? "#8dffc5" : "#d7faff";

            ctx.shadowColor = ctx.fillStyle;

            ctx.shadowBlur = 8;

            ctx.fill();

        }

 

        ctx.restore();

    },

 

    drawSplitter(ctx, channel) {

        const active =

            this.state.channels[this.state.activeChannel] === channel;

 

        ctx.save();

 

        ctx.fillStyle = active ? "#00eaff" : "#54a8bb";

        ctx.shadowColor = active ? "#00eaff" : "#247a91";

        ctx.shadowBlur = active ? 20 : 8;

 

        ctx.fillRect(

            channel.x - 5,

            channel.y - 38,

            10,

            76

        );

 

        ctx.beginPath();

     ctx.arc(channel.x, channel.y, 12, 0, Math.PI * 2);

     ctx.fill();

 

     if (channel.aligned) {

        const pulseAge = Math.max(0, this.state.elapsed - (channel.alignedAt || 0));

        const pulsePhase = (pulseAge * 2.4) % 1;

        const pulseRadius = 18 + pulsePhase * 27;

 

        ctx.beginPath();

        ctx.arc(channel.x, channel.y, pulseRadius, 0, Math.PI * 2);

        ctx.strokeStyle = `rgba(99, 230, 173, ${0.75 * (1 - pulsePhase)})`;

        ctx.lineWidth = 2;

        ctx.shadowColor = "#63e6ad";

        ctx.shadowBlur = 14;

        ctx.stroke();

 

        ctx.beginPath();

        ctx.arc(channel.x, channel.y, 19, 0, Math.PI * 2);

        ctx.strokeStyle = "rgba(99, 230, 173, 0.72)";

        ctx.lineWidth = 1.5;

        ctx.stroke();

     }

 

     ctx.restore();

    },

 

    drawTarget(ctx, channel) {

        ctx.save();

 

        ctx.strokeStyle = channel.aligned

            ? "#55ffae"

            : "rgba(80, 255, 170, 0.8)";

 

        ctx.lineWidth = 2;

        ctx.setLineDash([7, 7]);

 

        ctx.beginPath();

        ctx.moveTo(channel.target, channel.y - 48);

        ctx.lineTo(channel.target, channel.y + 48);

        ctx.stroke();

 

        ctx.setLineDash([]);

 

        ctx.fillStyle = channel.aligned ? "#55ffae" : "#9effc7";

        ctx.font = "11px monospace";

 

     ctx.fillText(

        channel.aligned ? "ALIGNED" : "TARGET",

        channel.target - 25,

        channel.y + 65

     );

 

     if (channel.aligned) {

        const pulseAge = Math.max(0, this.state.elapsed - (channel.alignedAt || 0));

        const pulsePhase = (pulseAge * 1.8) % 1;

        const radius = 15 + pulsePhase * 34;

 

        ctx.beginPath();

        ctx.arc(channel.target, channel.y, radius, 0, Math.PI * 2);

        ctx.strokeStyle = `rgba(99, 230, 173, ${0.7 * (1 - pulsePhase)})`;

        ctx.lineWidth = 2;

        ctx.shadowColor = "#63e6ad";

        ctx.shadowBlur = 16;

        ctx.stroke();

     }

 

     ctx.restore();

    },

 

    drawParticleTrails(ctx) {

        ctx.save();

 

        this.state.trails.forEach((trail, index) => {

            const halfWidth = trail.width / 2;

            const direction = trail.direction || 1;

            const pulse = 0.82 + Math.sin(performance.now() * 0.006 + index) * 0.12;

 

            // Layered fading wake gives the moving decay trail a volumetric look.

            const wake = ctx.createLinearGradient(

                trail.x - halfWidth, trail.y,

                trail.x + halfWidth, trail.y

            );

            wake.addColorStop(0, "rgba(255, 75, 92, 0)");

            wake.addColorStop(0.18, "rgba(255, 75, 92, 0.10)");

            wake.addColorStop(0.5, "rgba(255, 105, 115, 0.42)");

            wake.addColorStop(0.82, "rgba(255, 75, 92, 0.10)");

            wake.addColorStop(1, "rgba(255, 75, 92, 0)");

 

            ctx.fillStyle = wake;

            ctx.shadowColor = "#ff526b";

            ctx.shadowBlur = 18;

            ctx.fillRect(trail.x - halfWidth, trail.y - 9, trail.width, 18);

 

            // Fine inner filament.

            ctx.shadowBlur = 8;

            ctx.strokeStyle = `rgba(255, 190, 190, ${0.42 * pulse})`;

            ctx.lineWidth = 1.4;

            ctx.beginPath();

            ctx.moveTo(trail.x - halfWidth * 0.78, trail.y);

            ctx.lineTo(trail.x + halfWidth * 0.78, trail.y);

            ctx.stroke();

 

            // Decay core with a bright centre and soft outer shell.

            const core = ctx.createRadialGradient(

                trail.x - 2, trail.y - 2, 1, trail.x, trail.y, 11

            );

            core.addColorStop(0, "#fff8f4");

            core.addColorStop(0.28, "#ffc2c8");

            core.addColorStop(0.68, "#ff6579");

            core.addColorStop(1, "rgba(255, 65, 90, 0)");

            ctx.fillStyle = core;

            ctx.beginPath();

            ctx.arc(trail.x, trail.y, 11, 0, Math.PI * 2);

            ctx.fill();

 

            // Small fixed sparklets travel with the trail and suggest unstable fragments.

            for (let spark = 0; spark < 4; spark++) {

                const offset = (spark - 1.5) * 13;

                const drift = Math.sin(performance.now() * 0.004 + spark + index) * 3;

                const sparkX = trail.x + offset * direction;

                const sparkY = trail.y + drift;

                ctx.globalAlpha = 0.35 + (spark % 2) * 0.25;

                ctx.fillStyle = spark % 2 === 0 ? "#ffd5d8" : "#ff8797";

                ctx.beginPath();

                ctx.arc(sparkX, sparkY, spark % 2 === 0 ? 1.7 : 1.2, 0, Math.PI * 2);

                ctx.fill();

            }

            ctx.globalAlpha = 1;

        });

 

        ctx.restore();

    },

 

    drawGameLabels(ctx) {

        ctx.save();

 

        ctx.fillStyle = "#ffffff";

        ctx.font = "bold 17px monospace";

 

        ctx.fillText(

            this.state.level === 1

                ? "SINGLE CHANNEL CALIBRATION"

                : "DUAL CHANNEL CRITICAL DECAY",

            25,

            35

        );

 

        ctx.font = "12px monospace";

        ctx.fillStyle = "#9edfff";

 

        if (this.state.level === 2) {

            ctx.fillText(

                `ACTIVE: ${this.state.channels[this.state.activeChannel].name}`,

                25,

                58

            );

 

            ctx.fillStyle = "#ff8c9c";

            ctx.fillText("WARNING: MOVING PARTICLE TRAILS", 690, 35);

        }

 

        ctx.restore();

    },

 

    togglePause() {

        if (!this.state.running) return;

 

        this.state.paused = !this.state.paused;

 

        if (this.state.paused) {

            this.showOverlay(

                "SYSTEM PAUSED",

                "Calibration sequence suspended.",

                "RESUME MISSION",

                false

            );

        } else {

            this.hideOverlay();

            this.state.lastTime = performance.now();

        }

    },

 

    winLevel() {

        if (!this.state.running) return;

 

        this.stopLoop();

        this.state.running = false;

        this.state.paused = false;

 

        if (this.state.level === 1) {

            this.level2Unlocked = true;

            this.updateLevelSelection();

 

            this.state.completed = true;

 

            this.showOverlay(

                "CALIBRATION COMPLETE",

                "Channel Alpha stabilized. Critical Decay protocol unlocked.",

                "START LEVEL 02",

                false

            );

        } else {

            this.state.completed = false;

 

            this.showOverlay(

                "MISSION COMPLETE",

                "Both channels stabilized. Isotope containment restored.",

                "RESTART",

                true

            );

        }

    },

 

    loseLevel() {

        if (!this.state.running) return;

 

        this.stopLoop();

        this.state.running = false;

        this.state.paused = false;

        this.state.completed = false;

 

        this.showOverlay(

            "CONTAINMENT FAILURE",

            "Critical pressure reached. Restart the chamber and try again.",

            "RETRY",

            false

        );

    },

 

    showOverlay(title, message, action, showHomeButton) {

        if (!this.elements.gameOverlay) return;

 

        this.elements.overlayTitle.textContent = title;

        this.elements.overlayMessage.textContent = message;

        this.elements.overlayActionButton.textContent = action;

 

        this.elements.backHomeButton?.classList.toggle(

            "hidden",

            !showHomeButton

        );

 

        this.elements.gameOverlay.classList.remove("hidden");

    },

 

    hideOverlay() {

        this.elements.gameOverlay?.classList.add("hidden");

        this.elements.backHomeButton?.classList.add("hidden");

    },

 

    stopLoop() {

        if (this.state.animationId !== null) {

            cancelAnimationFrame(this.state.animationId);

            this.state.animationId = null;

        }

    }

};

 

document.addEventListener("DOMContentLoaded", () => {

    Game.init();

});


