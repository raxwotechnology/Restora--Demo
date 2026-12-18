import React from "react";

/**
 * Mobixa-style page header: white rounded card, icon tile, title + subtitle,
 * optional action buttons on the right (pass as children).
 */
const PageHero = ({ icon: Icon, title, subtitle, children }) => (
  <div className="page-hero page-hero-light">
    <div className="hero-main">
      {Icon && (
        <span className="icon-tile">
          <Icon />
        </span>
      )}
      <div className="min-w-0">
        <h2 className="mb-0">{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
    </div>
    {children && <div className="hero-actions">{children}</div>}
  </div>
);

export default PageHero;
