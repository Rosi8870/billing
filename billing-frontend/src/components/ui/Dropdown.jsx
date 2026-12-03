import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";

export default function Dropdown({
  value,
  onChange,
  options = [],
  placeholder = "Select",
  variant = "form", // "form" | "table"
}) {
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 });

  const selected = options.find(o => o.value === value);

  /* position menu */
  useEffect(() => {
    if (!open || !triggerRef.current) return;
    const r = triggerRef.current.getBoundingClientRect();
    setPos({
      top: r.bottom + 4,
      left: r.left,
      width: r.width,
    });
  }, [open]);

  /* outside click */
  useEffect(() => {
    if (!open) return;
    const h = (e) => {
      if (
        !triggerRef.current?.contains(e.target) &&
        !menuRef.current?.contains(e.target)
      ) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  /* ================= STYLES ================= */

  const triggerStyle =
    variant === "table"
      ? `
        h-9 px-2.5 text-sm rounded-lg
        bg-[#09090b]
        border border-white/10
        hover:border-white/25
      `
      : `
        h-11 px-3.5 text-sm rounded-xl
        bg-[#09090b]
        border border-white/10
        hover:border-white/25
      `;

  const menuStyle =
    variant === "table"
      ? "text-sm"
      : "text-sm";

  return (
    <>
      {/* TRIGGER */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(o => !o)}
        className={`
          w-full flex items-center justify-between text-left
          text-zinc-100 transition
          ${triggerStyle}
          ${open ? "border-amber-400 ring-2 ring-amber-400/15" : ""}
        `}
      >
        <span className={`truncate ${selected ? "font-medium" : "text-zinc-500"}`}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          size={15}
          className={`text-zinc-400 transition ${open ? "rotate-180 text-white" : ""}`}
        />
      </button>

      {/* MENU (PORTAL) */}
      {open &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              top: pos.top,
              left: pos.left,
              width: pos.width,
            }}
            className={`
              fixed z-[10000]
              rounded-xl border border-white/10
              bg-[#121216] shadow-2xl
              max-h-60 overflow-y-auto p-1
              ${menuStyle}
            `}
          >
            {options.map(opt => {
              const active = opt.value === value;
              return (
                <button
                  key={opt.value}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`
                    w-full px-3 py-2 text-left rounded-lg transition
                    ${active
                      ? "bg-amber-400/15 text-amber-300 font-semibold"
                      : "text-zinc-300 hover:bg-white/[0.06]"
                    }
                  `}
                >
                  {opt.label}
                </button>
              );
            })}

            {options.length === 0 && (
              <div className="px-3 py-2 text-sm text-zinc-500">
                No options
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  );
}
