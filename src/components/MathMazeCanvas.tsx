import React from 'react';
import type { HostTier, PaperConfig, ThemeId, ThemeOption } from '../types/print';
import {
  DIFFICULTY_SPECS,
  type GeneratedMaze,
  type HintCount,
  type MazeDifficulty,
} from '../utils/mazeGenerator';

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'ink-saver',
    name: 'Ink Saver',
    description: 'Low-ink black & white layout with color-in sun mascot',
    isPro: false,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#111111]', 'bg-[#D1D5DB]'],
  },
  {
    id: 'sunny-classroom',
    name: 'Sunny Classroom',
    description: 'Orange banner, sky-blue grid & smiling sun mascot',
    isPro: true,
    swatchClasses: ['bg-[#F58A07]', 'bg-[#19A7CE]', 'bg-[#BCE2FA]'],
  },
  {
    id: 'woodland-sage',
    name: 'Woodland Sage',
    description: 'Forest green banner, meadow grid & friendly fox mascot',
    isPro: true,
    swatchClasses: ['bg-[#3E6B48]', 'bg-[#D9822B]', 'bg-[#E5F1E5]'],
  },
  {
    id: 'deep-space',
    name: 'Deep Space',
    description: 'Cosmic navy banner, cyan badge & astronaut mascot',
    isPro: true,
    swatchClasses: ['bg-[#1E2B58]', 'bg-[#0EA5E9]', 'bg-[#E4ECFA]'],
  },
];

interface MazeThemePalette {
  pageFill: string;
  cardBodyFill: string;
  cardBorderStroke: string | null;
  cardBorderWidth: number;
  bannerFill: string;
  bannerDividerStroke: string | null;
  bannerTitleFill: string;
  bannerSubtitleFill: string;
  badgeFill: string;
  badgeRingStroke: string;
  badgeTextFill: string;
  nodeFill: string;
  nodeStroke: string;
  nodeStrokeWidth: number;
  nodeTextFill: string;
  hintFill: string;
  hintStroke: string;
  hintTextFill: string;
  answerNodeFill: string;
  answerNodeStroke: string;
  answerNodeTextFill: string;
  answerConnectorStroke: string;
  arrowFill: string;
  headerTextFill: string;
  headerLineStroke: string;
  footerMutedFill: string;
  footerStrongFill: string;
  starAccentFill: string | null;
}

