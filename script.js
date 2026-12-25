"use strict";

const Game = {
    canvas: null,
    ctx: null,
    elements: {},
    maxUnlockedLevel: 1,
    settings: { sound: true, sfx: true, music: false, volume: 0.35 },
    audioContext: null,
    musicOscillator: null,
    musicGain: null,
    notificationTimer: null,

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
        alignmentCompleteAt: null,
        tolerance: 14,
        pressureRate: 0.72,
        levelName: "CALIBRATION CHAMBER",
        difficulty: "EASY"
    },

    init() {
        this.canvas = document.getElementById("gameCanvas");

        if (!this.canvas) {
            console.error("Game canvas not found.");
            return;
        }

        this.ctx = this.canvas.getContext("2d");

        const ids = [
            "startButton", "briefingButton", "backToMenuButton",
            "pauseButton", "restartButton", "exitGameButton",
            "pressureValue", "pressureBar", "interferenceValue",
            "timerValue", "chamberStatus", "gameOverlay",
            "overlayTitle", "overlayMessage", "overlayActionButton",
            "backHomeButton", "gameNotification", "nextLevelButton",
            "levelDifficultyLabel"
        ];

        ids.forEach(id => {
            this.elements[id] = document.getElementById(id);
        });

        this.maxUnlockedLevel = this.readProgress();
        this.settings = this.readSettings();

        this.elements.gameOverlay
            ?.querySelector(".overlay-panel")
            ?.classList.add("overlay-content");

        this.applySettingsToUI();
        this.bindEvents();
        this.showScreen("main");
        this.updateLevelSelection();
    },

 
