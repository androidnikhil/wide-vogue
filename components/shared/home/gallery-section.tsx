'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Play,
  Pause,
  Maximize2,
  X,
  Film,
  Video as VideoIcon,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
} from 'lucide-react';

interface GalleryItem {
  id: string;
  title: string;
  description?: string | null;
  mediaType: string;
  mediaUrl: string;
  thumbnailUrl?: string | null;
}

export default function GallerySection({
  items,
  title,
  subtitle,
  layout = 'carousel',
  totalCount,
  viewAllHref,
}: {
  items: GalleryItem[];
  title: string;
  subtitle: string;
  layout?: 'carousel' | 'grid';
  totalCount?: number;
  viewAllHref?: string;
}) {
  const [activeModalItem, setActiveModalItem] = useState<GalleryItem | null>(null);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const stripRef = useRef<HTMLDivElement | null>(null);

  const fallbackItems: GalleryItem[] = [
    {
      id: 'fb-1',
      title: "Kanha's World of Seva",
      mediaType: 'image',
      mediaUrl: '/images/devotional/kanhas_world.webp',
      thumbnailUrl: '/images/devotional/kanhas_world.webp',
    },
    {
      id: 'fb-2',
      title: 'Divine Bansuri Artistry',
      mediaType: 'image',
      mediaUrl: '/images/devotional/bansuri.webp',
      thumbnailUrl: '/images/devotional/bansuri.webp',
    },
    {
      id: 'fb-3',
      title: 'Sacred Mala & Shringaar',
      mediaType: 'image',
      mediaUrl: '/images/devotional/mala.webp',
      thumbnailUrl: '/images/devotional/mala.webp',
    },
  ];

  const hasLiveItems = items && items.length > 0;
  const displayItems = hasLiveItems ? items : fallbackItems;
  const isFewItems = layout === 'carousel' && displayItems.length <= 2;

  const pauseAllInlineVideos = (exceptId?: string) => {
    Object.entries(videoRefs.current).forEach(([vidId, el]) => {
      if (vidId !== exceptId && el && !el.paused) {
        el.pause();
      }
    });
    if (!exceptId) {
      setPlayingVideoId(null);
    }
  };

  const handleTogglePlay = (id: string) => {
    const vid = videoRefs.current[id];
    if (!vid) return;

    pauseAllInlineVideos(id);

    if (vid.paused) {
      vid.muted = isMuted;
      vid.play().catch(() => {
        // Fallback if browser blocks unmuted playback
        vid.muted = true;
        setIsMuted(true);
        vid.play().catch(() => {});
      });
      setPlayingVideoId(id);
    } else {
      vid.pause();
      setPlayingVideoId(null);
    }
  };

  const handleToggleMute = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    Object.values(videoRefs.current).forEach((el) => {
      if (el) el.muted = nextMuted;
    });
    const current = videoRefs.current[id];
    if (current && current.paused && !nextMuted) {
      pauseAllInlineVideos(id);
      current.muted = false;
      current.play().catch(() => {});
      setPlayingVideoId(id);
    }
  };

  const handleOpenFullscreen = (e: React.MouseEvent, item: GalleryItem) => {
    e.stopPropagation();
    pauseAllInlineVideos();
    setActiveModalItem(item);
  };

  const scrollStrip = (direction: 'left' | 'right') => {
    if (!stripRef.current) return;
    const distance = Math.max(320, stripRef.current.clientWidth * 0.75);
    stripRef.current.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  return (
    <section
      className={
        layout === 'carousel'
          ? 'py-20 sm:py-24 max-w-7xl mx-auto px-5 sm:px-8 md:px-12 bg-white rounded-[3rem] sm:rounded-[4rem] my-12 shadow-sm border border-[#003020]/5'
          : 'py-8'
      }
    >
      {layout === 'carousel' && (
        <div className="text-center mb-12 sm:mb-14">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FAF7F0] border border-[#E6C16A]/50 text-[#8A5A0A] font-bold text-xs uppercase tracking-widest mb-3">
            <Film className="w-3.5 h-3.5 text-[#C88A20]" />
            <span>Devotional Gallery &amp; Video Reels</span>
          </div>
          <h2 className="text-4xl md:text-6xl font-serif text-[#003020] font-bold mb-4">{title}</h2>
          <p className="text-[#003020]/60 text-base sm:text-lg max-w-2xl mx-auto">{subtitle}</p>
        </div>
      )}

      {/* Carousel Strip (Homepage) OR Responsive Grid (/gallery) */}
      <div className="relative group/strip">
        {layout === 'carousel' && !isFewItems && displayItems.length >= 3 && (
          <>
            <button
              type="button"
              onClick={() => scrollStrip('left')}
              aria-label="Scroll previous reels"
              className="hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-white/95 hover:bg-white text-[#003020] border border-[#E6C16A]/60 shadow-lg absolute -left-4 top-1/2 -translate-y-1/2 z-30 transition-all hover:scale-105 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollStrip('right')}
              aria-label="Scroll next reels"
              className="hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-white/95 hover:bg-white text-[#003020] border border-[#E6C16A]/60 shadow-lg absolute -right-4 top-1/2 -translate-y-1/2 z-30 transition-all hover:scale-105 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        <div
          ref={stripRef}
          className={
            layout === 'grid'
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
              : isFewItems
              ? 'flex flex-wrap justify-center gap-6'
              : 'flex gap-5 sm:gap-6 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-3 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
          }
        >
          {displayItems.map((item) => {
            const isVideo = item.mediaType === 'video';
            const isPlaying = playingVideoId === item.id;

            return (
              <div
                key={item.id}
                className={`group relative rounded-[2rem] overflow-hidden border border-[#E6C16A]/30 bg-[#FAF7F0] shadow-md hover:shadow-xl transition-all duration-300 flex flex-col ${
                  layout === 'carousel'
                    ? 'w-[270px] sm:w-[300px] md:w-[330px] shrink-0 snap-start'
                    : 'w-full'
                }`}
              >
                <div className="relative aspect-[4/5] sm:aspect-[3/4] overflow-hidden bg-black flex items-center justify-center">
                  {isVideo ? (
                    <>
                      <video
                        ref={(el) => {
                          videoRefs.current[item.id] = el;
                        }}
                        src={item.mediaUrl}
                        poster={item.thumbnailUrl || undefined}
                        preload="none"
                        playsInline
                        muted={isMuted}
                        loop
                        className="w-full h-full object-cover"
                        onPlay={() => setPlayingVideoId(item.id)}
                        onPause={() => {
                          setPlayingVideoId((prev) => (prev === item.id ? null : prev));
                        }}
                      />

                      {/* Play / Pause Overlay */}
                      <div
                        className={`absolute inset-0 bg-black/25 group-hover:bg-black/35 transition-colors flex items-center justify-center cursor-pointer ${
                          isPlaying ? 'opacity-0 hover:opacity-100' : 'opacity-100'
                        }`}
                        onClick={() => handleTogglePlay(item.id)}
                      >
                        <div className="w-14 h-14 rounded-full bg-white/90 backdrop-blur-md shadow-xl flex items-center justify-center text-[#003020] transform group-hover:scale-110 active:scale-95 transition-all border border-[#E6C16A]">
                          {isPlaying ? (
                            <Pause className="w-6 h-6" />
                          ) : (
                            <Play className="w-6 h-6 ml-0.5 fill-[#003020]" />
                          )}
                        </div>
                      </div>

                      {/* Top Left Reel Badge */}
                      <div className="absolute top-3 left-3 px-2 py-0.5 rounded-full bg-rose-600/90 text-white text-[10px] font-bold tracking-wider uppercase flex items-center gap-1 shadow-sm z-20 pointer-events-none">
                        <VideoIcon className="w-3 h-3" />
                        <span>Reel</span>
                      </div>

                      {/* Top Right Fullscreen Button */}
                      <button
                        type="button"
                        onClick={(e) => handleOpenFullscreen(e, item)}
                        className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white hover:bg-black/85 transition-colors z-20 cursor-pointer"
                        title="Fullscreen Reel"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>

                      {/* Bottom Right Audio Mute/Unmute Toggle */}
                      <button
                        type="button"
                        onClick={(e) => handleToggleMute(e, item.id)}
                        className="absolute bottom-3 right-3 p-2 rounded-full bg-black/65 text-white hover:bg-black/85 transition-colors z-20 cursor-pointer shadow-sm"
                        title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
                        aria-label={isMuted ? 'Unmute Audio' : 'Mute Audio'}
                      >
                        {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      </button>
                    </>
                  ) : (
                    <>
                      <Image
                        src={item.thumbnailUrl || item.mediaUrl}
                        alt={item.title}
                        fill
                        sizes="(max-width: 640px) 85vw, (max-width: 1024px) 45vw, 330px"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                        loading="lazy"
                      />
                      <div
                        className="absolute inset-0 bg-black/10 group-hover:bg-black/30 transition-colors flex items-center justify-center cursor-pointer"
                        onClick={(e) => handleOpenFullscreen(e, item)}
                      >
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity p-2.5 rounded-full bg-white/90 text-neutral-800 shadow-md">
                          <Maximize2 className="w-4 h-4" />
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Title & Caption */}
                <div className="p-4 bg-white flex flex-col justify-between flex-1 border-t border-neutral-100">
                  <h4 className="font-bold text-sm text-[#003020] line-clamp-1">{item.title}</h4>
                  {item.description && (
                    <p className="text-xs text-neutral-500 line-clamp-2 mt-1 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* View All Gallery & Reels Button (Homepage Carousel) */}
      {layout === 'carousel' && viewAllHref && hasLiveItems && (
        <div className="mt-10 text-center">
          <Link
            href={viewAllHref}
            className="inline-flex items-center gap-2 border-2 border-[#003020] text-[#003020] px-8 py-3 rounded-full font-bold uppercase tracking-widest text-xs hover:bg-[#003020] hover:text-white transition-colors shadow-sm"
          >
            <span>
              View All Gallery &amp; Reels
              {typeof totalCount === 'number' && totalCount > 0 ? ` (${totalCount})` : ''}
            </span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* Fullscreen Video / Photo Lightbox */}
      {activeModalItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[99999] bg-black/95 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6 animate-in fade-in duration-200"
          onClick={() => setActiveModalItem(null)}
        >
          <div className="flex items-center justify-between text-white w-full max-w-5xl mx-auto pb-2">
            <div>
              <h3 className="font-bold text-base sm:text-lg">{activeModalItem.title}</h3>
              {activeModalItem.description && (
                <p className="text-xs text-neutral-400">{activeModalItem.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setActiveModalItem(null)}
              className="p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            className="flex-1 flex items-center justify-center min-h-0 py-4"
            onClick={(e) => e.stopPropagation()}
          >
            {activeModalItem.mediaType === 'video' ? (
              <video
                src={activeModalItem.mediaUrl}
                controls
                autoPlay
                playsInline
                className="max-h-[80vh] max-w-full rounded-2xl shadow-2xl bg-black"
              />
            ) : (
              <div className="relative max-h-[80vh] max-w-[90vw] aspect-[4/5] sm:aspect-square">
                <Image
                  src={activeModalItem.thumbnailUrl || activeModalItem.mediaUrl}
                  alt={activeModalItem.title}
                  fill
                  className="object-contain"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