const THEME_PALETTES: Record<ThemeId, MazeThemePalette> = {
  'ink-saver': {
    pageFill: '#FFFFFF',
    cardBodyFill: '#FFFFFF',
    cardBorderStroke: '#111111',
    cardBorderWidth: 1.25,
    bannerFill: '#FFFFFF',
    bannerDividerStroke: '#111111',
    bannerTitleFill: '#111111',
    bannerSubtitleFill: '#4A4A4A',
    badgeFill: '#111111',
    badgeRingStroke: '#FFFFFF',
    badgeTextFill: '#FFFFFF',
    nodeFill: '#FFFFFF',
    nodeStroke: '#111111',
    nodeStrokeWidth: 1.15,
    nodeTextFill: '#111111',
    hintFill: '#E5E7EB',
    hintStroke: '#111111',
    hintTextFill: '#111111',
    answerNodeFill: '#D1D5DB',
    answerNodeStroke: '#111111',
    answerNodeTextFill: '#111111',
    answerConnectorStroke: '#111111',
    arrowFill: '#111111',
    headerTextFill: '#111111',
    headerLineStroke: '#555555',
    footerMutedFill: '#555555',
    footerStrongFill: '#111111',
    starAccentFill: null,
  },
  'sunny-classroom': {
    pageFill: '#FFFFFF',
    cardBodyFill: '#BCE2FA',
    cardBorderStroke: null,
    cardBorderWidth: 0,
    bannerFill: '#F58A07',
    bannerDividerStroke: null,
    bannerTitleFill: '#FFFFFF',
    bannerSubtitleFill: '#FFF3DC',
    badgeFill: '#19A7CE',
    badgeRingStroke: '#FFFFFF',
    badgeTextFill: '#FFFFFF',
    nodeFill: '#FFFFFF',
    nodeStroke: '#1E293B',
    nodeStrokeWidth: 1.15,
    nodeTextFill: '#111827',
    hintFill: '#FFE484',
    hintStroke: '#1E293B',
    hintTextFill: '#111827',
    answerNodeFill: '#FFE484',
    answerNodeStroke: '#D97706',
    answerNodeTextFill: '#111827',
    answerConnectorStroke: '#F59E0B',
    arrowFill: '#D9381E',
    headerTextFill: '#334155',
    headerLineStroke: '#94A3B8',
    footerMutedFill: '#64748B',
    footerStrongFill: '#1E293B',
    starAccentFill: null,
  },
  'woodland-sage': {
    pageFill: '#FFFFFF',
    cardBodyFill: '#E5F1E5',
    cardBorderStroke: null,
    cardBorderWidth: 0,
    bannerFill: '#3E6B48',
    bannerDividerStroke: null,
    bannerTitleFill: '#FFFFFF',
    bannerSubtitleFill: '#DCECE0',
    badgeFill: '#D9822B',
    badgeRingStroke: '#FFFFFF',
    badgeTextFill: '#FFFFFF',
    nodeFill: '#FFFFFF',
    nodeStroke: '#233D29',
    nodeStrokeWidth: 1.15,
    nodeTextFill: '#1A2E1F',
    hintFill: '#F7E396',
    hintStroke: '#233D29',
    hintTextFill: '#1A2E1F',
    answerNodeFill: '#F7E396',
    answerNodeStroke: '#B4691E',
    answerNodeTextFill: '#1A2E1F',
    answerConnectorStroke: '#D9822B',
    arrowFill: '#C8553D',
    headerTextFill: '#2F4834',
    headerLineStroke: '#8CA491',
    footerMutedFill: '#556B59',
    footerStrongFill: '#233D29',
    starAccentFill: null,
  },
  'deep-space': {
    pageFill: '#FFFFFF',
    cardBodyFill: '#E4ECFA',
    cardBorderStroke: null,
    cardBorderWidth: 0,
    bannerFill: '#1E2B58',
    bannerDividerStroke: null,
    bannerTitleFill: '#FFFFFF',
    bannerSubtitleFill: '#CBD9F6',
    badgeFill: '#0EA5E9',
    badgeRingStroke: '#FFFFFF',
    badgeTextFill: '#FFFFFF',
    nodeFill: '#FFFFFF',
    nodeStroke: '#1E293B',
    nodeStrokeWidth: 1.15,
    nodeTextFill: '#0F172A',
    hintFill: '#FDE68A',
    hintStroke: '#1E293B',
    hintTextFill: '#0F172A',
    answerNodeFill: '#FDE68A',
    answerNodeStroke: '#0284C7',
    answerNodeTextFill: '#0F172A',
    answerConnectorStroke: '#0EA5E9',
    arrowFill: '#E14942',
    headerTextFill: '#1E2B58',
    headerLineStroke: '#94A3B8',
    footerMutedFill: '#5B6B8C',
    footerStrongFill: '#1E2B58',
    starAccentFill: '#93B4E8',
  },
};

const FONT_SANS = '"Helvetica", Arial, sans-serif';

function clampText(text: string, maxChars: number): string {
  const cleaned = text.trim();
  if (cleaned.length <= maxChars) {
    return cleaned;
  }
  return `${cleaned.slice(0, maxChars - 3).trimEnd()}...`;
}

/** Builds a rounded-top-only rectangle path (avoids clipPath for 100% svg2pdf.js fidelity) */
function topRoundedRectPath(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): string {
  const radius = Math.min(r, w / 2, h);
  return [
    `M ${x} ${y + radius}`,
    `Q ${x} ${y} ${x + radius} ${y}`,
    `L ${x + w - radius} ${y}`,
    `Q ${x + w} ${y} ${x + w} ${y + radius}`,
    `L ${x + w} ${y + h}`,
    `L ${x} ${y + h}`,
    'Z',
  ].join(' ');
}

/** Builds a 12-point sun burst polygon centered at (0,0) */
function buildSunRayPoints(
  rayCount: number,
  outerR: number,
  innerR: number
): string {
  const pts: string[] = [];
  const total = rayCount * 2;
  for (let i = 0; i < total; i += 1) {
    const angle = (Math.PI * 2 * i) / total - Math.PI / 2;
    const rad = i % 2 === 0 ? outerR : innerR;
    pts.push(`${(Math.cos(angle) * rad).toFixed(2)},${(Math.sin(angle) * rad).toFixed(2)}`);
  }
  return pts.join(' ');
}

