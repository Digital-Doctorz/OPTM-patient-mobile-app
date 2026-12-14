import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { t } from './i18n';
import {
  calculateModelResults,
  biomarkerValuesToMap,
  classifySeverity,
  classifyDomainSeverity,
  SEVERITY_BG,
  SEVERITY_COLORS,
} from './bioleg/calculator';
import { getBiomarkerClinicalInfo } from './bioleg/clinicalData';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

function Icon({ name, size = 20, fill = 0, className = '' }) {
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      style={{ fontVariationSettings: `'FILL' ${fill}, 'wght' 400, 'GRAD' 0, 'opsz' ${size}`, fontSize: size, lineHeight: 1 }}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}

export default function AIReportModal({
  isOpen,
  onClose,
  data,
  activeModel,
  lang,
  onDownloadPdf,
}) {
  const [generating, setGenerating] = useState(false);
  const [reportReady, setReportReady] = useState(false);
  const [activeSection, setActiveSection] = useState('overview');

  const results = useMemo(
    () => calculateModelResults(activeModel, biomarkerValuesToMap(data.biomarkerValues), data.chronoAge, 1.0),
    [data.biomarkerValues, data.chronoAge, activeModel],
  );

  const painHistory = data.painHistory || [];
  const exercises = data.exercises || [];
  const completedCount = exercises.filter((e) => e.completed).length;
  const exercisePct = Math.round((completedCount / Math.max(exercises.length, 1)) * 100);
  const medsTakenCount = data.medications.filter((m) => m.taken).length;
  const medsTotal = data.medications.length;
  const medAdherence = Math.round((medsTakenCount / Math.max(medsTotal, 1)) * 100);

  const firstPain = painHistory[0]?.pain ?? data.painScore;
  const lastPain = painHistory[painHistory.length - 1]?.pain ?? data.painScore;
  const painChange = firstPain - lastPain;

  const firstRom = painHistory[0]?.rom ?? 70;
  const lastRom = painHistory[painHistory.length - 1]?.rom ?? 74;
  const romGain = lastRom - firstRom;

  const avgPain = painHistory.length > 0 ? painHistory.reduce((s, p) => s + p.pain, 0) / painHistory.length : data.painScore;

  const domainMap = {
    IR: { labelKey: 'aiDomainInflammatory', icon: 'biotech', color: 'from-tertiary-container to-tertiary-fixed-dim' },
    MCDR: { labelKey: 'aiDomainMuscleCartilage', icon: 'fitness_center', color: 'from-secondary-container to-secondary-fixed-dim' },
    BTR: { labelKey: 'aiDomainBone', icon: 'bone', color: 'from-surface-container-high to-surface-container' },
    CMR: { labelKey: 'aiDomainCardio', icon: 'favorite', color: 'from-tertiary-container to-tertiary-fixed-dim' },
    NVFR: { labelKey: 'aiDomainNeuro', icon: 'psychology', color: 'from-secondary-container to-secondary-fixed-dim' },
    IRF: { labelKey: 'aiDomainInflammatory', icon: 'biotech', color: 'from-tertiary-container to-tertiary-fixed-dim' },
    AVF: { labelKey: 'aiDomainNeuro', icon: 'favorite', color: 'from-secondary-container to-secondary-fixed-dim' },
    PNF: { labelKey: 'aiDomainNeuro', icon: 'psychology', color: 'from-tertiary-container to-tertiary-fixed-dim' },
    CMF: { labelKey: 'aiDomainCardio', icon: 'favorite', color: 'from-tertiary-container to-tertiary-fixed-dim' },
    MHF: { labelKey: 'aiDomainMuscleCartilage', icon: 'fitness_center', color: 'from-secondary-container to-secondary-fixed-dim' },
    BHF: { labelKey: 'aiDomainBone', icon: 'bone', color: 'from-surface-container-high to-surface-container' },
    RFF: { labelKey: 'aiDomainBone', icon: 'bone', color: 'from-surface-container-high to-surface-container' },
  };

  const handleGenerate = () => {
    setGenerating(true);
    setReportReady(false);
    setTimeout(() => {
      setGenerating(false);
      setReportReady(true);
    }, 1200);
  };

  const svgPainPath = useMemo(() => {
    if (painHistory.length === 0) return '';
    const width = 340;
    const height = 160;
    const padX = 24;
    const padY = 20;
    const innerW = width - padX * 2;
    const innerH = height - padY * 2;
    const xFor = (i) => padX + (i * innerW) / Math.max(painHistory.length - 1, 1);
    const yFor = (v) => padY + (1 - v / 10) * innerH;
    return painHistory.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(p.pain).toFixed(1)}`).join(' ');
  }, [painHistory]);

  const svgRomPath = useMemo(() => {
    if (painHistory.length === 0) return '';
    const width = 340;
    const height = 160;
    const padX = 24;
    const padY = 20;
    const innerW = width - padX * 2;
    const innerH = height - padY * 2;
    const xFor = (i) => padX + (i * innerW) / Math.max(painHistory.length - 1, 1);
    const yFor = (v) => padY + (1 - v / 135) * innerH;
    return painHistory.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(p.rom).toFixed(1)}`).join(' ');
  }, [painHistory]);

  const severityColor = (sev) => {
    const bg = SEVERITY_BG[sev];
    return bg || 'bg-surface-container-low text-on-surface-variant';
  };

  const domainList = useMemo(() => {
    return results.domains.map((d) => {
      const info = domainMap[d.code] || { labelKey: 'aiDomainNeuro', icon: 'science', color: 'from-surface-container-high to-surface-container' };
      const sevClass = severityColor(d.severity);
      return {
        code: d.code,
        label: t(lang, info.labelKey),
        score: d.score,
        severity: d.severity,
        sevClass,
        icon: info.icon,
        color: info.color,
        biomarkerCount: (results.domainResults[d.code]?.biomarkerResults || []).length,
      };
    });
  }, [results.domains, lang]);

  const biomarkerList = useMemo(() => {
    return results.biomarkers.map((b) => {
      const info = getBiomarkerClinicalInfo(b.id);
      const sev = classifySeverity(Math.abs(b.z));
      const sevClass = severityColor(sev);
      let status = 'normal';
      if (b.direction === 'up_bad' && b.value > b.mean) status = 'elevated';
      if (b.direction === 'down_bad' && b.value < b.mean) status = 'low';
      if (b.direction === 'normal_best') {
        const rangeParts = (info.refRange || '').split(' – ');
        const lo = parseFloat(rangeParts[0]);
        const hi = parseFloat(rangeParts[1]);
        if ((!Number.isNaN(lo) && b.value < lo) || (!Number.isNaN(hi) && b.value > hi)) status = 'off';
      }
      return { ...b, info, sev, sevClass, status };
    });
  }, [results.biomarkers, lang]);

  const handleDownload = useCallback(() => {
    const dateStr = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
    const recoveryScore = Math.round(100 - results.compositeScore * 10);
    const fileName = `OPTM-AI-Report-${data.patientId}-${new Date().toISOString().slice(0, 10)}.pdf`;

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'pt',
      format: 'a4',
    });

    const pageWidth = doc.internal.pageSize.getWidth(); // 595.28 pt
    const pageHeight = doc.internal.pageSize.getHeight(); // 841.89 pt
    const margin = 40;
    const contentWidth = Math.round(pageWidth - margin * 2);
    const INK = '#131b2e';
    const INK_SOFT = '#40484b';
    const INK_FAINT = '#6b757a';
    const LINE = '#d9dde8';
    const CARD_BG = '#ffffff';
    const CARD_SOFT = '#f2f3ff';
    const TEAL_DARK = '#003641';
    const TEAL = '#006b5f';
    const TEAL_TINT_DARK = '#d7f8f0';
    // jsPDF v4 roundedRect rejects non-integer geometry and 'FS' style — round, map FS->DF.
    const R = (n) => Math.round(Number(n) || 0);
    const rr = (x, y, w, h, rx, ry, style) => doc.roundedRect(R(x), R(y), R(w), R(h), R(rx), R(ry), style === 'FS' ? 'DF' : style);
    const footer = (pageNum, totalPages) => {
      const y = pageHeight - 28;
      doc.setDrawColor(LINE); doc.setLineWidth(0.7);
      doc.line(margin, y - 8, pageWidth - margin, y - 8);
      doc.setTextColor(INK_SOFT); doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
      doc.text('OPTM Health Care — Precision Musculoskeletal & Pain Recovery', margin, y);
      doc.text(`${pageNum} / ${totalPages}`, pageWidth - margin, y, { align: 'right' });
    };

    // ---------- helpers ----------

    const sevHex = (sev) => {
      const m = {
        Normal: '#10b981',
        Mild: '#f59e0b',
        Moderate: '#0ea5e9',
        Severe: '#f97316',
        Extreme: '#dc2626',
      };
      return m[sev] || '#40484b';
    };

    const wrapText = (text, maxWidth, fontSize) => {
      const words = text.split(' ');
      const lines = [];
      let current = '';
      words.forEach((w) => {
        const test = current ? `${current} ${w}` : w;
        if (doc.getTextWidth(test) <= maxWidth) current = test;
        else { lines.push(current); current = w; }
      });
      if (current) lines.push(current);
      return lines;
    };

    // =====================================================
    // PAGE 1 — Cover / Summary
    // =====================================================
    // Header band
    doc.setFillColor(TEAL_DARK);
    doc.rect(0, 0, pageWidth, 150, 'F');
    doc.setFillColor(TEAL);
    doc.rect(0, 150, pageWidth, 6, 'F');

    // Brand lockup in band
    doc.setFillColor('#ffffff');
    doc.circle(70, 75, 30, 'F');
    doc.setTextColor(TEAL_DARK);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(20);
    doc.text('OPTM', 70, 82, { align: 'center' });

    doc.setTextColor('#ffffff');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(17);
    doc.text('OPTM Health Care', 114, 70);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    doc.setTextColor('#b5ebfb');
    doc.text('Precision Musculoskeletal & Pain Recovery', 114, 86);

    // Title block
    doc.setTextColor(INK);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(22);
    doc.text(t(lang, 'aiReportTitle'), margin, 196);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
    doc.setTextColor(INK_SOFT);
    doc.text(t(lang, 'aiReportSubtitle'), margin, 214);

    // Patient meta table — one aligned grid
    const metaY = 236;
    const metaRows = [
      ['Patient', String(data.patientName ?? '')],
      ['Patient ID', String(data.patientId ?? '')],
      ['Report date', dateStr],
      ['Assessment model', String(activeModel?.name ?? '')],
    ];
    doc.setFillColor(CARD_BG); doc.setDrawColor(LINE); doc.setLineWidth(0.7);
    rr(margin, metaY, contentWidth, metaRows.length * 18 + 12, 8, 8, 'FS');
    metaRows.forEach((row, i) => {
      const ry = metaY + 20 + i * 18;
      if (i > 0) { doc.setDrawColor(LINE); doc.setLineWidth(0.4); doc.line(margin + 10, ry - 12, pageWidth - margin - 10, ry - 12); }
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(INK_SOFT);
      doc.text(row[0], margin + 12, ry);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(INK);
      doc.text(row[1], margin + 140, ry);
    });

    // Recovery score card
    const scoreY = metaY + metaRows.length * 18 + 36;
    const scoreH = 92;
    doc.setFillColor(CARD_BG); doc.setDrawColor(LINE); doc.setLineWidth(0.7);
    rr(margin, scoreY, contentWidth, scoreH, 8, 8, 'FS');

    doc.setFillColor(TEAL_DARK);
    rr(margin, scoreY, 150, scoreH, 8, 8, 'F');
    doc.rect(margin + 120, scoreY, 30, scoreH, 'F');

    doc.setTextColor('#ffffff');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
    doc.text(t(lang, 'aiOverallScore'), margin + 15, scoreY + 24);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(38);
    doc.text(String(recoveryScore), margin + 15, scoreY + 58);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(12);
    doc.text('/100', margin + 15 + doc.getTextWidth(String(recoveryScore)) + 8, scoreY + 58);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    doc.setTextColor('#b5ebfb');
    doc.text('Recovery score', margin + 15, scoreY + 74);

    // Score details — three aligned columns
    const delta = results.deltaAge;
    const deltaText = delta <= 0 ? `-${Math.abs(delta).toFixed(1)} yrs` : `+${delta.toFixed(1)} yrs`;
    const deltaColor = delta <= 0 ? '#10b981' : '#dc2626';
    const cols = [
      { label: 'Biological age', value: `${Number(results.bioAge).toFixed(1)} yrs`, color: INK },
      { label: 'Chronological age', value: `${data.chronoAge} yrs`, color: INK },
      { label: t(lang, 'aiImprovement'), value: deltaText, color: deltaColor },
    ];
    cols.forEach((c, i) => {
      const cx = margin + 175 + i * 118;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(INK_SOFT);
      doc.text(c.label, cx, scoreY + 30);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(c.color);
      doc.text(c.value, cx, scoreY + 50);
    });

    // Key stats row
    const statsY = scoreY + scoreH + 18;
    const stats = [
      { label: t(lang, 'recoveryDay'), value: t(lang, 'dayN', { n: data.recoveryDay }) },
      { label: t(lang, 'currentPain'), value: `${data.painScore}/10` },
      { label: t(lang, 'dayStreak'), value: t(lang, 'dayStreakDays', { n: data.streak }) },
      { label: 'Treatment', value: String(activeModel?.name ?? '') },
    ];
    const statGap = 10;
    const statW = (contentWidth - statGap * 3) / 4;
    stats.forEach((s, i) => {
      const x = margin + i * (statW + statGap);
      doc.setFillColor(CARD_BG); doc.setDrawColor(LINE); doc.setLineWidth(0.7);
      rr(x, statsY, statW, 56, 8, 8, 'FS');
      doc.setFillColor(TEAL);
      doc.circle(x + statW / 2, statsY + 18, 4, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(INK_SOFT);
      doc.text(s.label.toUpperCase(), x + statW / 2, statsY + 38, { align: 'center' });
      doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(INK);
      doc.text(s.value, x + statW / 2, statsY + 52, { align: 'center' });
    });

    // Journey note
    const noteY = statsY + 56 + 22;
    doc.setTextColor(INK_SOFT);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    const noteLines = wrapText(t(lang, 'aiReportNote'), contentWidth, 9);
    doc.text(noteLines, margin, noteY);
    footer(1, 4);

    doc.addPage();

    // =====================================================
    // PAGE 2 — Trends (Pain & ROM Charts)
    // =====================================================
    doc.setTextColor(TEAL_DARK);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(17);
    doc.text('Recovery Trends', margin, 54);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    doc.setTextColor(INK_SOFT);
    doc.text('Pain score and range of motion tracked across your treatment journey.', margin, 70);

    const chartH = 252;
    const chartY = 88;
    const chartW = (contentWidth - 12) / 2;
    const chartCard = (x, title, accent) => {
      doc.setFillColor(CARD_BG); doc.setDrawColor(LINE); doc.setLineWidth(0.7);
      rr(x, chartY, chartW, chartH, 8, 8, 'FS');
      doc.setFillColor(accent);
      doc.circle(x + 18, chartY + 19, 4, 'F');
      doc.setTextColor(INK);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
      doc.text(title, x + 28, chartY + 23);
    };
    const drawTrend = (x, getVal, maxVal, gridVals, labels, accent) => {
      const padL = 30, padR = 10;
      const px = x + 12, py = chartY + 38;
      const innerW = chartW - 22 - padL - padR;
      const innerH = 118;
      doc.setDrawColor(LINE); doc.setLineWidth(0.5);
      gridVals.forEach((v) => {
        const y = py + innerH - (v / maxVal) * innerH;
        doc.line(px + padL, y, px + padL + innerW, y);
      });
      doc.setTextColor(INK_SOFT);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7);
      gridVals.forEach((v) => {
        const y = py + innerH - (v / maxVal) * innerH;
        doc.text(String(v), px + padL - 4, y + 2, { align: 'right' });
      });
      if (painHistory.length === 0) return;
      const pts = painHistory.map((p, i) => ({
        x: px + padL + (painHistory.length === 1 ? innerW / 2 : (i * innerW) / (painHistory.length - 1)),
        y: py + innerH - (getVal(p) / maxVal) * innerH,
      }));
      doc.setDrawColor(accent); doc.setLineWidth(1.6);
      for (let i = 1; i < pts.length; i++) doc.line(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
      doc.setFillColor(accent);
      pts.forEach((pt) => doc.circle(pt.x, pt.y, 2.2, 'F'));
      doc.setTextColor(INK_SOFT);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7);
      pts.forEach((pt, i) => doc.text(labels[i], pt.x, py + innerH + 12, { align: 'center' }));
    };
    const trendLabels = painHistory.map((p) => t(lang, 'dayN', { n: p.day }));

    // Pain chart
    chartCard(margin, t(lang, 'aiPainTrend'), '#dc2626');
    drawTrend(margin, (p) => p.pain, 10, [0, 5, 10], trendLabels, '#dc2626');
    const painSummaryY = chartY + 196;
    doc.setTextColor(INK);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
    doc.text(`Average: ${avgPain.toFixed(1)}/10`, margin + 14, painSummaryY);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(INK_SOFT);
    doc.text(
      painChange >= 0 ? `Pain decreased by ${painChange.toFixed(1)} points from start` : `Pain increased by ${Math.abs(painChange).toFixed(1)} points`,
      margin + 14,
      painSummaryY + 14
    );

    // ROM chart
    const romX = margin + chartW + 12;
    chartCard(romX, t(lang, 'aiRomTrend'), TEAL);
    drawTrend(romX, (p) => p.rom, 135, [45, 90, 135], trendLabels, TEAL);
    doc.setTextColor(INK_SOFT);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7);
    doc.text('°', romX + 13, chartY + 48, { align: 'right' });
    const romSummaryY = chartY + 196;
    doc.setTextColor(INK);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
    doc.text(`Gain: ${romGain >= 0 ? '+' : ''}${romGain}°`, romX + 14, romSummaryY);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(INK_SOFT);
    doc.text(
      romGain >= 0 ? `Range of motion improved from ${firstRom}° to ${lastRom}°` : `Range of motion changed from ${firstRom}° to ${lastRom}°`,
      romX + 14,
      romSummaryY + 14
    );

    // Metric cards below charts
    const cardsY = chartY + chartH + 16;
    const cards = [
      { label: t(lang, 'aiFlexibility'), value: t(lang, 'dayStreakDays', { n: data.streak }), sub: 'Daily consistency', accent: TEAL },
      { label: t(lang, 'aiExercises'), value: `${exercisePct}%`, sub: `${completedCount} of ${exercises.length} complete`, accent: '#0ea5e9' },
      { label: t(lang, 'aiMedAdherence'), value: `${medAdherence}%`, sub: `${medsTakenCount} of ${medsTotal} doses`, accent: '#10b981' },
      { label: t(lang, 'aiDomainNeuro'), value: results.deltaAge <= 0 ? 'Stable' : 'Watch', sub: 'Nerve & vascular', accent: results.deltaAge <= 0 ? '#10b981' : '#dc2626' },
    ];
    const cardGap = 10;
    const cardW = (contentWidth - cardGap * 3) / 4;
    const cardH = 64;
    cards.forEach((c, i) => {
      const x = margin + i * (cardW + cardGap);
      doc.setFillColor(CARD_BG); doc.setDrawColor(LINE); doc.setLineWidth(0.7);
      rr(x, cardsY, cardW, cardH, 8, 8, 'FS');
      doc.setFillColor(c.accent);
      doc.circle(x + 16, cardsY + 16, 4, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(INK_SOFT);
      doc.text(c.label.toUpperCase(), x + 26, cardsY + 19);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor(INK);
      doc.text(c.value, x + 12, cardsY + 38);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(INK_FAINT);
      const subLines = wrapText(c.sub, cardW - 20, 7.5).slice(0, 2);
      doc.text(subLines, x + 12, cardsY + 50);
    });
    footer(2, 4);

    doc.addPage();

    // =====================================================
    // PAGE 3 — Biomarkers
    // =====================================================
    doc.setTextColor(TEAL_DARK);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(17);
    doc.text(t(lang, 'aiBiomarkers'), margin, 54);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    doc.setTextColor(INK_SOFT);
    doc.text(t(lang, 'aiBiomarkersSub'), margin, 70);

    // Build table rows per domain
    const domainGrouped = {};
    results.domains.forEach((d) => {
      if (!domainGrouped[d.code]) domainGrouped[d.code] = [];
      domainGrouped[d.code].push({
        code: d.code,
        name: d.name,
        bms: (results.domainResults[d.code]?.biomarkerResults || []).map((r) => ({
          id: r.biomarker.id,
          name: r.biomarker.name,
          tag: r.biomarker.tag,
          unit: r.biomarker.unit,
          value: r.value,
          mean: r.biomarker.mean,
          z: r.zScore,
          absZ: r.absZ,
          direction: r.biomarker.direction,
          domain: d.name,
        })),
      });
    });

    let tableY = 88;
    Object.entries(domainGrouped).forEach(([key, entries]) => {
      const dom = entries[0];
      if (tableY > pageHeight - 120) {
        footer(3, 4);
        doc.addPage();
        tableY = 48;
      }
      doc.setFillColor(TEAL_TINT_DARK);
      rr(margin, tableY, contentWidth, 20, 4, 4, 'F');
      doc.setTextColor(TEAL_DARK);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
      doc.text(dom.name, margin + 10, tableY + 14);
      tableY += 24;

      const tableData = entries.flatMap((e) =>
        e.bms.map((b) => {
          const sev = classifySeverity(Math.abs(b.z));
          return [
            String(b.tag ?? b.name ?? ''),
            String(b.value ?? ''),
            String(b.unit ?? ''),
            sev,
          ];
        })
      );

      autoTable(doc, {
        startY: tableY,
        head: [[t(lang, 'biomarkerIdLabel'), 'Value', 'Unit', 'Severity']],
        body: tableData,
        theme: 'plain',
        styles: { fontSize: 8.5, cellPadding: { top: 3, bottom: 3, left: 6, right: 6 }, textColor: INK, lineColor: LINE, lineWidth: 0.4 },
        headStyles: { fillColor: TEAL_DARK, textColor: '#ffffff', fontSize: 8.5 },
        alternateRowStyles: { fillColor: CARD_SOFT },
        margin: { left: margin, right: margin },
        didParseCell: (data) => {
          if (data.section === 'body' && data.column.index === 3) {
            data.cell.styles.textColor = sevHex(String(data.cell.raw ?? ''));
            data.cell.styles.fontStyle = 'bold';
          }
        },
      });

      const finalY = doc.lastAutoTable?.finalY ?? tableY + 40;
      tableY = finalY + 16;
    });

    // Severity legend
    doc.setTextColor(INK_SOFT);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
    const legend = [
      { label: 'Normal', color: '#10b981' },
      { label: 'Mild', color: '#f59e0b' },
      { label: 'Moderate', color: '#0ea5e9' },
      { label: 'Severe', color: '#f97316' },
      { label: 'Extreme', color: '#dc2626' },
    ];
    let lx = margin;
    legend.forEach((l) => {
      doc.setFillColor(l.color);
      doc.circle(lx, tableY + 2, 3, 'F');
      doc.setTextColor(INK_SOFT);
      doc.text(l.label, lx + 7, tableY + 4);
      lx += doc.getTextWidth(l.label) + 25;
    });
    footer(3, 4);

    doc.addPage();

    // =====================================================
    // PAGE 4 — Recommendations
    // =====================================================
    doc.setTextColor(TEAL_DARK);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(17);
    doc.text(t(lang, 'aiRecommendations'), margin, 54);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    doc.setTextColor(INK_SOFT);
    doc.text(t(lang, 'aiRecommendationsSub'), margin, 70);

    const recommendations = [
      {
        title: 'Continue daily mobility exercises',
        body: 'Your ROM is improving — keep doing your prescribed stretches and strength work 3–5x per week.',
      },
      {
        title: 'Keep medication on schedule',
        body: 'Adherence above 90% gives your body the support it needs to heal. Set daily reminders.',
      },
      {
        title: 'Track pain & ROM weekly',
        body: 'Logging pain and range of motion helps your care team adjust your plan.',
      },
      {
        title: 'Review biomarkers with clinician',
        body: 'Bring this report to your next OPTM appointment for a clinical review.',
      },
    ];

    let recY = 90;
    recommendations.forEach((r, i) => {
      const cardH = 64;
      doc.setFillColor(CARD_BG); doc.setDrawColor(LINE); doc.setLineWidth(0.7);
      rr(margin, recY, contentWidth, cardH, 8, 8, 'FS');
      doc.setFillColor(TEAL);
      doc.circle(margin + 22, recY + 22, 13, 'F');
      doc.setTextColor('#ffffff');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
      doc.text(String(i + 1), margin + 22, recY + 27, { align: 'center' });

      doc.setTextColor(INK);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
      doc.text(r.title, margin + 48, recY + 22);

      doc.setTextColor(INK_SOFT);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
      const bodyLines = wrapText(r.body, contentWidth - 72, 9.5);
      doc.text(bodyLines, margin + 48, recY + 36);

      recY += cardH + 14;
    });

    // Footer note + footer
    doc.setTextColor(INK_SOFT);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    doc.text('This report is generated from your personal treatment data stored on this device. Share it with your care team for clinical review.', margin, recY + 8);
    footer(4, 4);

    // Save — blob URL + anchor click (most reliable across mobile browsers)
    try {
      const blob = doc.output('blob');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (err) {
      // Fallback to jsPDF's built-in saver
      doc.save(fileName);
    }
    if (onDownloadPdf) onDownloadPdf({ fileName, generatedAt: new Date().toISOString() });
  }, [
    data, results, activeModel, domainList, biomarkerList, painHistory,
    firstPain, lastPain, painChange, firstRom, lastRom, romGain, avgPain,
    exercisePct, medAdherence, medsTakenCount, medsTotal, completedCount,
    exercises.length, lang, onDownloadPdf,
  ]);

  if (!isOpen) return null;

  const noData = painHistory.length === 0 && results.biomarkers.length === 0;

  return (
    <div className="fixed inset-0 z-[70] bg-on-surface/40 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={t(lang, 'aiReportTitle')}>
      <div className="w-full max-w-[520px] max-h-[92vh] rounded-3xl bg-surface-container-lowest backdrop-blur-2xl border border-outline-variant/20 shadow-2xl overflow-hidden flex flex-col animate-[fadeIn_0.4s_ease-out_forwards]">
        {/* Header */}
        <div className="relative p-5 bg-gradient-to-br from-primary via-primary-container to-secondary text-on-primary overflow-hidden">
          <div className="absolute -right-12 -top-12 w-32 h-32 rounded-full bg-on-primary/10 blur-3xl" />
          <div className="absolute -left-16 -bottom-16 w-40 h-40 rounded-full bg-on-primary/5 blur-2xl" />
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-on-primary/15 flex items-center justify-center shadow-lg">
                <Icon name="auto_awesome" size={28} fill={1} className="text-secondary-fixed" />
              </div>
              <div>
                <h2 className="text-headline-lg-mobile text-on-primary leading-tight">{t(lang, 'aiReportTitle')}</h2>
                <p className="text-body-sm text-on-primary/90">{t(lang, 'aiReportSubtitle')}</p>
              </div>
            </div>
            <button onClick={onClose} className="w-10 h-10 rounded-full bg-on-primary/15 flex items-center justify-center text-on-primary hover:bg-on-primary/25 transition-all duration-200" aria-label={t(lang, 'close')}>
              <Icon name="close" size={20} fill={1} />
            </button>
          </div>
          <div className="mt-4 flex items-center justify-between gap-3 px-2">
            <span className="text-label-sm text-on-primary/80 flex items-center gap-1.5">
              <Icon name="today" size={14} fill={1} className="text-secondary-fixed" />
              {t(lang, 'aiReportDate')}: {new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
            <span className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${results.severity === 'Normal' ? 'bg-emerald-100 text-emerald-700' : results.severity === 'Mild' ? 'bg-amber-100 text-amber-700' : results.severity === 'Moderate' ? 'bg-sky-100 text-sky-700' : 'bg-rose-100 text-rose-700'}`}>
              {t(lang, `aiDomain${results.severity}`) || results.severity}
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {!reportReady && !generating ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="w-20 h-20 rounded-full bg-surface-container-low flex items-center justify-center mb-4">
                <Icon name="analytics" size={32} fill={0} className="text-on-surface-variant" />
              </div>
              <h3 className="text-headline-md text-on-surface mb-2">{t(lang, 'aiReportTitle')}</h3>
              <p className="text-body-sm text-on-surface-variant text-center mb-6 max-w-sm">
                {t(lang, 'aiJourneySub')}
              </p>
              <button
                onClick={handleGenerate}
                className="w-full max-w-xs min-h-[48px] rounded-full bg-primary text-on-primary text-label-lg font-medium shadow-sm shadow-primary/20 hover:bg-primary/90 active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2"
              >
                <Icon name="auto_awesome" size={18} fill={1} />
                <span>{t(lang, 'aiGenerateBtn')}</span>
              </button>
              <p className="mt-4 text-[11px] text-on-surface-variant/70 text-center max-w-xs">
                {t(lang, 'aiReportNote')}
              </p>
            </div>
          ) : generating ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 animate-pulse">
                <Icon name="auto_awesome" size={32} fill={1} className="text-primary animate-spin" />
              </div>
              <p className="text-label-lg text-on-surface font-medium">{t(lang, 'aiGenerating')}</p>
              <p className="text-body-sm text-on-surface-variant mt-1">Analyzing biomarkers, pain trends, ROM &amp; exercise data…</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex gap-1 overflow-x-auto pb-2 scrollbar-hide">
                {[
                  { id: 'overview', label: t(lang, 'aiPatientJourney'), icon: 'route' },
                  { id: 'charts', label: 'Trends', icon: 'show_chart' },
                  { id: 'biomarkers', label: t(lang, 'aiBiomarkers'), icon: 'science' },
                  { id: 'recommendations', label: t(lang, 'aiRecommendations'), icon: 'lightbulb' },
                ].map((section) => (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`shrink-0 px-4 py-2.5 rounded-full text-label-sm whitespace-nowrap transition-all duration-200 border ${
                      activeSection === section.id
                        ? 'bg-primary text-on-primary shadow-sm'
                        : 'bg-surface-container-low text-on-surface-variant border-outline-variant/30 hover:bg-surface-container-low/80'
                    }`}
                  >
                    <Icon name={section.icon} size={14} fill={activeSection === section.id ? 1 : 0} className={`mr-1.5 ${activeSection === section.id ? 'text-on-primary' : 'text-on-surface-variant'}`} />
                    {section.label}
                  </button>
                ))}
              </div>

              {activeSection === 'overview' && (
                <div className="space-y-4">
                  <div className="glass-card rounded-2xl p-4">
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div className="min-w-0">
                        <p className="text-label-sm text-on-surface-variant uppercase tracking-wider">{t(lang, 'aiOverallScore')}</p>
                        <h3 className="text-headline-md text-on-surface">{Math.round(100 - results.compositeScore * 10)}/100</h3>
                      </div>
                      <div className="w-12 h-12 rounded-full bg-secondary-container/20 flex items-center justify-center text-on-secondary-container">
                        <Icon name="sentiment_very_satisfied" size={24} fill={1} />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className={`p-3 rounded-xl ${results.deltaAge <= 0 ? 'bg-emerald-50 border border-emerald-100' : 'bg-tertiary-fixed/50 border border-tertiary/15'}`}>
                        <p className="text-[11px] uppercase tracking-wider text-on-surface-variant/70 font-semibold">{t(lang, 'aiImprovement')}</p>
                        <p className={`text-headline-md font-bold ${results.deltaAge <= 0 ? 'text-emerald-700' : 'text-on-tertiary-fixed-variant'}`}>
                          {results.deltaAge <= 0 ? `-${Math.abs(results.deltaAge).toFixed(1)}` : `+${results.deltaAge.toFixed(1)}`} yrs
                        </p>
                        <p className="text-[11px] mt-1 text-on-surface-variant/70">{t(lang, 'bioAgeYears', { n: results.bioAge })}</p>
                      </div>
                      <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/30">
                        <p className="text-[11px] uppercase tracking-wider text-on-surface-variant/70 font-semibold">Bio vs Chrono</p>
                        <p className="text-headline-md font-bold text-on-surface">{data.chronoAge}</p>
                        <p className="text-[11px] mt-1 text-on-surface-variant/70">{t(lang, 'chronoAgeYears', { n: data.chronoAge })}</p>
                      </div>
                    </div>
                    <p className="mt-3 text-body-sm text-on-surface-variant leading-relaxed">
                      Your biological leg age is {results.bioAge} years vs chronological age of {data.chronoAge} years. {results.deltaAge <= 0 ? 'You are tracking younger than your chronological age — excellent progress!' : 'There is a gap to close — consistent rehab will help bring your biological age in line.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <StatCard
                      icon="local_hospital"
                      label={t(lang, 'patientId')}
                      value={data.patientId}
                      accent="bg-primary-fixed/10 text-on-primary-fixed"
                    />
                    <StatCard
                      icon="local_fire_department"
                      label={t(lang, 'recoveryDay')}
                      value={t(lang, 'dayN', { n: data.recoveryDay })}
                      accent="bg-secondary-container/20 text-on-secondary-container"
                    />
                    <StatCard
                      icon="monitoring"
                      label={t(lang, 'currentPain')}
                      value={`${data.painScore}/10`}
                      accent={data.painScore <= 2 ? 'bg-emerald-50 text-emerald-700' : 'bg-tertiary-fixed/50 text-on-tertiary-fixed-variant'}
                    />
                    <StatCard
                      icon="local_fire_department"
                      label={t(lang, 'dayStreak')}
                      value={t(lang, 'dayStreakDays', { n: data.streak })}
                      accent="bg-secondary-container/20 text-on-secondary-container"
                    />
                  </div>

                  <div className="glass-card rounded-2xl p-4">
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <h3 className="text-headline-md text-on-surface">{t(lang, 'aiDomainInflammatory')} • {t(lang, 'aiDomainMuscleCartilage')} • {t(lang, 'aiDomainBone')}</h3>
                      <span className="text-label-sm text-on-surface-variant">Dominant: {results.dominantDomainCode}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {domainList.slice(0, 4).map((d) => (
                        <div key={d.code} className={`rounded-xl p-3 border ${d.sevClass} flex items-start gap-3`}>
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center shadow-md shrink-0 ${d.color}`}>
                            <Icon name={d.icon} size={16} fill={1} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-label-sm text-on-surface font-medium truncate">{d.label}</p>
                            <p className="text-[11px] text-on-surface-variant/70 mt-0.5">Score: {d.score.toFixed(2)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'charts' && (
                <div className="space-y-4">
                  <div className="glass-card rounded-2xl p-4">
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div>
                        <h3 className="text-headline-md text-on-surface">{t(lang, 'aiPainTrend')}</h3>
                        <p className="text-body-sm text-on-surface-variant">{painHistory.length} days tracked • {painChange >= 0 ? `Down by ${painChange.toFixed(1)}` : `Up by ${Math.abs(painChange).toFixed(1)}`} from start</p>
                      </div>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${painChange >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-tertiary-fixed text-on-tertiary-fixed-variant'}`}>
                        {painChange >= 0 ? 'Improving' : 'Needs attention'}
                      </span>
                    </div>
                    <div className="rounded-xl bg-surface-container-low/60 p-2">
                      <svg className="w-full h-48" viewBox={`0 0 340 160`} role="img" aria-label={t(lang, 'painChartLabel')}>
                        <defs>
                          <linearGradient id="painFill" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor="#69001c" stopOpacity="0.15" />
                            <stop offset="100%" stopColor="#69001c" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        {[0, 2, 4, 6, 8, 10].map((v) => (
                          <line key={v} x1="24" x2="316" y1={20 + (1 - v / 10) * 140} y2={20 + (1 - v / 10) * 140} stroke="#c0c8cb" strokeDasharray="3 3" strokeOpacity="0.35" />
                        ))}
                        <path d={svgPainPath} fill="none" stroke="#69001c" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                        {painHistory.map((p, i) => (
                          <circle key={p.day} cx={24 + (i * (340 - 48)) / Math.max(painHistory.length - 1, 1)} cy={20 + (1 - p.pain / 10) * 140} r="3" fill="#69001c" stroke="#fff" strokeWidth="1.5" />
                        ))}
                      </svg>
                      <div className="flex justify-between px-1 pt-1 text-[10px] text-on-surface-variant">
                        {painHistory.map((p) => (
                          <span key={p.day} className="whitespace-nowrap">{t(lang, 'dayN', { n: p.day })}</span>
                        ))}
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-tertiary" />
                      <span className="text-label-sm text-on-surface-variant">Pain score (0–10)</span>
                    </div>
                    <p className="mt-2 text-body-sm text-on-surface-variant">
                      Average pain over this period: <span className="font-semibold text-on-surface">{avgPain.toFixed(1)}/10</span>. {painChange >= 0 ? 'Your pain has been decreasing — a strong sign of recovery.' : 'Pain has increased recently — discuss with your care team.'}
                    </p>
                  </div>

                  <div className="glass-card rounded-2xl p-4">
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div>
                        <h3 className="text-headline-md text-on-surface">{t(lang, 'aiRomTrend')}</h3>
                        <p className="text-body-sm text-on-surface-variant">{romGain >= 0 ? `Gained ${romGain}°` : `Lost ${Math.abs(romGain)}°`} in range of motion since day one</p>
                      </div>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${romGain >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-tertiary-fixed text-on-tertiary-fixed-variant'}`}>
                        {romGain >= 0 ? 'Improving' : 'Needs attention'}
                      </span>
                    </div>
                    <div className="rounded-xl bg-surface-container-low/60 p-2">
                      <svg className="w-full h-48" viewBox={`0 0 340 160`} role="img" aria-label="Range of motion trend chart">
                        <defs>
                          <linearGradient id="romFill" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor="#006b5f" stopOpacity="0.18" />
                            <stop offset="100%" stopColor="#006b5f" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        <path d={`${svgRomPath} L ${24 + (painHistory.length - 1) * (340 - 48) / Math.max(painHistory.length - 1, 1)} 160 L 24 160 Z`} fill="url(#romFill)" />
                        <path d={svgRomPath} fill="none" stroke="#006b5f" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                        {painHistory.map((p, i) => (
                          <circle key={p.day} cx={24 + (i * (340 - 48)) / Math.max(painHistory.length - 1, 1)} cy={20 + (1 - p.rom / 135) * 140} r="3" fill="#006b5f" stroke="#fff" strokeWidth="1.5" />
                        ))}
                      </svg>
                      <div className="flex justify-between px-1 pt-1 text-[10px] text-on-surface-variant">
                        {painHistory.map((p) => (
                          <span key={p.day} className="whitespace-nowrap">{t(lang, 'dayN', { n: p.day })}</span>
                        ))}
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-secondary" />
                      <span className="text-label-sm text-on-surface-variant">Range of motion (°)</span>
                    </div>
                    <p className="mt-2 text-body-sm text-on-surface-variant">
                      Range of motion moved from <span className="font-semibold text-on-surface">{firstRom}°</span> to <span className="font-semibold text-on-surface">{lastRom}°</span>. {romGain >= 0 ? `That's a ${romGain}° improvement — your joints are regaining mobility.` : 'Mobility has declined — continue your prescribed mobility exercises.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <FlexMetricCard
                      icon="accessibility_new"
                      label={t(lang, 'aiFlexibility')}
                      value={t(lang, 'dayStreakDays', { n: data.streak })}
                      sub="Daily consistency"
                      accent="bg-surface-container-low"
                    />
                    <FlexMetricCard
                      icon="check_circle"
                      label={t(lang, 'aiExercises')}
                      value={`${exercisePct}%`}
                      sub={`${completedCount} of ${exercises.length} complete`}
                      accent="bg-primary-fixed/10 text-on-primary-fixed"
                    />
                    <FlexMetricCard
                      icon="schedule"
                      label={t(lang, 'aiMedAdherence')}
                      value={`${medAdherence}%`}
                      sub={`${medsTakenCount} of ${medsTotal} doses`}
                      accent="bg-secondary-container/20 text-on-secondary-container"
                    />
                    <FlexMetricCard
                      icon="psychology"
                      label={t(lang, 'aiDomainNeuro')}
                      value={results.deltaAge <= 0 ? 'Stable' : 'Watch'}
                      sub="Nerve &amp; vascular"
                      accent={results.deltaAge <= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-tertiary-fixed/50 text-on-tertiary-fixed-variant'}
                    />
                  </div>
                </div>
              )}

              {activeSection === 'biomarkers' && (
                <div className="space-y-3">
                  <div className="glass-card rounded-2xl p-4">
                    <h3 className="text-headline-md text-on-surface mb-3">{t(lang, 'aiBiomarkers')}</h3>
                    <p className="text-body-sm text-on-surface-variant mb-3">{t(lang, 'aiBiomarkersSub')}</p>
                    <div className="space-y-2">
                      {biomarkerList.slice(0, 8).map((b) => (
                        <div key={b.id} className="glass-card rounded-xl p-3 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${b.sevClass.replace('text-', 'bg-').replace('-700', '/20').replace('-800', '/30')}`}>
                              <Icon name="biotech" size={14} fill={1} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-label-sm text-on-surface font-medium truncate">{b.info.title}</p>
                              <p className="text-[11px] text-on-surface-variant/70">{b.domain}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-right min-w-[110px]">
                            <span className="text-headline-sm font-mono font-bold text-on-surface">{b.value} {b.unit}</span>
                            <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full ${b.sevClass}`}>{b.sev}</span>
                          </div>
                        </div>
                      ))}
                      {biomarkerList.length > 8 && (
                        <div className="glass-card rounded-xl p-3 text-center">
                          <p className="text-body-sm text-on-surface-variant">{biomarkerList.length - 8} more biomarkers tracked across {results.domains.length} clinical domains.</p>
                        </div>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-on-surface-variant/70 text-center">
                    Values are compared against clinical reference ranges. Tap your care team to review any marker outside the normal range.
                  </p>
                </div>
              )}

              {activeSection === 'recommendations' && (
                <div className="space-y-3">
                  <div className="glass-card rounded-2xl p-4">
                    <h3 className="text-headline-md text-on-surface mb-3">{t(lang, 'aiRecommendations')}</h3>
                    <p className="text-body-sm text-on-surface-variant mb-4">{t(lang, 'aiRecommendationsSub')}</p>
                    <div className="space-y-3">
                      {[...Array(4)].map((_, i) => (
                        <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-surface-container-low border border-outline-variant/20">
                          <div className="mt-0.5 w-7 h-7 rounded-full bg-primary-fixed flex items-center justify-center text-on-primary-fixed shrink-0">
                            <Icon name={i === 0 ? 'fitness_center' : i === 1 ? 'schedule' : i === 2 ? 'local_fire_department' : 'psychology'} size={16} fill={1} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-label-sm text-on-surface font-medium">{i === 0 ? 'Continue daily mobility exercises' : i === 1 ? 'Keep medication on schedule' : i === 2 ? 'Track pain &amp; ROM weekly' : i === 3 ? 'Review biomarkers with clinician' : 'Next step'}</p>
                            <p className="text-body-sm text-on-surface-variant mt-0.5 leading-relaxed">
                              {i === 0 ? 'Your ROM is improving — keep doing your prescribed stretches and strength work 3–5x per week.'
                                : i === 1 ? 'Adherence above 90% gives your body the support it needs to heal. Set daily reminders.'
                                : i === 2 ? 'Logging pain and range of motion helps your care team adjust your plan.'
                                : i === 3 ? 'Bring this report to your next OPTM appointment for a clinical review.'
                                : 'Stay consistent with your recovery plan.'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="border-t border-outline-variant/20 bg-surface-container-low/50 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-[11px] text-on-surface-variant/70">
            <span className="w-3 h-3 rounded-full bg-surface-variant" />
            <span>OPTM Health Care — Precision Musculoskeletal &amp; Pain Recovery</span>
          </div>
          <div className="flex gap-2 sm:gap-3">
            <button
              onClick={handleDownload}
              disabled={!reportReady}
              className={`flex-1 sm:flex-none min-h-[44px] px-4 py-2.5 rounded-xl text-label-md font-medium transition-all duration-200 border flex items-center justify-center gap-2 ${
                !reportReady
                  ? 'bg-surface-container-low text-on-surface-variant border-outline-variant/30 cursor-not-allowed'
                  : 'bg-primary text-on-primary shadow-sm shadow-primary/20 hover:bg-primary/90 active:scale-[0.98]'
              }`}
            >
              <Icon name="picture_as_pdf" size={16} fill={1} />
              <span>{t(lang, 'aiDownloadPdf')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, accent }) {
  return (
    <div className={`rounded-xl p-3 border border-outline-variant/20 ${accent}`}>
      <div className="w-8 h-8 rounded-full flex items-center justify-center mb-2 bg-surface-container-low">
        <Icon name={icon} size={16} fill={0} className="text-on-surface-variant" />
      </div>
      <p className="text-headline-md font-bold text-on-surface leading-none">{value}</p>
      <p className="text-[11px] text-on-surface-variant/70 mt-1">{label}</p>
    </div>
  );
}

function FlexMetricCard({ icon, label, value, sub, accent }) {
  return (
    <div className={`rounded-xl p-3 border border-outline-variant/20 ${accent}`}>
      <div className="w-8 h-8 rounded-full flex items-center justify-center mb-2 bg-surface-container-low">
        <Icon name={icon} size={16} fill={0} className="text-on-surface-variant" />
      </div>
      <p className="text-headline-sm font-bold text-on-surface">{value}</p>
      <p className="text-[11px] text-on-surface-variant/70 mt-0.5">{label}</p>
      <p className="text-[10px] text-on-surface-variant/60 mt-0.5">{sub}</p>
    </div>
  );
}
