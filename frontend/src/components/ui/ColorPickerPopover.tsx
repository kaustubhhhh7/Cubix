import { useEffect, useRef, useState } from 'react';

interface ColorPickerPopoverProps {
  value: string;
  onChange: (nextColor: string) => void;
}

const PRIMARY_COLORS = [
  { label: 'Red', hex: '#EF4444' },
  { label: 'Blue', hex: '#2563EB' },
  { label: 'Yellow', hex: '#EAB308' },
];

const SECONDARY_COLORS = [
  { label: 'Green', hex: '#10B981' },
  { label: 'Orange', hex: '#F97316' },
  { label: 'Purple', hex: '#8B5CF6' },
];

const EXTRA_COLORS = [
  { label: 'Cyan', hex: '#06B6D4' },
  { label: 'Pink', hex: '#EC4899' },
  { label: 'Teal', hex: '#14B8A6' },
  { label: 'Slate', hex: '#334B5E' },
];

export function ColorPickerPopover({ value, onChange }: ColorPickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const colorInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title={`Change colour (${value})`}
        className="h-4 w-4 shrink-0 cursor-pointer rounded-xs border border-[#263640]/25 transition-transform hover:scale-110 focus:ring-2 focus:ring-[#334B5E]/30 focus:outline-none"
        style={{ backgroundColor: value }}
        aria-label="Choose object colour"
      />

      {open && (
        <div className="fixed z-50 mt-2 w-52 translate-y-2 rounded-lg border border-[#E5E7E2] bg-white p-3 shadow-lg">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#263640]">Cargo Colour</span>
            <span className="font-mono text-[10px] text-[#718087] uppercase">{value}</span>
          </div>

          <div className="space-y-2">
            <div>
              <p className="mb-1 text-[10px] font-medium text-[#718087]">Primary</p>
              <div className="flex items-center gap-2">
                {PRIMARY_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.label}
                    onClick={() => {
                      onChange(c.hex);
                      setOpen(false);
                    }}
                    className={`h-6 w-6 cursor-pointer rounded-full border transition-transform hover:scale-110 ${
                      value.toLowerCase() === c.hex.toLowerCase()
                        ? 'ring-2 ring-[#263640] ring-offset-1'
                        : 'border-[#263640]/15'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1 text-[10px] font-medium text-[#718087]">Secondary</p>
              <div className="flex items-center gap-2">
                {SECONDARY_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.label}
                    onClick={() => {
                      onChange(c.hex);
                      setOpen(false);
                    }}
                    className={`h-6 w-6 cursor-pointer rounded-full border transition-transform hover:scale-110 ${
                      value.toLowerCase() === c.hex.toLowerCase()
                        ? 'ring-2 ring-[#263640] ring-offset-1'
                        : 'border-[#263640]/15'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              {EXTRA_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.label}
                  onClick={() => {
                    onChange(c.hex);
                    setOpen(false);
                  }}
                  className={`h-5 w-5 cursor-pointer rounded-full border transition-transform hover:scale-110 ${
                    value.toLowerCase() === c.hex.toLowerCase()
                      ? 'ring-2 ring-[#263640] ring-offset-1'
                      : 'border-[#263640]/15'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>

            <div className="border-t border-[#E5E7E2] pt-2">
              <button
                type="button"
                onClick={() => colorInputRef.current?.click()}
                className="flex w-full cursor-pointer items-center gap-2 rounded-md border border-[#E5E7E2] bg-[#F8F7F2] px-2.5 py-1.5 text-[11px] font-medium text-[#263640] hover:bg-[#F0F2EF]"
              >
                <span
                  className="h-4 w-4 shrink-0 rounded-full border border-[#263640]/20"
                  style={{
                    background:
                      'conic-gradient(#EF4444, #EAB308, #10B981, #06B6D4, #2563EB, #8B5CF6, #EC4899, #EF4444)',
                  }}
                />
                <span>Custom Colour Wheel…</span>
              </button>
              <input
                ref={colorInputRef}
                type="color"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="sr-only"
                aria-label="Custom colour wheel"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
