/**
 * Valut Timing — Phase 1
 * 2D Canvas renderer for the dark bank environment & secure vault room.
 */
(function (global) {
  function createRenderer(canvas, config) {
    const ctx = canvas.getContext("2d");
    const { width: LW, height: LH } = config.canvas;

    // Pre-generate subtle floating dust motes for atmosphere
    const dustMotes = [];
    for (let i = 0; i < config.atmosphere.dustCount; i++) {
      dustMotes.push({
        x: Math.random() * LW,
        y: Math.random() * LH,
        r: 0.7 + Math.random() * 1.4,
        vx: (Math.random() - 0.5) * 10,
        vy: -4 - Math.random() * 8,
        alpha: 0.12 + Math.random() * 0.28,
      });
    }

    function updateDust(dt) {
      for (let i = 0; i < dustMotes.length; i++) {
        const d = dustMotes[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.y < -10) {
          d.y = LH + 10;
          d.x = Math.random() * LW;
        }
        if (d.x < -10) d.x = LW + 10;
        if (d.x > LW + 10) d.x = -10;
      }
    }

    function drawTiledFloor(x, y, w, h, tileSize, colorA, colorB, grout) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();

      const startCol = Math.floor(x / tileSize);
      const endCol = Math.ceil((x + w) / tileSize);
      const startRow = Math.floor(y / tileSize);
      const endRow = Math.ceil((y + h) / tileSize);

      for (let row = startRow; row < endRow; row++) {
        for (let col = startCol; col < endCol; col++) {
          ctx.fillStyle = (row + col) % 2 === 0 ? colorA : colorB;
          ctx.fillRect(col * tileSize, row * tileSize, tileSize, tileSize);
        }
      }

      // Subtle grout lines
      ctx.strokeStyle = grout;
      ctx.lineWidth = 1;
      for (let col = startCol; col <= endCol; col++) {
        ctx.beginPath();
        ctx.moveTo(col * tileSize + 0.5, y);
        ctx.lineTo(col * tileSize + 0.5, y + h);
        ctx.stroke();
      }
      for (let row = startRow; row <= endRow; row++) {
        ctx.beginPath();
        ctx.moveTo(x, row * tileSize + 0.5);
        ctx.lineTo(x + w, row * tileSize + 0.5);
        ctx.stroke();
      }

      ctx.restore();
    }

    function drawZones(map) {
      const c = config.colors;
      const T = map.tileSize;

      // Lobby marble floor
      const lobby = map.zones.find((z) => z.id === "lobby");
      drawTiledFloor(lobby.x, lobby.y, lobby.w, lobby.h, T, c.lobbyFloorA, c.lobbyFloorB, "rgba(148,163,184,0.04)");

      // Main corridor
      const hall = map.zones.find((z) => z.id === "hallway");
      drawTiledFloor(hall.x, hall.y, hall.w, hall.h, T, c.hallwayFloorA, c.hallwayFloorB, "rgba(148,163,184,0.035)");

      // Security wing
      const sec = map.zones.find((z) => z.id === "security");
      drawTiledFloor(sec.x, sec.y, sec.w, sec.h, T / 2, c.securityFloorA, c.securityFloorB, "rgba(56,189,248,0.04)");

      // Manager office
      const office = map.zones.find((z) => z.id === "office");
      drawTiledFloor(office.x, office.y, office.w, office.h, T, "#1a1718", "#201b1b", "rgba(232,184,75,0.035)");

      // Secure vault room (brushed dark steel)
      const vault = map.zones.find((z) => z.id === "vault");
      drawTiledFloor(vault.x, vault.y, vault.w, vault.h, T, c.vaultFloorA, c.vaultFloorB, "rgba(148,163,184,0.08)");

      // Vault inner safety border stripe
      ctx.save();
      ctx.strokeStyle = "rgba(232, 184, 75, 0.35)";
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 6]);
      ctx.strokeRect(vault.x + 28, vault.y + 28, vault.w - 56, vault.h - 56);
      ctx.restore();

      // Grand crimson runner carpet leading from entry to vault door
      const cp = map.props.carpet;
      ctx.fillStyle = c.carpet;
      ctx.fillRect(cp.x, cp.y, cp.w, cp.h);
      ctx.strokeStyle = c.carpetBorder;
      ctx.lineWidth = 3;
      ctx.strokeRect(cp.x + 6, cp.y + 6, cp.w - 12, cp.h - 12);

      // Subtle carpet diamond pattern
      ctx.strokeStyle = "rgba(232, 184, 75, 0.14)";
      ctx.lineWidth = 1;
      const cx = cp.x + cp.w / 2;
      for (let y = cp.y + 44; y < cp.y + cp.h - 30; y += 56) {
        ctx.beginPath();
        ctx.moveTo(cx, y - 16);
        ctx.lineTo(cx + 22, y);
        ctx.lineTo(cx, y + 16);
        ctx.lineTo(cx - 22, y);
        ctx.closePath();
        ctx.stroke();
      }

      // Entry mat / extraction marker
      const em = map.props.entryMat;
      ctx.fillStyle = "rgba(34, 197, 94, 0.12)";
      ctx.fillRect(em.x, em.y, em.w, em.h);
      ctx.strokeStyle = "rgba(34, 197, 94, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(em.x, em.y, em.w, em.h);

      // Subtle etched floor labels
      ctx.save();
      ctx.font = "700 11px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(148, 163, 184, 0.35)";
      ctx.fillText("SECURITY WING", sec.x + sec.w / 2, sec.y + sec.h - 22);
      ctx.fillText("MANAGER OFFICE", office.x + office.w / 2, office.y + office.h - 22);
      ctx.fillStyle = "rgba(232, 184, 75, 0.5)";
      ctx.fillText("SECURE VAULT", vault.x + vault.w / 2, vault.y + vault.h - 32);
      ctx.fillStyle = "rgba(34, 197, 94, 0.6)";
      ctx.fillText("ENTRY / EXIT", em.x + em.w / 2, em.y - 8);
      ctx.restore();
    }

    function drawProps(map, elapsed) {
      const c = config.colors;

      // Security control desks
      for (const desk of map.props.securityDesks) {
        ctx.fillStyle = "rgba(0,0,0,0.4)";
        ctx.fillRect(desk.x + 4, desk.y + 5, desk.w, desk.h);
        ctx.fillStyle = "#1b2430";
        ctx.fillRect(desk.x, desk.y, desk.w, desk.h);
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 2;
        ctx.strokeRect(desk.x, desk.y, desk.w, desk.h);

        // Glowing monitor screens
        for (let i = 0; i < 3; i++) {
          const mx = desk.x + 14 + i * 34;
          ctx.fillStyle = i === 1 ? "rgba(56,189,248,0.65)" : "rgba(56,189,248,0.35)";
          ctx.fillRect(mx, desk.y + 10, 24, 12);
        }
      }

      // Manager mahogany desk
      const od = map.props.officeDesk;
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.fillRect(od.x + 4, od.y + 6, od.w, od.h);
      ctx.fillStyle = c.deskWood;
      ctx.fillRect(od.x, od.y, od.w, od.h);
      ctx.strokeStyle = c.deskTrim;
      ctx.lineWidth = 2;
      ctx.strokeRect(od.x, od.y, od.w, od.h);
      // Desk blotter
      ctx.fillStyle = "#111827";
      ctx.fillRect(od.x + 36, od.y + 12, 78, 28);

      // Safe deposit box banks inside vault
      for (const bank of map.props.depositBanks) {
        ctx.fillStyle = "#2b3442";
        ctx.fillRect(bank.x, bank.y, bank.w, bank.h);
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bank.x, bank.y, bank.w, bank.h);

        // Box grid lines
        ctx.strokeStyle = "rgba(15, 23, 42, 0.7)";
        ctx.lineWidth = 1;
        if (bank.w > bank.h) {
          for (let x = bank.x + 14; x < bank.x + bank.w; x += 14) {
            ctx.beginPath();
            ctx.moveTo(x, bank.y);
            ctx.lineTo(x, bank.y + bank.h);
            ctx.stroke();
          }
        } else {
          for (let y = bank.y + 15; y < bank.y + bank.h; y += 15) {
            ctx.beginPath();
            ctx.moveTo(bank.x, y);
            ctx.lineTo(bank.x + bank.w, y);
            ctx.stroke();
          }
        }
      }

      // Vault security laser preview line (softly pulsing)
      const pulse = 0.45 + 0.35 * Math.sin(elapsed * 2.6);
      for (const laser of map.props.laserAnchors) {
        ctx.save();
        ctx.strokeStyle = `rgba(239, 68, 68, ${pulse * 0.35})`;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(laser.x1, laser.y1);
        ctx.lineTo(laser.x2, laser.y2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(252, 129, 129, ${pulse})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(laser.x1, laser.y1);
        ctx.lineTo(laser.x2, laser.y2);
        ctx.stroke();

        // Emitter nodes
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(laser.x1, laser.y1, 4, 0, Math.PI * 2);
        ctx.arc(laser.x2, laser.y2, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Golden Vault Core Pedestal
      const core = map.props.vaultCore;
      const coreGlow = 0.8 + 0.2 * Math.sin(elapsed * 2.0);
      ctx.save();
      const grad = ctx.createRadialGradient(core.x, core.y, 4, core.x, core.y, core.r * 2.4);
      grad.addColorStop(0, `rgba(232, 184, 75, ${0.42 * coreGlow})`);
      grad.addColorStop(0.5, `rgba(232, 184, 75, ${0.14 * coreGlow})`);
      grad.addColorStop(1, "rgba(232, 184, 75, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(core.x, core.y, core.r * 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Octagonal steel pedestal
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.arc(core.x, core.y, core.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#e8b84b";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Rotating inner vault ring
      ctx.translate(core.x, core.y);
      ctx.rotate(elapsed * 0.45);
      ctx.strokeStyle = "rgba(232, 184, 75, 0.7)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, core.r - 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Center diamond artifact
      ctx.fillStyle = "#f7d98b";
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(10, 0);
      ctx.lineTo(0, 10);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawWalls(map) {
      const c = config.colors;

      for (const w of map.walls) {
        // Drop shadow
        ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
        ctx.fillRect(w.x + 5, w.y + 6, w.w, w.h);

        if (w.kind === "vault") {
          ctx.fillStyle = c.vaultWallTop;
          ctx.fillRect(w.x, w.y, w.w, w.h);
          ctx.fillStyle = c.vaultWallFace;
          ctx.fillRect(w.x, w.y + w.h - 6, w.w, 6);
          ctx.strokeStyle = c.vaultWallTrim;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1);
        } else if (w.kind === "counter") {
          ctx.fillStyle = c.deskWood;
          ctx.fillRect(w.x, w.y, w.w, w.h);
          ctx.strokeStyle = c.deskTrim;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1);
        } else {
          ctx.fillStyle = c.wallTop;
          ctx.fillRect(w.x, w.y, w.w, w.h);
          ctx.fillStyle = c.wallFace;
          ctx.fillRect(w.x, w.y + w.h - 5, w.w, 5);
          ctx.strokeStyle = c.wallHighlight;
          ctx.lineWidth = 1;
          ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1);
        }
      }

      // Marble lobby pillars
      for (const p of map.pillars) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
        ctx.beginPath();
        ctx.arc(p.x + 4, p.y + 5, p.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#263140";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(232, 184, 75, 0.45)";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = "#334155";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r - 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawVaultDoor(map, elapsed) {
      const vd = map.vaultDoor;
      const cx = vd.x + vd.w / 2;
      const cy = vd.y + vd.h / 2;

      // Steel door slab
      ctx.fillStyle = "#334155";
      ctx.fillRect(vd.x, vd.y, vd.w, vd.h);
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      ctx.strokeRect(vd.x, vd.y, vd.w, vd.h);

      // Locking bolts
      ctx.fillStyle = "#cbd5e1";
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(vd.x + 12 + i * 26, vd.y + 6, 12, 4);
        ctx.fillRect(vd.x + 12 + i * 26, vd.y + vd.h - 10, 12, 4);
      }

      // Central circular lock wheel
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#e8b84b";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Slow lock-status LED pulse
      const ledOn = Math.sin(elapsed * 3.0) > -0.2;
      ctx.fillStyle = vd.locked ? (ledOn ? "#ef4444" : "#7f1d1d") : "#22c55e";
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawLightingAndAtmosphere(map, elapsed) {
      // Additive soft floor light pools
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const light of map.props.lights) {
        const flicker = config.atmosphere.ambientFlicker
          ? 0.94 + 0.06 * Math.sin(elapsed * 1.7 + light.x * 0.01)
          : 1;
        const g = ctx.createRadialGradient(light.x, light.y, 4, light.x, light.y, light.r);
        g.addColorStop(0, light.color);
        g.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.globalAlpha = flicker;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(light.x, light.y, light.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Drifting dust motes
      ctx.save();
      for (const d of dustMotes) {
        ctx.fillStyle = `rgba(226, 232, 240, ${d.alpha})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Screen-space vignette for moody bank tension
      const vGrad = ctx.createRadialGradient(LW / 2, LH / 2, LW * 0.24, LW / 2, LH / 2, LW * 0.68);
      vGrad.addColorStop(0, "rgba(5, 7, 11, 0)");
      vGrad.addColorStop(1, `rgba(2, 4, 8, ${config.atmosphere.vignetteStrength})`);
      ctx.fillStyle = vGrad;
      ctx.fillRect(0, 0, LW, LH);
    }

    function drawDebugOverlay(state, map) {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.09)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= LW; x += map.tileSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, LH);
        ctx.stroke();
      }
      for (let y = 0; y <= LH; y += map.tileSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(LW, y);
        ctx.stroke();
      }

      ctx.fillStyle = "rgba(7, 11, 18, 0.78)";
      ctx.fillRect(14, 14, 250, 74);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
      ctx.strokeRect(14, 14, 250, 74);

      ctx.font = "12px Consolas, monospace";
      ctx.fillStyle = "#38bdf8";
      ctx.fillText(`MODE: ${state.mode.toUpperCase()} | FPS: ${state.fps}`, 24, 34);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText(`CAM: (${state.camera.x.toFixed(0)}, ${state.camera.y.toFixed(0)})`, 24, 52);
      ctx.fillText(`ZONE: ${state.currentZone}`, 24, 70);
      ctx.restore();
    }

    function render(map, state, dt) {
      updateDust(dt);

      // Clear background
      ctx.fillStyle = config.colors.voidBg;
      ctx.fillRect(0, 0, LW, LH);

      ctx.save();
      ctx.translate(-state.camera.x, -state.camera.y);
      drawZones(map);
      drawProps(map, state.elapsed);
      drawWalls(map);
      drawVaultDoor(map, state.elapsed);
      ctx.restore();

      drawLightingAndAtmosphere(map, state.elapsed);

      if (state.debug) {
        drawDebugOverlay(state, map);
      }
    }

    return { render };
  }

  global.createRenderer = createRenderer;
})(window);
