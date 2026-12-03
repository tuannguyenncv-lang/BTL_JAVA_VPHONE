import React, { useState } from 'react';
import { FolderOpen, Image as ImageIcon, X } from 'lucide-react';
import { FileManagerDrawer } from './FileManagerDrawer';

interface MediaPickerFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
}

/**
 * Shared image input field integrated with FileManagerDrawer for uploading, cropping, browsing, and selecting images.
 */
export const MediaPickerField: React.FC<MediaPickerFieldProps> = ({
  label,
  value,
  onChange,
  placeholder = 'Chọn ảnh từ kho tập tin...',
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="space-y-2">
      <label className="block font-medium text-[#524F48] text-xs">{label}</label>

      <div className="flex items-center gap-3">
        <div className="w-16 h-12 rounded-lg bg-[#F9F8F6] border border-[#E2DFD8] overflow-hidden flex items-center justify-center shrink-0">
          {value ? (
            <img src={value} alt={label} className="w-full h-full object-cover" />
          ) : (
            <ImageIcon className="w-5 h-5 text-[#A5A198]" />
          )}
        </div>

        <div className="flex-1 flex items-center gap-2 min-w-0">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="flex-1 min-w-0 px-3 py-2 bg-[#F9F8F6] border border-[#E2DFD8] rounded-md text-xs text-[#1A1A18] focus:outline-none focus:border-[#1A1A18]"
          />

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="px-3 py-2 bg-[#1A1A18] text-white text-xs font-medium rounded-md hover:bg-[#333330] inline-flex items-center gap-1.5 shrink-0"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Chọn / Tải ảnh</span>
          </button>

          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label="Xóa ảnh đã chọn"
              className="p-2 border border-[#E2DFD8] text-[#7C7971] hover:text-red-600 rounded-md"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <FileManagerDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSelectFile={(file) => onChange(file.url)}
      />
    </div>
  );
};

