/**
 * Valut Timing — Phase 1
 * Core game loop, input handler, DPR canvas setup, and state management.
 */
(function (global) {
  function createGameEngine(canvas, config, map, callbacks) {
    const renderer = global.createRenderer(canvas, config);
    const player = global.createPlayer(config, map);
    const keys = new Set();

    const state = {
      mode: "title", // 'title' | 'playing' | 'paused'
      elapsed: 0,
      debug: false,
      fps: 60,
      currentZone: "MAIN LOBBY",
      camera: { x: 0, y: 0, targetX: 0, targetY: 0 },
      player: player.data,
    };

    let rafId = null;
    let lastTimestamp = 0;
    let fpsAccum = 0;
    let fpsFrames = 0;

    function configureCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, config.canvas.maxDpr);
      canvas.width = config.canvas.width * dpr;
      canvas.height = config.canvas.height * dpr;
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function updateCamera(dt) {
      if (state.mode !== "playing") return;

      // Subtle camera follow centered around the player inside the 1280x720 map
      const offsetX = (player.data.x - config.canvas.width / 2) * 0.14;
      const offsetY = (player.data.y - config.canvas.height / 2) * 0.14;

      state.camera.targetX = clamp(
        offsetX,
        -config.camera.maxOffsetX * 0.45,
        config.camera.maxOffsetX * 0.45
      );
      state.camera.targetY = clamp(
        offsetY,
        -config.camera.maxOffsetY * 0.45,
        config.camera.maxOffsetY * 0.45
      );

      const lerp = 1 - Math.exp(-config.camera.smoothing * dt);
      state.camera.x += (state.camera.targetX - state.camera.x) * lerp;
      state.camera.y += (state.camera.targetY - state.camera.y) * lerp;

      // Update active zone readout from player position
      const zone = map.getZoneAt(player.data.x, player.data.y);
      if (zone && zone.name !== state.currentZone) {
        state.currentZone = zone.name;
        callbacks.onZoneChange?.(zone.name);
      }
    }

    function clamp(value, min, max) {
      return Math.max(min, Math.min(max, value));
    }

    function tick(timestamp) {
      if (!lastTimestamp) lastTimestamp = timestamp;
      const rawDt = (timestamp - lastTimestamp) / 1000;
      lastTimestamp = timestamp;
      const dt = Math.min(Math.max(rawDt, 0), config.maxDeltaSeconds);

      if (state.mode !== "paused") {
        state.elapsed += dt;
        if (state.mode === "playing") {
          player.update(dt, keys);
        }
        updateCamera(dt);
      }

      // Smooth FPS counter
      fpsAccum += rawDt;
      fpsFrames += 1;
      if (fpsAccum >= 0.4) {
        state.fps = Math.round(fpsFrames / fpsAccum);
        fpsAccum = 0;
        fpsFrames = 0;
        callbacks.onFpsUpdate?.(state.fps);
      }

      renderer.render(map, state, state.mode === "paused" ? 0 : dt);
      rafId = window.requestAnimationFrame(tick);
    }

    function setMode(nextMode) {
      state.mode = nextMode;
      callbacks.onModeChange?.(nextMode);
    }

    function start() {
      setMode("playing");
    }

    function pause() {
      if (state.mode === "playing") setMode("paused");
    }

    function resume() {
      if (state.mode === "paused") setMode("playing");
    }

    function resetView() {
      player.reset();
      state.camera.targetX = 0;
      state.camera.targetY = 0;
      state.camera.x = 0;
      state.camera.y = 0;
      state.currentZone = "MAIN LOBBY";
      callbacks.onZoneChange?.(state.currentZone);
      setMode("playing");
    }

    function handleKeyDown(e) {
      keys.add(e.code);

      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
      }

      if (e.code === "F3") {
        e.preventDefault();
        state.debug = !state.debug;
      } else if (e.code === "Enter" && state.mode === "title") {
        start();
      } else if ((e.code === "KeyE" || e.code === "Space") && state.mode === "playing") {
        player.triggerInteract();
      } else if (e.code === "Escape" || e.code === "KeyP") {
        if (state.mode === "playing") pause();
        else if (state.mode === "paused") resume();
      }
    }

    function handleKeyUp(e) {
      keys.delete(e.code);
    }

    function init() {
      configureCanvas();
      window.addEventListener("resize", configureCanvas);
      window.addEventListener("keydown", handleKeyDown);
      window.addEventListener("keyup", handleKeyUp);
      callbacks.onZoneChange?.(state.currentZone);
      callbacks.onModeChange?.(state.mode);
      rafId = window.requestAnimationFrame(tick);
    }

    function destroy() {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", configureCanvas);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    }

    return { init, destroy, start, pause, resume, resetView, state };
  }

  global.createGameEngine = createGameEngine;
})(window);
