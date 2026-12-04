import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, X, Plus, Trash2, Clock, MapPin, CalendarDays } from "lucide-react";

import Field from "../components/common/Field";
import DateField from "../components/common/DateField";
import ConfirmDialog from "../components/common/ConfirmDialog";
import { TimeField } from "../components/deals/DealFormSheet";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const pad = (n) => String(n).padStart(2, "0");
const toKey = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;

function todayKey() {
  const t = new Date();
  return toKey(t.getFullYear(), t.getMonth(), t.getDate());
}

const dealDateKey = (deal) => (deal.shoot_date || "").slice(0, 10);

function formatTime(time) {
  if (!time) return "Time not set";
  return new Date(`1970-01-01T${time}`).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatLongDate(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function shootColor(deal, today) {
  if (deal.shoot_status === "Shot") return "#16A34A";
  if (deal.shoot_status === "In Progress") return "#7C3AED";
  if (dealDateKey(deal) < today) return "#DC2626"; // past, still not marked shot
  return "#DB2777";
}

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
const BLOCKED_STATUSES = [
  "Negotiation",
  "Cancelled",
  "Completed",
  "Content Shot",
  "Editing",
  "Submitted for Approval",
  "Approved",
];

function nowHHMM() {
  const t = new Date();
  return `${pad(t.getHours())}:${pad(t.getMinutes())}`;
}

/* ------------------------------------------------------------------ */
/* Day sheet: shoots on the tapped day + add form                      */
/* ------------------------------------------------------------------ */

function DaySheet({ dateKey, today, dayShoots, eligibleDeals, busy, onClose, onAdd, onRemove }) {
  const isPast = dateKey < today;

  const [dealId, setDealId] = useState("");
  const [date, setDate] = useState(isPast ? "" : dateKey);
  const [time, setTime] = useState("");
  const [location, setLocation] = useState("");

  const unscheduled = eligibleDeals.filter((d) => !d.shoot_date);
  const scheduled = eligibleDeals.filter((d) => d.shoot_date);

  const pickDeal = (id) => {
    setDealId(id);
    const deal = eligibleDeals.find((d) => String(d.id) === id);
    if (deal && !location) setLocation(deal.shoot_location || "");
  };

  const chosenDeal = eligibleDeals.find((d) => String(d.id) === dealId);
  const timeInPast = Boolean(time) && date === today && time < nowHHMM();
  const canSubmit = Boolean(dealId && date && time) && !timeInPast && !busy;

  const submit = async () => {
    if (!canSubmit) return;
    const ok = await onAdd({ dealId, date, time, location });
    if (ok) {
      setDealId("");
      setTime("");
      setLocation("");
    }
  };

  return (
    <>
      <div className="dp-sheet-backdrop" onClick={onClose} />

      <div className="dp-sheet">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "15px 18px",
            borderBottom: "1px solid var(--line)",
          }}
        >
          <div>
            <div className="dp-display" style={{ fontWeight: 700 }}>
              {formatLongDate(dateKey)}
            </div>
            <div style={{ fontSize: 12, color: "var(--slate)", marginTop: 2 }}>
              {dayShoots.length === 0
                ? "No shoots planned"
                : `${dayShoots.length} shoot${dayShoots.length === 1 ? "" : "s"} planned`}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{ background: "none", border: "none", cursor: "pointer" }}
          >
            <X size={20} />
          </button>
        </div>

        <div className="dp-scroll" style={{ overflowY: "auto", flex: 1, padding: 18 }}>
          {/* Existing shoots */}
          {dayShoots.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 22 }}>
              {dayShoots.map((shoot) => {
                const color = shootColor(shoot, today);
                return (
                  <div
                    key={shoot.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: "12px 14px",
                      borderRadius: 14,
                      border: "1px solid var(--line)",
                      borderLeft: `4px solid ${color}`,
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        className="dp-display"
                        style={{
                          fontSize: 14.5,
                          fontWeight: 700,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {shoot.brand_name}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          gap: 10,
                          marginTop: 3,
                          fontSize: 12,
                          color: "var(--slate)",
                          minWidth: 0,
                        }}
                      >
                        <span style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
                          <Clock size={12} />
                          {formatTime(shoot.shoot_time)}
                        </span>
                        {shoot.shoot_location && (
                          <span
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 4,
                              minWidth: 0,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            <MapPin size={12} style={{ flexShrink: 0 }} />
                            {shoot.shoot_location}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemove(shoot)}
                      disabled={busy}
                      aria-label={`Remove shoot for ${shoot.brand_name}`}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        border: "1px solid #FECACA",
                        background: "#FEF2F2",
                        color: "#DC2626",
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Add form */}
          {isPast && dayShoots.length === 0 ? (
            <div
              style={{
                padding: "14px 12px",
                borderRadius: 12,
                background: "#F1F2F8",
                color: "var(--slate)",
                fontSize: 13,
                lineHeight: 1.5,
              }}
            >
              This date has passed. Pick today or a future day to plan a shoot.
            </div>
          ) : (
            <>
              <div className="dp-label" style={{ marginBottom: 10 }}>
                Add a shoot
              </div>

              {eligibleDeals.length === 0 ? (
                <div
                  style={{
                    padding: "12px",
                    borderRadius: 12,
                    background: "#FFF8E6",
                    border: "1px solid #F4D27A",
                    color: "#8A5A00",
                    fontSize: 12.5,
                    lineHeight: 1.5,
                  }}
                >
                  No deals are ready for a shoot. A deal needs to be past Negotiation and not
                  cancelled or completed.
                </div>
              ) : (
                <>
                  <Field label="Brand *">
                    <select
                      className="dp-input"
                      value={dealId}
                      onChange={(e) => pickDeal(e.target.value)}
                    >
                      <option value="">Select a brand</option>

                      {unscheduled.length > 0 && (
                        <optgroup label="No shoot scheduled">
                          {unscheduled.map((d) => (
                            <option key={d.id} value={String(d.id)}>
                              {d.brand_name} - {d.deal_title}
                            </option>
                          ))}
                        </optgroup>
                      )}

                      {scheduled.length > 0 && (
                        <optgroup label="Already scheduled (will be rescheduled)">
                          {scheduled.map((d) => (
                            <option key={d.id} value={String(d.id)}>
                              {d.brand_name} - {d.deal_title}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </Field>

                  {chosenDeal?.shoot_date && (
                    <div
                      style={{
                        marginTop: -6,
                        marginBottom: 14,
                        padding: "10px 12px",
                        borderRadius: 10,
                        background: "#FFF8E6",
                        border: "1px solid #F4D27A",
                        color: "#8A5A00",
                        fontSize: 12.5,
                        lineHeight: 1.5,
                      }}
                    >
                      {chosenDeal.brand_name} already has a shoot on{" "}
                      {formatLongDate(dealDateKey(chosenDeal))}. A deal holds one shoot, so
                      adding this will move it to the new date.
                    </div>
                  )}

                  <Field label="Shoot Date *">
                    <DateField
                      value={date}
                      onChange={setDate}
                      minDate={today}
                      maxDate="2099-12-31"
                      placeholder="Select shoot date"
                    />
                  </Field>

                  <Field label="Shoot Time *">
                    <TimeField value={time} onChange={setTime} />
                    {timeInPast && (
                      <div style={{ marginTop: 6, fontSize: 12, color: "#DC2626", fontWeight: 600 }}>
                        That time has already passed today. Pick a later time or another day.
                      </div>
                    )}
                  </Field>

                  <Field label="Shoot Location">
                    <input
                      className="dp-input"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Enter shoot location"
                    />
                  </Field>

                  <button
                    type="button"
                    className="dp-btn-signal"
                    onClick={submit}
                    disabled={!canSubmit}
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      opacity: canSubmit ? 1 : 0.5,
                    }}
                  >
                    <Plus size={17} />
                    {busy ? "Saving…" : "Add to calendar"}
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function ContentCalendarPage({
  deals,
  updateShootStatus,
  onOpenDeal,
  showAlert,
  showToast,
}) {
  const today = todayKey();
  const now = new Date();

  const [view, setView] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [selectedKey, setSelectedKey] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);

  // Cancelled shoots linger briefly on the dashboard; they don't belong here.
  const shootsByDate = useMemo(() => {
    const map = {};
    deals.forEach((deal) => {
      if (!deal.shoot_date || deal.shoot_status === "Cancelled") return;
      const key = dealDateKey(deal);
      (map[key] = map[key] || []).push(deal);
    });
    Object.values(map).forEach((list) =>
      list.sort((a, b) => (a.shoot_time || "").localeCompare(b.shoot_time || ""))
    );
    return map;
  }, [deals]);

  const eligibleDeals = useMemo(
    () =>
      deals
        .filter((d) => !d.saving && !BLOCKED_STATUSES.includes(d.deal_status))
        .sort((a, b) => (a.brand_name || "").localeCompare(b.brand_name || "")),
    [deals]
  );

  const monthLabel = new Date(view.y, view.m, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const firstWeekday = new Date(view.y, view.m, 1).getDay();
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();

  const cells = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const monthShoots = useMemo(() => {
    const prefix = `${view.y}-${pad(view.m + 1)}-`;
    return Object.entries(shootsByDate)
      .filter(([key]) => key.startsWith(prefix))
      .sort(([a], [b]) => a.localeCompare(b))
      .flatMap(([, list]) => list);
  }, [shootsByDate, view]);

  const shiftMonth = (delta) =>
    setView((v) => {
      const d = new Date(v.y, v.m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  const goToday = () => setView({ y: now.getFullYear(), m: now.getMonth() });

  const handleAdd = async ({ dealId, date, time, location }) => {
    setBusy(true);
    try {
      const deal = deals.find((d) => String(d.id) === String(dealId));
      const saved = await updateShootStatus(deal.id, "Scheduled", {
        shoot_date: date,
        shoot_time: time,
        shoot_location: location.trim() || null,
      });

      // Make sure the server really kept the date we asked for.
      const savedDate = (saved?.shoot_date || "").slice(0, 10);
      if (saved && savedDate !== date) {
        console.error("Shoot date was not saved.", { requested: date, returned: saved });
        showAlert?.(
          "error",
          "Shoot Not Saved",
          "The shoot date did not save. Please try again."
        );
        return false;
      }

      showToast?.("Shoot added to your calendar.");

      // If the date was changed in the form, follow it to its month.
      if (date !== selectedKey) {
        const [y, m] = date.split("-").map(Number);
        setView({ y, m: m - 1 });
        setSelectedKey(null);
      }
      return true;
    } catch (err) {
      console.error(err);
      showAlert?.("error", "Couldn't Add Shoot", err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    if (!removing) return;
    const deal = removing;
    setRemoving(null);
    setBusy(true);
    try {
      await updateShootStatus(deal.id, "Not Scheduled", {
        shoot_date: null,
        shoot_time: null,
        shoot_location: null,
      });
      showToast?.("Shoot removed from your calendar.");
    } catch (err) {
      console.error(err);
      showAlert?.("error", "Couldn't Remove Shoot", err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="dp-scroll" style={{ flex: 1, overflowY: "auto", padding: "16px 16px 90px" }}>
      {/* Month header */}
      <div className="dp-card" style={{ padding: 16, marginBottom: 16 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 14,
          }}
        >
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            style={navBtn}
          >
            <ChevronLeft size={18} />
          </button>

          <div style={{ textAlign: "center" }}>
            <div className="dp-display" style={{ fontSize: 17, fontWeight: 800 }}>
              {monthLabel}
            </div>
            <button
              type="button"
              onClick={goToday}
              style={{
                border: "none",
                background: "none",
                color: "#7C3AED",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                padding: 0,
                marginTop: 2,
              }}
            >
              Jump to today
            </button>
          </div>

          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            style={navBtn}
          >
            <ChevronRight size={18} />
          </button>
        </div>

        {/* Weekday row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", marginBottom: 6 }}>
          {WEEKDAYS.map((w, i) => (
            <div
              key={i}
              style={{
                textAlign: "center",
                fontSize: 11,
                fontWeight: 700,
                color: "var(--slate)",
              }}
            >
              {w}
            </div>
          ))}
        </div>

        {/* Day grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
          {cells.map((day, i) => {
            if (day === null) return <div key={`b${i}`} />;

            const key = toKey(view.y, view.m, day);
            const list = shootsByDate[key] || [];
            const isToday = key === today;

            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedKey(key)}
                aria-label={`${formatLongDate(key)}${
                  list.length ? `, ${list.length} shoot${list.length === 1 ? "" : "s"}` : ""
                }`}
                style={{
                  height: 52,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 5,
                  borderRadius: 12,
                  border: isToday ? "1.5px solid #7C3AED" : "1px solid transparent",
                  background: list.length ? "rgba(124,58,237,.06)" : "transparent",
                  color: key < today ? "var(--slate)" : "var(--ink)",
                  fontWeight: isToday ? 800 : 600,
                  fontSize: 14,
                  cursor: "pointer",
                  font: "inherit",
                }}
              >
                <span>{day}</span>
                <span style={{ display: "flex", gap: 3, height: 6 }}>
                  {list.slice(0, 3).map((s) => (
                    <span
                      key={s.id}
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: 999,
                        background: shootColor(s, today),
                      }}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div
          style={{
            display: "flex",
            gap: 14,
            flexWrap: "wrap",
            marginTop: 14,
            fontSize: 11.5,
            color: "var(--slate)",
            fontWeight: 600,
          }}
        >
          {[
            ["#DB2777", "Scheduled"],
            ["#7C3AED", "In progress"],
            ["#16A34A", "Shot"],
            ["#DC2626", "Needs update"],
          ].map(([color, label]) => (
            <span key={label} style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <span
                style={{ width: 8, height: 8, borderRadius: 999, background: color, display: "inline-block" }}
              />
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* This month's shoots */}
      <div className="dp-label" style={{ marginBottom: 8 }}>
        Shoots in {monthLabel}
      </div>

      {monthShoots.length === 0 ? (
        <div
          className="dp-card"
          style={{
            padding: "26px 16px",
            textAlign: "center",
            color: "var(--slate)",
            fontSize: 13,
          }}
        >
          <CalendarDays size={22} style={{ marginBottom: 6 }} />
          <div>Nothing planned this month. Tap a day to add a shoot.</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {monthShoots.map((shoot) => {
            const color = shootColor(shoot, today);
            const key = dealDateKey(shoot);
            const [y, m, d] = key.split("-").map(Number);
            const date = new Date(y, m - 1, d);

            return (
              <div
                key={shoot.id}
                role="button"
                tabIndex={0}
                onClick={() => onOpenDeal?.(shoot)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onOpenDeal?.(shoot);
                  }
                }}
                className="dp-card"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "12px 14px",
                  borderLeft: `4px solid ${color}`,
                  cursor: "pointer",
                }}
              >
                <div
                  style={{
                    minWidth: 48,
                    textAlign: "center",
                    lineHeight: 1.1,
                    color,
                  }}
                >
                  <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase" }}>
                    {date.toLocaleDateString("en-IN", { weekday: "short" })}
                  </div>
                  <div className="dp-display" style={{ fontSize: 22, fontWeight: 800 }}>
                    {d}
                  </div>
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    className="dp-display"
                    style={{
                      fontSize: 14.5,
                      fontWeight: 700,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {shoot.brand_name}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--slate)", marginTop: 3 }}>
                    {formatTime(shoot.shoot_time)}
                    {shoot.shoot_location ? ` · ${shoot.shoot_location}` : ""}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedKey && (
        <DaySheet
          key={selectedKey}
          dateKey={selectedKey}
          today={today}
          dayShoots={shootsByDate[selectedKey] || []}
          eligibleDeals={eligibleDeals}
          busy={busy}
          onClose={() => setSelectedKey(null)}
          onAdd={handleAdd}
          onRemove={(deal) => setRemoving(deal)}
        />
      )}

      {removing && (
        <ConfirmDialog
          title="Remove Shoot?"
          message={`Remove the shoot for ${removing.brand_name} from your calendar?\n\nThe deal stays; only its shoot date, time and location are cleared.`}
          confirmText="Remove"
          cancelText="Keep"
          danger={true}
          onConfirm={handleRemove}
          onCancel={() => setRemoving(null)}
        />
      )}
    </div>
  );
}

const navBtn = {
  width: 36,
  height: 36,
  borderRadius: 10,
  border: "1px solid var(--line)",
  background: "transparent",
  color: "var(--ink)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
};