const SUN_RAY_POINTS = buildSunRayPoints(12, 46, 33);

/** Builds a 4-point star path centered at (cx, cy) */
function fourPointStarPath(cx: number, cy: number, outerR: number, innerR: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 8; i += 1) {
    const angle = (Math.PI * i) / 4 - Math.PI / 2;
    const rad = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * rad;
    const y = cy + Math.sin(angle) * rad;
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return `${pts.join(' ')} Z`;
}

/** Pure-vector mascots rendered in a 100x100 local coordinate space centered at (0, 0) */
function ThemeMascot({
  themeId,
  cx,
  cy,
  boxSize,
}: {
  themeId: ThemeId;
  cx: number;
  cy: number;
  boxSize: number;
}) {
  const scale = (boxSize * 0.9) / 100;

  if (themeId === 'ink-saver') {
    // Low-ink color-in smiling sun line-art
    return (
      <g transform={`translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) scale(${scale.toFixed(4)})`}>
        <polygon
          points={SUN_RAY_POINTS}
          fill="#FFFFFF"
          stroke="#111111"
          strokeWidth={2.4}
          strokeLinejoin="round"
        />
        <circle cx={0} cy={0} r={28} fill="#FFFFFF" stroke="#111111" strokeWidth={2.2} />
        {/* Happy curved eyes */}
        <path
          d="M -13 -3 Q -9 -9 -5 -3"
          fill="none"
          stroke="#111111"
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        <path
          d="M 5 -3 Q 9 -9 13 -3"
          fill="none"
          stroke="#111111"
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        {/* Smile */}
        <path
          d="M -8 7 Q 0 15 8 7"
          fill="none"
          stroke="#111111"
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        {/* Minimalist cheek dots */}
        <circle cx={-15} cy={4} r={2.2} fill="#E5E7EB" stroke="#111111" strokeWidth={1.1} />
        <circle cx={15} cy={4} r={2.2} fill="#E5E7EB" stroke="#111111" strokeWidth={1.1} />
      </g>
    );
  }

  if (themeId === 'sunny-classroom') {
    // Reference-inspired warm smiling sun
    return (
      <g transform={`translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) scale(${scale.toFixed(4)})`}>
        <polygon
          points={SUN_RAY_POINTS}
          fill="#FFA726"
          stroke="#F57C00"
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
        <circle cx={0} cy={0} r={30} fill="#FFD54F" stroke="#F59E0B" strokeWidth={1.5} />
        {/* Soft glossy highlight arc */}
        <path
          d="M -21 -8 A 22 22 0 0 1 -5 -22"
          fill="none"
          stroke="#FFF9C4"
          strokeWidth={3.2}
          strokeLinecap="round"
        />
        {/* Eyebrows */}
        <path
          d="M -15 -11 Q -11 -14 -7 -12"
          fill="none"
          stroke="#5D3A1A"
          strokeWidth={1.8}
          strokeLinecap="round"
        />
        <path
          d="M 7 -12 Q 11 -14 15 -11"
          fill="none"
          stroke="#5D3A1A"
          strokeWidth={1.8}
          strokeLinecap="round"
        />
        {/* Happy arched eyes */}
        <path
          d="M -14 -2 Q -10 -9 -6 -2"
          fill="none"
          stroke="#2C1A0E"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <path
          d="M 6 -2 Q 10 -9 14 -2"
          fill="none"
          stroke="#2C1A0E"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        {/* Rosy cheeks */}
        <ellipse cx={-16} cy={5} rx={4.5} ry={3} fill="#FF8A65" />
        <ellipse cx={16} cy={5} rx={4.5} ry={3} fill="#FF8A65" />
        {/* Smiling mouth + tongue */}
        <path
          d="M -7 5 Q 0 11 7 5"
          fill="none"
          stroke="#2C1A0E"
          strokeWidth={2.2}
          strokeLinecap="round"
        />
        <path
          d="M -4 8 Q 0 16 4 8 Z"
          fill="#E53935"
          stroke="#2C1A0E"
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
      </g>
    );
  }

  if (themeId === 'woodland-sage') {
    // Cute flat-vector woodland fox mascot
    return (
      <g transform={`translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) scale(${scale.toFixed(4)})`}>
        {/* Soft meadow halo */}
        <circle cx={0} cy={2} r={42} fill="#D2E6D3" />
        {/* Outer pointed ears */}
        <polygon
          points="-32,-6 -24,-40 -4,-22"
          fill="#D96B27"
          stroke="#7C320E"
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
        <polygon
          points="32,-6 24,-40 4,-22"
          fill="#D96B27"
          stroke="#7C320E"
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
        {/* Inner ears */}
        <polygon points="-26,-11 -21,-32 -10,-20" fill="#FDE6C4" />
        <polygon points="26,-11 21,-32 10,-20" fill="#FDE6C4" />
        {/* Fox head */}
        <path
          d="M -34 2 C -34 -20 -18 -28 0 -28 C 18 -28 34 -20 34 2 C 34 22 14 34 0 34 C -14 34 -34 22 -34 2 Z"
          fill="#E0722C"
          stroke="#7C320E"
          strokeWidth={1.8}
        />
        {/* Cream cheek fur */}
        <path
          d="M -33 4 C -24 2 -10 10 0 22 C 10 10 24 2 33 4 C 31 22 14 33 0 33 C -14 33 -31 22 -33 4 Z"
          fill="#FFF7ED"
        />
        {/* Happy curved eyes */}
        <path
          d="M -17 0 Q -12 -6 -7 0"
          fill="none"
          stroke="#2A1810"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <path
          d="M 7 0 Q 12 -6 17 0"
          fill="none"
          stroke="#2A1810"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        {/* Rosy cheeks */}
        <ellipse cx={-21} cy={10} rx={4.2} ry={2.8} fill="#F4A28C" />
        <ellipse cx={21} cy={10} rx={4.2} ry={2.8} fill="#F4A28C" />
        {/* Cute nose & smile */}
        <ellipse cx={0} cy={13} rx={4.5} ry={3.2} fill="#2A1810" />
        <path
          d="M -6 19 Q 0 24 6 19"
          fill="none"
          stroke="#2A1810"
          strokeWidth={2}
          strokeLinecap="round"
        />
        {/* Little sage leaf near ear */}
        <path
          d="M 24 26 Q 36 18 39 28 Q 31 35 24 26 Z"
          fill="#4E855B"
          stroke="#233D29"
          strokeWidth={1.4}
        />
      </g>
    );
  }

  // Deep Space — Cheerful smiling astronaut helmet mascot
  return (
    <g transform={`translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) scale(${scale.toFixed(4)})`}>
      {/* Soft orbital ring backdrop */}
      <circle cx={0} cy={4} r={41} fill="#CFE0FA" />
      {/* Tiny corner stars */}
      <path d={fourPointStarPath(-34, -30, 6.5, 2.2)} fill="#F59E0B" />
      <path d={fourPointStarPath(35, -24, 5, 1.8)} fill="#0EA5E9" />
      <circle cx={34} cy={28} r={2.5} fill="#1E2B58" />
      {/* Antenna */}
      <line x1={0} y1={-31} x2={0} y2={-42} stroke="#1E2B58" strokeWidth={2.4} strokeLinecap="round" />
      <circle cx={0} cy={-43} r={4.2} fill="#FBBF24" stroke="#1E2B58" strokeWidth={1.6} />
      {/* Side ear pods */}
      <rect x={-38} y={-5} width={9} height={18} rx={4} fill="#0EA5E9" stroke="#1E2B58" strokeWidth={1.8} />
      <rect x={29} y={-5} width={9} height={18} rx={4} fill="#0EA5E9" stroke="#1E2B58" strokeWidth={1.8} />
      {/* Helmet shell */}
      <circle cx={0} cy={4} r={33} fill="#FFFFFF" stroke="#1E2B58" strokeWidth={2.2} />
      {/* Visor */}
      <rect
        x={-23}
        y={-13}
        width={46}
        height={32}
        rx={15}
        fill="#1E2B58"
        stroke="#0F172A"
        strokeWidth={1.5}
      />
      {/* Visor cyan shine */}
      <path
        d="M -16 -5 A 12 12 0 0 1 -7 -9"
        fill="none"
        stroke="#38BDF8"
        strokeWidth={2.8}
        strokeLinecap="round"
      />
      {/* Happy golden eyes & smile inside visor */}
      <path
        d="M -12 3 Q -8 -2 -4 3"
        fill="none"
        stroke="#FDE68A"
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      <path
        d="M 4 3 Q 8 -2 12 3"
        fill="none"
        stroke="#FDE68A"
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      <path
        d="M -6 10 Q 0 15 6 10"
        fill="none"
        stroke="#FDE68A"
        strokeWidth={2.2}
        strokeLinecap="round"
      />
      {/* Helmet collar */}
      <rect x={-20} y={32} width={40} height={8} rx={4} fill="#E14942" stroke="#1E2B58" strokeWidth={1.6} />
    </g>
  );
}

