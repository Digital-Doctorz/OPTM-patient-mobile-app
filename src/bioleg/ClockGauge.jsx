import React, { useState } from 'react';
import { SEVERITY_COLORS } from './calculator';
import { BiomarkerInfoModal } from './BiomarkerInfoModal.tsx';
import { t } from '../i18n';

// Semicircular BioLeg health clock.
// Mobile-first layout rules (verified at 320/360/390px):
// - The SVG uses safe shapes: wedges, bands, tick marks + numbers, needles.
// - All age values (bio age, chrono age, scale caption) are rendered as
//   HTML below the dial at native font size for perfect readability.

const CX = 320;
const CY = 232;
const RAD = Math.PI / 180;
const rO = 180;
const rI = 112;
const rOB = 180;
const rIB = 140;
const HUBR = 80;
const AMIN = 20;
const AMAX = 85;

const CLOCK_NORMAL = '#10b981';
const CLOCK_MAROON = '#7c0f14';
const CLOCK_EXTREME = '#dc2626';
const CLOCK_NEEDLE = '#1a5f6f';

const clip = (v, a, b) => Math.max(a, Math.min(b, v));
const pt = (r, d) => [CX + r * Math.cos(d * RAD), CY - r * Math.sin(d * RAD)];

function poly(rO2, rI2, d0, d1, n = 16) {
  const points = [];
  for (let i = 0; i <= n; i++) {
    const d = d0 + ((d1 - d0) * i) / n;
    const [x, y] = pt(rO2, d);
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  for (let i = n; i >= 0; i--) {
    const d = d0 + ((d1 - d0) * i) / n;
    const [x, y] = pt(rI2, d);
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return points.join(' ');
}

const ageDeg = (a) => -180 + ((clip(a, AMIN, AMAX) - AMIN) / (AMAX - AMIN)) * 180;

function needlePath(deg, len, half = 5) {
  const u = [Math.cos(deg * RAD), -Math.sin(deg * RAD)];
  const v = [-u[1], u[0]];
  const tip = pt(len, deg);
  const bc = [CX + (HUBR - 6) * u[0], CY + (HUBR - 6) * u[1]];
  const c1 = [bc[0] + v[0] * half, bc[1] + v[1] * half];
  const c2 = [bc[0] - v[0] * half, bc[1] - v[1] * half];
  return `${tip[0].toFixed(1)},${tip[1].toFixed(1)} ${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)}`;
}

export function ClockGauge({ model, calcResult, lang = 'en' }) {
  const [openModal, setOpenModal] = useState(false);
  const [selectedBm, setSelectedBm] = useState(null);

  if (!model || !calcResult) return null;

  const domains = model.domains || [];
  const numDomains = domains.length || 1;
  const W = 180 / numDomains;
  const chrono = Number(calcResult.chronoAge || 0);
  const bio = Number(calcResult.bioAge || chrono);
  const compositeSev = calcResult.severity || 'Normal';
  const hubColor = SEVERITY_COLORS[compositeSev] || SEVERITY_COLORS.Normal;

  const dominantIndex = domains.findIndex((d) => d.code === calcResult.dominantDomainCode);
  const dominantMidDeg = 180 - (dominantIndex >= 0 ? dominantIndex + 0.5 : 0.5) * W;
  const bioDeg = ageDeg(bio);
  const chronoDeg = ageDeg(chrono);

  // Age bands on bottom half: green (healthy), maroon (near chrono), red (high)
  const g0 = AMIN;
  const g1 = Math.max(AMIN, chrono - 3);
  const m0 = Math.max(AMIN, chrono - 3);
  const m1 = Math.min(AMAX, chrono + 3);
  const r0 = Math.min(AMAX, chrono + 3);
  const r1 = AMAX;

  const handleDomainTap = (domainCode, domainName) => {
    const firstBm = domains.find((d) => d.code === domainCode)?.bms?.[0];
    if (firstBm) {
      setSelectedBm({ biomarkerId: firstBm.id, domainCode, domainName });
      setOpenModal(true);
    }
  };

  return (
    <div className="w-full relative">
      <svg
        viewBox="68 24 496 448"
        role="img"
        aria-label="BioLeg biological age clock"
        className="w-full h-auto block select-none"
      >
        {/* Domain wedges */}
        {domains.map((d, i) => {
          const d0 = 180 - i * W;
          const d1 = 180 - (i + 1) * W;
          const mid = 180 - (i + 0.5) * W;
          const domRes = calcResult.domainResults?.[d.code];
          const sc = domRes ? domRes.domainScore : 0;
          const sev = domRes ? domRes.severity : 'Normal';
          const col = SEVERITY_COLORS[sev] || SEVERITY_COLORS.Normal;
          const [px, py] = pt(146, mid);
          const rot = 90 - mid;
          return (
            <g
              key={d.code}
              className="clock-domain-chip"
              onClick={() => handleDomainTap(d.code, d.name)}
              style={{ cursor: 'pointer' }}
              title={t(lang, 'tapBiomarkers', { name: d.name })}
            >
              <polygon points={poly(rO, rI, d0, d1)} fill={col} stroke="#ffffff" strokeWidth="2" />
              <text
                x={px.toFixed(1)}
                y={py.toFixed(1)}
                transform={`rotate(${rot.toFixed(1)} ${px.toFixed(1)} ${py.toFixed(1)})`}
                textAnchor="middle"
                fill="#ffffff"
                fontWeight="800"
                style={{ paintOrder: 'stroke', stroke: 'rgba(15,23,32,0.35)', strokeWidth: 3, strokeLinejoin: 'round' }}
              >
                <tspan x={px.toFixed(1)} dy="-6" fontSize="20">
                  {d.code}
                </tspan>
                <tspan x={px.toFixed(1)} dy="22" fontSize="16">
                  {sc.toFixed(2)}
                </tspan>
              </text>
            </g>
          );
        })}

        {/* Bottom age bands */}
        {g0 < g1 && <polygon points={poly(rOB, rIB, ageDeg(g0), ageDeg(g1))} fill={CLOCK_NORMAL} />}
        {m0 < m1 && <polygon points={poly(rOB, rIB, ageDeg(m0), ageDeg(m1))} fill={CLOCK_MAROON} />}
        {r0 < r1 && <polygon points={poly(rOB, rIB, ageDeg(r0), ageDeg(r1))} fill={CLOCK_EXTREME} />}

        {/* Decade ticks */}
        {[20, 30, 40, 50, 60, 70, 80].map((a) => {
          const d = ageDeg(a);
          const p1 = pt(rOB, d);
          const p2 = pt(rOB + 12, d);
          const t = pt(rOB + 36, d); // Restored slightly larger radius to ensure text halo clearance
          return (
            <g key={`tick_${a}`}>
              <line x1={p1[0].toFixed(1)} y1={p1[1].toFixed(1)} x2={p2[0].toFixed(1)} y2={p2[1].toFixed(1)} stroke="#47616e" strokeWidth="2.5" />
              <text
                x={t[0].toFixed(1)} y={t[1].toFixed(1)} textAnchor="middle" dy="0.35em" fontSize="24" fontWeight="800" fill="#33505c"
                style={{ paintOrder: 'stroke', stroke: '#ffffff', strokeWidth: 4, strokeLinejoin: 'round' }}
              >
                {a}
              </text>
            </g>
          );
        })}
        {/* Endpoint label */}
        <text
          x={pt(rOB + 36, ageDeg(AMAX))[0].toFixed(1)}
          y={pt(rOB + 36, ageDeg(AMAX))[1].toFixed(1)}
          textAnchor="middle" dy="0.35em" fontSize="24" fontWeight="800" fill="#33505c"
          style={{ paintOrder: 'stroke', stroke: '#ffffff', strokeWidth: 4, strokeLinejoin: 'round' }}
        >
          {AMAX}
        </text>

        {/* Chronological age marker */}
        <line
          x1={pt(rIB - 4, chronoDeg)[0].toFixed(1)}
          y1={pt(rIB - 4, chronoDeg)[1].toFixed(1)}
          x2={pt(rOB + 4, chronoDeg)[0].toFixed(1)}
          y2={pt(rOB + 4, chronoDeg)[1].toFixed(1)}
          stroke="#5a6f79"
          strokeWidth="2.5"
          strokeDasharray="5 4"
        />

        {/* Bio-age marker line */}
        <line
          x1={pt(rIB - 6, bioDeg)[0].toFixed(1)}
          y1={pt(rIB - 6, bioDeg)[1].toFixed(1)}
          x2={pt(rOB + 6, bioDeg)[0].toFixed(1)}
          y2={pt(rOB + 6, bioDeg)[1].toFixed(1)}
          stroke="#1a1f28"
          strokeWidth="3.5"
        />

        {/* Minute hand: dominant domain. Hour hand: bio age (kept short of the
            wedge labels at r=146 so the needle never strikes through text). */}
        <polygon points={needlePath(dominantMidDeg, 104)} fill={CLOCK_NEEDLE} />
        <polygon points={needlePath(bioDeg, 126)} fill={CLOCK_NEEDLE} />

        {/* Center hub — every line sized to fit inside the ring */}
        <circle cx={CX} cy={CY} r={HUBR} fill="#ffffff" stroke={hubColor} strokeWidth="10" />
        <text x={CX} y={CY - 32} textAnchor="middle" fontSize="13" fill="#4f6671" fontWeight="800">
          {t(lang, 'biolegHealth')}
        </text>
        <text x={CX} y={CY + 20} textAnchor="middle" fontSize="40" fontWeight="800" fill={hubColor}>
          {Number(calcResult.compositeScore || 0).toFixed(2)}
        </text>
        <text x={CX} y={CY + 46} textAnchor="middle" fontSize="14" fontWeight="800" fill="#546e7a">
          {compositeSev}
        </text>
      </svg>

      {/* Age readouts — native HTML size, always fully readable, never overlap the dial */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold"
          style={{ backgroundColor: `${hubColor}1f`, color: hubColor }}
        >
          {t(lang, 'biologicalLegAge')}
          <span className="font-extrabold">{bio.toFixed(1)} {t(lang, 'yrs')}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low px-3 py-1.5 text-[13px] font-semibold text-on-surface-variant">
          {t(lang, 'chronologicalAge')}
          <span className="font-extrabold text-on-surface">{chrono} {t(lang, 'yrs')}</span>
        </span>
      </div>
      <p className="mt-1.5 text-center text-[12px] leading-snug text-on-surface-variant">
        {t(lang, 'scaleCaption')}
      </p>

      {/* Risk legend */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[12px] font-medium text-on-surface-variant">
        <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full" style={{ background: CLOCK_NORMAL }} />{t(lang, 'lowerRisk')}</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full" style={{ background: CLOCK_MAROON }} />{t(lang, 'nearChrono')}</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full" style={{ background: CLOCK_EXTREME }} />{t(lang, 'higherRisk')}</span>
      </div>

      {/* Domain chips — clickable to open biomarker info popup */}
      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
        {domains.map((d) => {
          const domRes = calcResult.domainResults?.[d.code];
          const sev = domRes ? domRes.severity : 'Normal';
          const col = SEVERITY_COLORS[sev] || SEVERITY_COLORS.Normal;
          const firstBm = d.bms?.[0];
          return (
            <span
              key={d.code}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low px-2.5 py-1 text-[11px] font-semibold text-on-surface cursor-pointer select-none"
              onClick={() => handleDomainTap(d.code, d.name)}
              title={t(lang, 'tapBiomarkerDetails', { name: d.name })}
              style={{ transition: 'all 0.12s ease' }}
            >
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: col }} />
              {d.code} · {d.name}
              <span className="font-medium text-on-surface-variant">{sev}</span>
            </span>
          );
        })}
      </div>

      {/* Opaque Glass Biomarker Info Popup */}
      <BiomarkerInfoModal
        lang={lang}
        isOpen={openModal}
        onClose={() => setOpenModal(false)}
        biomarkerId={selectedBm?.biomarkerId}
        domainCode={selectedBm?.domainCode}
        domainName={selectedBm?.domainName}
        currentValue={selectedBm ? (calcResult.biomarkers?.find((b) => b.id === selectedBm.biomarkerId)?.value ?? null) : null}
        absZ={selectedBm ? (calcResult.biomarkers?.find((b) => b.id === selectedBm.biomarkerId)?.absZ ?? null) : null}
      />
    </div>
  );
}
