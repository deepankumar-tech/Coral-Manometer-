/**
 * Coral Manometer — Automated Core Physics, Validation, Rules & Solvability Test Suite
 * Run via: npm test  (or node tests/test-core.js)
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const Config = require('../js/config.js');
const State = require('../js/state.js');
const Pressure = require('../js/physics/pressure.js');
const Fluid = require('../js/physics/fluid.js');
const Nodes = require('../js/core/nodes.js');
const Rails = require('../js/core/rails.js');
const Validation = require('../js/core/validation.js');
const Barriers = require('../js/core/barriers.js');
const Rules = require('../js/core/rules.js');
const Level1 = require('../js/levels/level1.js');
const Level2 = require('../js/levels/level2.js');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  PASS  ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err.message}`);
    failed += 1;
  }
}

function encodeNodes(nodes) {
  return nodes
    .map(function (n) {
      return `${n.id}:${n.railId}:${n.slotIndex}`;
    })
    .join('|');
}

function solveLevelBFS(level, maxStates) {
  const limit = maxStates || 25000;
  const startNodes = Nodes.createNodes(level.nodes);
  const startKey = encodeNodes(startNodes);
  const queue = [{ nodes: startNodes, path: [] }];
  const visited = new Set([startKey]);

  function evalState(nodes) {
    return Pressure.calculatePressureState({
      baseA: level.baseA,
      baseB: level.baseB,
      baseC: level.baseC,
      hasAux: level.hasAux,
      auxNeutral: level.auxNeutral,
      auxSafeMin: level.auxSafeMin,
      auxSafeMax: level.auxSafeMax,
      propagation: level.propagation,
      tolerance: level.tolerance,
      overloadThreshold: level.overloadThreshold,
      overloadDeltaThreshold: level.overloadDeltaThreshold,
      rails: level.rails,
      nodes
    });
  }

  let head = 0;
  while (head < queue.length && visited.size <= limit) {
    const current = queue[head++];
    const pState = evalState(current.nodes);
    if (pState.isBalanced && (!level.hasAux || pState.auxInSafeBand)) {
      return { solved: true, moves: current.path, finalState: pState, explored: visited.size };
    }

    for (let i = 0; i < current.nodes.length; i++) {
      const node = current.nodes[i];
      const rail = Rails.findRail(level.rails, node.railId);
      for (let s = 0; s < rail.slots.length; s++) {
        if (s === node.slotIndex) continue;
        const check = Validation.validateMove({
          node,
          rail,
          nodes: current.nodes,
          barriers: [],
          targetSlot: s
        });
        if (!check.valid) continue;
        const nextNodes = Nodes.cloneNodes(current.nodes);
        nextNodes[i].slotIndex = s;
        const key = encodeNodes(nextNodes);
        if (visited.has(key)) continue;
        visited.add(key);
        queue.push({
          nodes: nextNodes,
          path: current.path.concat([`${node.id} (${node.label}) → slot ${s}`])
        });
      }
    }
  }

  return { solved: false, explored: visited.size };
}

function assertValidInitialPlacement(level) {
  const nodes = Nodes.createNodes(level.nodes);
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i];
      const b = nodes[j];
      if (a.railId !== b.railId) continue;
      assert.notStrictEqual(a.slotIndex, b.slotIndex, `Overlap between ${a.id} and ${b.id}`);
      if (a.charge === b.charge) {
        assert.ok(
          Math.abs(a.slotIndex - b.slotIndex) > 1,
          `Initial identical-charge adjacency between ${a.id} and ${b.id}`
        );
      }
    }
  }
}

console.log('\n=== Coral Manometer Test Suite ===\n');

test('Config exposes positive logical dimensions and physics constants', function () {
  assert.strictEqual(Config.LOGICAL_WIDTH, 1200);
  assert.strictEqual(Config.LOGICAL_HEIGHT, 720);
  assert.ok(Config.PHYSICS.maxTankPressure > Config.PHYSICS.overloadThreshold);
});

test('Game state transitions cover title, playing, pause, rules, win, and loss', function () {
  const store = State.createGameStore({ totalLevels: 2 });
  assert.strictEqual(store.state.screen, State.SCREENS.TITLE);
  store.startLevel(0, { timeLimit: 90, requiredStabilityTime: 2.5 });
  assert.strictEqual(store.state.screen, State.SCREENS.PLAYING);
  store.togglePause();
  assert.strictEqual(store.state.screen, State.SCREENS.PAUSED);
  store.openRules();
  assert.strictEqual(store.state.screen, State.SCREENS.RULES);
  store.closeRules();
  assert.strictEqual(store.state.screen, State.SCREENS.PAUSED);
  store.togglePause();
  assert.strictEqual(store.state.screen, State.SCREENS.PLAYING);
  store.recordMove();
  assert.strictEqual(store.state.moves, 1);
  store.completeLevel({ total: 1800 }, false);
  assert.strictEqual(store.state.screen, State.SCREENS.LEVEL_COMPLETE);
  assert.strictEqual(store.state.bestScore, 1800);
  store.failLevel('Timer expired');
  assert.strictEqual(store.state.screen, State.SCREENS.GAME_OVER);
});

test('Fluid spring-damper converges symmetrically and respects max offset', function () {
  const sim = Fluid.createFluidSimulation();
  sim.snapToDelta(0);
  for (let i = 0; i < 240; i++) {
    sim.update(1 / 60, 4.0);
  }
  const expected = 4.0 * Config.PHYSICS.fluidPixelsPerKpa;
  assert.ok(Math.abs(sim.state.leftOffset - expected) < 0.8, `Expected ~${expected}, got ${sim.state.leftOffset}`);
  assert.strictEqual(sim.state.leftOffset, -sim.state.rightOffset);

  sim.update(1 / 60, 50);
  for (let i = 0; i < 120; i++) sim.update(1 / 60, 50);
  assert.ok(Math.abs(sim.state.leftOffset) <= Config.PHYSICS.fluidMaxOffset);
});

test('Level 1 starts valid, unbalanced, and is solvable by BFS under all rules', function () {
  const lvl = Level1.createLevel1();
  assertValidInitialPlacement(lvl);
  const initialP = Pressure.calculatePressureState({
    baseA: lvl.baseA,
    baseB: lvl.baseB,
    tolerance: lvl.tolerance,
    rails: lvl.rails,
    nodes: Nodes.createNodes(lvl.nodes)
  });
  assert.strictEqual(initialP.isBalanced, false, 'Level 1 must not start balanced');
  assert.strictEqual(initialP.pressureA, 17);
  assert.strictEqual(initialP.pressureB, 9);
  assert.strictEqual(initialP.deltaP, 8);

  const solution = solveLevelBFS(lvl);
  assert.ok(solution.solved, `Level 1 should be solvable (explored ${solution.explored})`);
  assert.strictEqual(solution.moves.length, lvl.parMoves, 'Level 1 parMoves must match exact BFS optimal path');
  console.log(`        Level 1 shortest solution (${solution.moves.length} moves): ${solution.moves.join(' ; ')}`);
});

test('Level 2 starts valid with propagation active and is solvable by BFS', function () {
  const lvl = Level2.createLevel2();
  assertValidInitialPlacement(lvl);
  const initialP = Pressure.calculatePressureState({
    baseA: lvl.baseA,
    baseB: lvl.baseB,
    baseC: lvl.baseC,
    hasAux: lvl.hasAux,
    auxNeutral: lvl.auxNeutral,
    auxSafeMin: lvl.auxSafeMin,
    auxSafeMax: lvl.auxSafeMax,
    propagation: lvl.propagation,
    tolerance: lvl.tolerance,
    rails: lvl.rails,
    nodes: Nodes.createNodes(lvl.nodes)
  });
  assert.strictEqual(initialP.isBalanced, false);
  assert.strictEqual(initialP.pressureC, 12);
  assert.strictEqual(initialP.propA, 1);
  assert.strictEqual(initialP.propB, -1);
  assert.strictEqual(initialP.pressureA, 17);
  assert.strictEqual(initialP.pressureB, 6);
  assert.strictEqual(initialP.deltaP, 11);

  const propDesc = Pressure.describePropagation(initialP);
  assert.strictEqual(propDesc.active, true);
  assert.strictEqual(propDesc.safe, true);

  const solution = solveLevelBFS(lvl);
  assert.ok(solution.solved, `Level 2 should be solvable (explored ${solution.explored})`);
  assert.strictEqual(solution.moves.length, lvl.parMoves, 'Level 2 parMoves must match exact BFS optimal path');
  console.log(`        Level 2 shortest solution (${solution.moves.length} moves): ${solution.moves.join(' ; ')}`);
});

test('Rail occupancy and path blocking reject colliding moves', function () {
  const rail = Rails.createRail({
    id: 'r',
    y: 250,
    slots: [
      { target: 'A', weight: 1 },
      { target: 'none', weight: 0 },
      { target: 'none', weight: 0 },
      { target: 'B', weight: 1 }
    ]
  });
  const nodes = Nodes.createNodes([
    { id: 'a', value: 2, charge: '+', railId: 'r', slotIndex: 0 },
    { id: 'b', value: -2, charge: '-', railId: 'r', slotIndex: 2 }
  ]);
  const direct = Validation.validateMove({ node: nodes[0], rail, nodes, targetSlot: 2 });
  assert.strictEqual(direct.valid, false);
  assert.strictEqual(direct.code, 'occupied');

  const pathBlk = Validation.validateMove({ node: nodes[0], rail, nodes, targetSlot: 3 });
  assert.strictEqual(pathBlk.valid, false);
  assert.strictEqual(pathBlk.code, 'path_blocked');

  const adjOpposite = Validation.validateMove({ node: nodes[0], rail, nodes, targetSlot: 1 });
  assert.strictEqual(adjOpposite.valid, true, 'Opposite charges must be permitted adjacent');
});

test('Identical-charge collision and adjacency repulsion are enforced', function () {
  const rail = Rails.createRail({
    id: 'r',
    y: 250,
    slots: [
      { target: 'A', weight: 1 },
      { target: 'none', weight: 0 },
      { target: 'none', weight: 0 },
      { target: 'B', weight: 1 }
    ]
  });
  const nodes = Nodes.createNodes([
    { id: 'p1', value: 3, charge: '+', railId: 'r', slotIndex: 0 },
    { id: 'p2', value: 2, charge: '+', railId: 'r', slotIndex: 2 }
  ]);

  const adjSame = Validation.validateMove({ node: nodes[0], rail, nodes, targetSlot: 1 });
  assert.strictEqual(adjSame.valid, false);
  assert.strictEqual(adjSame.code, 'same_charge_repulsion');

  const crossSame = Validation.validateMove({ node: nodes[0], rail, nodes, targetSlot: 3 });
  assert.strictEqual(crossSame.valid, false);
  assert.strictEqual(crossSame.code, 'same_charge_collision');
});

test('Calcifying tide barriers cycle phases, block moves, and eject trapped nodes', function () {
  const rail = Rails.createRail({
    id: 'mid',
    y: 350,
    slots: [
      { target: 'A', weight: 1 },
      { target: 'C', weight: 1 },
      { target: 'B', weight: 1 }
    ]
  });
  const barriers = Barriers.createBarriers([
    {
      id: 'b1',
      railId: 'mid',
      slotIndex: 1,
      clearDuration: 2,
      warnDuration: 1,
      activeDuration: 2,
      phaseOffset: 0
    }
  ]);
  const nodes = Nodes.createNodes([
    { id: 'n1', value: 2, charge: '+', railId: 'mid', slotIndex: 1 }
  ]);

  assert.strictEqual(barriers[0].phase, 'clear');
  let e1 = [];
  for (let i = 0; i < 22; i++) {
    e1 = e1.concat(Barriers.updateBarriers(barriers, 0.1));
  }
  assert.strictEqual(barriers[0].phase, 'warning');
  assert.ok(e1.some(function (ev) { return ev.type === 'warning'; }));

  let e2 = [];
  for (let i = 0; i < 10; i++) {
    e2 = e2.concat(Barriers.updateBarriers(barriers, 0.1));
  }
  assert.strictEqual(barriers[0].phase, 'active');
  assert.ok(e2.some(function (ev) { return ev.type === 'activated'; }));

  const impacts = Barriers.resolveBarrierImpacts(e2, nodes, [rail], barriers);
  assert.strictEqual(impacts.length, 1);
  assert.notStrictEqual(nodes[0].slotIndex, 1, 'Trapped node must be ejected out of active barrier');

  const blocked = Validation.validateMove({
    node: nodes[0],
    rail,
    nodes,
    barriers,
    targetSlot: nodes[0].slotIndex === 0 ? 2 : 0
  });
  assert.strictEqual(blocked.valid, false);
  assert.strictEqual(blocked.code, 'barrier_blocked');
});

test('Win, overpressure, timer expiry, hull loss, and scoring behave accurately', function () {
  // Win condition
  const winState = {
    elapsedTime: 0,
    timeRemaining: 60,
    stabilityTime: 0,
    requiredStabilityTime: 2.0,
    overloadMeter: 0,
    integrity: 100
  };
  let res = null;
  for (let i = 0; i < 25; i++) {
    res = Rules.stepLevelConditions(winState, { isBalanced: true, isOverload: false }, 0.1);
    if (res.outcome === 'win') break;
  }
  assert.strictEqual(res.outcome, 'win');

  // Aux C out of safe band prevents Level 2 win even if isBalanced flag passed true
  const auxFailState = {
    elapsedTime: 0,
    timeRemaining: 60,
    stabilityTime: 0,
    requiredStabilityTime: 2.0,
    overloadMeter: 0,
    integrity: 100
  };
  res = Rules.stepLevelConditions(
    auxFailState,
    { isBalanced: true, hasAux: true, auxInSafeBand: false, isOverload: false },
    0.5
  );
  assert.strictEqual(res.outcome, 'playing');
  assert.strictEqual(auxFailState.stabilityTime, 0);

  // Overpressure loss
  const ovState = {
    elapsedTime: 0,
    timeRemaining: 60,
    stabilityTime: 0,
    requiredStabilityTime: 2.5,
    overloadMeter: 99,
    integrity: 100
  };
  res = Rules.stepLevelConditions(ovState, { isBalanced: false, isOverload: true }, 0.1);
  assert.strictEqual(res.outcome, 'lose');

  // Hull depletion loss
  const hullState = {
    elapsedTime: 0,
    timeRemaining: 60,
    stabilityTime: 0,
    requiredStabilityTime: 2.5,
    overloadMeter: 0,
    integrity: 0
  };
  res = Rules.stepLevelConditions(hullState, { isBalanced: true, isOverload: false }, 0.1);
  assert.strictEqual(res.outcome, 'lose');

  // Scoring breakdown
  const score = Rules.calculateScoreBreakdown({
    levelIndex: 1,
    moves: 5,
    parMoves: 5,
    timeRemaining: 50,
    integrity: 100,
    hasBarriers: true
  });
  assert.strictEqual(score.total, 1600 + 600 + 500 + 500);
});

test('All JS source files parse cleanly and index.html references existing scripts', function () {
  const rootDir = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const scriptRegex = /<script\s+src="([^"]+)"\s*><\/script>/g;
  let match;
  const referenced = [];
  while ((match = scriptRegex.exec(html)) !== null) {
    referenced.push(match[1]);
    const full = path.join(rootDir, match[1]);
    assert.ok(fs.existsSync(full), `Missing script referenced by index.html: ${match[1]}`);
    const code = fs.readFileSync(full, 'utf8');
    new vm.Script(code, { filename: match[1] });
  }
  assert.ok(referenced.length >= 16, `Expected >= 16 scripts, found ${referenced.length}`);
  assert.strictEqual(referenced[referenced.length - 1], 'js/main.js', 'js/main.js must load last');
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) {
  process.exit(1);
}
