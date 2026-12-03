import React, { useState, useEffect, useRef } from 'react';
import { X, Check, RotateCw, Crop as CropIcon, Loader2 } from 'lucide-react';

interface ImageCropperModalProps {
  isOpen: boolean;
  sourceFile: File | null;
  sourceUrl?: string | null;
  initialName?: string;
  onClose: () => void;
  onConfirm: (croppedFile: File) => Promise<void> | void;
}

type AspectPreset = 'free' | '16:9' | '4:3' | '1:1' | '3:4';

interface CropBox {
  x: number; // 0..1 normalized
  y: number;
  w: number;
  h: number;
}

export const ImageCropperModal: React.FC<ImageCropperModalProps> = ({
  isOpen,
  sourceFile,
  sourceUrl,
  initialName = 'anh-da-cat',
  onClose,
  onConfirm,
}) => {
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [aspect, setAspect] = useState<AspectPreset>('free');
  const [rotation, setRotation] = useState<number>(0);
  const [crop, setCrop] = useState<CropBox>({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 });
  const [isSaving, setIsSaving] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragState = useRef<{
    mode: 'move' | 'nw' | 'ne' | 'sw' | 'se' | null;
    startX: number;
    startY: number;
    startCrop: CropBox;
  }>({ mode: null, startX: 0, startY: 0, startCrop: { x: 0.1, y: 0.1, w: 0.8, h: 0.8 } });

  useEffect(() => {
    if (!isOpen) return;
    setRotation(0);
    setAspect('free');
    setCrop({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 });

    if (sourceFile) {
      const objUrl = URL.createObjectURL(sourceFile);
      setImgSrc(objUrl);
      return () => URL.revokeObjectURL(objUrl);
    }
    if (sourceUrl) {
      let active = true;
      let objectUrl: string | null = null;
      fetch(sourceUrl)
        .then((r) => r.blob())
        .then((blob) => {
          if (!active) return;
          objectUrl = URL.createObjectURL(blob);
          setImgSrc(objectUrl);
        })
        .catch(() => {
          if (active) setImgSrc(sourceUrl);
        });
      return () => {
        active = false;
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      };
    } else {
      setImgSrc(null);
    }
  }, [isOpen, sourceFile, sourceUrl]);

  const applyAspectPreset = (preset: AspectPreset, imgW = naturalSize.w, imgH = naturalSize.h) => {
    setAspect(preset);
    if (preset === 'free' || !imgW || !imgH) return;
    const ratioMap: Record<Exclude<AspectPreset, 'free'>, number> = {
      '16:9': 16 / 9,
      '4:3': 4 / 3,
      '1:1': 1,
      '3:4': 3 / 4,
    };
    const targetRatio = ratioMap[preset];
    const imgRatio = imgW / imgH;
    let w = 0.8;
    let h = (w * imgRatio) / targetRatio;
    if (h > 0.85) {
      h = 0.85;
      w = (h * targetRatio) / imgRatio;
    }
    setCrop({
      x: (1 - w) / 2,
      y: (1 - h) / 2,
      w,
      h,
    });
  };

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const st = dragState.current;
      if (!st.mode || !stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const dx = (e.clientX - st.startX) / rect.width;
      const dy = (e.clientY - st.startY) / rect.height;
      const minSize = 0.08;
      const sc = st.startCrop;

      if (st.mode === 'move') {
        const nx = Math.max(0, Math.min(1 - sc.w, sc.x + dx));
        const ny = Math.max(0, Math.min(1 - sc.h, sc.y + dy));
        setCrop({ ...sc, x: nx, y: ny });
        return;
      }

      let x = sc.x;
      let y = sc.y;
      let w = sc.w;
      let h = sc.h;

      if (st.mode.includes('e')) {
        w = Math.max(minSize, Math.min(1 - sc.x, sc.w + dx));
      }
      if (st.mode.includes('s')) {
        h = Math.max(minSize, Math.min(1 - sc.y, sc.h + dy));
      }
      if (st.mode.includes('w')) {
        const newX = Math.max(0, Math.min(sc.x + sc.w - minSize, sc.x + dx));
        w = sc.w + (sc.x - newX);
        x = newX;
      }
      if (st.mode.includes('n')) {
        const newY = Math.max(0, Math.min(sc.y + sc.h - minSize, sc.y + dy));
        h = sc.h + (sc.y - newY);
        y = newY;
      }

      setCrop({ x, y, w, h });
    };

    const onPointerUp = () => {
      dragState.current.mode = null;
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  if (!isOpen || !imgSrc) return null;

  const startDrag = (mode: 'move' | 'nw' | 'ne' | 'sw' | 'se', e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    dragState.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: { ...crop },
    };
  };

  const handleConfirm = async () => {
    const imgEl = imgRef.current;
    if (!imgEl || !imgEl.naturalWidth || !imgEl.naturalHeight) return;
    setIsSaving(true);

    try {
      // First render rotated full image on offscreen canvas
      const rad = (rotation * Math.PI) / 180;
      const rotSwap = rotation % 180 !== 0;
      const rw = rotSwap ? imgEl.naturalHeight : imgEl.naturalWidth;
      const rh = rotSwap ? imgEl.naturalWidth : imgEl.naturalHeight;

      const rotCanvas = document.createElement('canvas');
      rotCanvas.width = rw;
      rotCanvas.height = rh;
      const rCtx = rotCanvas.getContext('2d');
      if (!rCtx) throw new Error('Canvas unavailable');

      rCtx.translate(rw / 2, rh / 2);
      rCtx.rotate(rad);
      rCtx.drawImage(imgEl, -imgEl.naturalWidth / 2, -imgEl.naturalHeight / 2);

      // Extract cropped rectangle
      const sx = Math.max(0, Math.round(crop.x * rw));
      const sy = Math.max(0, Math.round(crop.y * rh));
      const sw = Math.max(10, Math.round(crop.w * rw));
      const sh = Math.max(10, Math.round(crop.h * rh));

      const outCanvas = document.createElement('canvas');
      outCanvas.width = sw;
      outCanvas.height = sh;
      const oCtx = outCanvas.getContext('2d');
      if (!oCtx) throw new Error('Canvas unavailable');

      oCtx.drawImage(rotCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

      const mime = sourceFile?.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const ext = mime === 'image/png' ? 'png' : 'jpg';
      const blob = await new Promise<Blob | null>((resolve) =>
        outCanvas.toBlob(resolve, mime, 0.92)
      );
      if (!blob) throw new Error('Không thể xuất ảnh đã cắt.');

      const baseName = (sourceFile?.name || initialName).replace(/\.[^/.]+$/, '');
      const outFile = new File([blob], `${baseName}.${ext}`, { type: mime });
      await onConfirm(outFile);
      onClose();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Không thể cắt ảnh.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] bg-black/75 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#E2DFD8] shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-5 py-3.5 border-b border-[#E2DFD8] bg-[#F9F8F6] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CropIcon className="w-4 h-4 text-[#D4AF37]" />
            <h3 className="font-serif text-lg font-medium text-[#1A1A18]">Chỉnh Sửa & Cắt Ảnh</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-[#7C7971] hover:text-[#1A1A18] rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-2.5 border-b border-[#E2DFD8] flex flex-wrap items-center justify-between gap-2 text-xs bg-white">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[#7C7971] mr-1">Tỉ lệ khung:</span>
            {(['free', '16:9', '4:3', '1:1', '3:4'] as AspectPreset[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => applyAspectPreset(p)}
                className={`px-2.5 py-1 rounded border text-[11px] font-medium transition-colors ${
                  aspect === p
                    ? 'bg-[#1A1A18] text-white border-[#1A1A18]'
                    : 'bg-[#F9F8F6] text-[#524F48] border-[#E2DFD8] hover:border-[#1A1A18]'
                }`}
              >
                {p === 'free' ? 'Tự do' : p}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            className="px-2.5 py-1 rounded border border-[#E2DFD8] bg-[#F9F8F6] hover:bg-[#EAE6DE] text-[#1A1A18] inline-flex items-center gap-1.5"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Xoay 90°</span>
          </button>
        </div>

        <div className="flex-1 bg-[#141413] p-6 flex items-center justify-center overflow-auto min-h-[300px]">
          <div ref={stageRef} className="relative inline-block select-none max-h-[55vh]">
            <img
              ref={imgRef}
              src={imgSrc}
              alt="Ảnh cần cắt"
              crossOrigin="anonymous"
              onLoad={(e) => {
                const el = e.currentTarget;
                setNaturalSize({ w: el.naturalWidth, h: el.naturalHeight });
              }}
              style={{ transform: `rotate(${rotation}deg)` }}
              className="max-h-[52vh] max-w-full object-contain pointer-events-none block"
            />

            {/* Dark overlay & interactive crop selection */}
            <div className="absolute inset-0 bg-black/45 pointer-events-none" />
            <div
              onPointerDown={(e) => startDrag('move', e)}
              style={{
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                width: `${crop.w * 100}%`,
                height: `${crop.h * 100}%`,
              }}
              className="absolute border-2 border-[#D4AF37] bg-white/10 cursor-move shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]"
            >
              {/* Grid lines */}
              <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none">
                <div className="border-r border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-b border-white/25" />
                <div className="border-r border-white/25" />
                <div className="border-r border-white/25" />
                <div />
              </div>

              {/* Corner handles */}
              {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => {
                const posClass =
                  corner === 'nw'
                    ? '-top-1.5 -left-1.5 cursor-nwse-resize'
                    : corner === 'ne'
                    ? '-top-1.5 -right-1.5 cursor-nesw-resize'
                    : corner === 'sw'
                    ? '-bottom-1.5 -left-1.5 cursor-nesw-resize'
                    : '-bottom-1.5 -right-1.5 cursor-nwse-resize';
                return (
                  <div
                    key={corner}
                    onPointerDown={(e) => startDrag(corner, e)}
                    className={`absolute w-3.5 h-3.5 bg-[#D4AF37] border border-[#141413] rounded-xs ${posClass}`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[#E2DFD8] bg-white flex items-center justify-between text-xs">
          <span className="text-[#7C7971]">
            {naturalSize.w > 0
              ? `Kích thước vùng chọn: ~${Math.round(crop.w * naturalSize.w)} × ${Math.round(crop.h * naturalSize.h)} px`
              : 'Kéo khung để chọn vùng cắt'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-[#524F48] hover:bg-[#F2EFE9] rounded-lg"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleConfirm}
              className="px-5 py-2 bg-[#1A1A18] text-white font-medium rounded-lg hover:bg-[#333330] inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              <span>{isSaving ? 'Đang xử lý...' : 'Lưu & Tải Lên'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
