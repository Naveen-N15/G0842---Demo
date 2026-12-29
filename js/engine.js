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
      level: 1,
      elapsed: 0,
      debug: false,
      fps: 60,
      currentZone: "MAIN LOBBY",
      camera: { x: 0, y: 0, targetX: 0, targetY: 0 },
      player: player.data,
      message: null, // { text, tone: 'info' | 'gold' | 'safe' | 'warn', timer, duration }
      tutorial: {
        step: 1, // 1: Move, 2: Approach, 3: Wait for green, 4: Press E, 5: Done
        hasMoved: false,
      },
      security: {
        lockDuration: 7.0,
        windowDuration: 3.5,
        phase: "locked", // 'locked' | 'window'
        remaining: 7.0,
        windowOpen: false,
        alarmActive: false,
        alarmTimer: 0,
        detection: 0, // 0..1 progressive camera detection meter
        visibility: 0.2, // 0..1 player visibility
        inShadow: false,
      },
      switches: {
        secTerminal: false,
        controlConsole: false,
        powerSwitch: false,
      },
      resources: {
        tokens: 2,
        switchActivations: 3,
        attempts: 3,
        health: 100,
      },
    };

    function notifyResources() {
      callbacks.onResourcesChange?.(state.resources);
    }

    function allSwitchesActive() {
      return (
        state.switches.secTerminal &&
        state.switches.controlConsole &&
        state.switches.powerSwitch
      );
    }

    function showMessage(text, tone = "gold", duration = 2.6) {
      state.message = { text, tone, timer: duration, duration };
    }

    function setVaultPanelStatus(status) {
      const panel = map.securityPanels.find((p) => p.id === "panel-vault");
      if (panel) panel.status = status;
    }

    function handleInteract(target) {
      if (state.resources.attempts <= 0) {
        showMessage("NO ATTEMPTS LEFT — PAUSE & RESET TO RETRY", "warn", 2.4);
        return;
      }

      const vd = map.vaultDoor;

      if (target.type === "vault" || (target.type === "panel" && target.ref.id === "panel-vault")) {
        if (vd.state === "locked") {
          if (!allSwitchesActive()) {
            const left =
              (!state.switches.secTerminal ? 1 : 0) +
              (!state.switches.controlConsole ? 1 : 0) +
              (!state.switches.powerSwitch ? 1 : 0);
            showMessage(`VAULT OFFLINE — ACTIVATE ${left} MORE SWITCH${left > 1 ? "ES" : ""} FIRST`, "warn", 2.4);
            return;
          }
          if (!state.security.windowOpen) {
            state.resources.attempts = Math.max(0, state.resources.attempts - 1);
            notifyResources();
            setVaultPanelStatus("locked");
            showMessage(
              state.resources.attempts > 0
                ? `WRONG TIMING — ATTEMPT LOST (${state.resources.attempts} LEFT)`
                : "NO ATTEMPTS LEFT — MISSION FAILED",
              "warn",
              2.4
            );
            return;
          }
          if (state.resources.tokens <= 0) {
            showMessage("NO ACCESS TOKENS REMAINING", "warn", 2.2);
            return;
          }
          state.resources.tokens -= 1;
          notifyResources();
          vd.state = "unlocking";
          vd.unlockProgress = 0;
          setVaultPanelStatus("standby");
          showMessage("TOKEN USED — RESET WINDOW HIT, VAULT UNLOCKING!", "safe", 2.0);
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

      if (target.type === "panel" && target.ref.id === "panel-sec") {
        if (!state.switches.secTerminal) {
          if (state.resources.switchActivations <= 0) {
            showMessage("NO SWITCH ACTIVATIONS LEFT", "warn", 2.0);
            return;
          }
          state.resources.switchActivations -= 1;
          notifyResources();
          state.switches.secTerminal = true;
          target.ref.active = true;
          target.ref.status = "online";
          showMessage(
            allSwitchesActive()
              ? "SECURITY TERMINAL ONLINE — ALL SWITCHES READY!"
              : "SECURITY TERMINAL ONLINE — CORRIDOR LASER DISABLED",
            "safe",
            2.6
          );
        } else {
          showMessage("SECURITY TERMINAL ALREADY ACTIVE", "info", 1.6);
        }
        return;
      }

      if (target.type === "panel" && target.ref.id === "panel-office") {
        if (!state.switches.powerSwitch) {
          if (state.level >= 2 && (!state.switches.secTerminal || !state.switches.controlConsole)) {
            showMessage("SEQUENCE ERROR — SECURITY WING (TERMINAL & CONSOLE) FIRST", "warn", 2.4);
            return;
          }
          if (state.resources.switchActivations <= 0) {
            showMessage("NO SWITCH ACTIVATIONS LEFT", "warn", 2.0);
            return;
          }
          state.resources.switchActivations -= 1;
          notifyResources();
          state.switches.powerSwitch = true;
          target.ref.active = true;
          target.ref.status = "online";
          showMessage(
            allSwitchesActive()
              ? "POWER SWITCH ON — ALL SWITCHES READY FOR VAULT!"
              : "POWER SWITCH ACTIVATED — VAULT RELAY POWERED",
            "safe",
            2.6
          );
        } else {
          showMessage("POWER SWITCH ALREADY ACTIVE", "info", 1.6);
        }
        return;
      }

      if (target.type === "console") {
        if (!state.switches.controlConsole) {
          if (state.level >= 2 && !state.switches.secTerminal) {
            showMessage("SEQUENCE ERROR — ACTIVATE SECURITY TERMINAL FIRST", "warn", 2.4);
            return;
          }
          if (state.resources.switchActivations <= 0) {
            showMessage("NO SWITCH ACTIVATIONS LEFT", "warn", 2.0);
            return;
          }
          state.resources.switchActivations -= 1;
          notifyResources();
          state.switches.controlConsole = true;
          showMessage(
            allSwitchesActive()
              ? "CONTROL SYSTEM SYNCED — VAULT READY FOR RESET WINDOW!"
              : "CONTROL SYSTEM SYNCED — NEXT: OFFICE POWER SWITCH",
            "safe",
            2.6
          );
        } else {
          showMessage("CONTROL SYSTEM ALREADY SYNCED", "info", 1.6);
        }
      } else if (target.type === "panel") {
        showMessage(`${target.label} CHECKED — STATUS: ${target.ref.status.toUpperCase()}`, "info", 2.0);
      }
    }

    function pointToSegmentDist(px, py, x1, y1, x2, y2) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) return Math.hypot(px - x1, py - y1);
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }

    function updateLasers() {
      const sec = state.security;
      let tripped = false;
      const px = player.data.x;
      const py = player.data.y;
      const pr = player.data.r;

      for (const lz of map.lasers) {
        if (lz.id === "lz-hall-1" && state.switches.secTerminal) {
          // Security Terminal permanently disables the main corridor laser
          lz.active = false;
          lz.warning = false;
          continue;
        }
        if (sec.windowOpen) {
          // Lasers deactivate during the security reset access window
          lz.active = false;
          lz.warning = sec.remaining < 1.0; // Amber warning right before window closes
        } else {
          const cycle = ((state.elapsed + lz.phase) % lz.period) / lz.period;
          lz.active = cycle < lz.duty;
          lz.warning = !lz.active && cycle > 0.84;
        }

        if (lz.active && state.mode === "playing") {
          const d = pointToSegmentDist(px, py, lz.x1, lz.y1, lz.x2, lz.y2);
          if (d < pr - 2) {
            tripped = true;
          }
        }
      }

      if (tripped) {
        if (!sec.alarmActive) {
          state.resources.health = Math.max(0, state.resources.health - 20);
          notifyResources();
          showMessage("LASER TRIPPED — SECURITY BREACH! (-20 HP)", "warn", 2.8);
        }
        sec.alarmActive = true;
        sec.alarmTimer = 3.0;
        callbacks.onAlarmChange?.(true);
      }
    }

    function updateCameraDetection(dt) {
      let spotted = false;
      const px = player.data.x;
      const py = player.data.y;
      const pState = player.data.state;
      const sec = state.security;

      // Check if player is inside a hiding/shadow zone
      let inShadow = false;
      for (const hz of map.hidingZones) {
        if (px >= hz.x && px <= hz.x + hz.w && py >= hz.y && py <= hz.y + hz.h) {
          inShadow = true;
          break;
        }
      }
      sec.inShadow = inShadow;

      // Visibility depends on movement speed & shadow cover (running is much more noticeable)
      const targetVis = inShadow
        ? (pState === "running" ? 0.45 : 0.1)
        : pState === "running"
          ? 0.95
          : pState === "walking"
            ? 0.48
            : 0.18;
      sec.visibility += (targetVis - sec.visibility) * Math.min(1, dt * 8);

      // Cameras detect farther when the player is running
      const rangeMult = pState === "running" ? 1.18 : inShadow ? 0.52 : 1.0;

      for (const cam of map.cameras) {
        const angle = cam.baseAngle + Math.sin(state.elapsed * cam.speed) * cam.sweep;
        const dx = px - cam.x;
        const dy = py - cam.y;
        const dist = Math.hypot(dx, dy);

        let inside = false;
        if (dist <= cam.range * rangeMult && dist > 6) {
          let diff = Math.atan2(dy, dx) - angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) <= cam.fov / 2) {
            inside = true;
          }
        }

        cam.alerted = inside && state.mode === "playing" && !inShadow;
        if (cam.alerted) spotted = true;
      }

      if (spotted) {
        const fillRate = pState === "running" ? 2.4 : 0.95;
        sec.detection = Math.min(1, sec.detection + dt * fillRate);
        if (sec.detection >= 1) {
          if (!sec.alarmActive) {
            state.resources.health = Math.max(0, state.resources.health - 15);
            notifyResources();
            showMessage("ALARM TRIGGERED — SPOTTED BY CAMERA! (-15 HP)", "warn", 2.8);
          }
          sec.alarmActive = true;
          sec.alarmTimer = 3.0;
          callbacks.onAlarmChange?.(true);
        }
      } else {
        sec.detection = Math.max(0, sec.detection - dt * 0.75);
        if (sec.alarmActive) {
          sec.alarmTimer -= dt;
          if (sec.alarmTimer <= 0) {
            sec.alarmActive = false;
            sec.alarmTimer = 0;
            callbacks.onAlarmChange?.(false);
            showMessage("ALARM CLEARED — REMAIN UNDETECTED", "info", 2.0);
          }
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
      callbacks.onVaultStatusChange?.(
        map.vaultDoor.state === "open"
          ? "OPEN"
          : map.vaultDoor.state === "unlocking" || map.vaultDoor.state === "opening"
            ? "UNLOCKING"
            : allSwitchesActive() && sec.windowOpen
              ? "READY"
              : "LOCKED",
        sec.alarmActive ? "CRITICAL" : sec.windowOpen ? "RESET" : state.level >= 2 ? "ELEVATED" : "LOW"
      );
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
          updateLasers();
          updateCameraDetection(dt);
          updateTutorial();
        } else {
          updateLasers();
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

    function applyLevelConfig(levelNum) {
      state.level = levelNum;
      if (levelNum === 1) {
        // Beginner-friendly tutorial timings & pre-synced switches
        state.security.lockDuration = 5.5;
        state.security.windowDuration = 5.0;
        state.resources.tokens = 3;
        state.resources.switchActivations = 3;
        state.resources.attempts = 5;
        state.switches.secTerminal = true;
        state.switches.controlConsole = true;
        state.switches.powerSwitch = true;
        for (const p of map.securityPanels) {
          if (p.id === "panel-sec" || p.id === "panel-office") {
            p.active = true;
            p.status = "online";
          }
        }
        state.tutorial.step = 1;
        state.tutorial.hasMoved = false;
      } else {
        state.security.lockDuration = levelNum === 2 ? 7.5 : 8.5;
        state.security.windowDuration = levelNum === 2 ? 3.0 : 2.6;
        state.resources.tokens = levelNum === 2 ? 2 : 1;
        state.resources.switchActivations = 3;
        state.resources.attempts = levelNum === 2 ? 2 : 2;
        state.switches.secTerminal = false;
        state.switches.controlConsole = false;
        state.switches.powerSwitch = false;
        for (const p of map.securityPanels) {
          p.active = false;
          p.status = p.id === "panel-sec" || p.id === "panel-office" ? "standby" : "locked";
        }
      }
      state.resources.health = 100;
      state.security.phase = "locked";
      state.security.windowOpen = false;
      state.security.remaining = state.security.lockDuration;
      notifyResources();
    }

    function updateTutorial() {
      if (state.level !== 1 || state.mode !== "playing") return;
      const tut = state.tutorial;
      const vd = map.vaultDoor;

      if (vd.state === "open" || vd.state === "opening") {
        tut.step = 5;
        return;
      }
      if (player.data.state === "walking" || player.data.state === "running") {
        tut.hasMoved = true;
      }
      if (!tut.hasMoved) {
        tut.step = 1;
        return;
      }
      const dist = Math.hypot(
        player.data.x - ((vd.baseX ?? vd.x) + vd.w / 2),
        player.data.y - (vd.y + vd.h / 2)
      );
      if (dist > 110) {
        tut.step = 2;
      } else if (!state.security.windowOpen) {
        tut.step = 3;
      } else {
        tut.step = 4;
      }
    }

    function setLevel(levelNum) {
      applyLevelConfig(levelNum);
    }

    function start() {
      applyLevelConfig(state.level);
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
      state.switches.secTerminal = false;
      state.switches.controlConsole = false;
      state.switches.powerSwitch = false;
      for (const p of map.securityPanels) {
        p.active = false;
        if (p.id === "panel-sec" || p.id === "panel-office") p.status = "standby";
        else p.status = "locked";
      }
      applyLevelConfig(state.level);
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
      notifyResources();
      rafId = window.requestAnimationFrame(tick);
    }

    function destroy() {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", configureCanvas);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    }

    return { init, destroy, start, pause, resume, resetView, setLevel, state };
  }

  global.createGameEngine = createGameEngine;
})(window);
