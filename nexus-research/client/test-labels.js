import assert from 'assert';

function computeVisibleLabels(nodes, selectedNodeId = null, hoveredNodeId = null) {
  const N = nodes.length;
  // Rule 1b:
  // If <= 12 nodes: candidate labels = all nodes (shortened to 24 chars + ellipsis)
  // If > 12 nodes: candidate labels = only selected, hovered, retracted, unknown
  const candidates = [];

  nodes.forEach((node) => {
    const isSelected = selectedNodeId === node.id;
    const isHovered = hoveredNodeId === node.id;
    const isSpecialStatus = node.status === 'retracted' || node.status === 'unknown';

    if (N <= 12 || isSelected || isHovered || isSpecialStatus) {
      let priority = 1;
      if (node.status === 'verified') priority = 2;
      if (node.status === 'unknown') priority = 3;
      if (node.status === 'retracted') priority = 4;
      if (isSelected) priority = 5;
      if (isHovered) priority = 6;

      const rawLabel = node.label || node.title || `Node ${node.id}`;
      const text = rawLabel.length > 24 ? rawLabel.slice(0, 24) + '…' : rawLabel;

      // Approximate text width: matches NetworkGraph.jsx (5.8px per char + 6px padding)
      const approxWidth = text.length * 5.8 + 6;
      const x1 = node.x - approxWidth / 2;
      const x2 = node.x + approxWidth / 2;
      const y1 = node.y + (node.r || 10) + 2;
      const y2 = y1 + 14;

      candidates.push({
        nodeId: node.id,
        text,
        priority,
        box: { x1, y1, x2, y2 },
      });
    }
  });

  // Sort candidate labels by priority descending
  candidates.sort((a, b) => b.priority - a.priority);

  const accepted = [];
  const acceptedBoxes = [];

  function overlaps(b1, b2) {
    return !(b1.x2 < b2.x1 || b1.x1 > b2.x2 || b1.y2 < b2.y1 || b1.y1 > b2.y2);
  }

  candidates.forEach((cand) => {
    const hasCollision = acceptedBoxes.some((box) => overlaps(cand.box, box));
    if (!hasCollision) {
      accepted.push(cand);
      acceptedBoxes.push(cand.box);
    }
  });

  return new Set(accepted.map((a) => a.nodeId));
}

// Test case 1: <= 12 nodes
const smallNodes = Array.from({ length: 10 }, (_, i) => ({
  id: `n-${i}`,
  x: i * 60,
  y: 100,
  r: 10,
  label: `Paper ${i}`,
  status: 'verified',
}));
const smallVisible = computeVisibleLabels(smallNodes);
assert(smallVisible.size === 10, 'All 10 nodes should have visible labels when non-overlapping');
console.log('✓ Small node set label visibility passed!');

// Test case 2: > 12 nodes (15 nodes)
const largeNodes = Array.from({ length: 15 }, (_, i) => ({
  id: `n-${i}`,
  x: (i % 5) * 50,
  y: Math.floor(i / 5) * 50,
  r: 10,
  label: `Paper ${i}`,
  status: i === 0 ? 'retracted' : i === 1 ? 'unknown' : 'verified',
}));
const largeVisible = computeVisibleLabels(largeNodes, 'n-3', null);
assert(largeVisible.has('n-0'), 'Retracted node must have visible label');
assert(largeVisible.has('n-1'), 'Unknown node must have visible label');
assert(largeVisible.has('n-3'), 'Selected node must have visible label');
assert(!largeVisible.has('n-2'), 'Verified non-selected node must not show label when > 12 nodes');
console.log('✓ Large node set priority filtering passed!');

// Test case 3: Overlapping labels (higher priority wins)
const overlappingNodes = [
  { id: 'p1', x: 100, y: 100, r: 10, label: 'Low priority verified', status: 'verified' },
  { id: 'p2', x: 102, y: 100, r: 10, label: 'High priority retracted', status: 'retracted' },
];
const overlapVisible = computeVisibleLabels(overlappingNodes);
assert(overlapVisible.has('p2'), 'Higher priority retracted label must be visible');
assert(!overlapVisible.has('p1'), 'Lower priority verified label must be hidden due to overlap');
console.log('✓ Overlap collision resolution passed!');
