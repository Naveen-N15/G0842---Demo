/**
 * Valut Timing — Phase 1
 * Application bootstrap and DOM/HUD bindings.
 */
(function () {
  function boot() {
    const canvas = document.getElementById("game-canvas");
    const overlayTitle = document.getElementById("overlay-title");
    const overlayPause = document.getElementById("overlay-pause");
    const btnStart = document.getElementById("btn-start");
    const btnPause = document.getElementById("btn-pause");
    const btnResume = document.getElementById("btn-resume");
    const btnRestart = document.getElementById("btn-restart");
    const hudZone = document.getElementById("hud-zone");
    const hudStatus = document.getElementById("hud-status");
    const hudFps = document.getElementById("hud-fps");

    const map = window.createBankMap(window.GAME_CONFIG);
    const engine = window.createGameEngine(canvas, window.GAME_CONFIG, map, {
      onModeChange(mode) {
        overlayTitle.hidden = mode !== "title";
        overlayPause.hidden = mode !== "paused";
        btnPause.hidden = mode !== "playing";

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
        hudFps.textContent = `FPS: ${fps}`;
      },
    });

    btnStart.addEventListener("click", () => engine.start());
    btnPause.addEventListener("click", () => engine.pause());
    btnResume.addEventListener("click", () => engine.resume());
    btnRestart.addEventListener("click", () => engine.resetView());

    engine.init();

    // Expose handle for quick inspection during development
    window.VALUT_TIMING = { engine, map, config: window.GAME_CONFIG };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
