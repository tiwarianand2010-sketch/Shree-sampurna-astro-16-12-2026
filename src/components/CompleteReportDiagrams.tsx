import React from 'react';
import { Planet } from '../astro/models';
import { Lang, S } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import { BcpAnalysis } from '../astro/dasha';
import { BhavabalaItem, ShadbalaItem } from '../astro/strength';
import { ChakrasData, KpFormulaWindow } from '../astro/comprehensive_report_engine';

/* ===================================================
   1. BHRIGU CHAKRA PADDHATI (BCP) CIRCULAR WHEEL SVG
   =================================================== */

export const BcpWheelSvg: React.FC<{ bcp: BcpAnalysis; lang: Lang }> = ({ bcp, lang }) => {
  const cx = 180;
  const cy = 180;
  const rOuter = 162;
  const rInner = 62;

  return (
    <svg viewBox="0 0 360 360" style={{ width: '100%', maxWidth: '330px', height: 'auto', display: 'block', margin: '0 auto' }}>
      <circle cx={cx} cy={cy} r={rOuter} fill="#FFFDF9" stroke="#D4AF37" strokeWidth="2.5" />
      <circle cx={cx} cy={cy} r={rInner} fill="#FAF6EE" stroke="#8B1E1E" strokeWidth="2" />

      {bcp.nodes.map((node, idx) => {
        const startDeg = -90 + idx * 30 - 15;
        const endDeg = startDeg + 30;
        const midDeg = (startDeg + endDeg) / 2;
        const toRad = (deg: number) => (deg * Math.PI) / 180;

        const x1 = cx + rOuter * Math.cos(toRad(startDeg));
        const y1 = cy + rOuter * Math.sin(toRad(startDeg));
        const x2 = cx + rOuter * Math.cos(toRad(endDeg));
        const y2 = cy + rOuter * Math.sin(toRad(endDeg));
        const x3 = cx + rInner * Math.cos(toRad(endDeg));
        const y3 = cy + rInner * Math.sin(toRad(endDeg));
        const x4 = cx + rInner * Math.cos(toRad(startDeg));
        const y4 = cy + rInner * Math.sin(toRad(startDeg));

        const pathD = [
          `M ${x1} ${y1}`,
          `A ${rOuter} ${rOuter} 0 0 1 ${x2} ${y2}`,
          `L ${x3} ${y3}`,
          `A ${rInner} ${rInner} 0 0 0 ${x4} ${y4}`,
          'Z',
        ].join(' ');

        const labelR = 128;
        const lx = cx + labelR * Math.cos(toRad(midDeg));
        const ly = cy + labelR * Math.sin(toRad(midDeg));

        const subR = 92;
        const sx = cx + subR * Math.cos(toRad(midDeg));
        const sy = cy + subR * Math.sin(toRad(midDeg));

        return (
          <g key={node.house}>
            <path
              d={pathD}
              fill={node.isActiveNow ? '#FEF3C7' : idx % 2 === 0 ? '#FFFDF9' : '#FAF6EE'}
              stroke="#D4AF37"
              strokeWidth={node.isActiveNow ? '2.2' : '1'}
            />
            <text
              x={lx}
              y={ly - 4}
              textAnchor="middle"
              fontSize="10"
              fontWeight="bold"
              fill={node.isActiveNow ? '#8B1E1E' : '#6E1414'}
            >
              {tr(lang, `भा.${node.house}`, `H${node.house}`)}
            </text>
            <text x={lx} y={ly + 8} textAnchor="middle" fontSize="8" fill="#5C4B3B">
              {S.sign(node.sign, lang).slice(0, 4)}
            </text>
            <text x={sx} y={sy + 3} textAnchor="middle" fontSize="8.5" fontWeight="bold" fill="#065F46">
              {node.ages.slice(0, 3).join(',')}
            </text>
          </g>
        );
      })}

      <text x={cx} y={cy - 8} textAnchor="middle" fontSize="11" fontWeight="bold" fill="#6E1414">
        {tr(lang, `आयु ${bcp.currentAgeRunning} वर्ष`, `Age ${bcp.currentAgeRunning} Yr`)}
      </text>
      <text x={cx} y={cy + 9} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#8B1E1E">
        {tr(lang, `सक्रिय भाव ${bcp.activeHouse}`, `Active H${bcp.activeHouse}`)}
      </text>
    </svg>
  );
};

