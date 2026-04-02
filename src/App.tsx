import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, History, Plus, X, ChevronLeft, Loader2, Mic, MessageCircle, AlertCircle, Key, ChevronRight } from 'lucide-react';
import { MoodType, MOODS, MoodHistoryEntry } from './types';
import { generateAffirmation, generateHealingImage } from './services/gemini';
import MoodSelector from './components/MoodSelector';
import MoodCard from './components/MoodCard';
import MoodChart from './components/MoodChart';
import VoiceRecorder from './components/VoiceRecorder';
import LalawaChat from './components/LalawaChat';

export default function App() {
  console.log("App component mounting...");
  const [view, setView] = useState<'home' | 'history' | 'result' | 'chat'>('home');
  const [history, setHistory] = useState<MoodHistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentResult, setCurrentResult] = useState<{
    mood: MoodType;
    affirmation: string;
    advice: string;
    imageUrl: string;
    date: string;
  } | null>(null);

  useEffect(() => {
    fetchHistory();
  }, []);

  useEffect(() => {
    if (view === 'history') {
      fetchHistory();
    }
  }, [view]);

  const fetchHistory = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/history');
      const data = await res.json();
      if (Array.isArray(data)) {
        setHistory(data);
      } else {
        console.error("History data is not an array:", data);
        setHistory([]);
      }
    } catch (err) {
      console.error("Failed to fetch history", err);
      setHistory([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMoodSelection = async (mood: MoodType, transcript?: string) => {
    setIsLoading(true);
    setView('result');
    setCurrentResult(null); // Reset previous result
    
    try {
      console.log(`Processing mood: ${mood}`);
      // Step 1: Generate affirmation (fast)
      const content = await generateAffirmation(mood, transcript);
      console.log("Affirmation generated:", content);
      
      const initialResult = {
        mood,
        affirmation: content.affirmation,
        advice: content.advice,
        imageUrl: '', // Empty initially to show loading state in card
        transcript: transcript,
        date: new Date().toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric' })
      };

      setCurrentResult(initialResult);
      setIsLoading(false); // Stop the main full-screen spinner

      // Step 2: Generate image in background (slower)
      try {
        const imageUrl = await generateHealingImage(mood, content.visual_elements);
        console.log("Image generated:", imageUrl ? "Success" : "Failed");
        
        const finalImageUrl = imageUrl || 'https://picsum.photos/seed/healing/600/800';
        setCurrentResult(prev => prev ? { ...prev, imageUrl: finalImageUrl } : null);

        // Save to history once everything is ready
        await fetch('/api/mood', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mood_type: mood,
            mood_score: MOODS[mood].score,
            affirmation: content.affirmation,
            image_url: finalImageUrl, 
            transcript: transcript
          })
        });
        fetchHistory();
      } catch (imgErr) {
        console.error("Image generation failed", imgErr);
        // Fallback image if generation fails
        setCurrentResult(prev => prev ? { ...prev, imageUrl: 'https://picsum.photos/seed/healing/600/800' } : null);
      }
    } catch (err) {
      console.error("Failed to process mood", err);
      const errorMessage = err instanceof Error ? err.message : '連線逾時或 AI 服務暫時無法使用';
      console.error("Detailed error:", err);
      
      // Better error diagnostics
      if (errorMessage.includes('429') || errorMessage.includes('quota')) {
        alert(`【配額已達上限】\n您的 Google 專案配額目前已被佔滿（可能是其他 App 正在使用）。\n建議：請稍候 1 分鐘再試，或為此 App 建立獨立的付費專案金鑰。`);
      } else if (errorMessage.includes('API key')) {
        alert(`【API 金鑰錯誤】\n偵測到 API 金鑰尚未就緒或無效。\n請點擊下方的「修復 AI 連線」按鈕來重新連結。`);
      } else {
        alert(`【連線異常】\n${errorMessage}\n如果持續發生，請嘗試點擊「修復 AI 連線」。`);
      }
      setView('home');
      setIsLoading(false);
    }
  };

  const handleOpenKeySelector = async () => {
    const aiStudio = (window as any).aistudio || (window.parent as any).aistudio;
    if (aiStudio && typeof aiStudio.openSelectKey === 'function') {
      try {
        await aiStudio.openSelectKey();
        window.location.reload();
      } catch (e) {
        console.error("Failed to open key selector", e);
      }
    } else {
      alert("請點擊 AI Studio 右上角的「設定」按鈕手動配置 API Key。");
    }
  };

  return (
    <div className={`min-h-screen ${view === 'chat' ? 'max-w-2xl' : 'max-w-lg'} mx-auto px-6 pt-12 pb-32 flex flex-col transition-all duration-500`}>
      {/* Header */}
      <header className="flex justify-between items-center mb-12">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm border border-blue-100 overflow-hidden">
            <img 
              src="https://filedn.eu/l94euofut3GyNdJsr9lR7uf/460037056_1007942844675391_7278966223618912278_n%20-%20%E5%B7%B2%E7%B7%A8%E8%BC%AF.png"
              alt="Logo" 
              className="w-full h-full object-cover scale-150 opacity-90"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="flex flex-col">
            <h1 className="text-lg font-bold tracking-tight text-slate-800 leading-none">五次元心家</h1>
            <span className="text-[10px] text-blue-400 font-bold tracking-widest uppercase">AyurmeA</span>
          </div>
        </div>
        
        <div className="flex gap-2">
          <div className="px-3 py-1 bg-blue-50 rounded-full border border-blue-100">
            <span className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">
              {view === 'home' ? '心情定錨' : view === 'chat' ? '五次元療癒時光' : '心靈紀錄'}
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        <AnimatePresence mode="wait">
          {view === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-12"
            >
              <div className="text-center space-y-4">
                <h2 className="text-3xl font-serif font-bold text-slate-800">今天的心情如何？</h2>
                <p className="text-slate-500">用語音或點選，讓我們為您定錨當下的平靜。</p>
              </div>

              <VoiceRecorder onMoodDetected={handleMoodSelection} />

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-[#f8fafc] px-4 text-slate-400 font-bold tracking-widest">或手動選擇</span>
                </div>
              </div>

              <MoodSelector onSelect={handleMoodSelection} />

              <div className="pt-12 pb-6 text-center">
                <button 
                  onClick={handleOpenKeySelector}
                  className="px-6 py-3 bg-blue-600 text-white rounded-2xl font-bold shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all active:scale-95 flex items-center gap-2 mx-auto"
                >
                  <Key size={18} />
                  修復 AI 連線（重新選取金鑰）
                </button>
                <p className="mt-4 text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                  如果持續無法生成畫作，請點擊上方按鈕修復
                </p>
              </div>
            </motion.div>
          )}

          {view === 'history' && (
            <motion.div
              key="history"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <button onClick={() => setView('home')} className="p-2 -ml-2 text-slate-400 hover:text-slate-600">
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <h2 className="text-2xl font-bold text-slate-800">心靈紀錄</h2>
                </div>
                <button 
                  onClick={fetchHistory}
                  className="p-2 text-blue-500 hover:bg-blue-50 rounded-full transition-colors"
                  title="重新整理"
                >
                  <Loader2 className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <MoodChart data={history} />

              <div className="grid gap-4">
                {Array.isArray(history) && history.length === 0 ? (
                  <div className="text-center py-12 bg-white/50 rounded-2xl border border-dashed border-slate-200">
                    <p className="text-slate-400 text-sm italic">尚無心靈紀錄，開始分享您的心情吧</p>
                  </div>
                ) : Array.isArray(history) ? (
                    history.map((entry) => {
                      const dateStr = (entry.created_at || '').replace(' ', 'T') + 'Z';
                      const dateObj = new Date(dateStr);
                      const formattedDate = !entry.created_at || isNaN(dateObj.getTime()) 
                        ? '未知日期' 
                        : dateObj.toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric' });

                      return (
                        <div key={entry.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                          <div className="text-3xl">{MOODS[entry.mood_type as MoodType]?.emoji || '✨'}</div>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-start">
                              <h4 className="font-bold text-slate-800">{entry.mood_type}</h4>
                              <span className="text-[10px] text-slate-400 uppercase font-bold">
                                {formattedDate}
                              </span>
                            </div>
                            <p className="text-sm text-slate-500">{entry.affirmation}</p>
                            {entry.transcript && (
                              <div className="mt-2 p-2 bg-slate-50 rounded-lg border border-slate-100">
                                <p className="text-[11px] text-slate-400 font-medium mb-1 flex items-center gap-1">
                                  <Mic className="w-3 h-3" /> 語音紀錄
                                </p>
                                <p className="text-xs text-slate-600 leading-relaxed italic">
                                  「{entry.transcript}」
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                ) : (
                  <div className="text-center py-12">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-slate-300" />
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {view === 'result' && (
            <motion.div
              key="result"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col items-center justify-center py-4"
            >
              {isLoading ? (
                <div className="flex flex-col items-center gap-6">
                  <div className="relative w-24 h-24">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 4, ease: "linear" }}
                      className="absolute inset-0 border-4 border-blue-100 border-t-blue-500 rounded-full"
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Sparkles className="w-8 h-8 text-blue-500 animate-pulse" />
                    </div>
                  </div>
                  <div className="text-center space-y-2">
                    <h3 className="text-xl font-serif font-bold text-slate-800">正在連結您的心靈頻率...</h3>
                    <p className="text-sm text-slate-400 italic">請稍候，正在為您準備專屬的正念建議</p>
                  </div>
                </div>
              ) : currentResult && (
                <div className="w-full space-y-8">
                  <MoodCard {...currentResult} />
                  <button
                    onClick={() => setView('home')}
                    className="w-full py-4 rounded-2xl bg-slate-900 text-white font-bold tracking-widest uppercase shadow-xl hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                  >
                    <Plus className="w-5 h-5" /> 紀錄下一個心情
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {view === 'chat' && (
            <motion.div
              key="chat"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex-1"
            >
              <LalawaChat />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="mt-12 text-center">
        <p className="text-[10px] text-slate-300 uppercase tracking-[0.3em] font-bold">
          五次元心家 © AyurmeA • Healing Journey
        </p>
      </footer>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-white/80 backdrop-blur-xl border border-white/20 shadow-2xl rounded-3xl p-2 flex gap-2 z-50">
        <button 
          onClick={() => setView('home')}
          className={`flex items-center gap-2 px-6 py-3 rounded-2xl transition-all ${view === 'home' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-50'}`}
        >
          <Sparkles className="w-5 h-5" />
          <span className={`text-xs font-bold tracking-widest uppercase ${view === 'home' ? 'block' : 'hidden'}`}>定錨</span>
        </button>
        <button 
          onClick={() => setView('chat')}
          className={`flex items-center gap-2 px-6 py-3 rounded-2xl transition-all ${view === 'chat' ? 'bg-blue-500 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-50'}`}
        >
          <MessageCircle className="w-5 h-5" />
          <span className={`text-xs font-bold tracking-widest uppercase ${view === 'chat' ? 'block' : 'hidden'}`}>療癒時光</span>
        </button>
        <button 
          onClick={() => setView('history')}
          className={`flex items-center gap-2 px-6 py-3 rounded-2xl transition-all ${view === 'history' ? 'bg-indigo-500 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-50'}`}
        >
          <History className="w-5 h-5" />
          <span className={`text-xs font-bold tracking-widest uppercase ${view === 'history' ? 'block' : 'hidden'}`}>紀錄</span>
        </button>
      </nav>
    </div>
  );
}
