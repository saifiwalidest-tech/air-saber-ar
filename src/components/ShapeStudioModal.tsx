import React from 'react';
import { Sparkles, Wand2, X } from 'lucide-react';
import { SHAPE_PRESETS, type ShapePresetId } from '../config/appConfig';

interface ShapeStudioModalProps {
  open: boolean;
  smartShape: boolean;
  persistTrails: boolean;
  onClose: () => void;
  onToggleSmartShape: (val: boolean) => void;
  onTogglePersistTrails: (val: boolean) => void;
  onStampShape: (preset: ShapePresetId) => void;
}

export const ShapeStudioModal: React.FC<ShapeStudioModalProps> = ({
  open,
  smartShape,
  persistTrails,
  onClose,
  onToggleSmartShape,
  onTogglePersistTrails,
  onStampShape,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="glass-panel rounded-3xl max-w-md w-full p-6 border border-purple-400/35">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-400" />
            <h2 className="font-display font-bold text-lg text-white">
              Light Shape Studio
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Smart Modes */}
        <div className="space-y-3 mb-5">
          <label className="flex items-center justify-between p-3 rounded-2xl bg-white/5 border border-white/10 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-cyan-200 flex items-center gap-1.5">
                <Wand2 className="w-4 h-4 text-cyan-400" />
                Smart Shape Auto-Refine
              </div>
              <div className="text-xs text-slate-400">
                Automatically snaps drawn circles, triangles, squares &amp; stars
              </div>
            </div>
            <input
              type="checkbox"
              checked={smartShape}
              onChange={(e) => onToggleSmartShape(e.target.checked)}
              className="w-5 h-5 accent-cyan-400"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-2xl bg-white/5 border border-white/10 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-purple-200">
                Keep Light Drawings in Air
              </div>
              <div className="text-xs text-slate-400">
                Turn off for fading cinematic saber trails
              </div>
            </div>
            <input
              type="checkbox"
              checked={persistTrails}
              onChange={(e) => onTogglePersistTrails(e.target.checked)}
              className="w-5 h-5 accent-purple-400"
            />
          </label>
        </div>

        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
          Project Holographic Shape
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {SHAPE_PRESETS.filter((s) => s.id !== 'freehand').map((shape) => (
            <button
              key={shape.id}
              onClick={() => {
                onStampShape(shape.id);
                onClose();
              }}
              className="glass-button py-3 px-3 rounded-xl text-xs font-semibold text-cyan-100 text-center"
            >
              {shape.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
