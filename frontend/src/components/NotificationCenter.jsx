import React, { useState, useEffect, useRef } from "react";
import useNotifications from "../hooks/useNotification";
import {
  FaBell, FaShoppingCart, FaBoxOpen, FaChair, FaBroom, FaClipboardList,
  FaCreditCard, FaTools, FaCheckDouble,
} from "react-icons/fa";
import "./NotificationCenter.css";

const TYPE_META = {
  order:    { Icon: FaShoppingCart,  tone: "red" },
  stock:    { Icon: FaBoxOpen,       tone: "amber" },
  table:    { Icon: FaChair,         tone: "blue" },
  cleaning: { Icon: FaBroom,         tone: "teal" },
  task:     { Icon: FaClipboardList, tone: "violet" },
  payment:  { Icon: FaCreditCard,    tone: "green" },
  update:   { Icon: FaTools,         tone: "slate" },
};

const timeAgo = (value) => {
  const diff = Math.max(0, Date.now() - new Date(value).getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;
  return new Date(value).toLocaleDateString([], { month: "short", day: "numeric" });
};

const NotificationCenter = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  const wrapRef = useRef(null);

  // close on outside click / Escape
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const visible = filter === "unread" ? notifications.filter((n) => !n.read) : notifications;

  return (
    <div className="notif-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`btn-toggle notif-bell ${open ? "is-open" : ""}`}
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
        aria-expanded={open}
        title="Notifications"
      >
        <FaBell />
        {unreadCount > 0 && <span className="notif-badge">{unreadCount > 9 ? "9+" : unreadCount}</span>}
      </button>

      {open && (
        <div className="notif-panel" role="dialog" aria-label="Notifications">
          <div className="notif-head">
            <div>
              <div className="notif-title">Notifications</div>
              <div className="notif-sub">
                {unreadCount > 0 ? `You have ${unreadCount} unread` : "You're all caught up"}
              </div>
            </div>
            <button
              type="button"
              className="notif-markall"
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
            >
              <FaCheckDouble /> Mark all read
            </button>
          </div>

          <div className="notif-tabs">
            <button type="button" className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>
              All <span>{notifications.length}</span>
            </button>
            <button type="button" className={filter === "unread" ? "active" : ""} onClick={() => setFilter("unread")}>
              Unread <span>{unreadCount}</span>
            </button>
          </div>

          <div className="notif-list">
            {visible.length === 0 ? (
              <div className="notif-empty">
                <span className="notif-empty-icon"><FaBell /></span>
                <div className="notif-empty-title">{filter === "unread" ? "No unread notifications" : "No notifications yet"}</div>
                <div className="notif-empty-text">New orders, stock alerts and requests will show up here.</div>
              </div>
            ) : (
              visible.map((notif, idx) => {
                const { Icon, tone } = TYPE_META[notif.type] || { Icon: FaBell, tone: "slate" };
                return (
                  <button
                    type="button"
                    key={notif._id || idx}
                    className={`notif-item ${notif.read ? "" : "unread"}`}
                    onClick={() => !notif.read && markAsRead(notif._id)}
                  >
                    <span className={`notif-icon tone-${tone}`}><Icon /></span>
                    <span className="notif-body">
                      <span className="notif-msg">{notif.message}</span>
                      <span className="notif-time">{timeAgo(notif.createdAt)}</span>
                    </span>
                    {!notif.read && <span className="notif-dot" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationCenter;
