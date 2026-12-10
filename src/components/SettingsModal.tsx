import React from 'react';
import { Sliders, X } from 'lucide-react';
import type { GestureAction, GestureMapping } from '../config/appConfig';

interface SettingsModalProps {
  open: boolean;
  volume: number;
  smoothingCutoff: number;
  gestureMap: GestureMapping;
  supportsWebXR: boolean;
  onClose: () => void;
  onChangeVolume: (v: number) => void;
  onChangeSmoothing: (cutoff: number) => void;
  onChangeGestureMap: (map: GestureMapping) => void;
}

const ACTION_OPTIONS: { value: GestureAction; label: string }[] = [
  { value: 'draw', label: 'Activate & Draw' },
  { value: 'toggle_pause', label: 'Pause / Resume Drawing' },
  { value: 'pause_draw', label: 'Hold Saber (No Draw)' },
  { value: 'hide_saber', label: 'Hide / Deactivate Saber' },
  { value: 'clear_canvas', label: 'Clear All Drawings' },
  { value: 'cycle_color', label: 'Switch Saber Color' },
  { value: 'none', label: 'No Action' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  volume,
  smoothingCutoff,
  gestureMap,
  supportsWebXR,
  onClose,
  onChangeVolume,
  onChangeSmoothing,
  onChangeGestureMap,
}) => {
  if (!open) return null;

  const updateGesture = (key: keyof GestureMapping, value: GestureAction) => {
    onChangeGestureMap({ ...gestureMap, [key]: value });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm">
      <div className="glass-panel rounded-3xl max-w-lg w-full p-6 border border-cyan-400/30 max-h-[88vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-cyan-400" />
            <h2 className="font-display font-bold text-lg text-white">
              AR &amp; Gesture Settings
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Audio & Smoothing */}
        <div className="space-y-4 mb-6">
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
            <div className="flex justify-between text-xs font-semibold mb-2">
              <span className="text-cyan-200">Saber Audio Volume</span>
              <span className="text-slate-300">{Math.round(volume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </div>

          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
            <div className="flex justify-between text-xs font-semibold mb-2">
              <span className="text-purple-200">
                Hand Tracking Responsiveness (1€ Filter)
              </span>
              <span className="text-slate-300">{smoothingCutoff.toFixed(1)} Hz</span>
            </div>
            <input
              type="range"
              min={0.6}
              max={4.0}
              step={0.2}
              value={smoothingCutoff}
              onChange={(e) => onChangeSmoothing(parseFloat(e.target.value))}
              className="w-full accent-purple-400"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>Ultra Smooth</span>
              <span>Instant Response</span>
            </div>
          </div>
        </div>

        {/* Customizable Gestures */}
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
          Customize Hand Gestures
        </div>

        <div className="space-y-2.5 mb-5">
          {(
            [
              { key: 'index_up', label: 'Index Finger Up' },
              { key: 'pinch', label: 'Index + Thumb Pinch' },
              { key: 'fist', label: 'Closed Fist' },
              { key: 'open_palm', label: 'Open Palm' },
            ] as const
          ).map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/5 border border-white/10"
            >
              <span className="text-xs font-semibold text-white">
                {item.label}
              </span>
              <select
                value={gestureMap[item.key]}
                onChange={(e) =>
                  updateGesture(item.key, e.target.value as GestureAction)
                }
                className="bg-slate-900 border border-cyan-400/30 rounded-lg px-2.5 py-1.5 text-xs text-cyan-200 outline-none"
              >
                {ACTION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400 border-t border-white/10 pt-3">
          <span>WebXR Immersive AR Support:</span>
          <span
            className={
              supportsWebXR ? 'text-emerald-400 font-semibold' : 'text-slate-400'
            }
          >
            {supportsWebXR ? 'Supported' : 'Standard WebRTC AR Active'}
          </span>
        </div>
      </div>
    </div>
  );
};
