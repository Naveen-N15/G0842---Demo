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
      message: null, // { text, tone: 'info' | 'gold' | 'safe' | 'warn', timer, duration }
      security: {
        lockDuration: 7.0,
        windowDuration: 3.5,
        phase: "locked", // 'locked' | 'window'
        remaining: 7.0,
        windowOpen: false,
        alarmActive: false,
        alarmTimer: 0,
      },
    };

    function showMessage(text, tone = "gold", duration = 2.6) {
      state.message = { text, tone, timer: duration, duration };
    }

    function setVaultPanelStatus(status) {
      const panel = map.securityPanels.find((p) => p.id === "panel-vault");
      if (panel) panel.status = status;
    }

    function handleInteract(target) {
      const vd = map.vaultDoor;

      if (target.type === "vault" || (target.type === "panel" && target.ref.id === "panel-vault")) {
        if (vd.state === "locked") {
          if (!state.security.windowOpen) {
            setVaultPanelStatus("locked");
            showMessage(
              `ACCESS DENIED — WAIT ${state.security.remaining.toFixed(1)}s FOR RESET WINDOW`,
              "warn",
              2.2
            );
            return;
          }
          vd.state = "unlocking";
          vd.unlockProgress = 0;
          setVaultPanelStatus("standby");
          showMessage("RESET WINDOW HIT — VAULT UNLOCKING!", "safe", 1.8);
        } else if (vd.state === "open") {
          vd.state = "closing";
          vd.locked = true;
          setVaultPanelStatus("locked");
          showMessage("SEALING VAULT DOOR...", "warn", 1.8);
        } else {
          showMessage("VAULT MECHANISM IN MOTION", "info", 1.2);
        }
        return;
      }

      if (target.type === "console") {
        showMessage("SECURITY CONSOLE ACCESSED — VAULT LINK READY", "info", 2.4);
      } else if (target.type === "panel") {
        showMessage(`${target.label} CHECKED — STATUS: ${target.ref.status.toUpperCase()}`, "info", 2.0);
      }
    }

    function updateCameraDetection(dt) {
      let spotted = false;
      const px = player.data.x;
      const py = player.data.y;

      for (const cam of map.cameras) {
        const angle = cam.baseAngle + Math.sin(state.elapsed * cam.speed) * cam.sweep;
        const dx = px - cam.x;
        const dy = py - cam.y;
        const dist = Math.hypot(dx, dy);

        let inside = false;
        if (dist <= cam.range && dist > 6) {
          let diff = Math.atan2(dy, dx) - angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) <= cam.fov / 2) {
            inside = true;
          }
        }

        cam.alerted = inside && state.mode === "playing";
        if (cam.alerted) spotted = true;
      }

      const sec = state.security;
      if (spotted) {
        if (!sec.alarmActive) {
          showMessage("ALARM TRIGGERED — SPOTTED BY SECURITY CAMERA!", "warn", 2.8);
        }
        sec.alarmActive = true;
        sec.alarmTimer = 3.0;
        callbacks.onAlarmChange?.(true);
      } else if (sec.alarmActive) {
        sec.alarmTimer -= dt;
        if (sec.alarmTimer <= 0) {
          sec.alarmActive = false;
          sec.alarmTimer = 0;
          callbacks.onAlarmChange?.(false);
          showMessage("ALARM CLEARED — REMAIN UNDETECTED", "info", 2.0);
        }
      }
    }

    function updateSecurityTimer(dt) {
      const sec = state.security;
      sec.remaining -= dt;
      if (sec.remaining <= 0) {
        if (sec.phase === "locked") {
          sec.phase = "window";
          sec.windowOpen = true;
          sec.remaining = sec.windowDuration;
          if (state.mode === "playing" && map.vaultDoor.state === "locked") {
            setVaultPanelStatus("online");
            showMessage("SECURITY RESET WINDOW OPEN — INTERACT NOW!", "safe", 2.2);
          }
        } else {
          sec.phase = "locked";
          sec.windowOpen = false;
          sec.remaining = sec.lockDuration;
          if (state.mode === "playing" && map.vaultDoor.state === "locked") {
            setVaultPanelStatus("locked");
          }
        }
      }
      callbacks.onTimerUpdate?.(sec);
    }

    function updateVaultDoor(dt) {
      const vd = map.vaultDoor;
      const slideDistance = vd.w - 14;

      if (vd.state === "unlocking") {
        vd.unlockProgress = Math.min(1, vd.unlockProgress + dt / vd.unlockDuration);
        vd.wheelAngle += dt * 4.5;
        if (vd.unlockProgress >= 1) {
          vd.state = "opening";
          showMessage("LOCK RELEASED — OPENING VAULT", "safe", 2.0);
        }
      } else if (vd.state === "opening") {
        vd.openProgress = Math.min(1, vd.openProgress + dt * 0.95);
        vd.x = vd.baseX + slideDistance * vd.openProgress;
        vd.wheelAngle += dt * 2.0;
        if (vd.openProgress >= 1) {
          vd.state = "open";
          vd.locked = false;
          setVaultPanelStatus("online");
          showMessage("VAULT DOOR OPEN — ACCESS GRANTED", "safe", 2.8);
        }
      } else if (vd.state === "closing") {
        vd.openProgress = Math.max(0, vd.openProgress - dt * 1.1);
        vd.x = vd.baseX + slideDistance * vd.openProgress;
        vd.wheelAngle -= dt * 3.0;
        if (vd.openProgress <= 0) {
          vd.state = "locked";
          vd.x = vd.baseX;
          vd.unlockProgress = 0;
          setVaultPanelStatus("locked");
          showMessage("VAULT DOOR SEALED", "gold", 2.2);
        }
      }
    }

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
        updateSecurityTimer(dt);
        updateVaultDoor(dt);
        if (state.message) {
          state.message.timer -= dt;
          if (state.message.timer <= 0) state.message = null;
        }
        if (state.mode === "playing") {
          player.update(dt, keys);
          updateCameraDetection(dt);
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
      const vd = map.vaultDoor;
      vd.state = "locked";
      vd.locked = true;
      vd.openProgress = 0;
      vd.unlockProgress = 0;
      vd.x = vd.baseX;
      vd.wheelAngle = 0;
      setVaultPanelStatus("locked");
      state.security.alarmActive = false;
      state.security.alarmTimer = 0;
      callbacks.onAlarmChange?.(false);
      state.message = null;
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
        player.triggerInteract(handleInteract);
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
