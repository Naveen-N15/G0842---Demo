/**
 * Valut Timing — Phase 4
 * Playable stealth character with WASD/Arrow movement, Shift-to-run,
 * idle/walking/running/interaction animations, and axis-separated collision.
 */
(function (global) {
  function createPlayer(config, map) {
    const startX = config.canvas.width / 2;
    const startY = config.canvas.height - config.tileSize - 38;

    const player = {
      x: startX,
      y: startY,
      r: 14,
      angle: -Math.PI / 2, // Facing up toward the vault
      walkSpeed: 165,
      runSpeed: 265,
      state: "idle", // 'idle' | 'walking' | 'running' | 'interacting'
      animTime: 0,
      interactTimer: 0,
      interactDuration: 0.45,
      nearbyTarget: null,
      footsteps: [],
      stepAccum: 0,
    };

    function reset() {
      player.x = startX;
      player.y = startY;
      player.angle = -Math.PI / 2;
      player.state = "idle";
      player.animTime = 0;
      player.interactTimer = 0;
      player.nearbyTarget = null;
      player.footsteps.length = 0;
      player.stepAccum = 0;
    }

    function findNearbyTarget() {
      let best = null;
      let bestDist = 64;

      // Check vault door directly so player can press E anywhere in front of it
      const vd = map.vaultDoor;
      const vdCx = (vd.baseX ?? vd.x) + vd.w / 2;
      const vdCy = vd.y + vd.h / 2;
      const vdDist = Math.hypot(player.x - vdCx, player.y - vdCy);
      if (vdDist < 92) {
        const prompt =
          vd.state === "locked"
            ? "UNLOCK VAULT"
            : vd.state === "open"
              ? "CLOSE VAULT"
              : "VAULT BUSY";
        best = { x: vdCx, y: vdCy, label: prompt, type: "vault", ref: vd };
        bestDist = vdDist;
      }

      for (const p of map.securityPanels) {
        const d = Math.hypot(player.x - p.x, player.y - p.y);
        if (d < 56 && d < bestDist) {
          bestDist = d;
          best = { x: p.x, y: p.y, label: p.label, type: "panel", ref: p };
        }
      }

      const cs = map.controlSystem;
      const csCx = cs.x + cs.w / 2;
      const csCy = cs.y + cs.h / 2;
      const csDist = Math.hypot(player.x - csCx, player.y - csCy);
      if (csDist < 95 && csDist < bestDist + 20) {
        best = { x: csCx, y: csCy, label: "CONTROL SYSTEM", type: "console", ref: cs };
      }

      return best;
    }

    function triggerInteract(onInteract) {
      if (player.interactTimer > 0) return;
      player.interactTimer = player.interactDuration;
      player.state = "interacting";
      const target = findNearbyTarget();
      if (target && onInteract) {
        onInteract(target);
      }
    }

    // Move with axis-separated collision so the player slides cleanly along walls
    function moveWithCollision(dx, dy) {
      if (dx !== 0) {
        const nextX = player.x + dx;
        if (!map.isColliding(nextX, player.y, player.r)) {
          player.x = nextX;
        }
      }
      if (dy !== 0) {
        const nextY = player.y + dy;
        if (!map.isColliding(player.x, nextY, player.r)) {
          player.y = nextY;
        }
      }

      // Hard clamp inside outer playfield bounds
      player.x = Math.max(player.r, Math.min(map.width - player.r, player.x));
      player.y = Math.max(player.r, Math.min(map.height - player.r, player.y));
    }

    function updateFootsteps(dt, moving, running) {
      for (let i = player.footsteps.length - 1; i >= 0; i--) {
        player.footsteps[i].life -= dt;
        if (player.footsteps[i].life <= 0) {
          player.footsteps.splice(i, 1);
        }
      }

      if (!moving) {
        player.stepAccum = 0;
        return;
      }

      const interval = running ? 0.16 : 0.28;
      player.stepAccum += dt;
      if (player.stepAccum >= interval) {
        player.stepAccum = 0;
        player.footsteps.push({
          x: player.x,
          y: player.y,
          r: running ? 16 : 10,
          life: running ? 0.45 : 0.35,
          maxLife: running ? 0.45 : 0.35,
          running,
        });
      }
    }

    function update(dt, keys) {
      player.animTime += dt;

      if (player.interactTimer > 0) {
        player.interactTimer = Math.max(0, player.interactTimer - dt);
        player.state = "interacting";
        player.nearbyTarget = findNearbyTarget();
        updateFootsteps(dt, false, false);
        return;
      }

      let ix = 0;
      let iy = 0;
      if (keys.has("KeyA") || keys.has("ArrowLeft")) ix -= 1;
      if (keys.has("KeyD") || keys.has("ArrowRight")) ix += 1;
      if (keys.has("KeyW") || keys.has("ArrowUp")) iy -= 1;
      if (keys.has("KeyS") || keys.has("ArrowDown")) iy += 1;

      const moving = ix !== 0 || iy !== 0;
      const running = moving && (keys.has("ShiftLeft") || keys.has("ShiftRight"));

      if (moving) {
        const len = Math.hypot(ix, iy);
        ix /= len;
        iy /= len;

        const speed = running ? player.runSpeed : player.walkSpeed;
        moveWithCollision(ix * speed * dt, iy * speed * dt);

        // Smoothly rotate character toward movement direction
        const targetAngle = Math.atan2(iy, ix);
        let diff = targetAngle - player.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        player.angle += diff * Math.min(1, dt * 16);

        player.state = running ? "running" : "walking";
      } else {
        player.state = "idle";
      }

      player.nearbyTarget = findNearbyTarget();
      updateFootsteps(dt, moving, running);
    }

    return {
      data: player,
      update,
      reset,
      triggerInteract,
    };
  }

  global.createPlayer = createPlayer;
})(window);
