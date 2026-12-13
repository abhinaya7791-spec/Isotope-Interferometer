"use strict";

/* ==========================================
   ISOTOPE INTERFEROMETER
   CORE GAME ENGINE
========================================== */

const Game = {
    config: {
        title: "ISOTOPE INTERFEROMETER",
        missionCode: "G0692-IX",
        totalLevels: 2
    },

    state: {
        currentScreen: "menu",
        currentLevel: 0,
        isRunning: false,
        completedLevels: []
    },

    elements: {},

    init() {
        this.cacheElements();
        this.bindEvents();
        this.initializeSystem();
    },

    cacheElements() {
        this.elements = {
            startButton: document.getElementById("startButton"),
            briefingButton: document.getElementById("briefingButton"),

            mainContainer: document.querySelector(".main-container"),
            heroSection: document.querySelector(".hero-section"),
            reactorSection: document.querySelector(".reactor-section"),

            levelSelectScreen: document.getElementById("levelSelectScreen"),
            backToMenuButton: document.getElementById("backToMenuButton"),

            levelPlayButtons: document.querySelectorAll(".level-play-button"),

            systemIndicator: document.querySelector(".system-indicator")
        };
    },

    bindEvents() {
        const elements = this.elements;

        if (elements.startButton) {
            elements.startButton.addEventListener("click", () => {
                this.startMission();
            });
        }

        if (elements.briefingButton) {
            elements.briefingButton.addEventListener("click", () => {
                this.showBriefing();
            });
        }

        if (elements.backToMenuButton) {
            elements.backToMenuButton.addEventListener("click", () => {
                this.returnToMenu();
            });
        }

        elements.levelPlayButtons.forEach((button) => {
            button.addEventListener("click", () => {
                const level = Number(button.dataset.level || 1);
                this.selectLevel(level);
            });
        });

        document.addEventListener("keydown", (event) => {
            this.handleKeyboard(event);
        });
    },

    initializeSystem() {
        this.state.currentScreen = "menu";
        this.state.isRunning = false;

        if (this.elements.mainContainer) {
            this.elements.mainContainer.classList.remove("hidden");
        }

        if (this.elements.levelSelectScreen) {
            this.elements.levelSelectScreen.classList.add("hidden");
        }

        this.updateSystemStatus("SYSTEM ONLINE");

        console.log("ISOTOPE INTERFEROMETER initialized.");
    },

    startMission() {
        this.state.currentScreen = "level-select";
        this.state.isRunning = false;

        if (this.elements.mainContainer) {
            this.elements.mainContainer.classList.add("hidden");
        }

        if (this.elements.levelSelectScreen) {
            this.elements.levelSelectScreen.classList.remove("hidden");
        }

        this.updateSystemStatus("MISSION SELECTION ACTIVE");

        this.showNotification("MISSION CONTROL INITIALIZED");
    },

    returnToMenu() {
        this.state.currentScreen = "menu";
        this.state.isRunning = false;

        if (this.elements.mainContainer) {
            this.elements.mainContainer.classList.remove("hidden");
        }

        if (this.elements.levelSelectScreen) {
            this.elements.levelSelectScreen.classList.add("hidden");
        }

        this.updateSystemStatus("SYSTEM ONLINE");
    },

    selectLevel(level) {
        if (level < 1 || level > this.config.totalLevels) {
            return;
        }

        if (level === 2 && !this.state.completedLevels.includes(1)) {
            this.showNotification("COMPLETE LEVEL 01 TO UNLOCK THIS CHAMBER");
            return;
        }

        this.state.currentLevel = level;

        this.showNotification(
            `LEVEL ${String(level).padStart(2, "0")} SELECTED`
        );

        console.log(`Selected level: ${level}`);
    },

    showBriefing() {
        const briefing = [
            "MISSION G0692-IX",
            "",
            "LOCATION: CYCLotron-07",
            "",
            "OBJECTIVE:",
            "Stabilize the isotope interferometer.",
            "Shift wave-splitters to cancel destructive ripples.",
            "",
            "WARNING:",
            "Reactor pressure must remain below the critical redline.",
            "",
            "Two experimental chambers are available."
        ].join("\n");

        alert(briefing);
    },

    updateSystemStatus(message) {
        if (!this.elements.systemIndicator) {
            return;
        }

        this.elements.systemIndicator.innerHTML = `
            <span class="indicator-dot"></span>
            ${message}
        `;
    },

    showNotification(message) {
        let notification = document.getElementById("gameNotification");

        if (!notification) {
            notification = document.createElement("div");
            notification.id = "gameNotification";
            notification.className = "game-notification";

            document.body.appendChild(notification);
        }

        notification.textContent = message;
        notification.classList.add("show");

        clearTimeout(this.notificationTimeout);

        this.notificationTimeout = setTimeout(() => {
            notification.classList.remove("show");
        }, 2600);
    },

    handleKeyboard(event) {
        if (event.key === "Escape") {
            if (this.state.currentScreen === "level-select") {
                this.returnToMenu();
            }
        }
    }
};

document.addEventListener("DOMContentLoaded", () => {
    Game.init();
});