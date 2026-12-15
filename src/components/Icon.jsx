import React from 'react';

// Shared Material Symbols icon — used by App.jsx, AIReportModal.jsx and
// bioleg/BioLegEditPanel.jsx (previously duplicated in all three files).
export function Icon({ name, size = 20, fill = 0, className = '' }) {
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