/* ===================================================
   2. SARVASHTAKAVARGA (SAV) HOUSE STRENGTH BAR SVG
   =================================================== */

export const SavBarChartSvg: React.FC<{ savByHouse: number[]; lang: Lang }> = ({ savByHouse, lang }) => {
  const maxVal = Math.max(44, ...savByHouse);
  const w = 680;
  const h = 190;
  const padL = 32;
  const padB = 26;
  const chartW = w - padL - 16;
  const chartH = h - padB - 18;
  const barW = chartW / 12 - 8;
  const avgY = 18 + chartH * (1 - 28 / maxVal);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      <rect width={w} height={h} fill="#FFFDF9" rx="8" stroke="#D4AF37" strokeWidth="1" />
      <line x1={padL} y1={avgY} x2={w - 14} y2={avgY} stroke="#B45309" strokeDasharray="4 3" strokeWidth="1" />
      <text x={padL + 4} y={avgY - 4} fontSize="8.5" fill="#B45309" fontWeight="bold">
        28 ({tr(lang, 'औसत रेखा', 'Benchmark')})
      </text>
      {savByHouse.map((val, idx) => {
        const x = padL + idx * (chartW / 12) + 4;
        const barH = (val / maxVal) * chartH;
        const y = 18 + chartH - barH;
        const fill = val >= 30 ? '#059669' : val >= 25 ? '#D97706' : '#DC2626';
        return (
          <g key={idx}>
            <rect x={x} y={y} width={barW} height={barH} fill={fill} rx="3" />
            <text x={x + barW / 2} y={y - 4} textAnchor="middle" fontSize="9.5" fontWeight="bold" fill="#2D241E">
              {val}
            </text>
            <text x={x + barW / 2} y={h - 8} textAnchor="middle" fontSize="9" fontWeight="bold" fill="#6E1414">
              {tr(lang, `भा.${idx + 1}`, `H${idx + 1}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

/* ===================================================
   3. SHADBALA & BHAVABALA BAR CHARTS SVG
   =================================================== */

export const ShadbalaBarChartSvg: React.FC<{ items: ShadbalaItem[]; lang: Lang }> = ({ items, lang }) => {
  const maxR = Math.max(9.5, ...items.map((i) => Math.max(i.totalRupas, i.requiredRupas)));
  const w = 680;
  const rowH = 26;
  const h = items.length * rowH + 34;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      <rect width={w} height={h} fill="#FFFDF9" rx="8" stroke="#D4AF37" strokeWidth="1" />
      {items.map((sb, idx) => {
        const y = 18 + idx * rowH;
        const barMax = 450;
        const actualW = (sb.totalRupas / maxR) * barMax;
        const reqX = 110 + (sb.requiredRupas / maxR) * barMax;
        const ok = sb.totalRupas >= sb.requiredRupas;
        return (
          <g key={sb.planet}>
            <text x={12} y={y + 13} fontSize="10.5" fontWeight="bold" fill="#6E1414">
              {S.planet(sb.planet, lang)}
            </text>
            <rect x={110} y={y + 3} width={barMax} height={14} fill="#F3E9D2" rx="4" />
            <rect x={110} y={y + 3} width={actualW} height={14} fill={ok ? '#059669' : '#D97706'} rx="4" />
            <line x1={reqX} y1={y + 1} x2={reqX} y2={y + 19} stroke="#6E1414" strokeWidth="1.5" />
            <text x={570} y={y + 13} fontSize="10" fontWeight="bold" fill="#2D241E">
              {sb.totalRupas.toFixed(2)} / {sb.requiredRupas.toFixed(1)} ({sb.ratio.toFixed(2)}x)
            </text>
          </g>
        );
      })}
      <text x={110} y={h - 6} fontSize="8.5" fill="#5C4B3B">
        {tr(lang, 'गहरी लंबवत रेखा = आवश्यक न्यूनतम रूपा बल', 'Vertical marker = Required Minimum Rupas')}
      </text>
    </svg>
  );
};

export const BhavabalaBarChartSvg: React.FC<{ items: BhavabalaItem[]; lang: Lang }> = ({ items, lang }) => {
  const maxR = Math.max(10, ...items.map((i) => i.totalRupas));
  const w = 680;
  const h = 195;
  const padL = 30;
  const padB = 26;
  const chartW = w - padL - 16;
  const chartH = h - padB - 18;
  const barW = chartW / 12 - 8;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      <rect width={w} height={h} fill="#FFFDF9" rx="8" stroke="#D4AF37" strokeWidth="1" />
      {items.map((bb, idx) => {
        const x = padL + idx * (chartW / 12) + 4;
        const barH = (bb.totalRupas / maxR) * chartH;
        const y = 18 + chartH - barH;
        const fill = bb.totalRupas >= 7 ? '#059669' : bb.totalRupas >= 5.5 ? '#0284C7' : '#D97706';
        return (
          <g key={bb.house}>
            <rect x={x} y={y} width={barW} height={barH} fill={fill} rx="3" />
            <text x={x + barW / 2} y={y - 4} textAnchor="middle" fontSize="8.5" fontWeight="bold" fill="#2D241E">
              {bb.totalRupas.toFixed(1)}
            </text>
            <text x={x + barW / 2} y={h - 8} textAnchor="middle" fontSize="9" fontWeight="bold" fill="#6E1414">
              {tr(lang, `भा.${bb.house}`, `H${bb.house}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

/* ===================================================
   4. KP FORMULA SCORES BAR CHART SVG
   =================================================== */

export const KpDomainScoresSvg: React.FC<{ windows: KpFormulaWindow[]; lang: Lang }> = ({ windows, lang }) => {
  const w = 680;
  const rowH = 27;
  const h = windows.length * rowH + 20;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      <rect width={w} height={h} fill="#FFFDF9" rx="8" stroke="#D4AF37" strokeWidth="1" />
      {windows.map((fw, idx) => {
        const y = 12 + idx * rowH;
        const barW = (fw.score / 100) * 320;
        const fill = fw.score >= 72 ? '#059669' : fw.score >= 54 ? '#D97706' : '#DC2626';
        return (
          <g key={fw.id}>
            <text x={12} y={y + 14} fontSize="10" fontWeight="bold" fill="#6E1414">
              {tr(lang, fw.titleHi, fw.titleEn)} ({fw.formula})
            </text>
            <rect x={285} y={y + 3} width={320} height={14} fill="#F3E9D2" rx="4" />
            <rect x={285} y={y + 3} width={barW} height={14} fill={fill} rx="4" />
            <text x={615} y={y + 14} fontSize="10" fontWeight="bold" fill="#2D241E">
              {fw.score}%
            </text>
          </g>
        );
      })}
    </svg>
  );
};

/* ===================================================
   5. SARVATOBHADRA CHAKRA (9x9 MATRIX) SVG
   =================================================== */

export const SarvatobhadraGridSvg: React.FC<{ chakras: ChakrasData; lang: Lang }> = ({ chakras, lang }) => {
  // Outer ring 28 nakshatra indices mapped around 9x9 perimeter (8 top, 8 right, 8 bottom, 8 left with 4 corners)
  const size = 450;
  const cell = size / 9;

  // Map perimeter cell (r,c) -> 27 nakshatra index or special corner vowel
  const outerCoords: { r: number; c: number; nakIdx?: number; label: string }[] = [];
  let nakCounter = 0;
  // Top row left->right (c=1..7 = 7 naks), c=0 & c=8 corners
  for (let c = 0; c < 9; c++) {
    if (c === 0 || c === 8) {
      outerCoords.push({ r: 0, c, label: c === 0 ? 'अ' : 'आ' });
    } else {
      const nIdx = nakCounter % 27;
      outerCoords.push({ r: 0, c, nakIdx: nIdx, label: S.nakshatra(nIdx, lang).slice(0, 4) });
      nakCounter++;
    }
  }
  // Right col top+1..bottom-1 (r=1..7)
  for (let r = 1; r < 8; r++) {
    const nIdx = nakCounter % 27;
    outerCoords.push({ r, c: 8, nakIdx: nIdx, label: S.nakshatra(nIdx, lang).slice(0, 4) });
    nakCounter++;
  }
  // Bottom row right->left (c=8..0)
  for (let c = 8; c >= 0; c--) {
    if (c === 0 || c === 8) {
      outerCoords.push({ r: 8, c, label: c === 8 ? 'इ' : 'ई' });
    } else {
      const nIdx = nakCounter % 27;
      outerCoords.push({ r: 8, c, nakIdx: nIdx, label: S.nakshatra(nIdx, lang).slice(0, 4) });
      nakCounter++;
    }
  }
  // Left col bottom-1..top+1 (r=7..1)
  for (let r = 7; r >= 1; r--) {
    const nIdx = nakCounter % 27;
    outerCoords.push({ r, c: 0, nakIdx: nIdx, label: S.nakshatra(nIdx, lang).slice(0, 4) });
    nakCounter++;
  }

  const outerMap = new Map(outerCoords.map((o) => [`${o.r}-${o.c}`, o]));

  return (
    <svg viewBox={`0 0 ${size} ${size}`} style={{ width: '100%', maxWidth: '410px', height: 'auto', display: 'block', margin: '0 auto' }}>
      <rect width={size} height={size} fill="#FFFDF9" stroke="#6E1414" strokeWidth="2.5" />
      {Array.from({ length: 9 }, (_, r) =>
        Array.from({ length: 9 }, (__, c) => {
          const key = `${r}-${c}`;
          const outer = outerMap.get(key);
          const isDiag = r === c || r + c === 8;
          const isCenter = r === 4 && c === 4;
          const natalHere = outer?.nakIdx !== undefined ? chakras.natalNakPlanets[outer.nakIdx] ?? [] : [];
          const transitHere = outer?.nakIdx !== undefined ? chakras.transitNakPlanets[outer.nakIdx] ?? [] : [];

          const fill = isCenter
            ? '#6E1414'
            : outer
            ? natalHere.length > 0
              ? '#FEF3C7'
              : '#FAF6EE'
            : isDiag
            ? '#F3E9D2'
            : '#FFFFFF';

          return (
            <g key={key}>
              <rect
                x={c * cell}
                y={r * cell}
                width={cell}
                height={cell}
                fill={fill}
                stroke="#D4AF37"
                strokeWidth="0.9"
              />
              {isCenter ? (
                <text x={c * cell + cell / 2} y={r * cell + cell / 2 + 4} textAnchor="middle" fontSize="9.5" fontWeight="bold" fill="#F5D076">
                  {tr(lang, 'सर्वतोभद्र', 'SBC')}
                </text>
              ) : outer ? (
                <>
                  <text x={c * cell + cell / 2} y={r * cell + 14} textAnchor="middle" fontSize="7.5" fontWeight="bold" fill="#6E1414">
                    {outer.label}
                  </text>
                  {natalHere.length > 0 && (
                    <text x={c * cell + cell / 2} y={r * cell + 28} textAnchor="middle" fontSize="8" fontWeight="bold" fill="#065F46">
                      {natalHere.map((p) => S.planetShort(p, lang)).join(' ')}
                    </text>
                  )}
                  {transitHere.length > 0 && (
                    <text x={c * cell + cell / 2} y={r * cell + 41} textAnchor="middle" fontSize="7.5" fontWeight="bold" fill="#B91C1C">
                      *{transitHere.map((p) => S.planetShort(p, lang)).join(' ')}
                    </text>
                  )}
                </>
              ) : (
                <text x={c * cell + cell / 2} y={r * cell + cell / 2 + 3} textAnchor="middle" fontSize="7.5" fill="#78350F">
                  {isDiag ? '✦' : `${((r + c) % 12) + 1}`}
                </text>
              )}
            </g>
          );
        })
      )}
    </svg>
  );
};

/* ===================================================
   6. KOTA CHAKRA (4 CONCENTRIC FORT LAYERS) SVG
   =================================================== */

export const KotaChakraSvg: React.FC<{ chakras: ChakrasData; lang: Lang }> = ({ chakras, lang }) => {
  const size = 360;
  const cx = size / 2;
  const cy = size / 2;
  const layers = [
    { half: 168, fill: '#FAF6EE', label: tr(lang, 'बाह्य', 'Bahya'), zone: chakras.kotaZones[3] },
    { half: 128, fill: '#FFFDF9', label: tr(lang, 'प्राकार', 'Prakara'), zone: chakras.kotaZones[2] },
    { half: 88, fill: '#FEF3C7', label: tr(lang, 'मध्य', 'Madhya'), zone: chakras.kotaZones[1] },
    { half: 48, fill: '#FEE2E2', label: tr(lang, 'स्तम्भ', 'Stambha'), zone: chakras.kotaZones[0] },
  ];

  return (
    <svg viewBox={`0 0 ${size} ${size}`} style={{ width: '100%', maxWidth: '330px', height: 'auto', display: 'block', margin: '0 auto' }}>
      {layers.map((ly) => (
        <g key={ly.label}>
          <rect
            x={cx - ly.half}
            y={cy - ly.half}
            width={ly.half * 2}
            height={ly.half * 2}
            fill={ly.fill}
            stroke="#8B1E1E"
            strokeWidth="1.6"
            rx="6"
          />
          <text x={cx} y={cy - ly.half + 14} textAnchor="middle" fontSize="9.5" fontWeight="bold" fill="#6E1414">
            {ly.label}: {ly.zone.transitPlanets.length ? ly.zone.transitPlanets.map((p) => S.planetShort(p, lang)).join(', ') : '—'}
          </text>
        </g>
      ))}
      <line x1={cx - 168} y1={cy - 168} x2={cx + 168} y2={cy + 168} stroke="#D4AF37" strokeWidth="1" opacity="0.5" />
      <line x1={cx + 168} y1={cy - 168} x2={cx - 168} y2={cy + 168} stroke="#D4AF37" strokeWidth="1" opacity="0.5" />
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#7F1D1D">
        {tr(lang, 'जन्म नक्षत्र', 'Janma Nak')}
      </text>
      <text x={cx} y={cy + 18} textAnchor="middle" fontSize="8.5" fontWeight="bold" fill="#065F46">
        {chakras.kotaZones[0].natalPlanets.map((p) => S.planetShort(p, lang)).join(' ')}
      </text>
    </svg>
  );
};

/* ===================================================
   7. LO SHU / VEDIC 3x3 GRID BOX
   =================================================== */

const LO_SHU_GRID_LAYOUT: [number, number, number][] = [
  [4, 9, 2],
  [3, 5, 7],
  [8, 1, 6],
];

export const LoShuGridBox: React.FC<{
  counts: Record<number, number>;
  title: string;
  compact?: boolean;
}> = ({ counts, title, compact = false }) => (
  <div style={{ border: '1.5px solid #D4AF37', borderRadius: '8px', padding: compact ? '6px' : '10px', backgroundColor: '#FFFDF9' }}>
    <div style={{ fontSize: compact ? '9.5px' : '11px', fontWeight: 700, color: '#6E1414', textAlign: 'center', marginBottom: '6px' }}>
      {title}
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px', maxWidth: compact ? '145px' : '190px', margin: '0 auto' }}>
      {LO_SHU_GRID_LAYOUT.flat().map((num) => {
        const cnt = counts[num] ?? 0;
        return (
          <div
            key={num}
            style={{
              border: cnt > 0 ? '1.5px solid #8B1E1E' : '1px solid #E5D8BF',
              backgroundColor: cnt > 1 ? '#FEF3C7' : cnt === 1 ? '#FAF6EE' : '#FFFFFF',
              borderRadius: '5px',
              padding: compact ? '6px 2px' : '10px 4px',
              textAlign: 'center',
              fontWeight: 700,
              fontSize: compact ? '10.5px' : '13px',
              color: cnt > 0 ? '#6E1414' : '#9CA3AF',
            }}
          >
            {cnt > 0 ? String(num).repeat(cnt) : `(${num})`}
          </div>
        );
      })}
    </div>
  </div>
);
