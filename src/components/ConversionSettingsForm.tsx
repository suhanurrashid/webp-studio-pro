import React from 'react';
import { Sliders, HelpCircle, Layers, Image as ImageIcon, Sparkles } from 'lucide-react';
import { ConversionSettings } from '../types';

interface ConversionSettingsProps {
  settings: ConversionSettings;
  setSettings: React.Dispatch<React.SetStateAction<ConversionSettings>>;
}

export const ConversionSettingsForm: React.FC<ConversionSettingsProps> = ({
  settings,
  setSettings,
}) => {
  const handleQualityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const quality = parseInt(e.target.value, 10);
    setSettings((prev) => ({ ...prev, quality }));
  };

  const handleToggleLossless = () => {
    setSettings((prev) => ({ ...prev, lossless: !prev.lossless }));
  };

  const handleToggleMetadata = () => {
    setSettings((prev) => ({ ...prev, keepMetadata: !prev.keepMetadata }));
  };

  const handleResizeWidthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    const resizeWidth = val ? parseInt(val, 10) : undefined;
    setSettings((prev) => ({ ...prev, resizeWidth }));
  };

  const handleResizeHeightChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    const resizeHeight = val ? parseInt(val, 10) : undefined;
    setSettings((prev) => ({ ...prev, resizeHeight }));
  };

  return (
    <div id="conversion-settings-panel" className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
      <div className="flex items-center gap-2 pb-4 mb-4 border-b border-slate-100">
        <Sliders className="w-5 h-5 text-blue-600" />
        <h3 className="font-semibold text-slate-800">Conversion Engine Parameters</h3>
      </div>

      <div className="space-y-6">
        {/* Quality Slider - disabled if lossless is true */}
        <div>
          <div className="flex justify-between items-center mb-1.5">
            <label className="text-sm font-medium text-slate-700 flex items-center gap-1.5">
              <span>Compression Quality</span>
              <div className="group relative">
                <HelpCircle className="w-3.5 h-3.5 text-slate-400 cursor-help" />
                <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 hidden group-hover:block w-48 bg-slate-800 text-white text-xs p-2 rounded shadow-lg z-20">
                  Lower quality results in smaller files. 80-85 is typical for excellent WebP visual fidelity.
                </div>
              </div>
            </label>
            <span className={`text-xs font-semibold px-2 py-0.5 rounded ${settings.lossless ? 'bg-slate-100 text-slate-400' : 'bg-blue-50 text-blue-700'}`}>
              {settings.lossless ? 'Lossless Mode' : `${settings.quality}%`}
            </span>
          </div>
          <input
            id="quality-slider-input"
            type="range"
            min="1"
            max="100"
            value={settings.quality}
            onChange={handleQualityChange}
            disabled={settings.lossless}
            className={`w-full h-1.5 rounded-lg appearance-none cursor-pointer ${settings.lossless ? 'bg-slate-150 cursor-not-allowed' : 'bg-slate-250 accent-blue-600'}`}
          />
          <div className="flex justify-between text-[10px] text-slate-400 mt-1">
            <span>Fast / Low Quality</span>
            <span>Balanced</span>
            <span>Maximum Quality</span>
          </div>
        </div>

        {/* Lossless Toggle */}
        <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl hover:bg-slate-100/70 transition-colors">
          <div>
            <div className="text-sm font-medium text-slate-800 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-emerald-600" />
              <span>Lossless WebP</span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Pixel-perfect conversion with zero compression artifacts.</p>
          </div>
          <button
            id="lossless-toggle-btn"
            type="button"
            onClick={handleToggleLossless}
            className={`w-11 h-6 rounded-full transition-colors relative ${settings.lossless ? 'bg-emerald-600' : 'bg-slate-200'}`}
          >
            <span className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${settings.lossless ? 'translate-x-5' : 'translate-x-0'}`} />
          </button>
        </div>

        {/* Custom Scaling / Dimensions */}
        <div>
          <label className="text-sm font-medium text-slate-700 flex items-center gap-1.5 mb-2">
            <ImageIcon className="w-4 h-4 text-blue-500" />
            <span>Resize Dimensions (Optional)</span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="relative">
                <input
                  id="resize-width-input"
                  type="number"
                  min="1"
                  placeholder="Width (px)"
                  value={settings.resizeWidth || ''}
                  onChange={handleResizeWidthChange}
                  className="w-full text-sm pl-3 pr-8 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-shadow [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">W</span>
              </div>
            </div>
            <div>
              <div className="relative">
                <input
                  id="resize-height-input"
                  type="number"
                  min="1"
                  placeholder="Height (px)"
                  value={settings.resizeHeight || ''}
                  onChange={handleResizeHeightChange}
                  className="w-full text-sm pl-3 pr-8 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-shadow [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">H</span>
              </div>
            </div>
          </div>
          <p className="text-[10px] text-slate-400 mt-1.5">
            Aspect ratio is locked automatically to prevent stretching. Leaves dynamic if left blank.
          </p>
        </div>

        {/* Keep Metadata Toggle */}
        <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl hover:bg-slate-100/70 transition-colors">
          <div>
            <div className="text-sm font-medium text-slate-800 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-purple-600" />
              <span>Preserve Metadata</span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Retain EXIF flags, ICC color spaces, & focal ratios.</p>
          </div>
          <button
            id="metadata-toggle-btn"
            type="button"
            onClick={handleToggleMetadata}
            className={`w-11 h-6 rounded-full transition-colors relative ${settings.keepMetadata ? 'bg-purple-600' : 'bg-slate-200'}`}
          >
            <span className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${settings.keepMetadata ? 'translate-x-5' : 'translate-x-0'}`} />
          </button>
        </div>
      </div>
    </div>
  );
};
