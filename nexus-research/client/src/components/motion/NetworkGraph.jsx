import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Maximize2,
  X,
  ZoomIn,
  ZoomOut,
  Scan,
  RotateCcw,
  Pin,
  PinOff,
  Search,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  Layers,
  Sparkles,
  BookOpen,
  Info,
} from 'lucide-react';
import { useAppReducedMotion } from '../../hooks/useAppReducedMotion';
import { StatusPill } from '../ui/StatusPill';

/**
 * Deterministic force-directed layout generator (300 iterations).
 * Includes:
 * 1. Repulsion between all node pairs
 * 2. Link attraction along edges pulling connected nodes
 * 3. Collision radius = nodeRadius * 2 + gap + label space
 * 4. Weak centering force
 * 5. Hard relaxation constraint passes to guarantee >= 16px gap between node edges
 */
function computeDeterministicLayout({
  nodes,
  edges,
  width,
  height,
  nodeRadius = 12,
  pinnedPositions = {},
}) {
  if (!nodes || nodes.length === 0) {
    return { positions: [], layoutWidth: width, layoutHeight: height };
  }

  const N = nodes.length;
  const minGap = 18; // strictly > 16px gap between node edges
  const minSpacing = nodeRadius * 2 + minGap;

  // Scale virtual layout dimensions based on node count so nodes never crowd
  const areaNeeded = N * (minSpacing * 1.6) * (minSpacing * 1.6);
  const currentArea = width * height;
  const scale = areaNeeded > currentArea ? Math.sqrt(areaNeeded / currentArea) : 1;

  const layoutW = Math.max(width, Math.round(width * scale));
  const layoutH = Math.max(height, Math.round(height * scale));
  const cx = layoutW / 2;
  const cy = layoutH / 2;

  if (N === 1) {
    const single = nodes[0];
    const pinned = pinnedPositions[single.id];
    return {
      positions: [{ ...single, x: pinned ? pinned.x : cx, y: pinned ? pinned.y : cy }],
      layoutWidth: layoutW,
      layoutHeight: layoutH,
    };
  }

  // Deterministic seeding based on golden angle spiral (strictly NO Math.random)
  const GOLDEN_ANGLE = 2.399963229728653;
  const positions = nodes.map((node, i) => {
    const pinned = pinnedPositions[node.id];
    if (pinned) {
      return { ...node, x: pinned.x, y: pinned.y, vx: 0, vy: 0, isPinned: true };
    }
    const angle = i * GOLDEN_ANGLE;
    const r = Math.min(layoutW, layoutH) * 0.38 * Math.sqrt((i + 1) / N);
    return {
      ...node,
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      vx: 0,
      vy: 0,
      isPinned: false,
    };
  });

  const nodeMap = new Map();
  positions.forEach((p) => nodeMap.set(p.id, p));

  const k = Math.sqrt((layoutW * layoutH) / N) * 0.9;
  const colRadius = nodeRadius * 2 + minGap + 4;
  const iterations = 300;

  for (let iter = 0; iter < iterations; iter++) {
    const temp = (1 - iter / iterations) * 0.28 + 0.03;

    // 1. Repulsion between all pairs
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const dx = positions[i].x - positions[j].x;
        const dy = positions[i].y - positions[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        let force = (k * k) / (dist * dist);
        if (dist < colRadius) {
          const overlap = colRadius - dist;
          force += overlap * overlap * 2.8;
        }

        const fx = (dx / dist) * Math.min(force, 70);
        const fy = (dy / dist) * Math.min(force, 70);

        if (!positions[i].isPinned) {
          positions[i].vx += fx;
          positions[i].vy += fy;
        }
        if (!positions[j].isPinned) {
          positions[j].vx -= fx;
          positions[j].vy -= fy;
        }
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
          const force = (dist * dist) / (k * 1.35);
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          if (!source.isPinned) {
            source.vx += fx;
            source.vy += fy;
          }
          if (!target.isPinned) {
            target.vx -= fx;
            target.vy -= fy;
          }
        }
      }
    });

    // 3. Centering force & update
    for (let i = 0; i < N; i++) {
      const p = positions[i];
      if (p.isPinned) continue;

      p.vx += (cx - p.x) * 0.02;
      p.vy += (cy - p.y) * 0.02;

      const padding = nodeRadius + 18;
      p.x = Math.max(padding, Math.min(layoutW - padding, p.x + p.vx * temp));
      p.y = Math.max(padding, Math.min(layoutH - padding, p.y + p.vy * temp));
      p.vx *= 0.6;
      p.vy *= 0.6;
    }
  }

  // 4. Collision resolution constraint passes to guarantee >= 16px gap
  const requiredDist = nodeRadius * 2 + 16.5;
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
          if (!positions[i].isPinned) {
            positions[i].x += nx * overlap;
            positions[i].y += ny * overlap;
          }
          if (!positions[j].isPinned) {
            positions[j].x -= nx * overlap;
            positions[j].y -= ny * overlap;
          }
        }
      }
    }
  }

  return { positions, layoutWidth: layoutW, layoutHeight: layoutH };
}

/**
 * Calculates label visibility based on priority and overlap collision detection.
 */
