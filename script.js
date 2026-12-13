
"use strict";

/* ==========================================
   ISOTOPE INTERFEROMETER
   GAME ENGINE - G0692
========================================== */

const Game = {
    canvas: null,
    ctx: null,
    animationId: null,
    lastFrame: 0,
    notificationTimeout: null,

    state: {
        screen: "menu",
        level: 1,
        running: false,
        paused: false,
        completedLevels: [],

        pressure: 24,
        interference: 100,
        elapsed: 0,
        splitterX: 500,
        targetX: 500,
        particles: [],
        wavePhase: 0,
        lastTime: 0
    },

    elements: {},

    init() {
        this.cacheElements();
        this.bindEvents();
        this.initializeSystem();

        this.canvas = document.getElementById("gameCanvas");

        if (this.canvas) {
            this.ctx = this.canvas.getContext("2d");
        }

        this.drawMenuBackground();
    },

    cacheElements() {
        const ids = [
            "startButton",
            "briefingButton",
            "backToMenuButton",
            "levelSelectScreen",
            "gameScreen",
            "pauseButton",
            "restartButton",
            "exitGameButton",
            "moveLeftButton",
            "moveRightButton",
            "gameOverlay",
            "overlayTitle",
            "overlayMessage",
            "overlayActionButton",
            "pressureValue",
            "pressureBar",
            "interferenceValue",
            "timerValue",
            "chamberStatus"
        ];

        ids.forEach(id => {
            this.elements[id] = document.getElementById(id);
        });

        this.elements.mainContainer =
            document.querySelector(".main-container");

        this.elements.levelButtons =
            document.querySelectorAll(".level-play-button");
    },

    bindEvents() {
        const e = this.elements;

        e.startButton?.addEventListener("click", () => {
            this.showLevelSelection();
        });

        e.briefingButton?.addEventListener("click", () => {
            this.showBriefing();
        });

        e.backToMenuButton?.addEventListener("click", () => {
            this.returnToMenu();
        });

        e.levelButtons.forEach(button => {
            button.addEventListener("click", () => {
                const level = Number(button.dataset.level);
                this.selectLevel(level);
            });
        });

        e.pauseButton?.addEventListener("click", () => {
            this.togglePause();
        });

        e.restartButton?.addEventListener("click", () => {
            this.startLevel(1);
        });

        e.exitGameButton?.addEventListener("click", () => {
            this.exitGame();
        });

        e.moveLeftButton?.addEventListener("click", () => {
            this.moveSplitter(-1);
        });

        e.moveRightButton?.addEventListener("click", () => {
            this.moveSplitter(1);
        });

        e.overlayActionButton?.addEventListener("click", () => {
            this.handleOverlayAction();
        });

        document.addEventListener("keydown", event => {
            this.handleKeyboard(event);
        });
    },

    initializeSystem() {
        this.state.screen = "menu";
        this.state.running = false;

        this.showScreen("menu");
        this.updateSystemStatus("SYSTEM ONLINE");

        console.log("ISOTOPE INTERFEROMETER ONLINE");
    },

    showScreen(screen) {
        this.elements.mainContainer?.classList.toggle(
            "hidden",
            screen !== "menu"
        );

        this.elements.levelSelectScreen?.classList.toggle(
            "hidden",
            screen !== "levels"
        );

        this.elements.gameScreen?.classList.toggle(
            "hidden",
            screen !== "game"
        );

        this.state.screen = screen;
    },

    showLevelSelection() {
        this.stopLoop();
        this.showScreen("levels");
        this.updateSystemStatus("MISSION SELECTION ACTIVE");
    },

    returnToMenu() {
        this.stopLoop();
        this.hideOverlay();
        this.showScreen("menu");
        this.updateSystemStatus("SYSTEM ONLINE");
    },

    showBriefing() {
        alert(
            "MISSION G0692-IX\n\n" +
            "OBJECTIVE:\n" +
            "Stabilize the isotope interferometer.\n\n" +
            "Align wave-splitters to cancel destructive interference.\n\n" +
            "Keep reactor pressure below critical limits."
        );
    },

    selectLevel(level) {
        if (level === 1) {
            this.startLevel(1);
            return;
        }

        if (
            level === 2 &&
            !this.state.completedLevels.includes(1)
        ) {
            this.notify("COMPLETE LEVEL 01 FIRST");
            return;
        }

        this.notify("LEVEL NOT AVAILABLE YET");
    },

    startLevel(level) {
        this.stopLoop();

        this.state.level = level;
        this.state.running = true;
        this.state.paused = false;

        this.state.pressure = 24;
        this.state.interference = 100;
        this.state.elapsed = 0;
        this.state.splitterX = 500;
        this.state.targetX = 500;
        this.state.wavePhase = 0;
        this.state.lastTime = 0;

        this.state.particles = [];

        for (let i = 0; i < 12; i++) {
            this.state.particles.push({
                x: 80 + Math.random() * 840,
                y: 100 + Math.random() * 300,
                speed: 20 + Math.random() * 35,
                size: 2 + Math.random() * 3
            });
        }

        this.showScreen("game");
        this.hideOverlay();
        this.updateHUD();
        this.updateSystemStatus("CHAMBER ACTIVE");

        this.lastFrame = 0;
        this.animationId = requestAnimationFrame(
            time => this.gameLoop(time)
        );
    },

    gameLoop(timestamp) {
        if (!this.state.running || this.state.paused) {
            return;
        }

        if (!this.lastFrame) {
            this.lastFrame = timestamp;
        }

        const delta = Math.min(
            (timestamp - this.lastFrame) / 1000,
            0.05
        );

        this.lastFrame = timestamp;

        this.update(delta);
        this.render();

        this.animationId = requestAnimationFrame(
            time => this.gameLoop(time)
        );
    },

    update(delta) {
        const s = this.state;

        s.elapsed += delta;
        s.wavePhase += delta * 2;

        const alignment = Math.abs(
            s.splitterX - s.targetX
        );

        const alignmentQuality = Math.max(
            0,
            1 - alignment / 260
        );

        s.interference = Math.round(
            alignmentQuality * 100
        );

        if (s.interference >= 90) {
            s.pressure -= delta * 2.5;
        } else {
            s.pressure += delta * (
                1.2 + (100 - s.interference) / 70
            );
        }

        s.pressure = Math.max(
            0,
            Math.min(100, s.pressure)
        );

        s.particles.forEach(particle => {
            particle.x += particle.speed * delta;

            if (particle.x > 960) {
                particle.x = 40;
                particle.y = 100 + Math.random() * 300;
            }
        });

        if (s.pressure >= 100) {
            this.endLevel(false);
        }

        if (s.elapsed >= 45) {
            if (s.interference >= 90 && s.pressure < 75) {
                this.endLevel(true);
            } else {
                this.endLevel(false);
            }
        }

        this.updateHUD();
    },

    render() {
        if (!this.ctx || !this.canvas) return;

        const ctx = this.ctx;
        const s = this.state;

        const width = this.canvas.width;
        const height = this.canvas.height;

        ctx.clearRect(0, 0, width, height);

        this.drawBackground(ctx, width, height);
        this.drawChannels(ctx, width, height);
        this.drawWave(ctx, width, height);
        this.drawParticles(ctx);
        this.drawSplitter(ctx, height);
        this.drawReactor(ctx, width, height);
    },

    drawBackground(ctx, width, height) {
        const gradient = ctx.createLinearGradient(
            0, 0, 0, height
        );

        gradient.addColorStop(0, "#07152b");
        gradient.addColorStop(0.55, "#030b18");
        gradient.addColorStop(1, "#06101d");

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);

        ctx.strokeStyle = "rgba(80,234,255,0.08)";
        ctx.lineWidth = 1;

        for (let x = 0; x < width; x += 50) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
            ctx.stroke();
        }

        for (let y = 0; y < height; y += 50) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
        }
    },

    drawChannels(ctx, width, height) {
        ctx.fillStyle = "rgba(20,80,130,0.12)";
        ctx.fillRect(70, 170, width - 140, 170);

        ctx.strokeStyle = "rgba(80,234,255,0.5)";
        ctx.lineWidth = 3;

        ctx.strokeRect(70, 170, width - 140, 170);

        ctx.strokeStyle = "rgba(80,234,255,0.12)";
        ctx.lineWidth = 1;

        for (let i = 1; i < 5; i++) {
            const y = 170 + i * 34;

            ctx.beginPath();
            ctx.moveTo(70, y);
            ctx.lineTo(width - 70, y);
            ctx.stroke();
        }

        ctx.fillStyle = "#50eaff";
        ctx.font = "12px Orbitron";
        ctx.fillText("PRIMARY WAVE CHANNEL", 85, 150);
    },

    drawWave(ctx, width, height) {
        const s = this.state;

        const centerY = height / 2;

        ctx.save();

        for (let wave = 0; wave < 3; wave++) {
            ctx.beginPath();

            for (let x = 75; x < width - 70; x += 4) {
                const y =
                    centerY +
                    Math.sin(
                        x * 0.035 -
                        s.wavePhase +
                        wave * 0.8
                    ) * (15 + wave * 5);

                if (x === 75) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }

            ctx.strokeStyle =
                wave === 0
                    ? "rgba(80,234,255,0.9)"
                    : "rgba(167,123,255,0.35)";

            ctx.lineWidth = wave === 0 ? 3 : 1.5;

            ctx.shadowColor = "#50eaff";
            ctx.shadowBlur = 12;

            ctx.stroke();
        }

        ctx.restore();
    },

    drawParticles(ctx) {
        const s = this.state;

        s.particles.forEach(particle => {
            ctx.beginPath();

            ctx.arc(
                particle.x,
                particle.y,
                particle.size,
                0,
                Math.PI * 2
            );

            ctx.fillStyle = "rgba(167,123,255,0.85)";
            ctx.shadowColor = "#a77bff";
            ctx.shadowBlur = 10;
            ctx.fill();
        });

        ctx.shadowBlur = 0;
    },

    drawSplitter(ctx, height) {
        const x = this.state.splitterX;

        ctx.save();

        ctx.shadowColor = "#50eaff";
        ctx.shadowBlur = 20;

        ctx.fillStyle = "#50eaff";
        ctx.fillRect(x - 5, 170, 10, 170);

        ctx.fillStyle = "rgba(80,234,255,0.16)";
        ctx.fillRect(x - 15, 170, 30, 170);

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;

        ctx.strokeRect(x - 7, 235, 14, 50);

        ctx.restore();

        ctx.fillStyle = "#ffffff";
        ctx.font = "11px Orbitron";
        ctx.fillText("WAVE SPLITTER", x - 50, 370);
    },

    drawReactor(ctx, width, height) {
        const x = width / 2;
        const y = 70;

        ctx.save();

        ctx.beginPath();
        ctx.arc(x, y, 24, 0, Math.PI * 2);

        ctx.fillStyle = "rgba(80,234,255,0.18)";
        ctx.shadowColor = "#50eaff";
        ctx.shadowBlur = 25;
        ctx.fill();

        ctx.strokeStyle = "#50eaff";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = "22px Orbitron";
        ctx.textAlign = "center";
        ctx.fillText("Ω", x, y + 8);

        ctx.restore();

        ctx.textAlign = "left";
    },

    drawMenuBackground() {
        // The menu reactor is styled with CSS.
    },

    moveSplitter(direction) {
        if (
            !this.state.running ||
            this.state.paused
        ) {
            return;
        }

        this.state.splitterX += direction * 35;

        this.state.splitterX = Math.max(
            100,
            Math.min(900, this.state.splitterX)
        );
    },

    togglePause() {
        if (!this.state.running) return;

        if (this.state.paused) {
            this.state.paused = false;
            this.hideOverlay();

            this.lastFrame = 0;

            this.animationId = requestAnimationFrame(
                time => this.gameLoop(time)
            );
        } else {
            this.state.paused = true;
            this.stopLoop();

            this.showOverlay(
                "SIMULATION PAUSED",
                "Reactor activity has been suspended.",
                "RESUME MISSION"
            );
        }
    },

    handleOverlayAction() {
        if (this.state.running && this.state.paused) {
            this.togglePause();
        }
    },

    restartLevel() {
        this.startLevel(this.state.level);
    },

    exitGame() {
        this.stopLoop();
        this.hideOverlay();
        this.showScreen("levels");
        this.updateSystemStatus("MISSION SELECTION ACTIVE");
    },

    endLevel(won) {
        if (!this.state.running) return;

        this.state.running = false;
        this.stopLoop();

        if (won) {
            if (!this.state.completedLevels.includes(1)) {
                this.state.completedLevels.push(1);
            }

            this.unlockLevelTwo();

            this.showOverlay(
                "CHAMBER STABILIZED",
                "Calibration complete. Level 01 successfully cleared.",
                "RETURN TO MISSIONS"
            );

            this.elements.overlayActionButton.onclick = () => {
                this.hideOverlay();
                this.showScreen("levels");
            };

        } else {
            this.showOverlay(
                "REACTOR LIMIT EXCEEDED",
                "Calibration failed. Restart the chamber and try again.",
                "RESTART CHAMBER"
            );

            this.elements.overlayActionButton.onclick = () => {
                this.hideOverlay();
                this.startLevel(1);
            };
        }
    },

    unlockLevelTwo() {
        const levelTwoButton =
            document.querySelector('[data-level="2"]');

        const levelTwoCard =
            document.querySelector(".level-two");

        if (levelTwoButton) {
            levelTwoButton.disabled = false;
            levelTwoButton.textContent = "ENTER CHAMBER ↗";
        }

        if (levelTwoCard) {
            levelTwoCard.classList.remove("locked");

            const status =
                levelTwoCard.querySelector(".level-status");

            if (status) {
                status.textContent = "AVAILABLE";
            }
        }
    },

    showOverlay(title, message, action) {
        this.elements.overlayTitle.textContent = title;
        this.elements.overlayMessage.textContent = message;
        this.elements.overlayActionButton.textContent = action;

        this.elements.gameOverlay.classList.remove("hidden");
    },

    hideOverlay() {
        this.elements.gameOverlay.classList.add("hidden");
        this.elements.overlayActionButton.onclick = null;
    },

    updateHUD() {
        const s = this.state;

        this.elements.pressureValue.textContent =
            `${Math.round(s.pressure)}%`;

        this.elements.pressureBar.style.width =
            `${s.pressure}%`;

        this.elements.pressureBar.style.background =
            s.pressure >= 75 ? "#ff526b" : "#52ffb0";

        this.elements.interferenceValue.textContent =
            `${s.interference}%`;

        const minutes = Math.floor(s.elapsed / 60);
        const seconds = Math.floor(s.elapsed % 60);

        this.elements.timerValue.textContent =
            `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

        this.elements.chamberStatus.textContent =
            s.pressure >= 75 ? "CRITICAL" :
            s.interference >= 90 ? "STABLE" : "ALIGNING";

        this.elements.chamberStatus.style.color =
            s.pressure >= 75 ? "#ff526b" : "#50eaff";
    },

    updateSystemStatus(message) {
        const indicator =
            document.querySelector(".system-indicator");

        if (!indicator) return;

        indicator.innerHTML =
            `<span class="indicator-dot"></span>${message}`;
    },

    handleKeyboard(event) {
        if (this.state.screen === "game") {
            if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
                event.preventDefault();
                this.moveSplitter(-1);
            }

            if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
                event.preventDefault();
                this.moveSplitter(1);
            }

            if (event.key === "Escape") {
                this.togglePause();
            }
        }
    },

    stopLoop() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    },

    notify(message) {
        const notification =
            document.getElementById("gameNotification");

        if (!notification) return;

        notification.textContent = message;
        notification.classList.add("show");

        clearTimeout(this.notificationTimeout);

        this.notificationTimeout = setTimeout(() => {
            notification.classList.remove("show");
        }, 2500);
    }
};

document.addEventListener("DOMContentLoaded", () => {
    Game.init();
});
