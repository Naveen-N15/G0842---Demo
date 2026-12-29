/**
 * Valut Timing — Phase 1
 * Centralized game configuration.
 */
(function (global) {
  const GAME_CONFIG = {
    title: "Valut Timing",
    version: "0.1.0-phase1",

    // Logical canvas resolution (scaled crisply to fit desktop viewport)
    canvas: {
      width: 1280,
      height: 720,
      maxDpr: 2,
    },

    // Grid & timing
    tileSize: 40,
    maxDeltaSeconds: 0.05, // Clamp dt to keep loop stable when tabbing out

    // Smooth camera pan speed for inspecting the Phase 1 bank layout
    camera: {
      panSpeed: 280,
      smoothing: 10,
      maxOffsetX: 160,
      maxOffsetY: 90,
    },

    // Dark bank & secure vault color palette
    colors: {
      voidBg: "#05070b",
      lobbyFloorA: "#141a24",
      lobbyFloorB: "#18202c",
      hallwayFloorA: "#10151e",
      hallwayFloorB: "#131924",
      securityFloorA: "#111923",
      securityFloorB: "#151f2c",
      vaultFloorA: "#1a2029",
      vaultFloorB: "#202733",
      carpet: "#2c161d",
      carpetBorder: "#7a4a36",
      wallTop: "#1f2937",
      wallFace: "#111827",
      wallHighlight: "#334155",
      vaultWallTop: "#2c3645",
      vaultWallFace: "#171e28",
      vaultWallTrim: "#64748b",
      gold: "#e8b84b",
      goldDim: "rgba(232, 184, 75, 0.22)",
      cyan: "#38bdf8",
      cyanDim: "rgba(56, 189, 248, 0.16)",
      laserRed: "#ef4444",
      safeGreen: "#22c55e",
      deskWood: "#3b2a20",
      deskTrim: "#5b4132",
      steel: "#475569",
      steelLight: "#94a3b8",
    },

    // Atmospheric lighting
    atmosphere: {
      vignetteStrength: 0.62,
      dustCount: 42,
      ambientFlicker: true,
    },
  };

  global.GAME_CONFIG = GAME_CONFIG;
})(window);
