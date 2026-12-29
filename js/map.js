/**
 * Valut Timing — Phase 3
 * Detailed 2D bank & vault environment: doors, security panels, laser barriers,
 * surveillance cameras, emergency lights, control system, and collision boundaries.
 */
(function (global) {
  function createBankMap(config) {
    const T = config.tileSize;
    const W = config.canvas.width;
    const H = config.canvas.height;

    // Named zones for floor materials and HUD readouts
    const zones = [
      { id: "extraction", name: "ENTRY / EXIT", x: 0, y: 0, w: W, h: H, type: "void" },
      { id: "lobby", name: "MAIN LOBBY", x: T, y: T * 9, w: T * 30, h: T * 8, type: "lobby" },
      { id: "hallway", name: "CORRIDOR", x: T, y: T * 6, w: T * 30, h: T * 3, type: "hallway" },
      { id: "security", name: "SECURITY WING", x: T, y: T, w: T * 10, h: T * 5, type: "security" },
      { id: "office", name: "MANAGER OFFICE", x: T * 22, y: T, w: T * 9, h: T * 5, type: "lobby" },
      { id: "vault", name: "SECURE VAULT", x: T * 11, y: T, w: T * 11, h: T * 5, type: "vault" },
    ];

    // Solid collision walls
    const walls = [
      // Outer perimeter
      { x: 0, y: 0, w: W, h: T, kind: "wall" },
      { x: 0, y: H - T, w: W, h: T, kind: "wall" },
      { x: 0, y: 0, w: T, h: H, kind: "wall" },
      { x: W - T, y: 0, w: T, h: H, kind: "wall" },

      // Reinforced Vault Room walls
      { x: T * 11, y: T, w: T * 11, h: T * 0.55, kind: "vault" },
      { x: T * 11, y: T, w: T * 0.6, h: T * 5, kind: "vault" },
      { x: T * 21.4, y: T, w: T * 0.6, h: T * 5, kind: "vault" },
      { x: T * 11, y: T * 5.45, w: T * 4, h: T * 0.55, kind: "vault" },
      { x: T * 18, y: T * 5.45, w: T * 4, h: T * 0.55, kind: "vault" },

      // Security wing front divider (doorway gap at T*8.2..T*9.8)
      { x: T, y: T * 5.7, w: T * 7.2, h: T * 0.3, kind: "wall" },
      { x: T * 9.8, y: T * 5.7, w: T * 1.2, h: T * 0.3, kind: "wall" },

      // Manager office front divider (doorway gap at T*23.4..T*25.0)
      { x: T * 22, y: T * 5.7, w: T * 1.4, h: T * 0.3, kind: "wall" },
      { x: T * 25.0, y: T * 5.7, w: T * 6.0, h: T * 0.3, kind: "wall" },

      // Lobby teller counters
      { x: T * 6, y: T * 9.2, w: T * 6, h: T * 0.45, kind: "counter" },
      { x: T * 20, y: T * 9.2, w: T * 6, h: T * 0.45, kind: "counter" },
    ];

    // Structural marble pillars (circular collision)
    const pillars = [
      { x: T * 4.5, y: T * 12.5, r: 18 },
      { x: T * 10.5, y: T * 12.5, r: 18 },
      { x: T * 21.5, y: T * 12.5, r: 18 },
      { x: T * 27.5, y: T * 12.5, r: 18 },
    ];

    // Vault & interior security doors
    const doors = [
      {
        id: "vault-main",
        x: T * 15,
        baseX: T * 15,
        y: T * 5.38,
        w: T * 3,
        h: 28,
        kind: "vault",
        locked: true,
        state: "locked", // 'locked' | 'unlocking' | 'opening' | 'open' | 'closing'
        unlockProgress: 0,
        unlockDuration: 1.6,
        openProgress: 0,
        wheelAngle: 0,
      },
      { id: "sec-door", x: T * 8.2, y: T * 5.65, w: T * 1.6, h: 16, kind: "security", locked: false },
      { id: "office-door", x: T * 23.4, y: T * 5.65, w: T * 1.6, h: 16, kind: "security", locked: false },
    ];

    // Wall-mounted security access panels / switches
    const securityPanels = [
      { id: "panel-vault", x: T * 14.3, y: T * 5.85, label: "VAULT KEYPAD", status: "locked", active: false },
      { id: "panel-sec", x: T * 7.65, y: T * 5.85, label: "SECURITY TERMINAL", status: "standby", active: false },
      { id: "panel-office", x: T * 25.2, y: T * 5.85, label: "POWER SWITCH", status: "standby", active: false },
      { id: "panel-core", x: T * 19.6, y: T * 3.1, label: "OVERRIDE", status: "locked", active: false },
    ];

    // Animated laser barriers (timed on/off stealth cycle preview)
    const lasers = [
      { id: "lz-vault-1", x1: T * 11.6, y1: T * 4.5, x2: T * 21.4, y2: T * 4.5, period: 4.5, duty: 0.62, phase: 0 },
      { id: "lz-vault-2", x1: T * 14.2, y1: T * 1.55, x2: T * 14.2, y2: T * 4.5, period: 5.2, duty: 0.55, phase: 1.4 },
      { id: "lz-vault-3", x1: T * 18.8, y1: T * 1.55, x2: T * 18.8, y2: T * 4.5, period: 5.2, duty: 0.55, phase: 3.1 },
      { id: "lz-hall-1", x1: T * 12.2, y1: T * 7.5, x2: T * 19.8, y2: T * 7.5, period: 6.0, duty: 0.5, phase: 0.7 },
    ];

    // Sweeping surveillance cameras with vision cones
    const cameras = [
      { id: "cam-lobby-l", x: T * 1.5, y: T * 6.4, baseAngle: 0.7, sweep: 0.55, speed: 0.9, range: 210, fov: 0.42, alerted: false },
      { id: "cam-lobby-r", x: T * 30.5, y: T * 6.4, baseAngle: Math.PI - 0.7, sweep: 0.55, speed: 0.85, range: 210, fov: 0.42, alerted: false },
      { id: "cam-vault-l", x: T * 11.9, y: T * 1.9, baseAngle: 0.85, sweep: 0.45, speed: 1.1, range: 170, fov: 0.46, alerted: false },
      { id: "cam-vault-r", x: T * 21.1, y: T * 1.9, baseAngle: Math.PI - 0.85, sweep: 0.45, speed: 1.05, range: 170, fov: 0.46, alerted: false },
      { id: "cam-sec", x: T * 10.6, y: T * 1.4, baseAngle: Math.PI - 0.8, sweep: 0.5, speed: 0.75, range: 165, fov: 0.44, alerted: false },
    ];

    // Pulsing emergency light beacons
    const emergencyLights = [
      { x: T * 11.8, y: T * 5.2, color: "red", speed: 2.8, phase: 0 },
      { x: T * 21.2, y: T * 5.2, color: "red", speed: 2.8, phase: Math.PI },
      { x: T * 1.6, y: T * 1.6, color: "amber", speed: 2.1, phase: 0.5 },
      { x: T * 30.4, y: T * 1.6, color: "amber", speed: 2.1, phase: 2.2 },
      { x: T * 1.6, y: T * 16.4, color: "amber", speed: 1.8, phase: 1.1 },
      { x: T * 30.4, y: T * 16.4, color: "amber", speed: 1.8, phase: 2.9 },
    ];

    // Shadow / hiding zones where player visibility drops dramatically
    const hidingZones = [
      { id: "hide-lobby-l", x: T * 1.4, y: T * 10.6, w: T * 2.2, h: T * 2.0 },
      { id: "hide-lobby-r", x: T * 28.4, y: T * 10.6, w: T * 2.2, h: T * 2.0 },
      { id: "hide-hall-l", x: T * 1.6, y: T * 6.5, w: T * 2.0, h: T * 1.8 },
      { id: "hide-hall-r", x: T * 28.4, y: T * 6.5, w: T * 2.0, h: T * 1.8 },
      { id: "hide-teller-l", x: T * 7.2, y: T * 9.8, w: T * 3.2, h: T * 1.4 },
      { id: "hide-teller-r", x: T * 21.6, y: T * 9.8, w: T * 3.2, h: T * 1.4 },
    ];

    // Central control system console inside Security Wing
    const controlSystem = {
      x: T * 2.1,
      y: T * 1.9,
      w: T * 5.8,
      h: 54,
      label: "SECURITY CONTROL SYSTEM",
    };

    // Decorative & environmental props
    const props = {
      carpet: { x: T * 13.5, y: T * 6.2, w: T * 6, h: T * 9.8 },
      vaultCore: { x: T * 16.5, y: T * 3.0, r: 34 },
      officeDesk: { x: T * 25.0, y: T * 2.2, w: 150, h: 52 },
      depositBanks: [
        { x: T * 11.8, y: T * 1.7, w: 92, h: 24 },
        { x: T * 19.0, y: T * 1.7, w: 92, h: 24 },
        { x: T * 11.8, y: T * 2.75, w: 22, h: 86 },
        { x: T * 20.65, y: T * 2.75, w: 22, h: 86 },
      ],
      lights: [
        { x: T * 16.5, y: T * 3.0, r: 230, color: "rgba(232, 184, 75, 0.24)" },
        { x: T * 16.5, y: T * 6.1, r: 175, color: "rgba(56, 189, 248, 0.14)" },
        { x: T * 5.2, y: T * 3.0, r: 195, color: "rgba(56, 189, 248, 0.17)" },
        { x: T * 26.5, y: T * 3.2, r: 185, color: "rgba(232, 184, 75, 0.12)" },
        { x: T * 16.5, y: T * 12.2, r: 300, color: "rgba(148, 163, 184, 0.08)" },
      ],
      entryMat: { x: T * 14.2, y: H - T - 14, w: T * 4.6, h: 14 },
    };

    // Build combined solid AABB list for collision checks (walls + locked doors + control console + desk)
    function getSolidRects() {
      const solids = walls.slice();
      for (const d of doors) {
        if (d.locked) solids.push(d);
      }
      solids.push(controlSystem);
      solids.push(props.officeDesk);
      return solids;
    }

    // Circle vs AABB collision check (ready for player/guard entities)
    function collidesCircleRect(cx, cy, r, rect) {
      const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
      const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
      const dx = cx - closestX;
      const dy = cy - closestY;
      return dx * dx + dy * dy < r * r;
    }

    // Check if a circle (x, y, r) hits any solid boundary or pillar
    function isColliding(cx, cy, r) {
      const solids = getSolidRects();
      for (let i = 0; i < solids.length; i++) {
        if (collidesCircleRect(cx, cy, r, solids[i])) return true;
      }
      for (let i = 0; i < pillars.length; i++) {
        const p = pillars[i];
        const dx = cx - p.x;
        const dy = cy - p.y;
        const minDist = r + p.r;
        if (dx * dx + dy * dy < minDist * minDist) return true;
      }
      return false;
    }

    function getZoneAt(px, py) {
      for (let i = zones.length - 1; i >= 0; i--) {
        const z = zones[i];
        if (px >= z.x && px <= z.x + z.w && py >= z.y && py <= z.y + z.h) {
          return z;
        }
      }
      return zones[0];
    }

    return {
      width: W,
      height: H,
      tileSize: T,
      zones,
      walls,
      pillars,
      doors,
      vaultDoor: doors[0],
      securityPanels,
      lasers,
      cameras,
      emergencyLights,
      hidingZones,
      controlSystem,
      props,
      getSolidRects,
      isColliding,
      getZoneAt,
    };
  }

  global.createBankMap = createBankMap;
})(window);
