/**
 * Valut Timing — Phase 3
 * Detailed 2D Canvas renderer for the bank vault environment, security panels,
 * animated laser barriers, sweeping surveillance cameras, emergency lights,
 * central control system, and collision boundary debug view.
 */
(function (global) {
  function createRenderer(canvas, config) {
    const ctx = canvas.getContext("2d");
    const { width: LW, height: LH } = config.canvas;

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

      const lobby = map.zones.find((z) => z.id === "lobby");
      drawTiledFloor(lobby.x, lobby.y, lobby.w, lobby.h, T, c.lobbyFloorA, c.lobbyFloorB, "rgba(148,163,184,0.04)");

      const hall = map.zones.find((z) => z.id === "hallway");
      drawTiledFloor(hall.x, hall.y, hall.w, hall.h, T, c.hallwayFloorA, c.hallwayFloorB, "rgba(148,163,184,0.035)");

      const sec = map.zones.find((z) => z.id === "security");
      drawTiledFloor(sec.x, sec.y, sec.w, sec.h, T / 2, c.securityFloorA, c.securityFloorB, "rgba(56,189,248,0.045)");

      const office = map.zones.find((z) => z.id === "office");
      drawTiledFloor(office.x, office.y, office.w, office.h, T, "#1a1718", "#201b1b", "rgba(232,184,75,0.035)");

      const vault = map.zones.find((z) => z.id === "vault");
      drawTiledFloor(vault.x, vault.y, vault.w, vault.h, T, c.vaultFloorA, c.vaultFloorB, "rgba(148,163,184,0.08)");

      // Vault inner safety border
      ctx.save();
      ctx.strokeStyle = "rgba(232, 184, 75, 0.35)";
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 6]);
      ctx.strokeRect(vault.x + 28, vault.y + 28, vault.w - 56, vault.h - 56);
      ctx.restore();

      // Crimson runner carpet
      const cp = map.props.carpet;
      ctx.fillStyle = c.carpet;
      ctx.fillRect(cp.x, cp.y, cp.w, cp.h);
      ctx.strokeStyle = c.carpetBorder;
      ctx.lineWidth = 3;
      ctx.strokeRect(cp.x + 6, cp.y + 6, cp.w - 12, cp.h - 12);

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

      // Entry / exit mat
      const em = map.props.entryMat;
      ctx.fillStyle = "rgba(34, 197, 94, 0.12)";
      ctx.fillRect(em.x, em.y, em.w, em.h);
      ctx.strokeStyle = "rgba(34, 197, 94, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(em.x, em.y, em.w, em.h);

      // Shadow / hiding zones
      if (map.hidingZones) {
        ctx.save();
        for (const hz of map.hidingZones) {
          ctx.fillStyle = "rgba(2, 6, 14, 0.56)";
          ctx.fillRect(hz.x, hz.y, hz.w, hz.h);
          ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 5]);
          ctx.strokeRect(hz.x + 1, hz.y + 1, hz.w - 2, hz.h - 2);
          ctx.setLineDash([]);
          ctx.font = "700 9px Consolas, monospace";
          ctx.fillStyle = "rgba(148, 163, 184, 0.35)";
          ctx.textAlign = "center";
          ctx.fillText("SHADOW", hz.x + hz.w / 2, hz.y + hz.h - 7);
        }
        ctx.restore();
      }

      // Floor labels
      ctx.save();
      ctx.font = "700 11px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(148, 163, 184, 0.38)";
      ctx.fillText("SECURITY WING", sec.x + sec.w / 2, sec.y + sec.h - 22);
      ctx.fillText("MANAGER OFFICE", office.x + office.w / 2, office.y + office.h - 22);
      ctx.fillStyle = "rgba(232, 184, 75, 0.55)";
      ctx.fillText("SECURE VAULT", vault.x + vault.w / 2, vault.y + vault.h - 32);
      ctx.fillStyle = "rgba(34, 197, 94, 0.65)";
      ctx.fillText("ENTRY / EXIT", em.x + em.w / 2, em.y - 8);
      ctx.restore();
    }

    function drawControlSystem(cs, elapsed, sec) {
      const isReset = sec && sec.windowOpen;
      const flickerFast = isReset ? (Math.sin(elapsed * 38) > -0.15 ? 1 : 0.25) : 1;

      // Shadow & console desk
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.fillRect(cs.x + 4, cs.y + 5, cs.w, cs.h);
      ctx.fillStyle = "#182230";
      ctx.fillRect(cs.x, cs.y, cs.w, cs.h);
      ctx.strokeStyle = isReset ? "#22c55e" : "#38bdf8";
      ctx.lineWidth = isReset ? 2 : 1.5;
      ctx.strokeRect(cs.x, cs.y, cs.w, cs.h);

      // Glowing monitor bank (flickers noticeably during security reset)
      const monitorCount = 4;
      const gap = 10;
      const mw = (cs.w - gap * (monitorCount + 1)) / monitorCount;
      for (let i = 0; i < monitorCount; i++) {
        const mx = cs.x + gap + i * (mw + gap);
        const my = cs.y + 10;
        ctx.fillStyle = "#08121e";
        ctx.fillRect(mx, my, mw, 22);

        const active = Math.sin(elapsed * 2.2 + i * 1.4) > -0.6;
        if (isReset) {
          const mFlicker = Math.sin(elapsed * (28 + i * 9) + i * 2) > -0.2 ? 0.78 : 0.16;
          ctx.fillStyle = `rgba(34, 197, 94, ${mFlicker})`;
        } else {
          ctx.fillStyle = i === 2
            ? "rgba(232, 184, 75, 0.45)"
            : active ? "rgba(56, 189, 248, 0.5)" : "rgba(56, 189, 248, 0.18)";
        }
        ctx.fillRect(mx + 2, my + 2, mw - 4, 18);

        // Mini scan line inside screen
        const scanY = my + 2 + ((elapsed * (isReset ? 56 : 24) + i * 7) % 16);
        ctx.fillStyle = isReset ? "rgba(187, 247, 208, 0.55)" : "rgba(255, 255, 255, 0.25)";
        ctx.fillRect(mx + 2, scanY, mw - 4, 1.5);
      }

      // Status LED bar
      for (let i = 0; i < 6; i++) {
        const on = isReset
          ? Math.sin(elapsed * 18 + i * 1.1) > 0
          : Math.sin(elapsed * 4 + i * 0.9) > 0;
        if (isReset) {
          ctx.fillStyle = on ? "#4ade80" : "#14532d";
        } else {
          ctx.fillStyle = i < 4 ? (on ? "#22c55e" : "#14532d") : (on ? "#e8b84b" : "#713f12");
        }
        ctx.beginPath();
        ctx.arc(cs.x + 18 + i * 18, cs.y + 42, 2.5 * (0.85 + 0.15 * flickerFast), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawProps(map, elapsed, sec) {
      const c = config.colors;

      drawControlSystem(map.controlSystem, elapsed, sec);

      // Manager mahogany desk
      const od = map.props.officeDesk;
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.fillRect(od.x + 4, od.y + 6, od.w, od.h);
      ctx.fillStyle = c.deskWood;
      ctx.fillRect(od.x, od.y, od.w, od.h);
      ctx.strokeStyle = c.deskTrim;
      ctx.lineWidth = 2;
      ctx.strokeRect(od.x, od.y, od.w, od.h);
      ctx.fillStyle = "#111827";
      ctx.fillRect(od.x + 36, od.y + 12, 78, 28);

      // Safe deposit box banks inside vault
      for (const bank of map.props.depositBanks) {
        ctx.fillStyle = "#2b3442";
        ctx.fillRect(bank.x, bank.y, bank.w, bank.h);
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bank.x, bank.y, bank.w, bank.h);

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

      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.arc(core.x, core.y, core.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#e8b84b";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.translate(core.x, core.y);
      ctx.rotate(elapsed * 0.45);
      ctx.strokeStyle = "rgba(232, 184, 75, 0.7)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, core.r - 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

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

    function drawDoors(map, elapsed, sec) {
      const isReset = sec && sec.windowOpen;
      const winRatio = isReset ? Math.max(0, Math.min(1, sec.remaining / sec.windowDuration)) : 0;

      for (const d of map.doors) {
        if (d.kind === "vault") {
          const baseX = d.baseX ?? d.x;

          // Availability glow around vault doorway during reset window
          if (isReset && d.state === "locked") {
            const glowPulse = 0.55 + 0.45 * Math.sin(elapsed * 8);
            ctx.save();
            ctx.shadowColor = "#22c55e";
            ctx.shadowBlur = 22 * glowPulse;
            ctx.strokeStyle = `rgba(34, 197, 94, ${0.45 + 0.4 * glowPulse})`;
            ctx.lineWidth = 3;
            ctx.strokeRect(baseX - 3, d.y - 3, d.w + 6, d.h + 6);
            ctx.restore();
          }

          // Recessed floor rail / doorway threshold showing where the vault slides
          ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
          ctx.fillRect(baseX, d.y + 4, d.w, d.h - 8);
          ctx.strokeStyle = d.state === "open"
            ? "rgba(34, 197, 94, 0.55)"
            : "rgba(232, 184, 75, 0.35)";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(baseX, d.y + 4, d.w, d.h - 8);

          const cx = d.x + d.w / 2;
          const cy = d.y + d.h / 2;

          // Sliding heavy steel vault door slab
          ctx.fillStyle = "#334155";
          ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.strokeStyle = d.state === "open" ? "#22c55e" : "#94a3b8";
          ctx.lineWidth = 2;
          ctx.strokeRect(d.x, d.y, d.w, d.h);

          ctx.fillStyle = "#cbd5e1";
          for (let i = 0; i < 4; i++) {
            ctx.fillRect(d.x + 12 + i * 26, d.y + 6, 12, 4);
            ctx.fillRect(d.x + 12 + i * 26, d.y + d.h - 10, 12, 4);
          }

          // Spinning circular lock wheel
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(d.wheelAngle || 0);
          ctx.fillStyle = "#1e293b";
          ctx.beginPath();
          ctx.arc(0, 0, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#e8b84b";
          ctx.lineWidth = 2.5;
          ctx.stroke();

          // Wheel spokes
          ctx.strokeStyle = "rgba(232, 184, 75, 0.7)";
          ctx.lineWidth = 2;
          for (let i = 0; i < 4; i++) {
            const a = (i * Math.PI) / 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
            ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
            ctx.stroke();
          }

          // Radial reset-window countdown ring around vault lock wheel
          if (isReset && d.state === "locked") {
            ctx.strokeStyle = "rgba(34, 197, 94, 0.9)";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * winRatio);
            ctx.stroke();
          }

          // Status LED in hub
          const ledOn = Math.sin(elapsed * 3.5) > -0.2;
          let ledColor = "#ef4444";
          if (d.state === "open" || (isReset && d.state === "locked")) {
            ledColor = "#22c55e";
          } else if (d.state === "unlocking" || d.state === "opening" || d.state === "closing") {
            ledColor = ledOn ? "#e8b84b" : "#92400e";
          } else {
            ledColor = ledOn ? "#ef4444" : "#7f1d1d";
          }
          ctx.fillStyle = ledColor;
          ctx.beginPath();
          ctx.arc(0, 0, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Unlocking progress bar above doorway
          if (d.state === "unlocking") {
            const barW = d.w - 16;
            const bx = baseX + 8;
            const by = d.y - 14;
            ctx.fillStyle = "rgba(7, 11, 18, 0.9)";
            ctx.fillRect(bx, by, barW, 8);
            ctx.fillStyle = "#e8b84b";
            ctx.fillRect(bx + 1, by + 1, (barW - 2) * d.unlockProgress, 6);
            ctx.strokeStyle = "rgba(232, 184, 75, 0.8)";
            ctx.lineWidth = 1;
            ctx.strokeRect(bx, by, barW, 8);
          }
        } else {
          // Interior security sliding door frame
          ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
          ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([6, 4]);
          ctx.strokeRect(d.x, d.y, d.w, d.h);
          ctx.setLineDash([]);
        }
      }
    }

    function drawSecurityPanels(map, elapsed) {
      for (const p of map.securityPanels) {
        ctx.save();
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(p.x - 8, p.y - 6, 16, 12);
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(p.x - 8, p.y - 6, 16, 12);

        const blink = Math.sin(elapsed * 4 + p.x) > 0;
        let ledColor = "#22c55e";
        if (p.status === "locked") ledColor = blink ? "#ef4444" : "#7f1d1d";
        else if (p.status === "standby") ledColor = blink ? "#e8b84b" : "#713f12";

        ctx.fillStyle = ledColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    function drawLasers(map, elapsed) {
      for (const lz of map.lasers) {
        const active = !!lz.active;
        const warning = !!lz.warning;
        const warnBlink = Math.sin(elapsed * 18) > 0;

        // Emitter nodes
        let nodeColor = "#475569";
        if (active) nodeColor = "#ef4444";
        else if (warning) nodeColor = warnBlink ? "#f59e0b" : "#78350f";

        ctx.fillStyle = nodeColor;
        ctx.beginPath();
        ctx.arc(lz.x1, lz.y1, 5, 0, Math.PI * 2);
        ctx.arc(lz.x2, lz.y2, 5, 0, Math.PI * 2);
        ctx.fill();

        if (!active) {
          // Subtle dashed guide or amber warning preview before reactivation
          ctx.save();
          ctx.strokeStyle = warning
            ? `rgba(245, 158, 11, ${warnBlink ? 0.65 : 0.2})`
            : "rgba(148, 163, 184, 0.14)";
          ctx.lineWidth = warning ? 1.5 : 1;
          ctx.setLineDash([4, 6]);
          ctx.beginPath();
          ctx.moveTo(lz.x1, lz.y1);
          ctx.lineTo(lz.x2, lz.y2);
          ctx.stroke();

          if (warning && warnBlink) {
            const mx = (lz.x1 + lz.x2) / 2;
            const my = (lz.y1 + lz.y2) / 2;
            ctx.setLineDash([]);
            ctx.fillStyle = "#f59e0b";
            ctx.beginPath();
            ctx.moveTo(mx, my - 6);
            ctx.lineTo(mx + 6, my);
            ctx.lineTo(mx, my + 6);
            ctx.lineTo(mx - 6, my);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
          continue;
        }

        // Red glowing laser beam (outer glow + bright core)
        const pulse = 0.72 + 0.28 * Math.sin(elapsed * 12 + lz.phase);
        ctx.save();
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.22 * pulse})`;
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(lz.x1, lz.y1);
        ctx.lineTo(lz.x2, lz.y2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(239, 68, 68, ${0.55 * pulse})`;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(lz.x1, lz.y1);
        ctx.lineTo(lz.x2, lz.y2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(254, 226, 226, ${0.95 * pulse})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(lz.x1, lz.y1);
        ctx.lineTo(lz.x2, lz.y2);
        ctx.stroke();
        ctx.restore();
      }
    }

    function drawCameras(map, elapsed) {
      for (const cam of map.cameras) {
        const angle = cam.baseAngle + Math.sin(elapsed * cam.speed) * cam.sweep;
        const rgb = cam.alerted ? "239, 68, 68" : "56, 189, 248";

        // Vision cone
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cam.x, cam.y);
        ctx.arc(cam.x, cam.y, cam.range, angle - cam.fov / 2, angle + cam.fov / 2);
        ctx.closePath();

        const g = ctx.createRadialGradient(cam.x, cam.y, 8, cam.x, cam.y, cam.range);
        g.addColorStop(0, `rgba(${rgb}, ${cam.alerted ? 0.36 : 0.22})`);
        g.addColorStop(0.7, `rgba(${rgb}, ${cam.alerted ? 0.14 : 0.08})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = `rgba(${rgb}, ${cam.alerted ? 0.65 : 0.2})`;
        ctx.lineWidth = cam.alerted ? 1.5 : 1;
        ctx.stroke();

        // Camera housing
        ctx.translate(cam.x, cam.y);
        ctx.rotate(angle);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(-5, -4, 14, 8);
        ctx.strokeStyle = cam.alerted ? "#ef4444" : "#94a3b8";
        ctx.lineWidth = 1;
        ctx.strokeRect(-5, -4, 14, 8);
        ctx.fillStyle = cam.alerted ? "#ef4444" : "#38bdf8";
        ctx.beginPath();
        ctx.arc(9, 0, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    function drawEmergencyLights(map, elapsed, sec) {
      const isReset = sec && sec.windowOpen;
      for (const em of map.emergencyLights) {
        const speed = isReset ? em.speed * 2.2 : em.speed;
        const pulse = Math.max(0, Math.sin(elapsed * speed + em.phase));
        const rgb = isReset
          ? "34, 197, 94"
          : em.color === "red"
            ? "239, 68, 68"
            : "245, 158, 11";

        if (pulse > 0.05) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const radius = isReset ? 92 : 70;
          const g = ctx.createRadialGradient(em.x, em.y, 2, em.x, em.y, radius * (0.6 + 0.4 * pulse));
          g.addColorStop(0, `rgba(${rgb}, ${(isReset ? 0.32 : 0.28) * pulse})`);
          g.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(em.x, em.y, radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.fillStyle = `rgba(${rgb}, ${0.35 + 0.65 * pulse})`;
        ctx.beginPath();
        ctx.arc(em.x, em.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawLightingAndAtmosphere(map, elapsed) {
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

      ctx.save();
      for (const d of dustMotes) {
        ctx.fillStyle = `rgba(226, 232, 240, ${d.alpha})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      const vGrad = ctx.createRadialGradient(LW / 2, LH / 2, LW * 0.24, LW / 2, LH / 2, LW * 0.68);
      vGrad.addColorStop(0, "rgba(5, 7, 11, 0)");
      vGrad.addColorStop(1, `rgba(2, 4, 8, ${config.atmosphere.vignetteStrength})`);
      ctx.fillStyle = vGrad;
      ctx.fillRect(0, 0, LW, LH);
    }

    function drawDebugOverlay(state, map) {
      ctx.save();
      // Tile grid
      ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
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

      // Solid collision boundaries
      ctx.translate(-state.camera.x, -state.camera.y);
      ctx.strokeStyle = "rgba(34, 197, 94, 0.6)";
      ctx.lineWidth = 1.5;
      for (const r of map.getSolidRects()) {
        ctx.strokeRect(r.x, r.y, r.w, r.h);
      }
      for (const p of map.pillars) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);

      // Stats box
      ctx.fillStyle = "rgba(7, 11, 18, 0.82)";
      ctx.fillRect(14, 14, 270, 76);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
      ctx.strokeRect(14, 14, 270, 76);

      ctx.font = "12px Consolas, monospace";
      ctx.fillStyle = "#38bdf8";
      ctx.fillText(`MODE: ${state.mode.toUpperCase()} | FPS: ${state.fps}`, 24, 34);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText(`CAM: (${state.camera.x.toFixed(0)}, ${state.camera.y.toFixed(0)})`, 24, 52);
      ctx.fillText(`ZONE: ${state.currentZone}`, 24, 70);
      ctx.restore();
    }

    function drawPlayer(p) {
      if (!p) return;

      // Subtle sound/footstep ripples when walking or running
      for (const s of p.footsteps) {
        const t = 1 - s.life / s.maxLife;
        const alpha = (1 - t) * (s.running ? 0.36 : 0.2);
        ctx.save();
        ctx.strokeStyle = s.running
          ? `rgba(232, 184, 75, ${alpha})`
          : `rgba(148, 163, 184, ${alpha})`;
        ctx.lineWidth = s.running ? 1.8 : 1.2;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * (0.5 + t * 0.9), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Animation parameters based on state
      const t = p.animTime;
      const isMoving = p.state === "walking" || p.state === "running";
      const isRunning = p.state === "running";
      const isInteracting = p.state === "interacting";

      const strideFreq = isRunning ? 14 : 8.5;
      const stride = isMoving ? Math.sin(t * strideFreq) * (isRunning ? 7 : 4.5) : 0;
      const sway = isMoving ? Math.cos(t * strideFreq) * (isRunning ? 2.5 : 1.5) : 0;
      const breath = !isMoving ? Math.sin(t * 2.6) * 0.8 : 0;

      // Ground shadow
      ctx.save();
      ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
      ctx.beginPath();
      ctx.ellipse(p.x + 2, p.y + 5, p.r * 0.95, p.r * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Interaction pulse ring around character
      if (isInteracting) {
        const prog = 1 - p.interactTimer / p.interactDuration;
        ctx.save();
        ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - prog) * 0.85})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + 4 + prog * 28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Stealth operative body (top-down with shoulders, head, visor, hands)
      ctx.save();
      ctx.translate(p.x, p.y + breath * 0.5);
      ctx.rotate(p.angle);

      // Subtle forward flashlight/visor cone
      const coneGrad = ctx.createRadialGradient(10, 0, 2, 10, 0, isRunning ? 78 : 64);
      coneGrad.addColorStop(0, "rgba(56, 189, 248, 0.16)");
      coneGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.arc(6, 0, isRunning ? 78 : 64, -0.45, 0.45);
      ctx.closePath();
      ctx.fill();

      // Animated boots/feet
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.ellipse(stride, -7, 5, 3.2, 0, 0, Math.PI * 2);
      ctx.ellipse(-stride, 7, 5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Shoulders / stealth suit torso
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = isRunning ? "#e8b84b" : "#475569";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(-1, sway * 0.4, 9 + breath * 0.3, 12.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Animated arms / reaching hand during interaction
      const reach = isInteracting ? Math.sin((1 - p.interactTimer / p.interactDuration) * Math.PI) * 9 : 0;
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.arc(4 - stride * 0.45 + reach, -10.5, 3.4, 0, Math.PI * 2);
      ctx.arc(4 + stride * 0.45, 10.5, 3.4, 0, Math.PI * 2);
      ctx.fill();

      // Head / hood
      ctx.fillStyle = "#0b1120";
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(2, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing stealth visor
      ctx.fillStyle = isInteracting ? "#e8b84b" : "#38bdf8";
      ctx.fillRect(6.5, -4.5, 3, 9);
      ctx.restore();

      // Contextual interact prompt above player
      if (p.nearbyTarget && !isInteracting) {
        const label = `[E] ${p.nearbyTarget.label}`;
        ctx.save();
        ctx.font = "700 10px Consolas, monospace";
        const tw = ctx.measureText(label).width + 14;
        const bx = p.x - tw / 2;
        const by = p.y - p.r - 28;
        ctx.fillStyle = "rgba(8, 13, 22, 0.88)";
        ctx.fillRect(bx, by, tw, 18);
        ctx.strokeStyle = "rgba(232, 184, 75, 0.7)";
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, tw, 18);
        ctx.fillStyle = "#f7d98b";
        ctx.textAlign = "center";
        ctx.fillText(label, p.x, by + 12);
        ctx.restore();
      }
    }

    function drawStatusMessage(message) {
      if (!message) return;
      const alpha = Math.min(1, message.timer / 0.45);
      const colors = {
        gold: { border: "#e8b84b", text: "#f7d98b", bg: "rgba(18, 16, 10, 0.9)" },
        safe: { border: "#22c55e", text: "#86efac", bg: "rgba(10, 22, 16, 0.9)" },
        warn: { border: "#ef4444", text: "#fca5a5", bg: "rgba(24, 12, 12, 0.9)" },
        info: { border: "#38bdf8", text: "#bae6fd", bg: "rgba(10, 18, 28, 0.9)" },
      };
      const palette = colors[message.tone] || colors.gold;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = "700 13px Consolas, monospace";
      const tw = ctx.measureText(message.text).width + 36;
      const bx = (LW - tw) / 2;
      const by = 22;

      ctx.fillStyle = palette.bg;
      ctx.fillRect(bx, by, tw, 34);
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, tw, 34);

      ctx.fillStyle = palette.text;
      ctx.textAlign = "center";
      ctx.fillText(message.text, LW / 2, by + 21);
      ctx.restore();
    }

    function drawStealthHud(sec) {
      if (!sec) return;
      const x = 22;
      const y = LH - 110;
      const w = 248;
      const h = 38;
      const visPct = Math.round(sec.visibility * 100);
      const det = sec.detection || 0;

      ctx.save();
      ctx.fillStyle = "rgba(8, 12, 20, 0.88)";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = sec.inShadow
        ? "rgba(56, 189, 248, 0.55)"
        : det > 0.1
          ? "rgba(239, 68, 68, 0.65)"
          : "rgba(148, 163, 184, 0.28)";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x, y, w, h);

      ctx.font = "700 10px Consolas, monospace";
      ctx.textAlign = "left";
      ctx.fillStyle = sec.inShadow ? "#38bdf8" : "#cbd5e1";
      ctx.fillText(sec.inShadow ? "HIDDEN IN SHADOW" : "VISIBILITY", x + 10, y + 15);

      ctx.textAlign = "right";
      ctx.fillStyle = det > 0.1 ? "#fca5a5" : "#f8fafc";
      ctx.fillText(det > 0.05 ? `DETECT ${Math.round(det * 100)}%` : `${visPct}%`, x + w - 10, y + 15);

      // Bar
      const bx = x + 10;
      const by = y + 23;
      const bw = w - 20;
      ctx.fillStyle = "rgba(148, 163, 184, 0.16)";
      ctx.fillRect(bx, by, bw, 6);
      const fillRatio = det > 0.05 ? det : sec.visibility;
      ctx.fillStyle = det > 0.05 ? "#ef4444" : sec.inShadow ? "#38bdf8" : "#e8b84b";
      ctx.fillRect(bx, by, bw * fillRatio, 6);
      ctx.restore();
    }

    function drawSecurityTimerHud(sec) {
      if (!sec) return;
      const x = 22;
      const y = LH - 64;
      const w = 248;
      const h = 42;
      const isOpen = sec.windowOpen;
      const total = isOpen ? sec.windowDuration : sec.lockDuration;
      const ratio = Math.max(0, Math.min(1, sec.remaining / total));
      const accent = isOpen ? "#22c55e" : "#ef4444";

      ctx.save();
      ctx.fillStyle = "rgba(8, 12, 20, 0.88)";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = isOpen ? "rgba(34, 197, 94, 0.75)" : "rgba(239, 68, 68, 0.5)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, w, h);

      ctx.font = "700 10px Consolas, monospace";
      ctx.fillStyle = isOpen ? "#86efac" : "#fca5a5";
      ctx.textAlign = "left";
      ctx.fillText(isOpen ? "ACCESS WINDOW OPEN" : "SECURITY RESET LOCKED", x + 10, y + 16);

      ctx.textAlign = "right";
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(`${Math.max(0, sec.remaining).toFixed(1)}s`, x + w - 10, y + 16);

      // Progress bar
      const bx = x + 10;
      const by = y + 25;
      const bw = w - 20;
      ctx.fillStyle = "rgba(148, 163, 184, 0.16)";
      ctx.fillRect(bx, by, bw, 7);
      ctx.fillStyle = accent;
      ctx.fillRect(bx, by, bw * ratio, 7);
      ctx.restore();
    }

    function drawTutorialBanner(state) {
      if (state.level !== 1 || state.mode !== "playing" || !state.tutorial) return;
      const tips = {
        1: "TUTORIAL 1/4 — Move using WASD or Arrow Keys (hold Shift to run)",
        2: "TUTORIAL 2/4 — Walk up the crimson carpet to the Vault Door",
        3: "TUTORIAL 3/4 — Watch the Security Reset Timer & wait for GREEN",
        4: "TUTORIAL 4/4 — Window OPEN! Press [E] now to unlock the Vault!",
        5: "TUTORIAL COMPLETE — Vault unlocked! Walk inside to explore.",
      };
      const text = tips[state.tutorial.step] || tips[1];
      const isHighlight = state.tutorial.step === 4 || state.tutorial.step === 5;

      ctx.save();
      ctx.font = "700 12px Consolas, monospace";
      const tw = ctx.measureText(text).width + 32;
      const bx = (LW - tw) / 2;
      const by = LH - 46;

      ctx.fillStyle = isHighlight ? "rgba(10, 26, 18, 0.92)" : "rgba(10, 16, 28, 0.9)";
      ctx.fillRect(bx, by, tw, 28);
      ctx.strokeStyle = isHighlight ? "#22c55e" : "#38bdf8";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, tw, 28);

      ctx.fillStyle = isHighlight ? "#86efac" : "#bae6fd";
      ctx.textAlign = "center";
      ctx.fillText(text, LW / 2, by + 18);
      ctx.restore();
    }

    function drawObjectivesHud(state, map) {
      if (!state.switches) return;
      const items = [
        { label: "Security Terminal", done: state.switches.secTerminal },
        { label: "Control System", done: state.switches.controlConsole },
        { label: "Office Power Switch", done: state.switches.powerSwitch },
        { label: "Unlock Vault (Reset)", done: map.vaultDoor.state === "open" },
      ];
      const w = 212;
      const h = 26 + items.length * 18;
      const x = LW - w - 22;
      const y = LH - h - 22;

      ctx.save();
      ctx.fillStyle = "rgba(8, 12, 20, 0.88)";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x, y, w, h);

      ctx.font = "700 10px Consolas, monospace";
      ctx.fillStyle = "#e8b84b";
      ctx.textAlign = "left";
      ctx.fillText("VAULT PREPARATION", x + 10, y + 16);

      ctx.font = "11px Consolas, monospace";
      items.forEach((item, i) => {
        const iy = y + 34 + i * 18;
        ctx.fillStyle = item.done ? "#22c55e" : "#94a3b8";
        ctx.fillText(`${item.done ? "[✓]" : "[ ]"} ${item.label}`, x + 10, iy);
      });
      ctx.restore();
    }

    function render(map, state, dt) {
      updateDust(dt);

      ctx.fillStyle = config.colors.voidBg;
      ctx.fillRect(0, 0, LW, LH);

      ctx.save();
      ctx.translate(-state.camera.x, -state.camera.y);
      drawZones(map);
      drawProps(map, state.elapsed, state.security);
      drawCameras(map, state.elapsed);
      drawLasers(map, state.elapsed);
      drawPlayer(state.player);
      drawWalls(map);
      drawDoors(map, state.elapsed, state.security);
      drawSecurityPanels(map, state.elapsed);
      drawEmergencyLights(map, state.elapsed, state.security);
      ctx.restore();

      drawLightingAndAtmosphere(map, state.elapsed);

      // Edge pulse: red when alarm is active, green during open reset window
      if (state.mode === "playing" && state.security) {
        if (state.security.alarmActive) {
          const alarmPulse = 0.35 + 0.35 * Math.sin(state.elapsed * 14);
          ctx.save();
          ctx.strokeStyle = `rgba(239, 68, 68, ${alarmPulse})`;
          ctx.lineWidth = 12;
          ctx.strokeRect(6, 6, LW - 12, LH - 12);
          ctx.restore();
        } else if (state.security.windowOpen) {
          const edgePulse = 0.08 + 0.06 * Math.sin(state.elapsed * 6);
          ctx.save();
          ctx.strokeStyle = `rgba(34, 197, 94, ${edgePulse * 2.5})`;
          ctx.lineWidth = 8;
          ctx.strokeRect(4, 4, LW - 8, LH - 8);
          ctx.restore();
        }
      }

      if (state.mode === "playing") {
        drawStealthHud(state.security);
        drawSecurityTimerHud(state.security);
        drawObjectivesHud(state, map);
        drawTutorialBanner(state);
      }
      drawStatusMessage(state.message);

      if (state.debug) {
        drawDebugOverlay(state, map);
      }
    }

    return { render };
  }

  global.createRenderer = createRenderer;
})(window);