bindEvents() {
   this.elements.startButton?.addEventListener("click", (event) => {
        event.preventDefault();
        this.ensureAudio();
        this.showScreen("levelSelect");
        this.playTone(520, 0.07, "sine", 0.035);
    });

    this.elements.briefingButton?.addEventListener("click", (event) => {
        event.preventDefault();

        alert(
            "MISSION G0692 — ISOTOPE INTERFEROMETER\n\n" +
            "Shift the wave-splitters along cyclotron containment " +
            "channels to cancel destructive ripples. Keep central " +
            "pressure below the critical redline.\n\n" +
            "LEVEL 01: Controlled single-channel calibration.\n" +
            "LEVEL 02: High-pressure dual-channel operation.\n" +
            "LEVELS 03–05: Progressive multi-channel operations."
        );
    });

    this.elements.backToMenuButton?.addEventListener("click", (event) => {
        event.preventDefault();
        this.showScreen("main");
    });

    document.querySelectorAll(".level-play-button").forEach(button => {
        button.addEventListener("click", event => {
            event.preventDefault();

            const level = Number(button.dataset.level);

            if (
                Number.isInteger(level) &&
                level >= 1 &&
                level <= 5 &&
                level <= this.maxUnlockedLevel
            ) {
                this.ensureAudio();
                this.startLevel(level);
            }
        });
    });

    this.elements.pauseButton?.addEventListener("click", event => {
        event.preventDefault();
        this.togglePause();
    });

    this.elements.restartButton?.addEventListener("click", event => {
        event.preventDefault();
        this.startLevel(this.state.level);
    });

    this.elements.exitGameButton?.addEventListener("click", event => {
        event.preventDefault();

        this.stopLoop();
        this.state.running = false;
        this.state.paused = false;

        this.hideOverlay();
        this.showScreen("levelSelect");
    });

    this.elements.overlayActionButton?.addEventListener("click", event => {
        event.preventDefault();

        if (this.state.paused) {
            this.togglePause();
            return;
        }

        if (!this.state.completed) {
            this.startLevel(this.state.level);
        }
    });

    // FIXED NEXT LEVEL BUTTON
    if (this.elements.nextLevelButton) {
        const nextButton = this.elements.nextLevelButton;

        // Prevent accidental form submission / page reload.
        nextButton.type = "button";

        nextButton.addEventListener("click", event => {
            event.preventDefault();
            event.stopPropagation();

            const nextLevel = this.state.level + 1;

            if (!this.state.completed) {
                console.warn("Current level is not completed yet.");
                return;
            }

            if (nextLevel > 5) {
                console.warn("All levels are already completed.");
                return;
            }

            if (nextLevel > this.maxUnlockedLevel) {
                console.warn("Next level is still locked.");
                return;
            }

            // Remove the completion overlay first.
            this.hideOverlay();

            // Start the next unlocked level.
            this.startLevel(nextLevel);
        });
    }

    this.elements.backHomeButton?.addEventListener("click", event => {
        event.preventDefault();

        this.stopLoop();
        this.state.running = false;
        this.state.paused = false;

        this.hideOverlay();
        this.showScreen("main");
    });

    document.getElementById("howToButton")?.addEventListener("click", event => {
        event.preventDefault();
        this.showScreen("howTo");
    });

    document.getElementById("settingsButton")?.addEventListener("click", event => {
        event.preventDefault();
        this.showScreen("settings");
    });

    document.getElementById("howToBackButton")?.addEventListener("click", event => {
        event.preventDefault();
        this.showScreen("main");
    });

    document.getElementById("settingsBackButton")?.addEventListener("click", event => {
        event.preventDefault();
        this.showScreen("main");
    });

    document.getElementById("soundToggle")?.addEventListener("change", e => {
        this.settings.sound = e.target.checked;

        if (this.settings.sound) this.ensureAudio();

        this.saveSettings();
        this.syncAudio();
    });

    document.getElementById("sfxToggle")?.addEventListener("change", e => {
        this.settings.sfx = e.target.checked;

        if (this.settings.sfx) this.ensureAudio();

        this.saveSettings();
    });

    document.getElementById("musicToggle")?.addEventListener("change", e => {
        this.settings.music = e.target.checked;

        if (this.settings.music) this.ensureAudio();

        this.saveSettings();
        this.syncAudio();
    });

    document.getElementById("volumeSlider")?.addEventListener("input", e => {
        this.settings.volume = Number(e.target.value) / 100;
        this.saveSettings();
        this.syncAudio();
    });

    document.addEventListener("keydown", event => {
        if (!this.state.running || this.state.paused) return;

        const key = event.key.toLowerCase();

        if (key === "arrowleft" || key === "a") {
            event.preventDefault();
            this.moveSplitter(-1);
        } else if (key === "arrowright" || key === "d") {
            event.preventDefault();
            this.moveSplitter(1);
        } else if (key === "q" || key === "e" || key === "tab") {
            event.preventDefault();

            if (this.state.channels.length > 1) {
                this.selectChannel(
                    (this.state.activeChannel + 1) %
                    this.state.channels.length
                );
            }
        } else if (/^[1-5]$/.test(key)) {
            const index = Number(key) - 1;

            if (index < this.state.channels.length) {
                this.selectChannel(index);
            }
        } else if (key === "escape") {
            event.preventDefault();
            this.togglePause();
        }
    });

    document.getElementById("moveLeftButton")
        ?.addEventListener("click", event => {
            event.preventDefault();
            this.moveSplitter(-1);
        });

    document.getElementById("moveRightButton")
        ?.addEventListener("click", event => {
            event.preventDefault();
            this.moveSplitter(1);
        });
},

    showScreen(screen) {
        const screens = {
            main: document.querySelector(".main-container"),
            levelSelect: document.getElementById("levelSelectScreen"),
            game: document.getElementById("gameScreen"),
            howTo: document.getElementById("howToScreen"),
            settings: document.getElementById("settingsScreen")
        };

        Object.entries(screens).forEach(([name, element]) => {
            if (element) {
                element.classList.toggle("hidden", name !== screen);
            }
        });

        if (screen !== "game" && this.state.running) {
            this.stopLoop();
            this.state.running = false;
            this.state.paused = false;
        }

        if (screen === "levelSelect") {
            this.updateLevelSelection();
        }
    },

    updateLevelSelection() {
        document.querySelectorAll("[data-level-card]").forEach(card => {
            const level = Number(card.dataset.levelCard);
            const unlocked = level <= this.maxUnlockedLevel;

            const button = card.querySelector(".level-play-button");
            const status = card.querySelector(".level-status");

            card.classList.toggle("locked", !unlocked);

            if (button) {
                button.disabled = !unlocked;

                button.textContent = unlocked
                    ? (
                        level < this.maxUnlockedLevel
                            ? "REPLAY MISSION ↗"
                            : "ENTER CHAMBER ↗"
                    )
                    : `🔒 COMPLETE LEVEL ${String(level - 1).padStart(2, "0")} FIRST`;
            }

            if (status) {
                status.textContent = unlocked
                    ? (
                        level < this.maxUnlockedLevel
                            ? "COMPLETED / UNLOCKED"
                            : "UNLOCKED"
                    )
                    : "🔒 LOCKED";
            }
        });
    },

    startLevel(level) {
        if (
            !Number.isInteger(level) ||
            level < 1 ||
            level > 5 ||
            level > this.maxUnlockedLevel
        ) {
            return;
        }

        this.stopLoop();

        const configs = {
            1: {
                name: "CALIBRATION CHAMBER",
                difficulty: "EASY",
                pressure: 12,
                timer: 110,
                tolerance: 14,
                pressureRate: 0.72,
                channels: [
                    {
                        name: "CHANNEL ALPHA",
                        x: 170,
                        target: 500,
                        y: 260
                    }
                ],
                trails: []
            },

            2: {
                name: "CRITICAL DECAY",
                difficulty: "EASY",
                pressure: 25,
                timer: 82,
                tolerance: 11,
                pressureRate: 1.05,
                channels: [
                    {
                        name: "CHANNEL ALPHA",
                        x: 160,
                        target: 380,
                        y: 195
                    },
                    {
                        name: "CHANNEL BETA",
                        x: 840,
                        target: 620,
                        y: 325
                    }
                ],
                trails: [
                    { x: 0, y: 195, speed: 190, width: 70, direction: 1 },
                    { x: 1000, y: 325, speed: 210, width: 82, direction: -1 },
                    { x: 300, y: 260, speed: 155, width: 58, direction: 1 }
                ]
            },

            3: {
                name: "PHASE CROSSING",
                difficulty: "MEDIUM",
                pressure: 28,
                timer: 78,
                tolerance: 10,
                pressureRate: 1.28,
                channels: [
                    {
                        name: "CHANNEL ALPHA",
                        x: 140,
                        target: 390,
                        y: 165
                    },
                    {
                        name: "CHANNEL BETA",
                        x: 850,
                        target: 610,
                        y: 355
                    }
                ],
                trails: [
                    { x: -40, y: 165, speed: 220, width: 76, direction: 1 },
                    { x: 1040, y: 355, speed: 235, width: 82, direction: -1 },
                    { x: 250, y: 260, speed: 180, width: 62, direction: 1 }
                ]
            },

            4: {
                name: "CONTAINMENT SHIFT",
                difficulty: "MEDIUM",
                pressure: 34,
                timer: 76,
                tolerance: 9,
                pressureRate: 1.48,
                channels: [
                    {
                        name: "CHANNEL ALPHA",
                        x: 140,
                        target: 360,
                        y: 145
                    },
                    {
                        name: "CHANNEL BETA",
                        x: 850,
                        target: 640,
                        y: 260
                    },
                    {
                        name: "CHANNEL GAMMA",
                        x: 180,
                        target: 520,
                        y: 375
                    }
                ],
                trails: [
                    { x: -50, y: 145, speed: 235, width: 82, direction: 1 },
                    { x: 1050, y: 260, speed: 250, width: 86, direction: -1 },
                    { x: 300, y: 375, speed: 215, width: 78, direction: 1 },
                    { x: 650, y: 205, speed: 190, width: 62, direction: -1 }
                ]
            },

            5: {
                name: "ZERO-POINT COLLAPSE",
                difficulty: "HARD",
                pressure: 40,
                timer: 72,
                tolerance: 8,
                pressureRate: 1.82,
                channels: [
                    {
                        name: "CHANNEL ALPHA",
                        x: 130,
                        target: 370,
                        y: 135
                    },
                    {
                        name: "CHANNEL BETA",
                        x: 870,
                        target: 630,
                        y: 260
                    },
                    {
                        name: "CHANNEL GAMMA",
                        x: 150,
                        target: 540,
                        y: 385
                    }
                ],
                trails: [
                    { x: -60, y: 135, speed: 270, width: 90, direction: 1 },
                    { x: 1060, y: 260, speed: 285, width: 96, direction: -1 },
                    { x: 250, y: 385, speed: 260, width: 88, direction: 1 },
                    { x: 700, y: 195, speed: 235, width: 78, direction: -1 },
                    { x: 500, y: 325, speed: 220, width: 72, direction: 1 }
                ]
            }
        };

        const config = configs[level];
        const s = this.state;

        s.level = level;
        s.running = true;
        s.paused = false;
        s.completed = false;
        s.elapsed = 0;
        s.alignmentCompleteAt = null;
        s.activeChannel = 0;
        s.pressure = config.pressure;
        s.interference = 100;
        s.timer = config.timer;
        s.tolerance = config.tolerance;
        s.pressureRate = config.pressureRate;

        s.channels = config.channels.map(channel => ({
            ...channel,
            aligned: false,
            alignedAt: null,
            hitCooldown: 0
        }));

        s.trails = config.trails.map(trail => ({
            ...trail,
            hitCooldown: 0
        }));

        s.levelName = config.name;
        s.difficulty = config.difficulty;

        this.hideOverlay();
        this.showScreen("game");

        const heading = document.querySelector(".game-topbar h2");

        if (heading) {
            heading.textContent = config.name;
        }

        const label = document.getElementById("levelDifficultyLabel");

        if (label) {
            label.textContent =
                `LEVEL ${String(level).padStart(2, "0")} · ${config.difficulty}`;
        }

        const chamberHeading = document.querySelector(".chamber-heading span");

        if (chamberHeading) {
            chamberHeading.textContent =
                `CONTAINMENT UNIT / ${String(level).padStart(2, "0")}`;
        }

        const objective = document.querySelector(
            ".chamber-instructions div:first-child p"
        );

        if (objective) {
            objective.textContent = s.channels.length === 1
                ? "Align the single wave-splitter to cancel destructive ripples."
                : `Align all ${s.channels.length} channels while avoiding moving decaying particle trails.`;
        }

        const controlsText = document.querySelector(
            ".chamber-instructions div:last-child p"
        );

        if (controlsText) {
            controlsText.textContent = s.channels.length === 1
                ? "Use LEFT / RIGHT arrows or the controls below."
                : "Use LEFT / RIGHT to shift. Press Q / E or number keys to switch channels.";
        }

        this.createChannelSelector();
        this.calculateInterference();
        this.updateHUD();

        s.lastTime = performance.now();

        this.playTone(420, 0.12, "triangle", 0.045);
        this.loop();
    },

    createChannelSelector() {
        const controls = document.querySelector(".splitter-controls");

        if (!controls) return;

        controls.querySelectorAll(".channel-selector").forEach(button => {
            button.remove();
        });

        if (this.state.channels.length < 2) return;

        this.state.channels.forEach((channel, index) => {
            const button = document.createElement("button");

            button.type = "button";
            button.className = "channel-selector";
            button.textContent =
                `${index + 1}: ${channel.name.replace("CHANNEL ", "")}`;

            button.addEventListener("click", () => {
                this.selectChannel(index);
            });

            controls.appendChild(button);
        });

        this.refreshChannelSelector();
    },

    selectChannel(index) {
        const count = this.state.channels.length;

        if (count < 2 || !Number.isFinite(index)) return;

        this.state.activeChannel = (index + count) % count;

        this.refreshChannelSelector();
        this.updateHUD();
        this.playTone(620, 0.045, "sine", 0.018);
    },

    refreshChannelSelector() {
        document.querySelectorAll(".channel-selector").forEach((button, index) => {
            button.classList.toggle(
                "active",
                index === this.state.activeChannel
            );

            button.setAttribute(
                "aria-pressed",
                String(index === this.state.activeChannel)
            );
        });
    },

    moveSplitter(direction) {
        const s = this.state;

        if (!s.running || s.paused) return;

        const channel = s.channels[s.activeChannel];

        if (!channel) return;

        const step = s.level <= 2 ? 14 : (s.level <= 4 ? 12 : 10);

        channel.x = Math.max(
            70,
            Math.min(930, channel.x + direction * step)
        );

        this.calculateInterference();
        this.updateHUD();

        this.playTone(
            330 + (channel.x / 930) * 170,
            0.025,
            "sine",
            0.012
        );
    },

    calculateInterference() {
        const s = this.state;
        let total = 0;

        s.channels.forEach(channel => {
            const difference = Math.abs(channel.x - channel.target);
            const wasAligned = channel.aligned;

            channel.aligned = difference <= s.tolerance;

            if (channel.aligned && !wasAligned) {
                channel.alignedAt = s.elapsed;
                this.playTone(760, 0.12, "sine", 0.04);
            }

            if (!channel.aligned) {
                channel.alignedAt = null;
            }

            total += Math.min(100, Math.round(difference / 3));
        });

        s.interference = Math.min(
            100,
            Math.round(total / Math.max(1, s.channels.length))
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

        const alignedCount = s.channels.filter(
            channel => channel.aligned
        ).length;

        const alignmentRelief =
            alignedCount === s.channels.length ? 0.35 : 0;

        s.pressure += delta * (
            s.pressureRate +
            s.interference * 0.009 -
            alignmentRelief
        );

        s.timer -= delta;

        if (s.trails.length) {
            this.updateParticleTrails(delta);
        }

        this.updateHUD();

        const allAligned =
            s.channels.length > 0 &&
            s.channels.every(channel => channel.aligned);

        if (allAligned) {
            if (s.alignmentCompleteAt === null) {
                s.alignmentCompleteAt = s.elapsed;
            }

            if (s.elapsed - s.alignmentCompleteAt >= 0.9) {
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

            if (trail.x > 1080) trail.x = -80;
            if (trail.x < -100) trail.x = 1080;

            trail.hitCooldown = Math.max(
                0,
                trail.hitCooldown - delta
            );

            const collision = s.channels.some(channel =>
                Math.abs(channel.x - trail.x) < trail.width / 2 + 12 &&
                Math.abs(channel.y - trail.y) < 32
            );

            if (collision && trail.hitCooldown <= 0) {
                s.pressure = Math.min(
                    100,
                    s.pressure + (s.level === 5 ? 5.5 : 3.5)
                );

                trail.hitCooldown = s.level === 5 ? 0.55 : 0.8;

                this.playTone(145, 0.12, "sawtooth", 0.035);
                this.notify("DECAY TRAIL INTERFERENCE", "warning");
            }
        });
    },

    updateHUD() {
        const s = this.state;

        const pressurePercent = Math.max(
            0,
            Math.min(100, s.pressure)
        );

        if (this.elements.pressureBar) {
            this.elements.pressureBar.style.width =
                `${pressurePercent}%`;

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
            this.elements.pressureValue.textContent =
                `${Math.round(s.pressure)}%`;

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

            this.elements.timerValue.style.color =
                s.timer <= 10
                    ? "#ff405d"
                    : (s.timer <= 20 ? "#ffd166" : "");

            this.elements.timerValue.style.textShadow =
                s.timer <= 10
                    ? "0 0 12px rgba(255,64,93,.8)"
                    : "";
        }

        if (this.elements.chamberStatus) {
            const aligned = s.channels.filter(
                channel => channel.aligned
            ).length;

            this.elements.chamberStatus.textContent =
                aligned === s.channels.length
                    ? "ALL CHANNELS ALIGNED"
                    : `${aligned}/${s.channels.length} ALIGNED`;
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

        if (s.channels.length === 1) {
            this.drawSingleChannel(ctx);
        } else {
            this.drawDualChannels(ctx);
        }

        if (s.trails.length) {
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

        const glow = ctx.createRadialGradient(
            0, 0, 5, 0, 0, 60
        );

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
            this.drawLane(ctx, channel, channel.name);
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

        const isAligned = Boolean(
            alignedChannel && alignedChannel.aligned
        );

        const strength = Math.max(
            0.12,
            Math.min(1, s.interference / 100)
        );

        ctx.save();

        const waveAmplitude = isAligned ? 3.5 : 7 + strength * 15;
        const waveLength = 0.025;
        const waveSpeed = 1.8;

        for (let wave = 0; wave < 2; wave++) {
            ctx.beginPath();

            for (let x = 50; x <= 950; x += 4) {
                const direction = wave === 0 ? 1 : -1;

                const wavePhase =
                    (x * waveLength) -
                    (phase * waveSpeed * direction) +
                    (wave * Math.PI);

                const y =
                    yPosition + Math.sin(wavePhase) * waveAmplitude;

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
            const pulseAge = Math.max(
                0,
                this.state.elapsed - (channel.alignedAt || 0)
            );

            const pulsePhase = (pulseAge * 2.4) % 1;
            const pulseRadius = 18 + pulsePhase * 27;

            ctx.beginPath();
            ctx.arc(channel.x, channel.y, pulseRadius, 0, Math.PI * 2);

            ctx.strokeStyle =
                `rgba(99, 230, 173, ${0.75 * (1 - pulsePhase)})`;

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
            const pulseAge = Math.max(
                0,
                this.state.elapsed - (channel.alignedAt || 0)
            );

            const pulsePhase = (pulseAge * 1.8) % 1;
            const radius = 15 + pulsePhase * 34;

            ctx.beginPath();
            ctx.arc(channel.target, channel.y, radius, 0, Math.PI * 2);

            ctx.strokeStyle =
                `rgba(99, 230, 173, ${0.7 * (1 - pulsePhase)})`;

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

            const pulse =
                0.82 + Math.sin(performance.now() * 0.006 + index) * 0.12;

            const wake = ctx.createLinearGradient(
                trail.x - halfWidth,
                trail.y,
                trail.x + halfWidth,
                trail.y
            );

            wake.addColorStop(0, "rgba(255, 75, 92, 0)");
            wake.addColorStop(0.18, "rgba(255, 75, 92, 0.10)");
            wake.addColorStop(0.5, "rgba(255, 105, 115, 0.42)");
            wake.addColorStop(0.82, "rgba(255, 75, 92, 0.10)");
            wake.addColorStop(1, "rgba(255, 75, 92, 0)");

            ctx.fillStyle = wake;
            ctx.shadowColor = "#ff526b";
            ctx.shadowBlur = 18;

            ctx.fillRect(
                trail.x - halfWidth,
                trail.y - 9,
                trail.width,
                18
            );

            ctx.shadowBlur = 8;
            ctx.strokeStyle = `rgba(255, 190, 190, ${0.42 * pulse})`;
            ctx.lineWidth = 1.4;

            ctx.beginPath();
            ctx.moveTo(trail.x - halfWidth * 0.78, trail.y);
            ctx.lineTo(trail.x + halfWidth * 0.78, trail.y);
            ctx.stroke();

            const core = ctx.createRadialGradient(
                trail.x - 2,
                trail.y - 2,
                1,
                trail.x,
                trail.y,
                11
            );

            core.addColorStop(0, "#fff8f4");
            core.addColorStop(0.28, "#ffc2c8");
            core.addColorStop(0.68, "#ff6579");
            core.addColorStop(1, "rgba(255, 65, 90, 0)");

            ctx.fillStyle = core;
            ctx.beginPath();
            ctx.arc(trail.x, trail.y, 11, 0, Math.PI * 2);
            ctx.fill();

            for (let spark = 0; spark < 4; spark++) {
                const offset = (spark - 1.5) * 13;

                const drift = Math.sin(
                    performance.now() * 0.004 + spark + index
                ) * 3;

                const sparkX = trail.x + offset * direction;
                const sparkY = trail.y + drift;

                ctx.globalAlpha = 0.35 + (spark % 2) * 0.25;
                ctx.fillStyle =
                    spark % 2 === 0 ? "#ffd5d8" : "#ff8797";

                ctx.beginPath();
                ctx.arc(
                    sparkX,
                    sparkY,
                    spark % 2 === 0 ? 1.7 : 1.2,
                    0,
                    Math.PI * 2
                );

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
                : `MULTI-CHANNEL INTERFEROMETER / LEVEL ${this.state.level}`,
            25,
            35
        );

        ctx.font = "12px monospace";
        ctx.fillStyle = "#9edfff";

        if (this.state.channels.length > 1) {
            ctx.fillText(
                `ACTIVE: ${this.state.channels[this.state.activeChannel]?.name || "CHANNEL"}`,
                25,
                58
            );
        }

        if (this.state.trails.length) {
            ctx.fillStyle = "#ff8c9c";
            ctx.fillText(
                "WARNING: DECAY PARTICLE TRAILS",
                690,
                35
            );
        }

        ctx.restore();
    },

    togglePause() {
        if (!this.state.running) return;

        this.state.paused = !this.state.paused;

        if (this.state.paused) {
            this.showOverlay(
                "SYSTEM PAUSED",
                "Interferometer operation suspended. Resume when ready.",
                "RESUME MISSION",
                { home: true }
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
        this.state.completed = true;

        if (this.state.level < 5) {
            this.maxUnlockedLevel = Math.max(
                this.maxUnlockedLevel,
                this.state.level + 1
            );

            this.saveProgress();
            this.updateLevelSelection();

            this.showOverlay(
                `LEVEL ${String(this.state.level).padStart(2, "0")} COMPLETE`,
                `${this.state.levelName} stabilized. Level ${String(this.state.level + 1).padStart(2, "0")} is now unlocked.`,
                "NEXT LEVEL ↗",
                { home: true, next: true }
            );
        } else {
            this.maxUnlockedLevel = 5;

            this.saveProgress();
            this.updateLevelSelection();

            this.showOverlay(
                "FINAL VICTORY",
                "All five interferometer operations are complete. Cyclotron containment has been stabilized.",
                "RETURN TO HOME",
                { home: true, next: false, action: false }
            );
        }

        this.playTone(880, 0.24, "triangle", 0.055);
    },

    loseLevel() {
        if (!this.state.running) return;

        this.stopLoop();

        this.state.running = false;
        this.state.paused = false;
        this.state.completed = false;

        const reason = this.state.pressure >= 100
            ? "Critical pressure redline reached."
            : "Mission time expired.";

        this.showOverlay(
            "CONTAINMENT FAILURE",
            `${reason} Restart the current operation and recalibrate the wave-splitters.`,
            "RETRY MISSION",
            { home: true, next: false, gameOver: true }
        );

        this.playTone(115, 0.28, "sawtooth", 0.045);
    },

    showOverlay(title, message, action, options = {}) {
        if (!this.elements.gameOverlay) return;

        this.elements.overlayTitle.textContent = title;
        this.elements.overlayMessage.textContent = message;

        if (this.elements.overlayActionButton) {
            this.elements.overlayActionButton.textContent = action;
        }

        const hidePrimaryAction =
            options.next === true || options.action === false;

        this.elements.overlayActionButton?.classList.toggle(
            "hidden",
            hidePrimaryAction
        );

        this.elements.backHomeButton?.classList.toggle(
            "hidden",
            !options.home
        );

        this.elements.nextLevelButton?.classList.toggle(
            "hidden",
            !options.next
        );

        const panel = this.elements.gameOverlay.querySelector(".overlay-panel");
        panel?.classList.toggle("game-over", options.gameOver === true);

        this.elements.gameOverlay.classList.remove("hidden");
    },

    hideOverlay() {
        this.elements.gameOverlay?.classList.add("hidden");
        this.elements.overlayActionButton?.classList.remove("hidden");
        this.elements.backHomeButton?.classList.add("hidden");
        this.elements.nextLevelButton?.classList.add("hidden");
    },

    readProgress() {
        try {
            const value = Number(
                localStorage.getItem("g0692_max_unlocked_level")
            );

            return Number.isInteger(value)
                ? Math.max(1, Math.min(5, value))
                : 1;
        } catch (_) {
            return 1;
        }
    },

    saveProgress() {
        try {
            localStorage.setItem(
                "g0692_max_unlocked_level",
                String(this.maxUnlockedLevel)
            );
        } catch (error) {
            console.warn("Progress could not be saved.", error);
        }
    },

    readSettings() {
        const defaults = {
            sound: true,
            sfx: true,
            music: false,
            volume: 0.35
        };

        try {
            const saved = JSON.parse(
                localStorage.getItem("g0692_settings") || "null"
            );

            return saved ? { ...defaults, ...saved } : defaults;
        } catch (_) {
            return defaults;
        }
    },

    saveSettings() {
        try {
            localStorage.setItem(
                "g0692_settings",
                JSON.stringify(this.settings)
            );
        } catch (error) {
            console.warn("Settings could not be saved.", error);
        }

        this.syncAudio();
    },

    applySettingsToUI() {
        const sound = document.getElementById("soundToggle");
        const sfx = document.getElementById("sfxToggle");
        const music = document.getElementById("musicToggle");
        const volume = document.getElementById("volumeSlider");

        if (sound) sound.checked = this.settings.sound;
        if (sfx) sfx.checked = this.settings.sfx;
        if (music) music.checked = this.settings.music;

        if (volume) {
            volume.value = Math.round(this.settings.volume * 100);
        }
    },

    ensureAudio() {
        if (!this.settings.sound) return;

        const AudioCtx =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioCtx) return;

        if (!this.audioContext) {
            this.audioContext = new AudioCtx();
        }

        if (this.audioContext.state === "suspended") {
            this.audioContext.resume();
        }

        this.syncAudio();
    },

    playTone(frequency, duration, type = "sine", amount = 0.025) {
        if (!this.settings.sound || !this.settings.sfx) return;

        this.ensureAudio();

        if (!this.audioContext) return;

        const now = this.audioContext.currentTime;
        const oscillator = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, now);

        gain.gain.setValueAtTime(
            Math.max(0.0001, amount * this.settings.volume),
            now
        );

        gain.gain.exponentialRampToValueAtTime(
            0.0001,
            now + duration
        );

        oscillator.connect(gain);
        gain.connect(this.audioContext.destination);

        oscillator.start(now);
        oscillator.stop(now + duration);
    },

    syncAudio() {
        if (!this.audioContext) return;

        const shouldPlayMusic =
            this.settings.sound &&
            this.settings.music &&
            this.settings.volume > 0;

        if (shouldPlayMusic && !this.musicOscillator) {
            const oscillator = this.audioContext.createOscillator();
            const gain = this.audioContext.createGain();

            oscillator.type = "sine";
            oscillator.frequency.value = 55;
            gain.gain.value = 0.012 * this.settings.volume;

            oscillator.connect(gain);
            gain.connect(this.audioContext.destination);

            oscillator.start();

            this.musicOscillator = oscillator;
            this.musicGain = gain;
        } else if (!shouldPlayMusic && this.musicOscillator) {
            try {
                this.musicOscillator.stop();
            } catch (_) {}

            this.musicOscillator = null;
            this.musicGain = null;
        }

        if (this.musicGain) {
            this.musicGain.gain.setTargetAtTime(
                0.012 * this.settings.volume,
                this.audioContext.currentTime,
                0.08
            );
        }
    },

    notify(message, type = "info") {
        const element = this.elements.gameNotification;

        if (!element) return;

        element.textContent = message;

        element.classList.remove(
            "hidden",
            "warning",
            "success"
        );

        if (type === "warning") {
            element.classList.add("warning");
        }

        if (type === "success") {
            element.classList.add("success");
        }

        clearTimeout(this.notificationTimer);

        this.notificationTimer = setTimeout(() => {
            element.classList.add("hidden");
        }, 1500);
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