/** Pure-vector chunky right-pointing arrow centered inside a circle node */
function RightArrowGlyph({
  cx,
  cy,
  radius,
  fill,
}: {
  cx: number;
  cy: number;
  radius: number;
  fill: string;
}) {
  const s = radius * 0.56;
  const shaftH = s * 0.42;
  const headH = s * 0.88;
  const xLeft = cx - s;
  const xMid = cx + s * 0.12;
  const xTip = cx + s * 1.02;

  const points = [
    `${xLeft.toFixed(2)},${(cy - shaftH).toFixed(2)}`,
    `${xMid.toFixed(2)},${(cy - shaftH).toFixed(2)}`,
    `${xMid.toFixed(2)},${(cy - headH).toFixed(2)}`,
    `${xTip.toFixed(2)},${cy.toFixed(2)}`,
    `${xMid.toFixed(2)},${(cy + headH).toFixed(2)}`,
    `${xMid.toFixed(2)},${(cy + shaftH).toFixed(2)}`,
    `${xLeft.toFixed(2)},${(cy + shaftH).toFixed(2)}`,
  ].join(' ');

  return <polygon points={points} fill={fill} />;
}

export interface MathMazeCanvasProps {
  title: string;
  subtitle: string;
  mazes: GeneratedMaze[];
  difficulty: MazeDifficulty;
  hintCount: HintCount;
  includeAnswerKey: boolean;
  showNameLine: boolean;
  paper: PaperConfig;
  themeId: ThemeId;
  hostTier?: HostTier;
  sheetWidthClass?: string;
  onRegisterSvg: (pageIndex: number, el: SVGSVGElement | null) => void;
}

