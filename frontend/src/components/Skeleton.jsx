import React from "react";

/** Shimmer placeholders that mirror the real layout (cards, tables) so pages don't flash empty. */

export const Bar = ({ w = "100%", h = 14, className = "", style }) => (
  <span className={`skeleton sk-bar ${className}`} style={{ width: w, height: h, ...style }} />
);

export const KpiSkeleton = ({ count = 4 }) => (
  <div className="row g-3 mb-4">
    {Array.from({ length: count }).map((_, i) => (
      <div className="col-6 col-md-4 col-xl-3" key={i}>
        <div className="card kpi-card h-100">
          <div className="card-body d-flex align-items-center gap-3">
            <span className="skeleton sk-square" />
            <div className="flex-grow-1">
              <Bar w="55%" h={10} className="mb-2" />
              <Bar w="80%" h={18} />
            </div>
          </div>
        </div>
      </div>
    ))}
  </div>
);

export const TableSkeleton = ({ rows = 6, cols = 5 }) => (
  <div className="data-card" aria-busy="true" aria-label="Loading">
    <div className="sk-table-head">
      {Array.from({ length: cols }).map((_, i) => <Bar key={i} w={`${60 + ((i * 13) % 30)}%`} h={10} />)}
    </div>
    {Array.from({ length: rows }).map((_, r) => (
      <div className="sk-table-row" key={r} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {Array.from({ length: cols }).map((__, c) => (
          <Bar key={c} w={`${45 + ((r * 7 + c * 17) % 45)}%`} h={12} />
        ))}
      </div>
    ))}
  </div>
);

export const CardGridSkeleton = ({ count = 6 }) => (
  <div className="row g-4" aria-busy="true" aria-label="Loading">
    {Array.from({ length: count }).map((_, i) => (
      <div className="col-md-6 col-lg-4" key={i}>
        <div className="ticket-card h-100">
          <div className="ticket-head">
            <Bar w="40%" h={14} />
            <Bar w="22%" h={22} style={{ borderRadius: 999 }} />
          </div>
          <div className="ticket-body">
            <Bar w="70%" h={12} className="mb-2" />
            <Bar w="50%" h={12} className="mb-3" />
            <Bar h={34} className="mb-2" />
            <Bar h={34} className="mb-3" />
            <Bar h={38} style={{ borderRadius: 999 }} />
          </div>
        </div>
      </div>
    ))}
  </div>
);

export const HeroSkeleton = () => (
  <div className="page-hero page-hero-light sk-hero">
    <div className="hero-main">
      <span className="skeleton sk-square" />
      <div>
        <Bar w={190} h={18} className="mb-2" />
        <Bar w={260} h={11} />
      </div>
    </div>
  </div>
);

/** Whole-page placeholder: hero + KPI row + table */
export const PageSkeleton = ({ kpis = 4, rows = 6, cols = 5, table = true }) => (
  <div className="container-fluid px-0" aria-busy="true" aria-label="Loading page">
    <HeroSkeleton />
    {kpis > 0 && <KpiSkeleton count={kpis} />}
    {table && <TableSkeleton rows={rows} cols={cols} />}
  </div>
);

export default PageSkeleton;