function computeVisibleLabels(nodes, selectedNodeId = null, hoveredNodeId = null, nodeRadius = 12) {
  const N = nodes.length;
  const candidates = [];

  nodes.forEach((node) => {
    const isSelected = selectedNodeId === node.id;
    const isHovered = hoveredNodeId === node.id;
    const isSpecialStatus = node.status === 'retracted' || node.status === 'unknown';

    // Rule 1b: Show labels if <= 12 nodes, OR if selected, hovered, retracted, or unknown
    if (N <= 12 || isSelected || isHovered || isSpecialStatus) {
      let priority = 1;
      if (node.status === 'verified') priority = 2;
      if (node.status === 'unknown') priority = 3;
      if (node.status === 'retracted') priority = 4;
      if (isSelected) priority = 5;
      if (isHovered) priority = 6;

      const rawLabel = node.label || node.title || `Node ${node.id}`;
      const text = rawLabel.length > 24 ? rawLabel.slice(0, 24) + '…' : rawLabel;

      const approxWidth = text.length * 5.8 + 6;
      const x1 = node.x - approxWidth / 2;
      const x2 = node.x + approxWidth / 2;
      const y1 = node.y + nodeRadius + 3;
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

  const accepted = new Map();
  const acceptedBoxes = [];

  function overlaps(b1, b2) {
    return !(b1.x2 < b2.x1 || b1.x1 > b2.x2 || b1.y2 < b2.y1 || b1.y1 > b2.y2);
  }

  candidates.forEach((cand) => {
    const hasCollision = acceptedBoxes.some((box) => overlaps(cand.box, box));
    if (!hasCollision) {
      accepted.set(cand.nodeId, cand.text);
      acceptedBoxes.push(cand.box);
    }
  });

  return accepted;
}

/**
 * Returns color tokens based on status.
 */
function getNodeColors(status) {
  switch (status) {
    case 'active':
      return {
        fill: 'var(--color-accent-wash)',
        stroke: 'var(--color-accent)',
        centerDotColor: 'var(--color-accent)',
        statusLabel: 'Active',
      };
    case 'verified':
      return {
        fill: 'var(--color-success-wash)',
        stroke: 'var(--color-success)',
        centerDotColor: 'var(--color-success)',
        statusLabel: 'Verified',
      };
    case 'unknown':
      return {
        fill: 'var(--color-warning-wash)',
        stroke: 'var(--color-warning)',
        centerDotColor: 'var(--color-warning)',
        statusLabel: 'Unknown',
      };
    case 'retracted':
      return {
        fill: 'var(--color-danger-wash)',
        stroke: 'var(--color-danger)',
        centerDotColor: 'var(--color-danger)',
        statusLabel: 'Retracted',
      };
    case 'pending':
    default:
      return {
        fill: 'var(--color-surface)',
        stroke: 'var(--color-rule-strong)',
        centerDotColor: null,
        statusLabel: 'Pending',
      };
  }
}

/**
 * NetworkGraph
 * Interactive network graph component with compact view and expanded window modal.
 */
export function NetworkGraph({
  nodes = [],
  edges = [],
  variant = 'panel', // 'hero' | 'panel' | 'compact'
  playing = true,
  highlightedNodeId = null,
  onNodeHover = null,
  className = '',
  // Extended props
  selectedNodeId = null,
  onNodeSelect = null,
  isMock = false,
  totalSourcesCount = null,
  onShowInSourceList = null,
}) {
  const containerRef = useRef(null);
  const expandTriggerRef = useRef(null);
  const [isVisible, setIsVisible] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(true);
  const [hoveredNode, setHoveredNode] = useState(null);
  const [focusedNode, setFocusedNode] = useState(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [internalSelectedId, setInternalSelectedId] = useState(null);

  const activeSelectedId = selectedNodeId !== null ? selectedNodeId : internalSelectedId;
  const prefersReduced = useAppReducedMotion();

  // Visibility & Intersection Observer
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabVisible(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.1 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      observer.disconnect();
    };
  }, []);

  // Pause animation when offscreen, background tab, or reduced motion
  const shouldAnimate = playing && isVisible && isTabVisible && !prefersReduced && !isExpanded;

  // Dimensions based on variant
  const { width, height, nodeRadius } = useMemo(() => {
    switch (variant) {
      case 'hero':
        return { width: 440, height: 260, nodeRadius: 16 };
      case 'compact':
        return { width: 240, height: 160, nodeRadius: 10 };
      case 'panel':
      default:
        return { width: 340, height: 210, nodeRadius: 13 };
    }
  }, [variant]);

  // Cap at 40 nodes and 80 edges for performance
  const safeNodes = useMemo(() => nodes.slice(0, 40), [nodes]);
  const safeEdges = useMemo(() => edges.slice(0, 80), [edges]);

  // Layout cache key: only recompute when node IDs or edges change
  const layoutKey = useMemo(() => {
    const nKey = safeNodes.map((n) => n.id).sort().join(',');
    const eKey = safeEdges.map((e) => `${e.from}->${e.to}`).sort().join(',');
    return `${nKey}|${eKey}|${width}|${height}|${nodeRadius}`;
  }, [safeNodes, safeEdges, width, height, nodeRadius]);

  const { layoutNodes, layoutBounds, viewBoxString } = useMemo(() => {
    const { positions, layoutWidth, layoutHeight } = computeDeterministicLayout({
      nodes: safeNodes,
      edges: safeEdges,
      width,
      height,
      nodeRadius,
    });

    if (positions.length === 0) {
      return {
        layoutNodes: [],
        layoutBounds: { minX: 0, minY: 0, maxX: width, maxY: height },
        viewBoxString: `0 0 ${width} ${height}`,
      };
    }

    // Dynamic viewBox calculation: scale to bounding box of nodes so graph fills >= 60%
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    positions.forEach((p) => {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    });

    const pad = nodeRadius + 22;
    const boxW = Math.max(maxX - minX + pad * 2, width * 0.7);
    const boxH = Math.max(maxY - minY + pad * 2, height * 0.7);
    const boxX = (minX + maxX) / 2 - boxW / 2;
    const boxY = (minY + maxY) / 2 - boxH / 2;

    return {
      layoutNodes: positions,
      layoutBounds: { minX, minY, maxX, maxY },
      viewBoxString: `${boxX} ${boxY} ${boxW} ${boxH}`,
    };
  }, [layoutKey, safeNodes, safeEdges, width, height, nodeRadius]);

  const nodePositionMap = useMemo(() => {
    const map = new Map();
    layoutNodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [layoutNodes]);

  // Compute visible labels with priority and collision avoidance
  const visibleLabelMap = useMemo(() => {
    return computeVisibleLabels(layoutNodes, activeSelectedId, hoveredNode?.id, nodeRadius);
  }, [layoutNodes, activeSelectedId, hoveredNode, nodeRadius]);

  // Handle node selection
  const handleSelectNode = useCallback(
    (node) => {
      setInternalSelectedId(node.id);
      if (onNodeSelect) {
        onNodeSelect(node.id, node);
      }
    },
    [onNodeSelect]
  );

  // Active tooltip node
  const activeTooltipNode = hoveredNode || focusedNode;

  // Accessible summary text
  const summaryText = useMemo(() => {
    const verified = safeNodes.filter((n) => n.status === 'verified').length;
    const unknown = safeNodes.filter((n) => n.status === 'unknown').length;
    const retracted = safeNodes.filter((n) => n.status === 'retracted').length;
    return `Interactive citation graph with ${safeNodes.length} nodes and ${safeEdges.length} connections. ${verified} verified, ${unknown} unknown, ${retracted} retracted. Double-click or press Enter to expand.`;
  }, [safeNodes, safeEdges]);

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="region"
      aria-label="Citation and literature network graph. Press Enter to expand."
      onKeyDown={(e) => {
        if (e.key === 'Enter' && e.target === containerRef.current) {
          setIsExpanded(true);
        }
      }}
      onDoubleClick={(e) => {
        // Double clicking empty space opens expanded view
        if (e.target === containerRef.current || e.target.tagName === 'svg') {
          setIsExpanded(true);
        }
      }}
      className={`relative select-none outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-card group ${className}`}
      style={{ width: '100%', maxWidth: width, height }}
    >
      {/* 1. Expand graph icon button */}
      <button
        ref={expandTriggerRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsExpanded(true);
        }}
        aria-label="Open graph in a larger view"
        title="Open graph in a larger view"
        className="absolute top-2 right-2 p-1.5 rounded-md bg-surface/90 hover:bg-wash border border-rule hover:border-rule-strong text-muted hover:text-ink transition z-20 shadow-xs focus:outline-none focus:ring-2 focus:ring-accent"
      >
        <Maximize2 size={13} />
      </button>

      {/* 2. SVG Network Graph */}
      <svg
        viewBox={viewBoxString}
        className="w-full h-full overflow-visible"
        role="img"
        aria-label="Citation and literature network graph"
      >
        <desc>{summaryText}</desc>

        {/* 2a. EDGES */}
        <g className="edges">
          {safeEdges.map((edge, idx) => {
            const source = nodePositionMap.get(edge.from);
            const target = nodePositionMap.get(edge.to);
            if (!source || !target) return null;

            const isConnectedToSelected =
              activeSelectedId && (edge.from === activeSelectedId || edge.to === activeSelectedId);
            const isDimmed = activeSelectedId && !isConnectedToSelected;
            const isActivePath =
              source.status === 'active' || target.status === 'active' || edge.active;

            return (
              <g key={`edge-${edge.from}-${edge.to}-${idx}`}>
                <line
                  x1={source.x}
                  y1={source.y}
                  x2={target.x}
                  y2={target.y}
                  stroke={isConnectedToSelected ? 'var(--color-accent)' : 'var(--color-rule-strong)'}
                  strokeWidth={isConnectedToSelected ? 2.2 : 1.2}
                  strokeOpacity={isDimmed ? 0.25 : isConnectedToSelected ? 0.95 : 0.65}
                />
                {isActivePath && shouldAnimate && !isDimmed && (
                  <motion.line
                    x1={source.x}
                    y1={source.y}
                    x2={target.x}
                    y2={target.y}
                    stroke="var(--color-accent)"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                    initial={{ strokeDashoffset: 16 }}
                    animate={{ strokeDashoffset: 0 }}
                    transition={{
                      repeat: Infinity,
                      duration: 1.2,
                      ease: 'linear',
                    }}
                  />
                )}
              </g>
            );
          })}
        </g>

        {/* 2b. NODES */}
        <g className="nodes">
          {layoutNodes.map((node, i) => {
            const isSelected = activeSelectedId === node.id;
            const isHovered = hoveredNode?.id === node.id;
            const isHighlighted = isSelected || isHovered || highlightedNodeId === node.id;
            const isDimmed = activeSelectedId && !isSelected && !isHovered;
            const r = nodeRadius;

            const { fill, stroke, centerDotColor } = getNodeColors(node.status);
            const labelText = visibleLabelMap.get(node.id);

            // Ambient drift only for compact / hero view, disabled in reduced motion
            const driftX = shouldAnimate ? [(i % 2 === 0 ? 2 : -2), 0, (i % 2 === 0 ? 2 : -2)] : 0;
            const driftY = shouldAnimate ? [(i % 3 === 0 ? -2 : 2), 0, (i % 3 === 0 ? -2 : 2)] : 0;
            const driftDuration = 8 + (i % 5) * 1.2;

            return (
              <g
                key={node.id}
                tabIndex={0}
                role="button"
                aria-label={`${node.title || node.label || 'Publication'}: ${node.status || 'pending'}`}
                className="cursor-pointer focus:outline-none"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSelectNode(node);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectNode(node);
                  }
                }}
                onMouseEnter={() => {
                  setHoveredNode(node);
                  if (onNodeHover) onNodeHover(node.id, true);
                }}
                onMouseLeave={() => {
                  setHoveredNode(null);
                  if (onNodeHover) onNodeHover(node.id, false);
                }}
                onFocus={() => setFocusedNode(node)}
                onBlur={() => setFocusedNode(null)}
                style={{ opacity: isDimmed ? 0.35 : 1 }}
              >
                {/* 2px accent selection ring */}
                {isSelected && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={r + 4}
                    fill="none"
                    stroke="var(--color-accent)"
                    strokeWidth="2"
                  />
                )}

                {/* Node Outer Circle */}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={r}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={node.status === 'retracted' ? 2.5 : isHighlighted ? 2 : 1.5}
                />

                {/* Status Center Dot */}
                {centerDotColor && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={r * 0.35}
                    fill={centerDotColor}
                  />
                )}

                {/* Node Label with 2px surface halo */}
                {labelText && (
                  <g className="node-label">
                    <text
                      x={node.x}
                      y={node.y + r + 13}
                      textAnchor="middle"
                      stroke="var(--color-surface)"
                      strokeWidth="3.5"
                      strokeLinejoin="round"
                      fill="none"
                      className="text-[10px] font-sans font-medium select-none pointer-events-none"
                    >
                      {labelText}
                    </text>
                    <text
                      x={node.x}
                      y={node.y + r + 13}
                      textAnchor="middle"
                      fill="var(--color-ink)"
                      className="text-[10px] font-sans font-medium select-none pointer-events-none"
                    >
                      {labelText}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {/* 3. Small "Showing N of M sources" caption when filtered */}
      {totalSourcesCount && safeNodes.length < totalSourcesCount && (
        <div className="absolute bottom-1.5 left-2 text-[10px] text-muted font-medium bg-surface/80 px-2 py-0.5 rounded-pill border border-rule pointer-events-none">
          Showing {safeNodes.length} of {totalSourcesCount} sources
        </div>
      )}

      {/* 4. Tooltip (Surface card with hairline border) */}
      {activeTooltipNode && (
        <div
          className="absolute z-30 pointer-events-none px-3 py-2 rounded-card bg-surface border border-rule shadow-md text-xs transition-opacity duration-150"
          style={{
            left: `${Math.min(width - 150, Math.max(10, activeTooltipNode.x - 70))}px`,
            top: `${Math.max(10, activeTooltipNode.y - 60)}px`,
          }}
        >
          <div className="font-semibold text-ink leading-tight truncate max-w-[180px]">
            {activeTooltipNode.title || activeTooltipNode.label || `Node ${activeTooltipNode.id}`}
          </div>
          <div className="text-[11px] text-muted capitalize flex items-center gap-1.5 mt-0.5">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                activeTooltipNode.status === 'verified'
                  ? 'bg-success'
                  : activeTooltipNode.status === 'active'
                  ? 'bg-accent'
                  : activeTooltipNode.status === 'unknown'
                  ? 'bg-warning'
                  : activeTooltipNode.status === 'retracted'
                  ? 'bg-danger'
                  : 'bg-rule-strong'
              }`}
            />
            <span>Status: {activeTooltipNode.status || 'pending'}</span>
          </div>
        </div>
      )}

      {/* 5. Expanded Graph Window Modal */}
      {isExpanded &&
        createPortal(
          <ExpandedGraphModal
            nodes={safeNodes}
            edges={safeEdges}
            isMock={isMock}
            initialSelectedId={activeSelectedId}
            onSelectNode={handleSelectNode}
            onShowInSourceList={onShowInSourceList}
            onClose={() => {
              setIsExpanded(false);
              setTimeout(() => {
                expandTriggerRef.current?.focus();
              }, 50);
            }}
          />,
          document.body
        )}
    </div>
  );
}

/**
 * ExpandedGraphModal
 * Dialog with pan, zoom, drag nodes, pinning, search/filter, and detail inspection.
 */
function ExpandedGraphModal({
  nodes,
  edges,
  isMock,
  initialSelectedId,
  onSelectNode,
  onShowInSourceList,
  onClose,
}) {
  const modalRef = useRef(null);
  const canvasRef = useRef(null);
  const liveRegionRef = useRef(null);

  // Layout & Pinning state
  const [pinnedPositions, setPinnedPositions] = useState({});
  const [layoutTrigger, setLayoutTrigger] = useState(0);

  // Selection & Hover
  const [selectedNodeId, setSelectedNodeId] = useState(initialSelectedId);
  const [hoveredNode, setHoveredNode] = useState(null);
  const [showDetailPanel, setShowDetailPanel] = useState(true);

  // Pan & Zoom state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const startPanRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  // Node Dragging state
  const [draggedNodeId, setDraggedNodeId] = useState(null);
  const dragStartRef = useRef({
    startX: 0,
    startY: 0,
    nodeX: 0,
    nodeY: 0,
    hasMoved: false,
  });

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showClusters, setShowClusters] = useState(false);
  const [showLegend, setShowLegend] = useState(true);

  const prefersReduced = useAppReducedMotion();

  // Compute Layout for Expanded View (fixed 300 iterations)
  const nodeRadius = 16;
  const canvasWidth = 1000;
  const canvasHeight = 650;

  const { layoutPositions, nodeMap } = useMemo(() => {
    const { positions } = computeDeterministicLayout({
      nodes,
      edges,
      width: canvasWidth,
      height: canvasHeight,
      nodeRadius,
      pinnedPositions,
    });

    const map = new Map();
    positions.forEach((p) => map.set(p.id, p));
    return { layoutPositions: positions, nodeMap: map };
  }, [nodes, edges, pinnedPositions, layoutTrigger]);

  // Selected node object
  const selectedNode = useMemo(() => {
    return layoutPositions.find((n) => n.id === selectedNodeId) || null;
  }, [layoutPositions, selectedNodeId]);

  // Connected nodes for the selected node
  const relatedConnectedNodes = useMemo(() => {
    if (!selectedNodeId) return [];
    const connectedIds = new Set();
    edges.forEach((e) => {
      if (e.from === selectedNodeId) connectedIds.add(e.to);
      if (e.to === selectedNodeId) connectedIds.add(e.from);
    });
    return layoutPositions.filter((n) => connectedIds.has(n.id));
  }, [selectedNodeId, edges, layoutPositions]);

  // Search and status filtering
  const filteredNodes = useMemo(() => {
    return layoutPositions.filter((node) => {
      if (statusFilter !== 'all' && node.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [layoutPositions, statusFilter]);

  const matchingSearchIds = useMemo(() => {
    if (!searchQuery.trim()) return null;
    const q = searchQuery.toLowerCase();
    const set = new Set();
    layoutPositions.forEach((node) => {
      const title = (node.title || node.label || '').toLowerCase();
      const authors = (node.authors || []).join(' ').toLowerCase();
      if (title.includes(q) || authors.includes(q)) {
        set.add(node.id);
      }
    });
    return set;
  }, [layoutPositions, searchQuery]);

  const visibleEdges = useMemo(() => {
    const visibleIds = new Set(filteredNodes.map((n) => n.id));
    return edges.filter((e) => visibleIds.has(e.from) && visibleIds.has(e.to));
  }, [edges, filteredNodes]);

  // Status counts for filter chips
  const statusCounts = useMemo(() => {
    const counts = { all: nodes.length, verified: 0, unknown: 0, retracted: 0, pending: 0 };
    nodes.forEach((n) => {
      if (counts[n.status] !== undefined) counts[n.status]++;
      else counts.pending++;
    });
    return counts;
  }, [nodes]);

  // Keyboard live region announcement
  const announce = (msg) => {
    if (liveRegionRef.current) {
      liveRegionRef.current.textContent = msg;
    }
  };

  // Fit to screen function: bounds with 48px padding
  const handleFitToScreen = useCallback(() => {
    if (!filteredNodes.length) return;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    filteredNodes.forEach((p) => {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    });

    const padding = 48;
    const graphW = maxX - minX + padding * 2;
    const graphH = maxY - minY + padding * 2;

    const canvasW = canvasRef.current?.clientWidth || canvasWidth;
    const canvasH = canvasRef.current?.clientHeight || canvasHeight;

    const scaleX = canvasW / graphW;
    const scaleY = canvasH / graphH;
    const targetZoom = Math.min(2.5, Math.max(0.35, Math.min(scaleX, scaleY) * 0.9));

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    setZoom(targetZoom);
    setPan({
      x: canvasW / 2 - centerX * targetZoom,
      y: canvasH / 2 - centerY * targetZoom,
    });
    announce('Fitted source graph to screen');
  }, [filteredNodes]);

  // Reset layout
  const handleResetLayout = () => {
    setPinnedPositions({});
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setLayoutTrigger((prev) => prev + 1);
    announce('Reset layout and view to default');
  };

  // Unpin all
  const handleUnpinAll = () => {
    setPinnedPositions({});
    setLayoutTrigger((prev) => prev + 1);
    announce('Unpinned all nodes and recomputed layout');
  };

  // Zoom buttons (+/- 20% centered)
  const handleZoom = (direction) => {
    const factor = direction > 0 ? 1.2 : 0.833;
    const newZoom = Math.min(4.0, Math.max(0.25, zoom * factor));
    const canvasW = canvasRef.current?.clientWidth || canvasWidth;
    const canvasH = canvasRef.current?.clientHeight || canvasHeight;
    const centerX = canvasW / 2;
    const centerY = canvasH / 2;

    const newPanX = centerX - ((centerX - pan.x) * newZoom) / zoom;
    const newPanY = centerY - ((centerY - pan.y) * newZoom) / zoom;

    setZoom(newZoom);
    setPan({ x: newPanX, y: newPanY });
    announce(`Zoomed ${direction > 0 ? 'in' : 'out'} to ${Math.round(newZoom * 100)}%`);
  };

  // Wheel zoom toward cursor
  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;

    const handleWheel = (e) => {
      e.preventDefault();
      const rect = canvasEl.getBoundingClientRect();
      const cursorX = e.clientX - rect.left;
      const cursorY = e.clientY - rect.top;

      const factor = e.deltaY < 0 ? 1.15 : 0.87;
      setZoom((prevZoom) => {
        const nextZoom = Math.min(4.0, Math.max(0.25, prevZoom * factor));
        if (nextZoom === prevZoom) return prevZoom;

        setPan((prevPan) => ({
          x: cursorX - ((cursorX - prevPan.x) * nextZoom) / prevZoom,
          y: cursorY - ((cursorY - prevPan.y) * nextZoom) / prevZoom,
        }));
        return nextZoom;
      });
    };

    canvasEl.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvasEl.removeEventListener('wheel', handleWheel);
  }, []);

  // Keyboard navigation on modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (selectedNodeId) {
          setSelectedNodeId(null);
        } else {
          onClose();
        }
        return;
      }

      // If user is focused on search input, don't capture navigation keys
      if (e.target.tagName === 'INPUT') return;

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setPan((p) => ({ ...p, y: p.y + 40 }));
        announce('Panned up');
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setPan((p) => ({ ...p, y: p.y - 40 }));
        announce('Panned down');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPan((p) => ({ ...p, x: p.x + 40 }));
        announce('Panned left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPan((p) => ({ ...p, x: p.x - 40 }));
        announce('Panned right');
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleZoom(1);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        handleZoom(-1);
      } else if (e.key === '0') {
        e.preventDefault();
        handleFitToScreen();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedNodeId, onClose, handleFitToScreen]);

  // Focus trap
  useEffect(() => {
    const el = modalRef.current;
    if (!el) return;

    const focusable = el.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (focusable.length) {
      focusable[0].focus();
    }

    const handleTrap = (e) => {
      if (e.key !== 'Tab') return;
      const elements = el.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!elements.length) return;
      const first = elements[0];
      const last = elements[elements.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        last.focus();
        e.preventDefault();
      } else if (!e.shiftKey && document.activeElement === last) {
        first.focus();
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', handleTrap);
    return () => window.removeEventListener('keydown', handleTrap);
  }, []);

  // Background Pan Handlers
  const handleBackgroundPointerDown = (e) => {
    // Left mouse button or touch
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    setIsPanning(true);
    startPanRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleBackgroundPointerMove = (e) => {
    if (isPanning) {
      const dx = e.clientX - startPanRef.current.x;
      const dy = e.clientY - startPanRef.current.y;
      setPan({
        x: startPanRef.current.panX + dx,
        y: startPanRef.current.panY + dy,
      });
    }
  };

  const handleBackgroundPointerUp = (e) => {
    if (isPanning) {
      setIsPanning(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
    }
  };

  // Node Drag Handlers (with 4px threshold)
  const handleNodePointerDown = (e, node) => {
    e.stopPropagation();
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    setDraggedNodeId(node.id);
    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      nodeX: node.x,
      nodeY: node.y,
      hasMoved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleNodePointerMove = (e, node) => {
    if (draggedNodeId !== node.id) return;
    const dx = e.clientX - dragStartRef.current.startX;
    const dy = e.clientY - dragStartRef.current.startY;

    if (!dragStartRef.current.hasMoved) {
      if (Math.sqrt(dx * dx + dy * dy) > 4) {
        dragStartRef.current.hasMoved = true;
      }
    }

    if (dragStartRef.current.hasMoved) {
      // Convert client delta to graph space accounting for current zoom
      const graphDx = dx / zoom;
      const graphDy = dy / zoom;

      setPinnedPositions((prev) => ({
        ...prev,
        [node.id]: {
          x: dragStartRef.current.nodeX + graphDx,
          y: dragStartRef.current.nodeY + graphDy,
        },
      }));
    }
  };

  const handleNodePointerUp = (e, node) => {
    if (draggedNodeId !== node.id) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}

    const hasMoved = dragStartRef.current.hasMoved;
    setDraggedNodeId(null);

    if (hasMoved) {
      // Pinned on release
      announce(`Pinned ${node.label || node.title} at new position`);
    } else {
      // Movement <= 4px: Click selects node!
      setSelectedNodeId(node.id);
      if (onSelectNode) onSelectNode(node);
      announce(`Selected ${node.label || node.title}. Status: ${node.status}`);
    }
  };

  // Node Keyboard Nudge (8px / 32px)
  const handleNodeKeyDown = (e, node) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSelectedNodeId(node.id);
      if (onSelectNode) onSelectNode(node);
      return;
    }

    const step = e.shiftKey ? 32 : 8;
    let dx = 0;
    let dy = 0;

    if (e.key === 'ArrowUp') dy = -step;
    else if (e.key === 'ArrowDown') dy = step;
    else if (e.key === 'ArrowLeft') dx = -step;
    else if (e.key === 'ArrowRight') dx = step;
    else return;

    e.preventDefault();
    e.stopPropagation();

    const currentX = pinnedPositions[node.id]?.x || node.x;
    const currentY = pinnedPositions[node.id]?.y || node.y;

    setPinnedPositions((prev) => ({
      ...prev,
      [node.id]: {
        x: currentX + dx,
        y: currentY + dy,
      },
    }));
    announce(`Nudged ${node.label || node.title} by ${step}px`);
  };

  // Source clusters calculation (optional)
  const clusters = useMemo(() => {
    if (!showClusters) return [];
    const groups = new Map();
    filteredNodes.forEach((node) => {
      const src = node.source || node.paper?.source || 'academic';
      if (!groups.has(src)) groups.set(src, []);
      groups.get(src).push(node);
    });

    const result = [];
    groups.forEach((items, name) => {
      if (items.length < 2) return;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      items.forEach((item) => {
        if (item.x < minX) minX = item.x;
        if (item.x > maxX) maxX = item.x;
        if (item.y < minY) minY = item.y;
        if (item.y > maxY) maxY = item.y;
      });
      result.push({
        name,
        count: items.length,
        x: minX - 24,
        y: minY - 24,
        w: maxX - minX + 48,
        h: maxY - minY + 48,
      });
    });
    return result;
  }, [showClusters, filteredNodes]);

  const pinnedCount = Object.keys(pinnedPositions).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Source graph expanded view"
      className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-0 md:p-6 select-none animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Polite live region for accessibility announcements */}
      <div ref={liveRegionRef} aria-live="polite" className="sr-only" />

      {/* Main Dialog Window */}
      <div
        ref={modalRef}
        className="relative bg-surface rounded-none md:rounded-[20px] border-0 md:border border-rule shadow-2xl flex flex-col overflow-hidden w-full h-full md:w-[92vw] md:h-[92vh]"
      >
        {/* 1. HEADER */}
        <div className="border-b border-rule px-4 md:px-6 py-3.5 flex items-center justify-between bg-wash/30 shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="text-base md:text-lg font-display font-medium text-ink flex items-center gap-2">
              <span>Source graph</span>
              {isMock && <StatusPill status="simulated" label="Simulated data" />}
            </h2>
            <span className="text-xs text-muted font-sans font-medium hidden sm:inline">
              ({filteredNodes.length} sources · {visibleEdges.length} connections)
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-muted font-sans hidden md:inline">
              Esc to close
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close expanded graph"
              className="p-1.5 rounded-md hover:bg-wash text-muted hover:text-ink transition border border-transparent hover:border-rule focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* 2. BODY: CANVAS + DETAIL PANEL */}
        <div className="flex-1 flex overflow-hidden relative">
          {/* 2a. Interactive Graph Canvas */}
          <div
            ref={canvasRef}
            className="flex-1 h-full relative overflow-hidden bg-wash/20 cursor-grab active:cursor-grabbing"
            onPointerDown={handleBackgroundPointerDown}
            onPointerMove={handleBackgroundPointerMove}
            onPointerUp={handleBackgroundPointerUp}
            onClick={() => {
              // Click on canvas background clears selection
              setSelectedNodeId(null);
            }}
          >
            <svg
              className="w-full h-full overflow-visible"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: '0 0',
                transition: isPanning || draggedNodeId ? 'none' : prefersReduced ? 'none' : 'transform 0.15s ease-out',
              }}
            >
              {/* Optional Cluster Hulls */}
              {showClusters &&
                clusters.map((c) => (
                  <g key={c.name} className="cluster-group pointer-events-none">
                    <rect
                      x={c.x}
                      y={c.y}
                      width={c.w}
                      height={c.h}
                      rx={20}
                      fill="var(--color-wash)"
                      fillOpacity={0.7}
                      stroke="var(--color-rule)"
                      strokeWidth={1.2}
                      strokeDasharray="4 4"
                    />
                    <text
                      x={c.x + 12}
                      y={c.y + 18}
                      fill="var(--color-muted)"
                      className="text-[11px] font-sans font-semibold uppercase tracking-wider select-none"
                    >
                      {c.name} ({c.count})
                    </text>
                  </g>
                ))}

              {/* EDGES */}
              <g className="edges">
                {visibleEdges.map((edge, idx) => {
                  const source = nodeMap.get(edge.from);
                  const target = nodeMap.get(edge.to);
                  if (!source || !target) return null;

                  const isConnectedToSelected =
                    selectedNodeId && (edge.from === selectedNodeId || edge.to === selectedNodeId);
                  const isDimmed = selectedNodeId && !isConnectedToSelected;

                  return (
                    <line
                      key={`expanded-edge-${edge.from}-${edge.to}-${idx}`}
                      x1={source.x}
                      y1={source.y}
                      x2={target.x}
                      y2={target.y}
                      stroke={isConnectedToSelected ? 'var(--color-accent)' : 'var(--color-rule-strong)'}
                      strokeWidth={isConnectedToSelected ? 2.5 : 1.4}
                      strokeOpacity={isDimmed ? 0.25 : isConnectedToSelected ? 1 : 0.65}
                    />
                  );
                })}
              </g>

              {/* NODES */}
              <g className="nodes">
                {filteredNodes.map((node) => {
                  const isSelected = selectedNodeId === node.id;
                  const isHovered = hoveredNode?.id === node.id;
                  const isPinned = Boolean(pinnedPositions[node.id]);
                  const isSearchMatch = matchingSearchIds ? matchingSearchIds.has(node.id) : true;
                  const isDimmed = (selectedNodeId && !isSelected) || (matchingSearchIds && !isSearchMatch);

                  const { fill, stroke, centerDotColor } = getNodeColors(node.status);
                  const r = nodeRadius;
                  const fullTitle = node.title || node.label || `Publication ${node.id}`;

                  return (
                    <g
                      key={`expanded-node-${node.id}`}
                      tabIndex={0}
                      role="button"
                      aria-label={`${fullTitle}. Status: ${node.status || 'pending'}. ${isPinned ? 'Pinned.' : ''}`}
                      onPointerDown={(e) => handleNodePointerDown(e, node)}
                      onPointerMove={(e) => handleNodePointerMove(e, node)}
                      onPointerUp={(e) => handleNodePointerUp(e, node)}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        // Double click unpins
                        if (isPinned) {
                          setPinnedPositions((prev) => {
                            const copy = { ...prev };
                            delete copy[node.id];
                            return copy;
                          });
                          announce(`Unpinned ${node.label || node.title}`);
                        }
                      }}
                      onKeyDown={(e) => handleNodeKeyDown(e, node)}
                      onMouseEnter={() => setHoveredNode(node)}
                      onMouseLeave={() => setHoveredNode(null)}
                      className="cursor-pointer focus:outline-none"
                      style={{
                        opacity: isDimmed ? 0.35 : 1,
                        transition: prefersReduced ? 'none' : 'opacity 0.2s ease',
                      }}
                    >
                      {/* Selection 2px accent ring */}
                      {isSelected && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={r + 5}
                          fill="none"
                          stroke="var(--color-accent)"
                          strokeWidth="2.5"
                        />
                      )}

                      {/* Pinned hollow ring marker */}
                      {isPinned && !isSelected && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={r + 4}
                          fill="none"
                          stroke="var(--color-accent)"
                          strokeWidth="1.5"
                          strokeDasharray="2.5 2.5"
                        />
                      )}

                      {/* Node Outer Circle */}
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={r}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={node.status === 'retracted' ? 3 : isSelected ? 2.5 : 1.8}
                      />

                      {/* Status Center Dot */}
                      {centerDotColor && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={r * 0.35}
                          fill={centerDotColor}
                        />
                      )}

                      {/* Honest Node Label with 2px surface halo */}
                      <g className="node-expanded-label">
                        <text
                          x={node.x}
                          y={node.y + r + 15}
                          textAnchor="middle"
                          stroke="var(--color-surface)"
                          strokeWidth="3.5"
                          strokeLinejoin="round"
                          fill="none"
                          className="text-[11px] font-sans font-medium select-none pointer-events-none"
                        >
                          {fullTitle.length > 28 ? fullTitle.slice(0, 26) + '…' : fullTitle}
                        </text>
                        <text
                          x={node.x}
                          y={node.y + r + 15}
                          textAnchor="middle"
                          fill="var(--color-ink)"
                          className="text-[11px] font-sans font-medium select-none pointer-events-none"
                        >
                          {fullTitle.length > 28 ? fullTitle.slice(0, 26) + '…' : fullTitle}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </g>
            </svg>

            {/* Hover Tooltip inside canvas */}
            {hoveredNode && (
              <div
                className="absolute z-30 pointer-events-none px-3.5 py-2 rounded-card bg-surface border border-rule shadow-lg text-xs"
                style={{
                  left: `${Math.min(canvasWidth - 220, Math.max(16, hoveredNode.x * zoom + pan.x - 90))}px`,
                  top: `${Math.max(16, hoveredNode.y * zoom + pan.y - 75)}px`,
                }}
              >
                <div className="font-semibold text-ink leading-snug max-w-[260px]">
                  {hoveredNode.title || hoveredNode.label}
                </div>
                <div className="text-[11px] text-muted flex items-center gap-1.5 mt-1">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      hoveredNode.status === 'verified'
                        ? 'bg-success'
                        : hoveredNode.status === 'active'
                        ? 'bg-accent'
                        : hoveredNode.status === 'unknown'
                        ? 'bg-warning'
                        : hoveredNode.status === 'retracted'
                        ? 'bg-danger'
                        : 'bg-rule-strong'
                    }`}
                  />
                  <span className="capitalize font-medium">{hoveredNode.status || 'pending'}</span>
                  {hoveredNode.year && <span>· {hoveredNode.year}</span>}
                </div>
              </div>
            )}
          </div>

          {/* 2b. Collapsible Node Detail Panel (Desktop 320px) */}
          <div
            className={`border-l border-rule bg-surface flex flex-col transition-all duration-200 z-10 ${
              showDetailPanel ? 'w-full md:w-[320px]' : 'w-0 hidden md:flex'
            }`}
          >
            {showDetailPanel && (
              <div className="h-full flex flex-col p-4 md:p-5 overflow-y-auto space-y-4">
                <div className="flex items-center justify-between border-b border-rule pb-2.5">
                  <span className="text-xs font-semibold text-muted uppercase tracking-wider">
                    Node details
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowDetailPanel(false)}
                    className="p-1 text-muted hover:text-ink md:hidden"
                  >
                    <X size={15} />
                  </button>
                </div>

                {selectedNode ? (
                  <div className="space-y-4 text-xs">
                    {/* Title */}
                    <div>
                      <h3 className="text-sm font-semibold text-ink leading-snug">
                        {selectedNode.title || selectedNode.label}
                      </h3>
                      <div className="text-[12px] text-muted mt-1 leading-normal">
                        {(selectedNode.authors || []).slice(0, 3).join(', ')}
                        {(selectedNode.authors || []).length > 3 ? ' et al.' : ''}
                        {selectedNode.venue ? ` · ${selectedNode.venue}` : ''}
                        {selectedNode.year ? ` · ${selectedNode.year}` : ''}
                      </div>
                    </div>

                    {/* Verification Status & Reason */}
                    <div className="p-3 rounded-card bg-wash/50 border border-rule space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-muted font-medium">Status</span>
                        <StatusPill
                          status={selectedNode.status}
                          label={
                            selectedNode.status === 'verified'
                              ? 'Verified'
                              : selectedNode.status === 'unknown'
                              ? 'Unknown'
                              : selectedNode.status === 'retracted'
                              ? 'Retracted'
                              : 'Pending'
                          }
                        />
                      </div>
                      <p className="text-[11px] text-body leading-relaxed">
                        {selectedNode.reason ||
                          (selectedNode.status === 'verified'
                            ? 'DOI resolves and citation metadata matches Crossref & OpenAlex.'
                            : selectedNode.status === 'retracted'
                            ? 'Retraction notice identified in academic repository.'
                            : selectedNode.status === 'unknown'
                            ? 'DOI could not be unambiguously resolved.'
                            : 'Pending verification pass.')}
                      </p>
                    </div>

                    {/* DOI & Source Link */}
                    {selectedNode.doi && (
                      <div className="flex items-center justify-between border-b border-rule pb-2.5">
                        <span className="font-mono text-[11px] text-body truncate max-w-[180px]">
                          doi: {selectedNode.doi}
                        </span>
                        <a
                          href={selectedNode.url || `https://doi.org/${selectedNode.doi}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-accent-text hover:underline text-[11px] font-medium"
                        >
                          <span>Open source</span>
                          <ExternalLink size={11} />
                        </a>
                      </div>
                    )}

                    {/* Relevance Score */}
                    {selectedNode.relevanceScore !== undefined && (
                      <div>
                        <div className="flex justify-between text-[11px] font-medium text-muted mb-1">
                          <span>Relevance</span>
                          <span className="tabular-nums font-semibold text-ink">
                            {selectedNode.relevanceScore}%
                          </span>
                        </div>
                        <div className="h-1.5 bg-rule rounded-full overflow-hidden">
                          <div
                            className="h-full bg-accent rounded-full transition-all duration-300"
                            style={{ width: `${selectedNode.relevanceScore}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Related Connected Nodes */}
                    <div>
                      <div className="text-[11px] font-semibold text-muted mb-2">
                        Connected sources ({relatedConnectedNodes.length})
                      </div>
                      {relatedConnectedNodes.length === 0 ? (
                        <div className="text-[11px] text-muted italic">No direct connections</div>
                      ) : (
                        <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                          {relatedConnectedNodes.map((rel) => (
                            <button
                              key={rel.id}
                              type="button"
                              onClick={() => {
                                setSelectedNodeId(rel.id);
                                if (onSelectNode) onSelectNode(rel);
                              }}
                              className="w-full text-left p-1.5 rounded hover:bg-wash border border-transparent hover:border-rule flex items-center justify-between text-[11px] transition"
                            >
                              <span className="truncate flex-1 font-medium text-ink mr-2">
                                {rel.title || rel.label}
                              </span>
                              <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                  rel.status === 'verified'
                                    ? 'bg-success'
                                    : rel.status === 'unknown'
                                    ? 'bg-warning'
                                    : rel.status === 'retracted'
                                    ? 'bg-danger'
                                    : 'bg-rule-strong'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Show in sources list Action */}
                    {onShowInSourceList && (
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            onShowInSourceList(selectedNode);
                            onClose();
                          }}
                          className="w-full py-1.5 px-3 rounded-md bg-accent-wash text-accent-text hover:bg-accent hover:text-accent-on font-medium text-xs transition border border-accent/30 flex items-center justify-center gap-1.5"
                        >
                          <BookOpen size={13} />
                          <span>Show in sources list</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-4 text-muted">
                    <Info size={24} className="mb-2 opacity-50" />
                    <p className="text-xs leading-relaxed">
                      Click any node or use Tab and Enter to inspect full citation details, verification evidence, and related sources.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 3. FOOTER TOOLBAR */}
        <div className="border-t border-rule px-4 md:px-6 py-2.5 bg-surface flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          {/* 3a. Search field and Filter chips */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Search Input */}
            <div className="relative flex items-center">
              <Search size={13} className="absolute left-2.5 text-muted pointer-events-none" />
              <input
                type="text"
                placeholder="Filter by title or author..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-7 pr-2.5 py-1 text-xs rounded-md bg-wash border border-rule text-ink placeholder-muted focus:outline-none focus:ring-1 focus:ring-accent w-40 sm:w-48"
              />
            </div>

            {/* Status Filter Chips */}
            <div className="flex items-center gap-1">
              {[
                { id: 'all', label: 'All', count: statusCounts.all },
                { id: 'verified', label: 'Verified', count: statusCounts.verified },
                { id: 'unknown', label: 'Unknown', count: statusCounts.unknown },
                { id: 'retracted', label: 'Retracted', count: statusCounts.retracted },
              ].map((chip) => {
                const isSelected = statusFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setStatusFilter(chip.id)}
                    className={`text-[11px] px-2 py-0.5 rounded-full font-medium transition flex items-center gap-1 ${
                      isSelected
                        ? 'bg-accent-wash text-accent-text border border-accent'
                        : 'bg-surface text-muted border border-rule hover:border-rule-strong hover:text-ink'
                    }`}
                  >
                    <span>{chip.label}</span>
                    <span className="text-[10px] tabular-nums opacity-80">({chip.count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3b. Zoom, Fit, Reset, Unpin actions */}
          <div className="flex items-center gap-1.5 ml-auto">
            {/* Unpin all (if any pinned) */}
            {pinnedCount > 0 && (
              <button
                type="button"
                onClick={handleUnpinAll}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-wash border border-rule hover:border-rule-strong text-ink transition"
                title="Unpin all nodes and recompute layout"
              >
                <PinOff size={12} className="text-accent" />
                <span>Unpin all ({pinnedCount})</span>
              </button>
            )}

            {/* Clusters toggle */}
            <button
              type="button"
              onClick={() => setShowClusters(!showClusters)}
              className={`p-1.5 rounded-md border text-xs transition ${
                showClusters
                  ? 'bg-accent-wash text-accent-text border-accent'
                  : 'bg-surface border-rule hover:bg-wash text-muted hover:text-ink'
              }`}
              title="Toggle source clusters"
            >
              <Layers size={14} />
            </button>

            {/* Zoom Out */}
            <button
              type="button"
              onClick={() => handleZoom(-1)}
              className="p-1.5 rounded-md border border-rule bg-surface hover:bg-wash text-muted hover:text-ink transition"
              title="Zoom out (-)"
            >
              <ZoomOut size={14} />
            </button>

            <span className="text-[11px] tabular-nums font-mono text-muted px-1 min-w-[38px] text-center">
              {Math.round(zoom * 100)}%
            </span>

            {/* Zoom In */}
            <button
              type="button"
              onClick={() => handleZoom(1)}
              className="p-1.5 rounded-md border border-rule bg-surface hover:bg-wash text-muted hover:text-ink transition"
              title="Zoom in (+)"
            >
              <ZoomIn size={14} />
            </button>

            {/* Fit to screen */}
            <button
              type="button"
              onClick={handleFitToScreen}
              className="p-1.5 rounded-md border border-rule bg-surface hover:bg-wash text-muted hover:text-ink transition"
              title="Fit to screen (0)"
            >
              <Scan size={14} />
            </button>

            {/* Reset Layout */}
            <button
              type="button"
              onClick={handleResetLayout}
              className="p-1.5 rounded-md border border-rule bg-surface hover:bg-wash text-muted hover:text-ink transition"
              title="Reset zoom and layout"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </div>

        {/* 4. LEGEND & HINT STRIP */}
        <div className="border-t border-rule px-4 md:px-6 py-1.5 bg-wash/30 flex flex-wrap items-center justify-between text-[11px] text-muted">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-success" /> Verified
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-accent" /> Active
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-warning" /> Unknown
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-danger" /> Retracted
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rule-strong" /> Pending
            </span>
          </div>

          <div className="italic text-[10px] hidden sm:inline">
            Drag nodes to rearrange. Scroll to zoom. Double-click pinned node to unpin.
          </div>
        </div>
      </div>
    </div>
  );
}

export default NetworkGraph;
