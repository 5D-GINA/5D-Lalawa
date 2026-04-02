import React, { useRef } from 'react';
import { motion } from 'motion/react';
import { Download, Share2, Heart, Loader2 } from 'lucide-react';
import { MoodType, MOODS } from '../types';
import * as htmlToImage from 'html-to-image';

interface MoodCardProps {
  mood: MoodType;
  affirmation: string;
  advice: string;
  imageUrl: string;
  date: string;
  transcript?: string;
}

export default function MoodCard({ mood, affirmation, advice, imageUrl, date, transcript }: MoodCardProps) {
  const moodInfo = MOODS[mood];
  const cardRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = React.useState(false);
  const [isSharing, setIsSharing] = React.useState(false);
  const [localImageUrl, setLocalImageUrl] = React.useState(imageUrl);

  // Pre-convert image to data URL to avoid CORS issues during export
  React.useEffect(() => {
    let isMounted = true;
    const convertToDataUrl = async () => {
      if (!imageUrl) return;
      
      // If it's already a data URL, use it directly
      if (imageUrl.startsWith('data:')) {
        if (isMounted) setLocalImageUrl(imageUrl);
        return;
      }

      try {
        // For external URLs (like the fallback picsum), try to fetch with CORS
        const response = await fetch(imageUrl, { mode: 'cors' });
        const blob = await response.blob();
        const reader = new FileReader();
        reader.onloadend = () => {
          if (isMounted) setLocalImageUrl(reader.result as string);
        };
        reader.readAsDataURL(blob);
      } catch (err) {
        console.error('Failed to pre-convert image', err);
        // Fallback to original URL if fetch fails
        if (isMounted) setLocalImageUrl(imageUrl);
      }
    };
    convertToDataUrl();
    return () => { isMounted = false; };
  }, [imageUrl]);

  const exportImage = async () => {
    if (!cardRef.current) return null;
    
    try {
      // Ensure fonts and images are ready
      await new Promise(resolve => setTimeout(resolve, 200));
      
      return await htmlToImage.toPng(cardRef.current, {
        cacheBust: true,
        backgroundColor: '#ffffff',
        width: 384,
        style: {
          transform: 'scale(1)',
          borderRadius: '2rem',
          margin: '0',
        },
        pixelRatio: 2,
        skipFonts: true,
      });
    } catch (err) {
      console.error('Export error', err);
      return null;
    }
  };

  const handleDownload = async () => {
    if (isDownloading || isSharing) return;
    setIsDownloading(true);
    try {
      const dataUrl = await exportImage();
      if (!dataUrl) {
        alert('圖卡生成失敗，請稍後再試');
        return;
      }
      
      // Check if it's a mobile device or in-app browser
      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
      const isLine = /Line/i.test(navigator.userAgent);

      if (isMobile || isLine) {
        // On mobile, open in a new window so users can long-press to save
        const newWindow = window.open();
        if (newWindow) {
          newWindow.document.write(`
            <html>
              <head>
                <title>下載心靈小卡</title>
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <style>
                  body { margin: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; background: #f8fafc; font-family: sans-serif; padding: 20px; box-sizing: border-box; }
                  img { max-width: 100%; height: auto; border-radius: 20px; box-shadow: 0 10px 25px rgba(0,0,0,0.1); }
                  p { margin-top: 20px; color: #64748b; font-size: 16px; font-weight: bold; text-align: center; }
                  .close-btn { margin-top: 30px; padding: 10px 20px; background: #0f172a; color: white; border-radius: 12px; text-decoration: none; font-size: 14px; }
                </style>
              </head>
              <body>
                <img src="${dataUrl}" alt="Mood Card">
                <p>✨ 長按圖片即可儲存到手機 ✨</p>
                <a href="javascript:window.close()" class="close-btn">返回 App</a>
              </body>
            </html>
          `);
        } else {
          // If popup is blocked, try to change location as a last resort
          const img = new Image();
          img.src = dataUrl;
          const w = window.open("");
          w?.document.write(img.outerHTML);
          alert('請允許開啟彈出視窗以查看圖片，長按即可儲存。');
        }
      } else {
        const link = document.createElement('a');
        link.download = `mood-card-${date}.png`;
        link.href = dataUrl;
        link.click();
      }
    } catch (err) {
      console.error('Failed to download card', err);
      alert('下載失敗，請稍後再試');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleShare = async () => {
    if (isDownloading || isSharing) return;
    setIsSharing(true);
    try {
      const dataUrl = await exportImage();
      
      if (dataUrl) {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], `mood-card-${date}.png`, { type: 'image/png' });

        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: '我的心靈小卡',
            text: `今天的心情是「${mood}」：${affirmation}`,
          });
          setIsSharing(false);
          return;
        }
      }

      // Fallback for desktop or unsupported browsers (like LINE in-app browser)
      const shareText = `【心靈小卡】\n心情：${mood}\n肯定句：${affirmation}\n\n紀錄我的心靈成長：${window.location.origin}`;
      await navigator.clipboard.writeText(shareText);
      alert('【分享提示】\n由於 LINE 瀏覽器限制，無法直接分享圖片。已為您複製分享文字與網址！\n\n建議：您可以先點擊「下載圖卡」儲存到手機，再手動傳送到 LINE 分享給朋友。');
      
    } catch (err) {
      console.error('Failed to share card', err);
      alert('分享失敗，請稍後再試');
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-center">
        <motion.div
          ref={cardRef}
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="w-full max-w-sm bg-white rounded-[2rem] overflow-hidden shadow-2xl border border-white/50"
        >
          {/* Card Image Section */}
          <div className="relative aspect-[3/4] overflow-hidden group bg-slate-100 flex items-center justify-center">
            {localImageUrl ? (
              <>
                <img 
                  src={localImageUrl} 
                  alt="Healing Art" 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  referrerPolicy="no-referrer"
                  crossOrigin={localImageUrl.startsWith('data:') ? undefined : "anonymous"}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              </>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest animate-pulse">
                  正在繪製您的專屬畫作...
                </p>
              </div>
            )}
            
            <div className="absolute bottom-6 left-6 right-6 text-white">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-2xl">{moodInfo.emoji}</span>
                <span className="text-sm font-medium tracking-widest uppercase opacity-80">{mood}</span>
              </div>
              <h2 className="text-2xl font-serif leading-tight">
                {affirmation}
              </h2>
            </div>
          </div>

          {/* Card Content Section */}
          <div className="p-8 bg-gradient-to-b from-white to-slate-50">
            <div className="flex justify-between items-center mb-6">
              <span className="text-[10px] uppercase tracking-[0.2em] text-slate-400 font-bold">
                {date} • 心靈小卡
              </span>
            </div>

            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="mt-1">
                  <Heart className="w-4 h-4 text-rose-400 fill-rose-400" />
                </div>
                <p className="text-slate-600 leading-relaxed text-sm italic">
                  「{advice}」
                </p>
              </div>

              {transcript && (
                <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">
                    心靈分享語音
                  </p>
                  <p className="text-xs text-slate-500 leading-relaxed italic">
                    「{transcript}」
                  </p>
                </div>
              )}
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100 flex justify-center">
              <p className="text-[10px] text-slate-300 tracking-widest uppercase">
                Mindful Mood Cards • Healing Journey
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-center gap-4">
        <button 
          onClick={handleDownload}
          disabled={isDownloading || isSharing}
          className="flex items-center gap-2 px-6 py-3 bg-white border border-slate-100 rounded-2xl text-slate-600 font-bold text-xs uppercase tracking-widest shadow-sm hover:bg-slate-50 transition-all disabled:opacity-50"
        >
          {isDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          下載圖卡
        </button>
        <button 
          onClick={handleShare}
          disabled={isDownloading || isSharing}
          className="flex items-center gap-2 px-6 py-3 bg-white border border-slate-100 rounded-2xl text-slate-600 font-bold text-xs uppercase tracking-widest shadow-sm hover:bg-slate-50 transition-all disabled:opacity-50"
        >
          {isSharing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Share2 className="w-4 h-4" />}
          分享喜悅
        </button>
      </div>
    </div>
  );
}
