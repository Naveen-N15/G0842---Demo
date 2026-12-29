/**
 * Valut Timing — Phase 1
 * Bank floor plan, zones, props, and collision geometry.
 * Designed around a 1280x720 logical playfield (32 x 18 tiles @ 40px).
 */
(function (global) {
  function createBankMap(config) {
    const T = config.tileSize;
    const W = config.canvas.width;
    const H = config.canvas.height;

    // Named zones for rendering floor materials and updating the HUD
    const zones = [
      { id: "extraction", name: "ENTRY / EXIT", x: 0, y: 0, w: W, h: H, type: "void" },
      { id: "lobby", name: "MAIN LOBBY", x: T, y: T * 9, w: T * 30, h: T * 8, type: "lobby" },
      { id: "hallway", name: "CORRIDOR", x: T, y: T * 6, w: T * 30, h: T * 3, type: "hallway" },
      { id: "security", name: "SECURITY WING", x: T, y: T, w: T * 10, h: T * 5, type: "security" },
      { id: "office", name: "MANAGER OFFICE", x: T * 22, y: T, w: T * 9, h: T * 5, type: "lobby" },
      { id: "vault", name: "SECURE VAULT", x: T * 11, y: T, w: T * 11, h: T * 5, type: "vault" },
    ];

    // Solid walls (outer perimeter + interior dividers + reinforced vault walls)
    const walls = [
      // Outer perimeter
      { x: 0, y: 0, w: W, h: T, kind: "wall" },
      { x: 0, y: H - T, w: W, h: T, kind: "wall" },
      { x: 0, y: 0, w: T, h: H, kind: "wall" },
      { x: W - T, y: 0, w: T, h: H, kind: "wall" },

      // Reinforced Vault Room walls (top, left, right, split front with vault door gap)
      { x: T * 11, y: T, w: T * 11, h: T * 0.55, kind: "vault" },
      { x: T * 11, y: T, w: T * 0.6, h: T * 5, kind: "vault" },
      { x: T * 21.4, y: T, w: T * 0.6, h: T * 5, kind: "vault" },
      { x: T * 11, y: T * 5.45, w: T * 4, h: T * 0.55, kind: "vault" },
      { x: T * 18, y: T * 5.45, w: T * 4, h: T * 0.55, kind: "vault" },

      // Security wing front divider (doorway at right)
      { x: T, y: T * 5.7, w: T * 7.2, h: T * 0.3, kind: "wall" },
      { x: T * 9.8, y: T * 5.7, w: T * 1.2, h: T * 0.3, kind: "wall" },

      // Manager office front divider (doorway at left)
      { x: T * 22, y: T * 5.7, w: T * 1.4, h: T * 0.3, kind: "wall" },
      { x: T * 25.0, y: T * 5.7, w: T * 6.0, h: T * 0.3, kind: "wall" },

      // Lobby teller counter divider (leaves side corridors open)
      { x: T * 6, y: T * 9.2, w: T * 6, h: T * 0.45, kind: "counter" },
      { x: T * 20, y: T * 9.2, w: T * 6, h: T * 0.45, kind: "counter" },
    ];

    // Structural marble pillars in the lobby & corridor
    const pillars = [
      { x: T * 4.5, y: T * 12.5, r: 18 },
      { x: T * 10.5, y: T * 12.5, r: 18 },
      { x: T * 21.5, y: T * 12.5, r: 18 },
      { x: T * 27.5, y: T * 12.5, r: 18 },
    ];

    // Heavy circular steel vault door centered in the vault opening
    const vaultDoor = {
      x: T * 15,
      y: T * 5.38,
      w: T * 3,
      h: 28,
      locked: true,
    };

    // Decorative & environmental props
    const props = {
      carpet: { x: T * 13.5, y: T * 6.2, w: T * 6, h: T * 9.8 },
      vaultCore: { x: T * 16.5, y: T * 3.1, r: 34 },
      securityDesks: [
        { x: T * 2.2, y: T * 2.0, w: 120, h: 42 },
        { x: T * 6.5, y: T * 2.0, w: 120, h: 42 },
      ],
      officeDesk: { x: T * 25.0, y: T * 2.2, w: 150, h: 52 },
      depositBanks: [
        { x: T * 11.8, y: T * 1.7, w: 100, h: 24 },
        { x: T * 18.7, y: T * 1.7, w: 100, h: 24 },
        { x: T * 11.8, y: T * 2.8, w: 22, h: 90 },
        { x: T * 20.65, y: T * 2.8, w: 22, h: 90 },
      ],
      // Ambient floor light sources
      lights: [
        { x: T * 16.5, y: T * 3.1, r: 220, color: "rgba(232, 184, 75, 0.24)" },
        { x: T * 16.5, y: T * 6.1, r: 170, color: "rgba(56, 189, 248, 0.14)" },
        { x: T * 5.5, y: T * 3.2, r: 180, color: "rgba(56, 189, 248, 0.16)" },
        { x: T * 26.5, y: T * 3.2, r: 180, color: "rgba(232, 184, 75, 0.12)" },
        { x: T * 16.5, y: T * 12.2, r: 290, color: "rgba(148, 163, 184, 0.08)" },
        { x: T * 6.0, y: T * 13.0, r: 190, color: "rgba(232, 184, 75, 0.07)" },
        { x: T * 26.0, y: T * 13.0, r: 190, color: "rgba(232, 184, 75, 0.07)" },
      ],
      // Subtle floor security markings (visual foundation for future laser/guard timing)
      laserAnchors: [
        { x1: T * 11.6, y1: T * 4.4, x2: T * 21.4, y2: T * 4.4 },
      ],
      entryMat: { x: T * 14.2, y: H - T - 14, w: T * 4.6, h: 14 },
    };

    function getZoneAt(px, py) {
      // Check from most specific zone backwards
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
      vaultDoor,
      props,
      getZoneAt,
    };
  }

  global.createBankMap = createBankMap;
})(window);
