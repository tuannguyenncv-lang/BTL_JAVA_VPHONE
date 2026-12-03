import React, { useState } from 'react';
import { Play, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { parseEmbedVideoUrl } from '../../utils/storeLogic';
import { SmartImage } from '../SmartImage';

export function VideoShowcaseSection() {
  const { cmsState } = useStore();
  const { videoShowcase } = cmsState;
  const [isPlaying, setIsPlaying] = useState(false);

  if (!videoShowcase.isVisible) return null;

  const parsed = parseEmbedVideoUrl(videoShowcase.videoUrl);

  return (
    <section
      id="showcase-video"
      aria-label="Video trải nghiệm thực tế"
      className="py-16 sm:py-24 px-4 sm:px-8 border-b border-[#E5E2DC] bg-[#F9F8F6]"
    >
      <div className="max-w-[1140px] mx-auto">
        {/* Editorial Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#9E1B1E]">
              {videoShowcase.sectionIndex}. Trải Nghiệm Thực Tế
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.015em] text-[#1A1A18] text-balance">
              {videoShowcase.title}
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[#666560] max-w-md">
            {videoShowcase.subtitle}
          </p>
        </div>

        {/* 16:9 Hairline Video Frame */}
        <div className="relative aspect-video w-full border border-[#E5E2DC] bg-[#1A1A18] overflow-hidden rounded-sm">
          {!isPlaying ? (
            <>
              <SmartImage
                src={videoShowcase.thumbnailImage}
                alt={videoShowcase.title}
                fallbackTitle="VPhone Studio Showcase"
                className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.02]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex flex-col justify-between p-6 sm:p-10">
                <div className="flex items-center justify-between text-xs font-medium text-white/90 tracking-wider uppercase">
                  <span>VPhone Studio Film</span>
                  <span className="tabular-nums">{videoShowcase.duration}</span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm sm:text-base font-semibold text-white">
                      {videoShowcase.title}
                    </p>
                    <p className="text-xs text-white/75">
                      Nhấn để phát video đánh giá chi tiết từ chuyên gia VPhone
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsPlaying(true)}
                    aria-label="Phát video giới thiệu sản phẩm"
                    className="inline-flex items-center gap-3 px-5 py-3 bg-[#9E1B1E] hover:bg-[#7A1215] text-white text-xs font-semibold tracking-[0.14em] uppercase transition-colors rounded-sm cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Phát Video</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="relative w-full h-full bg-[#111110]">
              <button
                type="button"
                onClick={() => setIsPlaying(false)}
                aria-label="Đóng trình phát video"
                className="absolute top-4 right-4 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1A1A18]/85 hover:bg-[#9E1B1E] text-white text-xs font-medium border border-white/20 rounded-sm cursor-pointer transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>Đóng</span>
              </button>

              {parsed.kind === 'youtube' || parsed.kind === 'vimeo' ? (
                <iframe
                  src={parsed.embedUrl}
                  title={videoShowcase.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : parsed.kind === 'direct' ? (
                <video
                  src={parsed.embedUrl}
                  controls
                  autoPlay
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-white space-y-3">
                  <p className="text-sm font-semibold">
                    Chưa cấu hình đường dẫn video hợp lệ
                  </p>
                  <p className="text-xs text-white/70 max-w-md">
                    Quản trị viên có thể cập nhật link YouTube, Vimeo hoặc file MP4
                    trong trang Quản trị CMS (/admin).
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
