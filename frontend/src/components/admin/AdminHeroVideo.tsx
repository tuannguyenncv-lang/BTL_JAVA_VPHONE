import React, { useEffect, useState, useCallback } from 'react';
import { Check } from 'lucide-react';
import { apiGetAppearance, apiSaveAppearance } from '../../services/api';
import type { HeroConfig, VideoShowcaseConfig } from '../../types/cms';
import { MediaPickerField } from '../common/MediaPickerField';

const DEFAULT_HERO: HeroConfig = {
  eyebrow: 'FLAGSHIP BOUTIQUE 2026',
  title: 'Tuyệt Tác Công Nghệ Trên Tay Bạn',
  subtitle: 'Trải nghiệm hệ sinh thái smartphone cao cấp nhất thế giới cùng dịch vụ bảo hành đặc quyền 24/7.',
  primaryCtaText: 'Khám Phá Flagship',
  secondaryCtaText: 'Đặt Lịch Trải Nghiệm',
  image: '/assets/images/hero_flagship_showcase_1794800168024.jpg',
  highlights: ['Bảo hành 12 tháng VIP 1 đổi 1', 'Giao hỏa tốc 2H nội thành', 'Thu cũ đổi mới trợ giá 2.000.000đ'],
  isVisible: true,
};

const DEFAULT_VIDEO: VideoShowcaseConfig = {
  sectionIndex: '02 / CINEMATIC SHOWCASE',
  title: 'Kiệt Tác Thiết Kế & Hiệu Năng Vượt Bậc',
  subtitle: 'Chiêm ngưỡng từng đường nét hoàn thiện tinh xảo từ chất liệu titan hàng không vũ trụ và cụm camera zoom tiềm vọng đỉnh cao.',
  videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  thumbnailImage: '/assets/images/product_galaxy_ultra_1794800168724.jpg',
  duration: '4K HDR · 120 FPS',
  isVisible: true,
};

