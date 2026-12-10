import React from 'react';
import { Download, Share2, X } from 'lucide-react';
import type { RecordedMedia } from '../services/CaptureService';

interface RecordingPreviewModalProps {
  media: RecordedMedia | null;
  onClose: () => void;
  onDownload: () => void;
  onShare: () => void;
}

export const RecordingPreviewModal: React.FC<RecordingPreviewModalProps> = ({
  media,
  onClose,
  onDownload,
  onShare,
}) => {
  if (!media) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="glass-panel rounded-3xl max-w-2xl w-full p-5 border border-cyan-400/40">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display font-bold text-base text-white">
            {media.type === 'image' ? 'Captured AR Photo' : 'Recorded AR Video'}
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-2xl overflow-hidden bg-black/70 border border-white/10 mb-4 max-h-[60vh] flex items-center justify-center">
          {media.type === 'image' ? (
            <img
              src={media.url}
              alt="Captured AIR SABER AR"
              className="max-h-[58vh] w-auto object-contain"
            />
          ) : (
            <video
              src={media.url}
              controls
              autoPlay
              loop
              playsInline
              className="max-h-[58vh] w-full object-contain"
            />
          )}
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            onClick={onShare}
            className="glass-button px-4 py-2.5 rounded-xl text-xs font-semibold text-purple-200 flex items-center gap-2"
          >
            <Share2 className="w-4 h-4" />
            Share
          </button>
          <button
            onClick={onDownload}
            className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-cyan-500 to-purple-600 shadow-neon flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Save to Device
          </button>
        </div>
      </div>
    </div>
  );
};
