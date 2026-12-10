import React from 'react';
import {
  Camera as CameraIcon,
  Pause,
  Play,
  Shapes,
  Square,
  Trash2,
  Video,
} from 'lucide-react';
import {
  SABER_COLORS,
  SABER_STYLES,
  type SaberColorId,
  type SaberStyleId,
} from '../config/appConfig';

interface FloatingControlPanelProps {
  selectedColor: SaberColorId;
  selectedStyle: SaberStyleId;
  isPaused: boolean;
  isRecording: boolean;
  onSelectColor: (id: SaberColorId) => void;
  onSelectStyle: (id: SaberStyleId) => void;
  onTogglePause: () => void;
  onClear: () => void;
  onOpenShapes: () => void;
  onCapturePhoto: () => void;
  onToggleRecord: () => void;
}

export const FloatingControlPanel: React.FC<FloatingControlPanelProps> = ({
  selectedColor,
  selectedStyle,
  isPaused,
  isRecording,
  onSelectColor,
  onSelectStyle,
  onTogglePause,
  onClear,
  onOpenShapes,
  onCapturePhoto,
  onToggleRecord,
}) => {
  return (
    <div className="fixed bottom-3 inset-x-0 z-30 px-3 flex justify-center pointer-events-none">
      <div className="pointer-events-auto glass-panel rounded-3xl p-3 sm:p-4 max-w-3xl w-full flex flex-col gap-3">
        {/* Row 1: Colors & Styles */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* 8 Saber Colors */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {SABER_COLORS.map((c) => {
              const active = c.id === selectedColor;
              return (
                <button
                  key={c.id}
                  onClick={() => onSelectColor(c.id)}
                  title={`${c.name} (${c.nameAr})`}
                  className={`relative w-7 h-7 sm:w-8 sm:h-8 rounded-full shrink-0 transition-transform ${
                    active ? 'scale-115 ring-2 ring-white' : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{
                    backgroundColor: c.primary,
                    boxShadow: active ? `0 0 16px ${c.glow}` : `0 0 6px ${c.glow}`,
                  }}
                />
              );
            })}
          </div>

          {/* 6 Saber Styles */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {SABER_STYLES.map((s) => {
              const active = s.id === selectedStyle;
              return (
                <button
                  key={s.id}
                  onClick={() => onSelectStyle(s.id)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap transition-all ${
                    active
                      ? 'bg-cyan-500/25 border border-cyan-400 text-cyan-200 shadow-neon'
                      : 'bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {s.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 2: Main Actions */}
        <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
          <div className="flex items-center gap-2">
            <button
              onClick={onTogglePause}
              className={`glass-button px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                isPaused ? 'text-amber-300 border-amber-400/50' : 'text-cyan-200'
              }`}
            >
              {isPaused ? (
                <>
                  <Play className="w-4 h-4" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="w-4 h-4" />
                  <span>Pause</span>
                </>
              )}
            </button>

            <button
              onClick={onClear}
              className="glass-button px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-300 flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              <span className="hidden sm:inline">Clear</span>
            </button>

            <button
              onClick={onOpenShapes}
              className="glass-button px-3.5 py-2 rounded-xl text-xs font-semibold text-purple-300 flex items-center gap-1.5"
            >
              <Shapes className="w-4 h-4" />
              <span>Shapes</span>
            </button>
          </div>

          {/* Capture & Record */}
          <div className="flex items-center gap-2">
            <button
              onClick={onCapturePhoto}
              title="Capture Photo"
              className="glass-button px-3.5 py-2 rounded-xl text-xs font-semibold text-white flex items-center gap-1.5"
            >
              <CameraIcon className="w-4 h-4 text-cyan-300" />
              <span className="hidden sm:inline">Photo</span>
            </button>

            <button
              onClick={onToggleRecord}
              title={isRecording ? 'Stop Recording' : 'Record Video'}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                isRecording
                  ? 'bg-red-500/80 border border-red-400 text-white shadow-[0_0_16px_rgba(239,68,68,0.6)]'
                  : 'glass-button text-white'
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Video className="w-4 h-4 text-pink-400" />
                  <span className="hidden sm:inline">Record</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
