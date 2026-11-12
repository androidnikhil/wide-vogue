'use client';

import { useState } from 'react';
import { Pipette, ChevronDown, Check, X, Sparkles } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { COLOR_OPTIONS, getColorHex, getColorDisplayName } from '@/lib/utils/color-utils';

interface ImageColorPickerProps {
  currentColor: string | null;
  onSelectColor: (color: string | null) => void;
  configuredVariantColors?: string[];
  onAddColorToVariants?: (color: string) => void;
}

export default function ImageColorPicker({
  currentColor,
  onSelectColor,
  configuredVariantColors = [],
  onAddColorToVariants,
}: ImageColorPickerProps) {
  const [customHex, setCustomHex] = useState('#E53E3E');
  const [customName, setCustomName] = useState('');
  const [alsoAddToVariants, setAlsoAddToVariants] = useState(true);

  // Combine configured variant colors + preset options (deduplicated)
  const combinedColors = Array.from(
    new Set([
      ...configuredVariantColors,
      ...COLOR_OPTIONS.map((c) => c.name),
    ])
  );

  const handleApplyCustom = (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const trimmed = customName.trim();
    const finalVal = trimmed ? `${trimmed} (${customHex.toUpperCase()})` : customHex.toUpperCase();
    onSelectColor(finalVal);
    if (alsoAddToVariants && onAddColorToVariants) {
      onAddColorToVariants(finalVal);
    }
    setCustomName('');
  };

  const activeHex = currentColor ? getColorHex(currentColor) : null;
  const displayName = currentColor ? getColorDisplayName(currentColor) : 'All Colors';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="w-full flex items-center justify-between gap-1 px-2 py-1 bg-white hover:bg-neutral-50 rounded-md border border-neutral-300 text-[11px] font-semibold text-neutral-800 shadow-2xs transition-colors cursor-pointer"
          title="Click to assign a color variant or use color picker"
        >
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            {activeHex ? (
              <span
                className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                style={{ background: activeHex }}
              />
            ) : (
              <span className="w-2.5 h-2.5 rounded-full border border-dashed border-neutral-400 bg-neutral-100 shrink-0" />
            )}
            <span className="truncate">{displayName}</span>
          </div>
          <ChevronDown className="w-3 h-3 text-neutral-400 shrink-0" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        className="w-72 p-3 bg-white rounded-2xl shadow-2xl border border-neutral-200 z-50 text-xs space-y-2.5"
      >
        {/* Title & Current Status */}
        <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
              Assign Photo to Color
            </span>
            <p className="text-[11px] font-semibold text-[#003020]">
              {currentColor ? `Linked to: ${displayName}` : 'Shown for All Colors'}
            </p>
          </div>
          {currentColor && (
            <button
              type="button"
              onClick={() => onSelectColor(null)}
              className="text-[10px] text-red-600 hover:text-red-700 font-bold hover:underline flex items-center gap-0.5"
              title="Reset to All Colors"
            >
              <X className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* 1. All Colors Option */}
        <button
          type="button"
          onClick={() => onSelectColor(null)}
          className={`w-full flex items-center justify-between p-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
            !currentColor
              ? 'bg-[#003020] text-white border-[#003020] shadow-xs'
              : 'bg-neutral-50 hover:bg-neutral-100 text-neutral-700 border-neutral-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full border border-neutral-400 bg-white" />
            <span>All Colors (Default photo for all variants)</span>
          </div>
          {!currentColor && <Check className="w-3.5 h-3.5 stroke-[3]" />}
        </button>

        {/* 2. Preset Palette List */}
        <div className="space-y-1">
          <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider block">
            Choose Color
          </span>
          <div className="max-h-40 overflow-y-auto pr-1 space-y-1 custom-scroll">
            {combinedColors.map((colorName) => {
              const hex = getColorHex(colorName);
              const isSelected =
                currentColor &&
                (currentColor.toLowerCase() === colorName.toLowerCase() ||
                  currentColor.toLowerCase().startsWith(colorName.toLowerCase() + ' '));

              return (
                <button
                  key={colorName}
                  type="button"
                  onClick={() => {
                    onSelectColor(colorName);
                    if (onAddColorToVariants) onAddColorToVariants(colorName);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-50/80 border-[#C88A20] font-bold text-[#003020] shadow-2xs'
                      : 'hover:bg-neutral-50 border-transparent text-neutral-700'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                      style={{ background: hex }}
                    />
                    <span className="truncate">{getColorDisplayName(colorName)}</span>
                  </div>
                  {isSelected && <Check className="w-3 h-3 text-[#C88A20] stroke-[3]" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Custom Color Picker (Pipette + Native Hex Picker) */}
        <div
          className="pt-2.5 border-t border-neutral-200 bg-neutral-50/90 -mx-3 -mb-3 p-3 rounded-b-2xl space-y-2"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#003020] flex items-center gap-1.5">
              <Pipette className="w-3.5 h-3.5 text-[#0F6F74]" />
              Custom Color Picker
            </span>
            <span className="text-[10px] font-mono text-neutral-600 bg-white px-1.5 py-0.5 rounded border border-neutral-200">
              {customHex.toUpperCase()}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Color Swatch Picker */}
            <div
              className="relative w-8 h-8 rounded-lg overflow-hidden border-2 border-neutral-300 shadow-2xs shrink-0 cursor-pointer"
              title="Click to open color palette"
            >
              <input
                type="color"
                value={customHex}
                onChange={(e) => setCustomHex(e.target.value)}
                className="absolute -top-3 -left-3 w-14 h-14 cursor-pointer border-0 p-0"
              />
            </div>

            {/* Custom Color Name */}
            <input
              type="text"
              placeholder="e.g. Jet Black, Parrot Green"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleApplyCustom(e);
              }}
              className="h-8 flex-1 text-xs px-2.5 rounded-lg border border-neutral-300 bg-white text-neutral-800 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-[#0F6F74]"
            />

            <button
              type="button"
              onClick={() => handleApplyCustom()}
              className="h-8 px-3 rounded-lg bg-[#003020] hover:bg-[#003020]/90 text-white font-bold text-[11px] transition-all shadow-2xs cursor-pointer shrink-0"
            >
              Assign
            </button>
          </div>

          {onAddColorToVariants && (
            <label className="flex items-center gap-1.5 text-[10px] text-neutral-600 cursor-pointer select-none pt-0.5">
              <input
                type="checkbox"
                checked={alsoAddToVariants}
                onChange={(e) => setAlsoAddToVariants(e.target.checked)}
                className="rounded text-[#0F6F74] focus:ring-0"
              />
              <Sparkles className="w-3 h-3 text-[#C88A20]" />
              <span>Also add this color to available size variants</span>
            </label>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

