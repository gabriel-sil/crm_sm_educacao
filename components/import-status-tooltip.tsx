"use client";

import { useId, useState } from "react";
import { CircleHelp } from "lucide-react";

export function ImportStatusTooltip({ label, value, invalid, children }: { label: string; value: number; invalid?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();
  return <div className={`import-status-card${invalid ? " invalid" : ""}`}>
    <div className="import-status-card-heading"><span>{label}</span><button type="button" className="import-status-tooltip-trigger" aria-label={`Entenda o indicador ${label}`} aria-describedby={open ? tooltipId : undefined} aria-expanded={open} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)} onClick={() => setOpen(current => !current)}><CircleHelp size={13} /></button></div>
    <b>{value}</b>
    {open && <span id={tooltipId} className="import-status-tooltip" role="tooltip">{children}</span>}
  </div>;
}
