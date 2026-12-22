/**
 * Coral Manometer — Global Configuration & Constants
 * Shared across browser runtime (window.CoralManometer.Config) and Node tests.
 */
(function (root, factory) {
  const exported = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
  root.CoralManometer = root.CoralManometer || {};
  root.CoralManometer.Config = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  const LOGICAL_WIDTH = 1200;
  const LOGICAL_HEIGHT = 720;

  const COLORS = {
    deepTop: '#041f30',
    deepMid: '#07354d',
    deepBottom: '#041524',
    caustic: 'rgba(116, 235, 245, 0.08)',
    brassLight: '#f0cf88',
    brassMid: '#c49343',
    brassDark: '#6b4719',
    glassHighlight: 'rgba(215, 250, 255, 0.34)',
    glassEdge: 'rgba(115, 224, 242, 0.45)',
    fluidLeft: '#26d7c4',
    fluidRight: '#3ce3dc',
    fluidWarn: '#ff9e44',
    fluidCrit: '#ff4d6d',
    fluidBalanced: '#6effb8',
    posPrimary: '#ff8a5b',
    posGlow: 'rgba(255, 122, 89, 0.72)',
    negPrimary: '#35e6ff',
    negGlow: 'rgba(53, 230, 255, 0.72)',
    crystal: '#d9f2f7',
    crystalWarn: '#ffd166',
    sandDark: '#0b2533',
    sandLight: '#153f52',
    reefFar: '#062638',
    reefMid: '#0a3347',
    textMain: '#eaf9fc',
    textMuted: '#99c4d1'
  };

  const LAYOUT = {
    tankWidth: 124,
    tankHeight: 326,
    tankY: 200,
    tankAX: 52,
    tankBX: 1024,
    manometerCenterX: 600,
    manometerTopY: 208,
    manometerBottomY: 578,
    manometerNeutralY: 392,
    manometerHalfSpan: 366,
    manometerTubeWidth: 28,
    auxCenterX: 600,
    auxCenterY: 112,
    auxRadius: 34,
    railLeftX: 304,
    railRightX: 896,
    nodeRadius: 23
  };

  const PHYSICS = {
    defaultTolerance: 0.25,
    maxTankPressure: 26,
    minTankPressure: 2,
    overloadThreshold: 23.5,
    overloadDeltaThreshold: 12.5,
    fluidStiffness: 18,
    fluidDamping: 5.2,
    fluidPixelsPerKpa: 11.5,
    fluidMaxOffset: 128,
    overloadFillRate: 18,
    overloadDrainRate: 24,
    barrierDamage: 25,
    maxIntegrity: 100
  };

  const STORAGE_KEYS = {
    bestScore: 'coralManometer.bestScore',
    unlockedLevel: 'coralManometer.unlockedLevel',
    muted: 'coralManometer.muted'
  };

  return {
    LOGICAL_WIDTH,
    LOGICAL_HEIGHT,
    COLORS,
    LAYOUT,
    PHYSICS,
    STORAGE_KEYS,
    MAX_DT: 0.05
  };
});
