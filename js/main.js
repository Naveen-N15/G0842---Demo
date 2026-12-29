/**
 * Valut Timing — Phase 2
 * Application bootstrap, main menu navigation, modals, settings, and HUD bindings.
 */
(function () {
  function boot() {
    const canvas = document.getElementById("game-canvas");
    const menuFx = document.getElementById("menu-fx");

    // Overlays
    const overlayTitle = document.getElementById("overlay-title");
    const overlayLevels = document.getElementById("overlay-levels");
    const overlayInstructions = document.getElementById("overlay-instructions");
    const overlaySettings = document.getElementById("overlay-settings");
    const overlayExit = document.getElementById("overlay-exit");
    const overlayExited = document.getElementById("overlay-exited");
    const overlayPause = document.getElementById("overlay-pause");

    // Main menu buttons
    const btnPlay = document.getElementById("btn-play");
    const btnLevels = document.getElementById("btn-levels");
    const btnInstructions = document.getElementById("btn-instructions");
    const btnSettings = document.getElementById("btn-settings");
    const btnExit = document.getElementById("btn-exit");

    // Modal & pause buttons
    const btnLevelsPlay = document.getElementById("btn-levels-play");
    const btnLevelsBack = document.getElementById("btn-levels-back");
    const btnInstructionsBack = document.getElementById("btn-instructions-back");
    const btnSettingsBack = document.getElementById("btn-settings-back");
    const btnExitConfirm = document.getElementById("btn-exit-confirm");
    const btnExitCancel = document.getElementById("btn-exit-cancel");
    const btnRelaunch = document.getElementById("btn-relaunch");
    const btnPause = document.getElementById("btn-pause");
    const btnResume = document.getElementById("btn-resume");
    const btnRestart = document.getElementById("btn-restart");
    const btnToMenu = document.getElementById("btn-to-menu");

    // Settings inputs
    const optFlicker = document.getElementById("opt-flicker");
    const optDebug = document.getElementById("opt-debug");
    const optFps = document.getElementById("opt-fps");
    const optSpeed = document.getElementById("opt-speed");

    // HUD & metadata
    const hudLevel = document.getElementById("hud-level");
    const hudHp = document.getElementById("hud-hp");
    const hudHpBar = document.getElementById("hud-hp-bar");
    const hudSecLevel = document.getElementById("hud-sec-level");
    const hudVaultStatus = document.getElementById("hud-vault-status");
    const hudTokens = document.getElementById("hud-tokens");
    const hudSwitches = document.getElementById("hud-switches");
    const hudAttempts = document.getElementById("hud-attempts");
    const hudTimer = document.getElementById("hud-timer");
    const hudZone = document.getElementById("hud-zone");
    const hudStatus = document.getElementById("hud-status");
    const hudFps = document.getElementById("hud-fps");
    const selectedLevelBadge = document.getElementById("selected-level-badge");
    const levelCards = document.querySelectorAll(".level-card");

    let selectedLevel = { num: "01", name: "NIGHT LOBBY" };

    function hideAllModals() {
      overlayLevels.hidden = true;
      overlayInstructions.hidden = true;
      overlaySettings.hidden = true;
      overlayExit.hidden = true;
      overlayExited.hidden = true;
    }

    function openModal(modalEl) {
      hideAllModals();
      modalEl.hidden = false;
    }

    const map = window.createBankMap(window.GAME_CONFIG);
    const engine = window.createGameEngine(canvas, window.GAME_CONFIG, map, {
      onModeChange(mode) {
        const isMenu = mode === "title";
        overlayTitle.hidden = !isMenu;
        menuFx.hidden = !isMenu;
        overlayPause.hidden = mode !== "paused";
        btnPause.hidden = mode !== "playing";

        if (isMenu) hideAllModals();

        if (mode === "playing") {
          hudStatus.textContent = "ACTIVE";
          hudStatus.className = "stat-value status-active";
        } else if (mode === "paused") {
          hudStatus.textContent = "PAUSED";
          hudStatus.className = "stat-value status-standby";
        } else {
          hudStatus.textContent = "STANDBY";
          hudStatus.className = "stat-value status-standby";
        }
      },
      onZoneChange(zoneName) {
        hudZone.textContent = zoneName;
      },
      onFpsUpdate(fps) {
        hudFps.textContent = optFps.checked ? `FPS: ${fps}` : "FPS: HIDDEN";
      },
      onTimerUpdate(sec) {
        if (!hudTimer) return;
        const secs = Math.max(0, sec.remaining).toFixed(1);
        if (sec.windowOpen) {
          hudTimer.textContent = `OPEN ${secs}s`;
          hudTimer.className = "stat-value timer-open";
        } else {
          hudTimer.textContent = `LOCKED ${secs}s`;
          hudTimer.className = "stat-value timer-locked";
        }
      },
      onAlarmChange(active) {
        if (engine.state.mode !== "playing") return;
        if (active) {
          hudStatus.textContent = "ALARM!";
          hudStatus.className = "stat-value status-alarm";
        } else {
          hudStatus.textContent = "ACTIVE";
          hudStatus.className = "stat-value status-active";
        }
      },
      onResourcesChange(res) {
        if (hudTokens) hudTokens.textContent = String(res.tokens);
        if (hudSwitches) hudSwitches.textContent = String(res.switchActivations);
        if (hudAttempts) {
          hudAttempts.textContent = String(res.attempts);
          hudAttempts.className = res.attempts <= 1 ? "stat-value timer-locked" : "stat-value";
        }
        if (hudHp && hudHpBar) {
          const hp = res.health ?? 100;
          hudHp.textContent = String(hp);
          hudHpBar.style.width = `${hp}%`;
          hudHpBar.className = hp <= 35 ? "mini-bar-fill hp-fill low" : "mini-bar-fill hp-fill";
        }
      },
      onVaultStatusChange(vaultStatus, secLevel) {
        if (hudVaultStatus) {
          hudVaultStatus.textContent = vaultStatus;
          hudVaultStatus.className =
            vaultStatus === "OPEN" || vaultStatus === "READY"
              ? "stat-value timer-open"
              : vaultStatus === "UNLOCKING"
                ? "stat-value status-standby"
                : "stat-value timer-locked";
        }
        if (hudSecLevel) {
          hudSecLevel.textContent = secLevel;
          hudSecLevel.className =
            secLevel === "CRITICAL"
              ? "stat-value sec-crit"
              : secLevel === "ELEVATED"
                ? "stat-value sec-med"
                : "stat-value sec-low";
        }
      },
    });

    // Main menu navigation
    btnPlay.addEventListener("click", () => engine.start());
    btnLevels.addEventListener("click", () => openModal(overlayLevels));
    btnInstructions.addEventListener("click", () => openModal(overlayInstructions));
    btnSettings.addEventListener("click", () => {
      optDebug.checked = engine.state.debug;
      openModal(overlaySettings);
    });
    btnExit.addEventListener("click", () => openModal(overlayExit));

    // Level selection cards
    levelCards.forEach((card) => {
      card.addEventListener("click", () => {
        levelCards.forEach((c) => c.classList.remove("selected"));
        card.classList.add("selected");
        const num = String(card.dataset.level).padStart(2, "0");
        const name = card.dataset.name;
        selectedLevel = { num, name };
        engine.setLevel(Number(card.dataset.level));
        hudLevel.textContent = num;
        selectedLevelBadge.textContent = `SELECTED: ${num} — ${name}`;
      });
    });

    btnLevelsPlay.addEventListener("click", () => {
      hideAllModals();
      engine.start();
    });
    btnLevelsBack.addEventListener("click", hideAllModals);
    btnInstructionsBack.addEventListener("click", hideAllModals);

    // Settings bindings
    optFlicker.addEventListener("change", () => {
      window.GAME_CONFIG.atmosphere.ambientFlicker = optFlicker.checked;
    });
    optDebug.addEventListener("change", () => {
      engine.state.debug = optDebug.checked;
    });
    optFps.addEventListener("change", () => {
      hudFps.textContent = optFps.checked ? `FPS: ${engine.state.fps}` : "FPS: HIDDEN";
    });
    optSpeed.addEventListener("input", () => {
      window.GAME_CONFIG.camera.panSpeed = Number(optSpeed.value);
    });
    btnSettingsBack.addEventListener("click", hideAllModals);

    // Exit confirmation
    btnExitConfirm.addEventListener("click", () => {
      overlayTitle.hidden = true;
      openModal(overlayExited);
    });
    btnExitCancel.addEventListener("click", hideAllModals);
    btnRelaunch.addEventListener("click", () => {
      hideAllModals();
      overlayTitle.hidden = false;
    });

    // Pause controls
    btnPause.addEventListener("click", () => engine.pause());
    btnResume.addEventListener("click", () => engine.resume());
    btnRestart.addEventListener("click", () => engine.resetView());
    btnToMenu.addEventListener("click", () => {
      engine.state.mode = "title";
      engine.state.camera.targetX = 0;
      engine.state.camera.targetY = 0;
      engine.state.camera.x = 0;
      engine.state.camera.y = 0;
      overlayPause.hidden = true;
      btnPause.hidden = true;
      overlayTitle.hidden = false;
      menuFx.hidden = false;
      hudStatus.textContent = "STANDBY";
      hudStatus.className = "stat-value status-standby";
    });

    engine.init();

    window.VALUT_TIMING = { engine, map, config: window.GAME_CONFIG, getLevel: () => selectedLevel };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
