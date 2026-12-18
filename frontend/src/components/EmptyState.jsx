import React from "react";
import { Link } from "react-router-dom";
import { FaInbox } from "react-icons/fa";

/**
 * Friendly "nothing here yet" block: icon tile, title, hint and an optional primary action.
 *   <EmptyState icon={FaUsers} title="No employees yet" text="..." actionLabel="Add employee" onAction={fn} />
 *   compact -> smaller, for use inside a table cell.
 */
const EmptyState = ({ icon: Icon = FaInbox, title = "Nothing here yet", text, actionLabel, onAction, actionTo, compact = false }) => (
  <div className={`empty-block ${compact ? "compact" : ""}`}>
    <span className="empty-block-icon"><Icon /></span>
    <div className="empty-block-title">{title}</div>
    {text && <div className="empty-block-text">{text}</div>}
    {actionLabel && (actionTo ? (
      <Link className="btn btn-primary btn-sm mt-3" to={actionTo}>{actionLabel}</Link>
    ) : (
      <button type="button" className="btn btn-primary btn-sm mt-3" onClick={onAction}>{actionLabel}</button>
    ))}
  </div>
);

export default EmptyState;
