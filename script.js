
"use strict";

/* =========================================
   G0692 - ISOTOPE INTERFEROMETER
   PHASE 8 - CALIBRATION PUZZLE
========================================= */

const Game = {
    canvas: null,
    ctx: null,

    elements: {},

    state: {
        running: false,
        paused: false,
        level: 1,
        pressure: 15,
        interference: 100,
        timer: 90,
        splitterX: 350,
        targetX: 500,
        lastTime: 0,
        animationId: null,
        completed: false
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
            "gameNotification"
        ];

        ids.forEach(id => {
            this.elements[id] = document.getElementById(id);
        });

        this.bindEvents();
        this.showScreen("main");
    },

    bindEvents() {
        this.elements.startButton?.addEventListener("click", () => {
            this.showScreen("levelSelect");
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
            this.hideOverlay();
            this.showScreen("levelSelect");
        });

        this.elements.overlayActionButton?.addEventListener("click", () => {
            if (this.state.completed) {
                this.state.completed = false;
                this.startLevel(2);
            } else if (this.state.paused) {
                this.togglePause();
            } else {
                this.startLevel(this.state.level);
            }
        });

        document.addEventListener("keydown", event => {
            if (!this.state.running || this.state.paused) return;

            if (
                event.key === "ArrowLeft" ||
                event.key.toLowerCase() === "a"
            ) {
                event.preventDefault();
                this.moveSplitter(-1);
            }

            if (
                event.key === "ArrowRight" ||
                event.key.toLowerCase() === "d"
            ) {
                event.preventDefault();
                this.moveSplitter(1);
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

    startLevel(level) {
        this.stopLoop();

        this.state.level = level;
        this.state.running = true;
        this.state.paused = false;
        this.state.completed = false;

        this.state.pressure = level === 1 ? 15 : 30;
        this.state.interference = 100;
        this.state.timer = level === 1 ? 90 : 75;

        this.state.splitterX = 350;
        this.state.targetX = 500;

        this.hideOverlay();
        this.showScreen("game");

        if (this.elements.chamberStatus) {
            this.elements.chamberStatus.textContent = "CALIBRATION REQUIRED";
        }

        this.updateHUD();

        this.state.lastTime = performance.now();
        this.loop();
    },

    moveSplitter(direction) {
        if (!this.state.running || this.state.paused) return;

        this.state.splitterX += direction * 12;

        this.state.splitterX = Math.max(
            100,
            Math.min(900, this.state.splitterX)
        );

        const difference = Math.abs(
            this.state.splitterX - this.state.targetX
        );

        this.state.interference = Math.min(
            100,
            Math.round(difference / 2)
        );

        this.updateHUD();
    },

    loop() {
        if (!this.state.running) return;

        const now = performance.now();
        const delta = Math.min((now - this.state.lastTime) / 1000, 0.1);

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
        const difference = Math.abs(
            this.state.splitterX - this.state.targetX
        );

        this.state.interference = Math.min(
            100,
            Math.round(difference / 2)
        );

        this.state.pressure += delta * (
            0.5 + this.state.interference * 0.018
        );

        this.state.timer -= delta;

        this.updateHUD();

        if (difference <= 12) {
            this.winLevel();
            return;
        }

        if (this.state.pressure >= 100 || this.state.timer <= 0) {
            this.loseLevel();
        }
    },

    updateHUD() {
        const s = this.state;

        if (this.elements.pressureValue) {
            this.elements.pressureValue.textContent =
                `${Math.round(s.pressure)}%`;
        }

        if (this.elements.pressureBar) {
            this.elements.pressureBar.style.width =
                `${Math.min(100, s.pressure)}%`;
        }

        if (this.elements.interferenceValue) {
            this.elements.interferenceValue.textContent =
                `${Math.round(s.interference)}%`;
        }

        if (this.elements.timerValue) {
            this.elements.timerValue.textContent =
                `${Math.max(0, Math.ceil(s.timer))}s`;
        }

        if (this.elements.chamberStatus) {
            this.elements.chamberStatus.textContent =
                s.interference <= 6
                    ? "WAVE CANCELLED"
                    : "CALIBRATION REQUIRED";
        }
    },

    draw() {
        const ctx = this.ctx;
        const canvas = this.canvas;
        const s = this.state;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const background = ctx.createLinearGradient(
            0, 0, canvas.width, canvas.height
        );

        background.addColorStop(0, "#071322");
        background.addColorStop(1, "#101d38");

        ctx.fillStyle = background;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        this.drawGrid(ctx);
        this.drawReactor(ctx);
        this.drawWaves(ctx);
        this.drawSplitter(ctx);
        this.drawTarget(ctx);
        this.drawLabels(ctx);
    },

    drawGrid(ctx) {
        ctx.strokeStyle = "rgba(66, 190, 255, 0.08)";
        ctx.lineWidth = 1;

        for (let x = 0; x < 1000; x += 40) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, 520);
            ctx.stroke();
        }

        for (let y = 0; y < 520; y += 40) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(1000, y);
            ctx.stroke();
        }
    },

    drawReactor(ctx) {
        ctx.save();

        ctx.translate(500, 260);

        for (let radius = 75; radius <= 135; radius += 30) {
            ctx.beginPath();
            ctx.arc(0, 0, radius, 0, Math.PI * 2);
            ctx.strokeStyle = "rgba(0, 220, 255, 0.35)";
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, 65);

        glow.addColorStop(0, "#b5ffff");
        glow.addColorStop(0.3, "#00c8ff");
        glow.addColorStop(1, "rgba(0, 90, 255, 0)");

        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 65, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    },

    drawWaves(ctx) {
        const interference = this.state.interference;

        ctx.save();
        ctx.lineWidth = 3;

        for (let i = 0; i < 4; i++) {
            ctx.beginPath();

            for (let x = 50; x <= 950; x += 5) {
                const amplitude = 12 + interference * 0.35;
                const y = 260 +
                    Math.sin((x * 0.025) + i * 0.8) * amplitude;

                if (x === 50) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }

            ctx.strokeStyle = `rgba(0, 220, 255, ${0.45 - i * 0.07})`;
            ctx.stroke();
        }

        ctx.restore();
    },

    drawSplitter(ctx) {
        const x = this.state.splitterX;

        ctx.save();

        ctx.fillStyle = "#00eaff";
        ctx.shadowColor = "#00eaff";
        ctx.shadowBlur = 20;

        ctx.fillRect(x - 5, 160, 10, 200);

        ctx.beginPath();
        ctx.arc(x, 260, 18, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    },

    drawTarget(ctx) {
        const x = this.state.targetX;

        ctx.save();

        ctx.strokeStyle = "rgba(80, 255, 170, 0.8)";
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 7]);

        ctx.beginPath();
        ctx.moveTo(x, 110);
        ctx.lineTo(x, 410);
        ctx.stroke();

        ctx.setLineDash([]);

        ctx.restore();
    },

    drawLabels(ctx) {
        ctx.fillStyle = "#9edfff";
        ctx.font = "14px monospace";

        ctx.fillText("WAVE SPLITTER", this.state.splitterX - 55, 145);
        ctx.fillText("ALIGNMENT TARGET", 440, 430);

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 18px monospace";
        ctx.fillText(
            `INTERFERENCE: ${this.state.interference}%`,
            25,
            35
        );
    },

    togglePause() {
        if (!this.state.running) return;

        this.state.paused = !this.state.paused;

        if (this.state.paused) {
            this.showOverlay(
                "SYSTEM PAUSED",
                "Calibration sequence suspended.",
                "RESUME"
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

        if (this.state.level === 1) {
            document.querySelectorAll(".level-play-button").forEach(button => {
                if (button.dataset.level === "2") {
                    button.disabled = false;
                    button.textContent = "ENTER CHAMBER ↗";
                }
            });

            this.state.completed = true;

            this.showOverlay(
                "CALIBRATION COMPLETE",
                "Wave interference cancelled. Level 02 unlocked!",
                "CONTINUE"
            );
        } else {
            this.showOverlay(
                "MISSION COMPLETE",
                "Both interferometer chambers stabilized.",
                "RESTART"
            );

            this.state.completed = false;
        }
    },

    loseLevel() {
        if (!this.state.running) return;

        this.stopLoop();
        this.state.running = false;

        this.showOverlay(
            "CONTAINMENT FAILURE",
            "Calibration failed. Restart the chamber and try again.",
            "RETRY"
        );
    },

    showOverlay(title, message, action) {
        if (!this.elements.gameOverlay) return;

        this.elements.overlayTitle.textContent = title;
        this.elements.overlayMessage.textContent = message;
        this.elements.overlayActionButton.textContent = action;

        this.elements.gameOverlay.classList.remove("hidden");
    },

    hideOverlay() {
        this.elements.gameOverlay?.classList.add("hidden");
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