export function AdminHeroVideo() {
  const [heroDraft, setHeroDraft] = useState<HeroConfig>(DEFAULT_HERO);
  const [highlightsText, setHighlightsText] = useState(DEFAULT_HERO.highlights.join(' | '));
  const [videoDraft, setVideoDraft] = useState<VideoShowcaseConfig>(DEFAULT_VIDEO);

  const [isLoading, setIsLoading] = useState(true);
  const [isSavingHero, setIsSavingHero] = useState(false);
  const [isSavingVideo, setIsSavingVideo] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  const fetchAppearance = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await apiGetAppearance();
      if (res.success && res.data) {
        if (res.data.hero) {
          setHeroDraft(res.data.hero);
          setHighlightsText((res.data.hero.highlights || []).join(' | '));
        }
        if (res.data.videoShowcase) {
          setVideoDraft(res.data.videoShowcase);
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAppearance();
  }, [fetchAppearance]);

  const handleSaveHero = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingHero(true);
    try {
      const updatedHero: HeroConfig = {
        ...heroDraft,
        highlights: highlightsText
          .split('|')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const res = await apiSaveAppearance({ hero: updatedHero });
      if (res.success) {
        setHeroDraft(updatedHero);
        setSavedBanner(true);
        setTimeout(() => setSavedBanner(false), 2500);
      }
    } finally {
      setIsSavingHero(false);
    }
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingVideo(true);
    try {
      const res = await apiSaveAppearance({ videoShowcase: videoDraft });
      if (res.success) {
        setSavedBanner(true);
        setTimeout(() => setSavedBanner(false), 2500);
      }
    } finally {
      setIsSavingVideo(false);
    }
  };

  return (
    <div className="space-y-8 w-full">
      {savedBanner && (
        <div className="bg-[#1A1A18] text-white px-4 py-3 text-xs font-semibold rounded-sm flex items-center gap-2">
          <Check className="w-4 h-4 text-[#9E1B1E]" />
          <span>Đã cập nhật nội dung giao diện lên trang chủ thành công.</span>
        </div>
      )}

      {/* Hero Banner Editor */}
      <form
        onSubmit={handleSaveHero}
        className="bg-white border border-[#E5E2DC] rounded-sm p-6 space-y-5 w-full"
      >
        <div className="flex items-center justify-between border-b border-[#E5E2DC] pb-4">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#1A1A18]">
              Cấu hình Hero Banner Trang chủ
            </h2>
            <p className="text-xs text-[#666560] mt-0.5">
              Chỉnh sửa tiêu đề lớn, mô tả, nút kêu gọi hành động và hình ảnh chủ đạo
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={heroDraft.isVisible}
              onChange={(e) =>
                setHeroDraft({ ...heroDraft, isVisible: e.target.checked })
              }
              className="accent-[#9E1B1E] w-4 h-4"
            />
            <span>Hiển thị Hero</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="hero-eyebrow"
              className="block text-xs font-semibold uppercase tracking-wider mb-1"
            >
              Dòng nhãn trên (Eyebrow)
            </label>
            <input
              id="hero-eyebrow"
              type="text"
              value={heroDraft.eyebrow}
              onChange={(e) =>
                setHeroDraft({ ...heroDraft, eyebrow: e.target.value })
              }
              className="w-full h-10 px-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
            />
          </div>

          <div>
            <label
              htmlFor="hero-title"
              className="block text-xs font-semibold uppercase tracking-wider mb-1"
            >
              Tiêu đề chính
            </label>
            <input
              id="hero-title"
              type="text"
              value={heroDraft.title}
              onChange={(e) =>
                setHeroDraft({ ...heroDraft, title: e.target.value })
              }
              className="w-full h-10 px-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="hero-subtitle"
              className="block text-xs font-semibold uppercase tracking-wider mb-1"
            >
              Đoạn giới thiệu phụ
            </label>
            <textarea
              id="hero-subtitle"
              rows={2}
              value={heroDraft.subtitle}
              onChange={(e) =>
                setHeroDraft({ ...heroDraft, subtitle: e.target.value })
              }
              className="w-full p-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
            />
          </div>

          <div>
            <label
              htmlFor="hero-cta-primary"
              className="block text-xs font-semibold uppercase tracking-wider mb-1"
            >
              Nút hành động chính (CTA 1)
            </label>
            <input
              id="hero-cta-primary"
              type="text"
              value={heroDraft.primaryCtaText}
              onChange={(e) =>
                setHeroDraft({ ...heroDraft, primaryCtaText: e.target.value })
              }
              className="w-full h-10 px-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
            />
          </div>

          <div>
            <label
              htmlFor="hero-cta-secondary"
              className="block text-xs font-semibold uppercase tracking-wider mb-1"
            >
              Nút hành động phụ (CTA 2)
            </label>
            <input
              id="hero-cta-secondary"
              type="text"
              value={heroDraft.secondaryCtaText}
              onChange={(e) =>
                setHeroDraft({
                  ...heroDraft,
                  secondaryCtaText: e.target.value,
                })
              }
              className="w-full h-10 px-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
            />
          </div>

          <div className="md:col-span-2">
            <MediaPickerField
              label="Hình ảnh chủ đạo Hero Banner (Flagship Showcase)"
              value={heroDraft.image}
              onChange={(url) => setHeroDraft({ ...heroDraft, image: url })}
              placeholder="Chọn hình ảnh banner..."
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="hero-highlights"
              className="block text-xs font-semibold uppercase tracking-wider mb-1"
            >
              Các điểm cam kết nổi bật (cách nhau bởi ký tự |)
            </label>
            <input
              id="hero-highlights"
              type="text"
              value={highlightsText}
              onChange={(e) => setHighlightsText(e.target.value)}
              className="w-full h-10 px-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-[#E5E2DC] flex justify-end">
          <button
            type="submit"
            disabled={isSavingHero || isLoading}
            className="px-6 py-2.5 bg-[#9E1B1E] hover:bg-[#7A1215] text-white text-xs font-semibold uppercase tracking-wider rounded-sm cursor-pointer disabled:opacity-50 transition-colors"
          >
            {isSavingHero ? 'Đang lưu...' : 'Lưu cấu hình Hero Banner'}
          </button>
        </div>
      </form>

      {/* Video Showcase Editor */}
      <form
        onSubmit={handleSaveVideo}
        className="bg-white border border-[#E5E2DC] rounded-sm p-6 space-y-5 w-full"
      >
        <div className="flex items-center justify-between border-b border-[#E5E2DC] pb-4">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#1A1A18]">
              Cấu hình Video Showcase
            </h2>
            <p className="text-xs text-[#666560] mt-0.5">
              Cài đặt tiêu đề, phụ đề và liên kết video giới thiệu sản phẩm
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={videoDraft.isVisible}
              onChange={(e) =>
                setVideoDraft({ ...videoDraft, isVisible: e.target.checked })
              }
              className="accent-[#9E1B1E] w-4 h-4"
            />
            <span>Hiển thị Video</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="video-index"
              className="block text-xs font-semibold uppercase tracking-wider mb-1"
            >
              Chỉ mục khu vực
            </label>
            <input
              id="video-index"
              type="text"
              value={videoDraft.sectionIndex}
              onChange={(e) =>
                setVideoDraft({ ...videoDraft, sectionIndex: e.target.value })
              }
              className="w-full h-10 px-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
            />
          </div>

          <div>
            <label
              htmlFor="video-title"
              className="block text-xs font-semibold uppercase tracking-wider mb-1"
            >
              Tiêu đề khu vực Video
            </label>
            <input
              id="video-title"
              type="text"
              value={videoDraft.title}
              onChange={(e) =>
                setVideoDraft({ ...videoDraft, title: e.target.value })
              }
              className="w-full h-10 px-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="video-subtitle"
              className="block text-xs font-semibold uppercase tracking-wider mb-1"
            >
              Mô tả ngắn
            </label>
            <textarea
              id="video-subtitle"
              rows={2}
              value={videoDraft.subtitle}
              onChange={(e) =>
                setVideoDraft({ ...videoDraft, subtitle: e.target.value })
              }
              className="w-full p-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
            />
          </div>

          <div>
            <label
              htmlFor="video-url"
              className="block text-xs font-semibold uppercase tracking-wider mb-1"
            >
              Đường dẫn Video (YouTube Embed hoặc Video file)
            </label>
            <input
              id="video-url"
              type="text"
              value={videoDraft.videoUrl}
              onChange={(e) =>
                setVideoDraft({ ...videoDraft, videoUrl: e.target.value })
              }
              className="w-full h-10 px-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
            />
          </div>

          <div>
            <label
              htmlFor="video-duration"
              className="block text-xs font-semibold uppercase tracking-wider mb-1"
            >
              Nhãn chất lượng / Thời lượng
            </label>
            <input
              id="video-duration"
              type="text"
              value={videoDraft.duration}
              onChange={(e) =>
                setVideoDraft({ ...videoDraft, duration: e.target.value })
              }
              className="w-full h-10 px-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
            />
          </div>

          <div className="md:col-span-2">
            <MediaPickerField
              label="Ảnh bìa Video (Thumbnail Poster)"
              value={videoDraft.thumbnailImage}
              onChange={(url) => setVideoDraft({ ...videoDraft, thumbnailImage: url })}
              placeholder="Chọn ảnh bìa video..."
            />
          </div>
        </div>

        <div className="pt-4 border-t border-[#E5E2DC] flex justify-end">
          <button
            type="submit"
            disabled={isSavingVideo || isLoading}
            className="px-6 py-2.5 bg-[#9E1B1E] hover:bg-[#7A1215] text-white text-xs font-semibold uppercase tracking-wider rounded-sm cursor-pointer disabled:opacity-50 transition-colors"
          >
            {isSavingVideo ? 'Đang lưu...' : 'Lưu cấu hình Video'}
          </button>
        </div>
      </form>
    </div>
  );
}
