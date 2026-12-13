
"use strict";

/* ==========================================
   ISOTOPE INTERFEROMETER
   CORE GAME ENGINE
========================================== */

const Game = {

    config: {
        title: "ISOTOPE INTERFEROMETER",
        projectCode: "G0692-IX",
        version: "1.0.0",
        totalLevels: 2
    },

    state: {
        currentScreen: "menu",
        currentLevel: 0,
        isRunning: false,
        isPaused: false,
        score: 0,
        elapsedTime: 0
    },

    elements: {},

    init() {
        this.cacheElements();
        this.bindEvents();
        this.initializeSystem();

        console.log(
            "%c ISOTOPE INTERFEROMETER ",
            "background:#50eaff;color:#050914;font-size:16px;font-weight:bold;padding:8px"
        );

        console.log("Game engine initialized successfully.");
    },

    cacheElements() {
        this.elements = {
            startButton: document.getElementById("startButton"),
            briefingButton: document.getElementById("briefingButton"),
            systemIndicator: document.querySelector(".system-indicator"),
            heroSection: document.querySelector(".hero-section"),
            reactorSection: document.querySelector(".reactor-section")
        };
    },

    bindEvents() {

        this.elements.startButton.addEventListener(
            "click",
            () => this.startMission()
        );

        this.elements.briefingButton.addEventListener(
            "click",
            () => this.showBriefing()
        );

        document.addEventListener("keydown", (event) => {
            this.handleKeyboard(event);
        });

    },

    initializeSystem() {
        this.state.currentScreen = "menu";
        this.state.isRunning = false;

        this.updateSystemStatus("SYSTEM ONLINE");

        console.log("Reactor systems: STANDBY");
        console.log("Mission systems: READY");
    },

    updateSystemStatus(message) {
        if (this.elements.systemIndicator) {
            this.elements.systemIndicator.innerHTML =
                `<span class="indicator-dot"></span>${message}`;
        }
    },

    startMission() {

        if (this.state.isRunning) return;

        this.state.currentScreen = "level-select";
        this.state.isRunning = true;

        this.updateSystemStatus("MISSION INITIALIZING");

        this.showNotification(
            "MISSION SYSTEM INITIALIZED"
        );

        console.log("Mission initialization requested.");
    },

    showBriefing() {

        const briefing = [
            "MISSION G0692-IX",
            "",
            "You are assigned to the Cyclotron-07",
            "isotope research facility.",
            "",
            "Your objective:",
            "Align wave-splitters to cancel destructive",
            "ripples inside the interferometer channels.",
            "",
            "Monitor particle decay and reactor pressure.",
            "Prevent the central gauge from reaching",
            "its critical threshold."
        ].join("\n");

        window.alert(briefing);
    },

    showNotification(message) {

        let notification = document.getElementById(
            "gameNotification"
        );

        if (!notification) {

            notification = document.createElement("div");

            notification.id = "gameNotification";

            document.body.appendChild(notification);

        }

        notification.textContent = message;

        Object.assign(notification.style, {
            position: "fixed",
            top: "25px",
            left: "50%",
            transform: "translateX(-50%)",
            padding: "15px 25px",
            background: "#102a40",
            color: "#50eaff",
            border: "1px solid #50eaff",
            fontFamily: "Orbitron, sans-serif",
            fontSize: "11px",
            letterSpacing: "1px",
            zIndex: "1000",
            boxShadow: "0 0 25px rgba(80,234,255,0.2)"
        });

        clearTimeout(this.notificationTimeout);

        this.notificationTimeout = setTimeout(() => {
            notification.remove();
        }, 2500);

    },

    handleKeyboard(event) {

        if (event.key === "Escape") {

            if (this.state.isRunning) {
                console.log("Escape key detected.");
            }

        }

        if (event.key === "Enter" &&
            this.state.currentScreen === "menu") {

            this.startMission();

        }

    }

};

document.addEventListener("DOMContentLoaded", () => {
    Game.init();
});
