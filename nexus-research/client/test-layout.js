// Unit test for force-directed layout with relaxation and collision constraints
import assert from 'assert';

function computeForceLayout({ nodes, edges, width, height, nodeRadius = 10 }) {
  if (!nodes.length) return [];
  const N = nodes.length;

  const minGap = 18; // > 16px
  const minSpacing = nodeRadius * 2 + minGap;
  const areaNeeded = N * (minSpacing * 1.6) * (minSpacing * 1.6);
  const currentArea = width * height;
  const scale = areaNeeded > currentArea ? Math.sqrt(areaNeeded / currentArea) : 1;

  const layoutW = Math.max(width, width * scale);
  const layoutH = Math.max(height, height * scale);
  const cx = layoutW / 2;
  const cy = layoutH / 2;

  if (N === 1) {
    return {
      positions: [{ ...nodes[0], x: cx, y: cy }],
      layoutWidth: layoutW,
      layoutHeight: layoutH,
    };
  }

  // Deterministic seeding based on golden angle spiral
  const GOLDEN_ANGLE = 2.399963229728653;
  const positions = nodes.map((node, i) => {
    const angle = i * GOLDEN_ANGLE;
    const r = Math.min(layoutW, layoutH) * 0.38 * Math.sqrt((i + 1) / N);
    return {
      ...node,
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      vx: 0,
      vy: 0,
    };
  });

  const nodeMap = new Map();
  positions.forEach((p) => nodeMap.set(p.id, p));

  const k = Math.sqrt((layoutW * layoutH) / N) * 0.9;
  const colRadius = nodeRadius * 2 + minGap + 4;
  const iterations = 300;

  for (let iter = 0; iter < iterations; iter++) {
    const temp = (1 - iter / iterations) * 0.3 + 0.04;

    // 1. Repulsion
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const dx = positions[i].x - positions[j].x;
        const dy = positions[i].y - positions[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        let force = (k * k) / (dist * dist);
        if (dist < colRadius) {
          const overlap = colRadius - dist;
          force += overlap * overlap * 3;
        }

        const fx = (dx / dist) * Math.min(force, 70);
        const fy = (dy / dist) * Math.min(force, 70);
        positions[i].vx += fx;
        positions[i].vy += fy;
        positions[j].vx -= fx;
        positions[j].vy -= fy;
      }
    }

    // 2. Attraction along edges
    edges.forEach((edge) => {
      const source = nodeMap.get(edge.from);
      const target = nodeMap.get(edge.to);
      if (source && target) {
        const dx = target.x - source.x;
        const dy = target.y - source.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        if (dist > colRadius) {
          const force = (dist * dist) / (k * 1.4);
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          source.vx += fx;
          source.vy += fy;
          target.vx -= fx;
          target.vy -= fy;
        }
      }
    });

    // 3. Centering
    for (let i = 0; i < N; i++) {
      const p = positions[i];
      p.vx += (cx - p.x) * 0.02;
      p.vy += (cy - p.y) * 0.02;

      const padding = nodeRadius + 16;
      p.x = Math.max(padding, Math.min(layoutW - padding, p.x + p.vx * temp));
      p.y = Math.max(padding, Math.min(layoutH - padding, p.y + p.vy * temp));
      p.vx *= 0.6;
      p.vy *= 0.6;
    }
  }

  // 4. Exact collision resolution constraint passes to guarantee >= 16px gap
  const requiredDist = nodeRadius * 2 + 16.5; // strictly > 16px gap
  for (let pass = 0; pass < 8; pass++) {
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const dx = positions[i].x - positions[j].x;
        const dy = positions[i].y - positions[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 0.001;
        if (dist < requiredDist) {
          const overlap = (requiredDist - dist) / 2;
          const nx = dx / dist;
          const ny = dy / dist;
          positions[i].x += nx * overlap;
          positions[i].y += ny * overlap;
          positions[j].x -= nx * overlap;
          positions[j].y -= ny * overlap;
        }
      }
    }
  }

  return {
    positions,
    layoutWidth: layoutW,
    layoutHeight: layoutH,
  };
}

// Test with 16 nodes
const testNodes = Array.from({ length: 16 }, (_, i) => ({
  id: `n-${i}`,
  label: `Paper Title ${i + 1}`,
  status: i % 4 === 0 ? 'verified' : i % 4 === 1 ? 'unknown' : i % 4 === 2 ? 'retracted' : 'pending',
}));
const testEdges = [];
for (let i = 1; i < 16; i++) {
  testEdges.push({ from: testNodes[0].id, to: testNodes[i].id });
  if (i % 2 === 0) testEdges.push({ from: testNodes[i - 1].id, to: testNodes[i].id });
}

console.log('Testing force layout with constraint passes...');
const res1 = computeForceLayout({ nodes: testNodes, edges: testEdges, width: 320, height: 200, nodeRadius: 10 });
const res2 = computeForceLayout({ nodes: testNodes, edges: testEdges, width: 320, height: 200, nodeRadius: 10 });

// Test determinism
assert.strictEqual(res1.positions[0].x, res2.positions[0].x, 'Layout must be 100% deterministic');
assert.strictEqual(res1.positions[0].y, res2.positions[0].y, 'Layout must be 100% deterministic');
console.log('✓ Deterministic layout passed!');

// Test collision avoidance
let minDistance = Infinity;
for (let i = 0; i < res1.positions.length; i++) {
  for (let j = i + 1; j < res1.positions.length; j++) {
    const dx = res1.positions[i].x - res1.positions[j].x;
    const dy = res1.positions[i].y - res1.positions[j].y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < minDistance) minDistance = dist;
  }
}
const minGap = minDistance - 20; // 2 * radius = 20
console.log(`Min distance: ${minDistance.toFixed(2)}px, gap between node edges: ${minGap.toFixed(2)}px (required >= 16px)`);
assert(minGap >= 16, 'Gap between node edges must be at least 16px');
console.log('✓ Minimum 16px gap guaranteed!');