interface PageDescriptor {
  maze: GeneratedMaze;
  isAnswerKey: boolean;
  pageNumber: number;
}

export function MathMazeCanvas({
  title,
  subtitle,
  mazes,
  difficulty,
  hintCount,
  includeAnswerKey,
  showNameLine,
  paper,
  themeId,
  hostTier = 'free',
  sheetWidthClass = 'sheet-fit-letter',
  onRegisterSvg,
}: MathMazeCanvasProps) {
  const palette = THEME_PALETTES[themeId];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const showFreeWatermark = hostTier !== 'pro' && !activeTheme.isPro;

  const { widthPt, heightPt, marginPt } = paper;
  const innerX = marginPt;
  const innerY = marginPt;
  const innerW = widthPt - marginPt * 2;
  const innerH = heightPt - marginPt * 2;
  const centerX = widthPt / 2;

  const difficultyLabel = DIFFICULTY_SPECS[difficulty].label;
  const aspectClass =
    paper.id === 'a4' ? 'aspect-[595.28/841.89]' : 'aspect-[612/792]';

  // Assemble ordered page list: all student puzzle pages first, followed by answer key pages
  const pages: PageDescriptor[] = [];
  mazes.forEach((maze) => {
    pages.push({
      maze,
      isAnswerKey: false,
      pageNumber: pages.length + 1,
    });
  });
  if (includeAnswerKey) {
    mazes.forEach((maze) => {
      pages.push({
        maze,
        isAnswerKey: true,
        pageNumber: pages.length + 1,
      });
    });
  }

  const totalPages = pages.length;
  const totalMazes = mazes.length;

  return (
    <>
      {pages.map((page, pageIndex) => {
        const { maze, isAnswerKey, pageNumber } = page;

        // Vertical layout regions inside 36pt safe margin
        const topStripHeight = showNameLine || isAnswerKey ? 28 : 10;
        const footerAreaHeight = 20;
        const cardX = innerX;
        const cardY = innerY + topStripHeight;
        const cardW = innerW;
        const cardH = innerH - topStripHeight - footerAreaHeight;
        const cardRadius = 18;
        const bannerH = 58;
        const footerY = innerY + innerH - 4;

        // Operation circular badge overlapping top-right of banner (stays inside innerY)
        const badgeR = 30;
        const badgeCx = cardX + cardW - 44;
        const badgeCy = cardY + 26;

        // Grid area inside card body
        const gridPadX = 14;
        const gridPadY = 14;
        const bodyTop = cardY + bannerH;
        const bodyH = cardH - bannerH;
        const availW = cardW - gridPadX * 2;
        const availH = bodyH - gridPadY * 2;

        const cellStep = Math.min(availW / maze.cols, availH / maze.rows);
        const gridW = cellStep * maze.cols;
        const gridH = cellStep * maze.rows;
        const gridOriginX = cardX + (cardW - gridW) / 2;
        const gridOriginY = bodyTop + (bodyH - gridH) / 2;
        const nodeRadius = cellStep * 0.47;

        const cellCenter = (row: number, col: number) => ({
          x: gridOriginX + (col + 0.5) * cellStep,
          y: gridOriginY + (row + 0.5) * cellStep,
        });

        // Mascot cutout center & square dimension
        const mascotBoxW = maze.cutoutCols * cellStep;
        const mascotBoxH = maze.cutoutRows * cellStep;
        const mascotCx = gridOriginX + mascotBoxW / 2;
        const mascotCy = gridOriginY + mascotBoxH / 2;
        const mascotSize = Math.min(mascotBoxW, mascotBoxH);

        // Answer key connector polyline points
        const answerPoints = isAnswerKey
          ? [maze.startArrow, ...maze.pathCoords, maze.endArrow]
              .map((pt) => {
                const c = cellCenter(pt.row, pt.col);
                return `${c.x.toFixed(2)},${c.y.toFixed(2)}`;
              })
              .join(' ')
          : '';

        const rawHeading = title.trim() || 'Math Maze';
        const displayHeading = isAnswerKey
          ? clampText(`${rawHeading} - Answer Key`, 34)
          : clampText(rawHeading, 30);
        const displaySub = clampText(
          subtitle.trim() || maze.ruleSummary,
          62
        );

        const badgeFontSize = maze.ruleBadge.length >= 3 ? 21 : 24;

        // Footer left text (single-space separators for consistent SVG & PDF measurement)
        const footerLeft = isAnswerKey
          ? `Answer Key · Maze ${maze.mazeNumber} of ${totalMazes} · ${difficultyLabel} (${maze.ruleBadge})`
          : totalMazes > 1
            ? `Maze ${maze.mazeNumber} of ${totalMazes} · ${difficultyLabel} · Rule: ${maze.ruleBadge}`
            : `${difficultyLabel} · Rule: ${maze.ruleBadge} · Start: ${maze.effectiveStart}`;

        return (
          <div
            key={`${paper.id}-${isAnswerKey ? 'key' : 'maze'}-${maze.mazeNumber}`}
            className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
          >
            <svg
              ref={(el) => onRegisterSvg(pageIndex, el)}
              xmlns="http://www.w3.org/2000/svg"
              width={widthPt}
              height={heightPt}
              viewBox={`0 0 ${widthPt} ${heightPt}`}
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-auto block"
              role="img"
              aria-label={`${displayHeading} - Maze ${maze.mazeNumber} - Page ${pageNumber} of ${totalPages}`}
            >
              {/* Full-bleed flat sheet background */}
              <rect x={0} y={0} width={widthPt} height={heightPt} fill={palette.pageFill} />

              {/* Top Student Name / Date Line OR Answer Key Label */}
              {isAnswerKey ? (
                <g>
                  <text
                    x={cardX + 4}
                    y={innerY + 14}
                    fill={palette.headerTextFill}
                    fontFamily={FONT_SANS}
                    fontSize={10.5}
                    fontWeight={700}
                    dominantBaseline="alphabetic"
                  >
                    {`TEACHER ANSWER KEY${totalMazes > 1 ? ` - MAZE #${maze.mazeNumber}` : ''}`}
                  </text>
                  <text
                    x={cardX + cardW - 6}
                    y={innerY + 14}
                    fill={palette.footerMutedFill}
                    fontFamily={FONT_SANS}
                    fontSize={9}
                    fontWeight={400}
                    textAnchor="end"
                    dominantBaseline="alphabetic"
                  >
                    {`Start: ${maze.effectiveStart} · Finish: ${maze.endValue} · ${maze.pathCoords.length} steps`}
                  </text>
                </g>
              ) : showNameLine ? (
                <g>
                  <text
                    x={cardX + 4}
                    y={innerY + 14}
                    fill={palette.headerTextFill}
                    fontFamily={FONT_SANS}
                    fontSize={10}
                    fontWeight={700}
                    dominantBaseline="alphabetic"
                  >
                    Name:
                  </text>
                  <line
                    x1={cardX + 42}
                    y1={innerY + 15}
                    x2={cardX + cardW * 0.58}
                    y2={innerY + 15}
                    stroke={palette.headerLineStroke}
                    strokeWidth={0.9}
                  />
                  <text
                    x={cardX + cardW * 0.63}
                    y={innerY + 14}
                    fill={palette.headerTextFill}
                    fontFamily={FONT_SANS}
                    fontSize={10}
                    fontWeight={700}
                    dominantBaseline="alphabetic"
                  >
                    Date:
                  </text>
                  <line
                    x1={cardX + cardW * 0.63 + 34}
                    y1={innerY + 15}
                    x2={cardX + cardW - 4}
                    y2={innerY + 15}
                    stroke={palette.headerLineStroke}
                    strokeWidth={0.9}
                  />
                </g>
              ) : null}

              {/* Main Rounded Maze Card Container */}
              <rect
                x={cardX}
                y={cardY}
                width={cardW}
                height={cardH}
                rx={cardRadius}
                ry={cardRadius}
                fill={palette.cardBodyFill}
                stroke={palette.cardBorderStroke ?? 'none'}
                strokeWidth={palette.cardBorderWidth}
              />

              {/* Top Banner (Rounded Top Corners Only) */}
              <path
                d={topRoundedRectPath(cardX, cardY, cardW, bannerH, cardRadius)}
                fill={palette.bannerFill}
                stroke={palette.cardBorderStroke ?? 'none'}
                strokeWidth={palette.cardBorderWidth}
              />

              {/* Ink Saver crisp divider beneath banner */}
              {palette.bannerDividerStroke ? (
                <line
                  x1={cardX}
                  y1={cardY + bannerH}
                  x2={cardX + cardW}
                  y2={cardY + bannerH}
                  stroke={palette.bannerDividerStroke}
                  strokeWidth={1.15}
                />
              ) : null}

              {/* Banner Title & Subtitle */}
              <text
                x={cardX + 20}
                y={cardY + 29}
                fill={palette.bannerTitleFill}
                fontFamily={FONT_SANS}
                fontSize={21}
                fontWeight={700}
                dominantBaseline="alphabetic"
              >
                {displayHeading}
              </text>
              <text
                x={cardX + 20}
                y={cardY + 46}
                fill={palette.bannerSubtitleFill}
                fontFamily={FONT_SANS}
                fontSize={10}
                fontWeight={400}
                dominantBaseline="alphabetic"
              >
                {displaySub}
              </text>

              {/* Signature Overlapping Circular Rule Badge (+2, -3, x4) */}
              <circle
                cx={badgeCx}
                cy={badgeCy}
                r={badgeR + 2.5}
                fill={palette.badgeRingStroke}
              />
              <circle
                cx={badgeCx}
                cy={badgeCy}
                r={badgeR}
                fill={palette.badgeFill}
                stroke={themeId === 'ink-saver' ? '#111111' : 'none'}
                strokeWidth={themeId === 'ink-saver' ? 1.2 : 0}
              />
              <text
                x={badgeCx}
                y={badgeCy + badgeFontSize * 0.35}
                fill={palette.badgeTextFill}
                fontFamily={FONT_SANS}
                fontSize={badgeFontSize}
                fontWeight={700}
                textAnchor="middle"
                dominantBaseline="alphabetic"
              >
                {maze.ruleBadge}
              </text>

              {/* Subtle flat stars in Deep Space theme margins */}
              {palette.starAccentFill ? (
                <g>
                  <path
                    d={fourPointStarPath(cardX + cardW - 14, bodyTop + 14, 5, 1.7)}
                    fill={palette.starAccentFill}
                  />
                  <path
                    d={fourPointStarPath(cardX + 14, cardY + cardH - 14, 4.5, 1.5)}
                    fill={palette.starAccentFill}
                  />
                </g>
              ) : null}

              {/* Theme Mascot in Top-Left Cutout */}
              <ThemeMascot
                themeId={themeId}
                cx={mascotCx}
                cy={mascotCy}
                boxSize={mascotSize}
              />

              {/* Answer Key Solution Connector Path (drawn cleanly behind circles) */}
              {isAnswerKey && answerPoints ? (
                <polyline
                  points={answerPoints}
                  fill="none"
                  stroke={palette.answerConnectorStroke}
                  strokeWidth={Math.max(4.5, nodeRadius * 0.36)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null}

              {/* Circular Maze Nodes */}
              <g>
                {maze.cells.map((rowCells) =>
                  rowCells.map((cell) => {
                    if (cell.type === 'cutout') return null;

                    const { x: cx, y: cy } = cellCenter(cell.row, cell.col);
                    const isStart = cell.type === 'start';
                    const isEnd = cell.type === 'end';
                    const isOnPath = cell.pathIndex !== null;
                    const isStarterHint =
                      !isAnswerKey &&
                      hintCount > 0 &&
                      (isStart || (cell.pathIndex !== null && cell.pathIndex < hintCount));

                    const isAnswerHighlighted =
                      isAnswerKey && (isStart || isEnd || isOnPath);

                    let fill = palette.nodeFill;
                    let stroke = palette.nodeStroke;
                    let strokeWidth = palette.nodeStrokeWidth;
                    let textFill = palette.nodeTextFill;

                    if (isAnswerHighlighted) {
                      fill = palette.answerNodeFill;
                      stroke = palette.answerNodeStroke;
                      strokeWidth = palette.nodeStrokeWidth + 0.55;
                      textFill = palette.answerNodeTextFill;
                    } else if (isStarterHint) {
                      fill = palette.hintFill;
                      stroke = palette.hintStroke;
                      textFill = palette.hintTextFill;
                    }

                    const valStr = cell.value !== null ? String(cell.value) : '';
                    let numFontSize = nodeRadius * 0.84;
                    if (valStr.length === 3) {
                      numFontSize = nodeRadius * 0.7;
                    } else if (valStr.length >= 4) {
                      numFontSize = nodeRadius * 0.56;
                    }

                    return (
                      <g key={`${cell.row}-${cell.col}`}>
                        <circle
                          cx={cx}
                          cy={cy}
                          r={nodeRadius}
                          fill={fill}
                          stroke={stroke}
                          strokeWidth={strokeWidth}
                        />
                        {isStart || isEnd ? (
                          <RightArrowGlyph
                            cx={cx}
                            cy={cy}
                            radius={nodeRadius}
                            fill={palette.arrowFill}
                          />
                        ) : (
                          <text
                            x={cx}
                            y={cy + numFontSize * 0.35}
                            fill={textFill}
                            fontFamily={FONT_SANS}
                            fontSize={numFontSize}
                            fontWeight={isAnswerHighlighted || isStarterHint ? 700 : 400}
                            textAnchor="middle"
                            dominantBaseline="alphabetic"
                          >
                            {valStr}
                          </text>
                        )}
                      </g>
                    );
                  })
                )}
              </g>

              {/* Footer Metadata & Conditional Free Watermark */}
              <text
                x={cardX + 4}
                y={footerY}
                fill={palette.footerMutedFill}
                fontFamily={FONT_SANS}
                fontSize={7.8}
                dominantBaseline="alphabetic"
              >
                {footerLeft}
              </text>

              {showFreeWatermark ? (
                <text
                  x={centerX}
                  y={footerY}
                  fill="#888888"
                  fontFamily={FONT_SANS}
                  fontSize={7.8}
                  fontWeight={400}
                  letterSpacing={0.35}
                  textAnchor="middle"
                  dominantBaseline="alphabetic"
                >
                  PrintReadyTool.com
                </text>
              ) : null}

              <text
                x={cardX + cardW - 6}
                y={footerY}
                fill={palette.footerStrongFill}
                fontFamily={FONT_SANS}
                fontSize={7.8}
                fontWeight={700}
                textAnchor="end"
                dominantBaseline="alphabetic"
              >
                {`Page ${pageNumber} of ${totalPages}`}
              </text>
            </svg>
          </div>
        );
      })}
    </>
  );
}
