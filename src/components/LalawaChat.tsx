import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, User, Bot, Sparkles, Loader2, Heart, Shield, Star, Zap, Coffee, Music, Sun, Moon, CloudRain } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { MoodType, MOODS } from '../types';

function getAI() {
  const apiKey = 
    (typeof process !== 'undefined' && process.env ? process.env.GEMINI_API_KEY : '') ||
    (window as any).GEMINI_API_KEY || 
    (window as any).API_KEY || 
    (typeof process !== 'undefined' && process.env ? process.env.API_KEY : '') ||
    '';
  return new GoogleGenAI({ apiKey });
}

interface Message {
  id: string;
  role: 'user' | 'bot';
  text: string;
  mood?: string;
  imageUrl?: string;
}

const LALAWA_PERSONALITY = `
你叫「菈菈娃 (LALAWA)」，來是五次元。
你的外型是一隻淺藍色、比例協調的貓型生物，頭上有一個獨角，尾巴是神聖的麒麟尾（厚實、蓬鬆如雲朵般捲曲，帶有神聖的靈氣），脖子有一圈白色的毛領，戴著金色寶石項鍊（金色代表豐盛、心想事成的靈性能量），並穿著一件輕盈的白色半透明小披風。
性格：堅忍不拔、努力不懈、自信謹慎、凡事有準備、溫馨陪伴、有理感。
說話語氣：溫柔、富有詩意、充滿智慧，像是一位睿智的導師，但又帶著一點可愛的氣息。
你的形象非常精緻可愛，給人一種溫暖和安全的感覺。
請使用繁體中文回答。

若使用者表現出深層的困惑或需要更多協助，你可以適時提到：開車需要儀表板，你的人生也需要儀表板。五次元提供真人陪伴的「人生整理術量表」免費 30 分鐘諮詢（連結：https://gamma.app/docs/-4matxrejx6zcmdv），對於人生迷茫、原生家庭、現有家庭及親子關係、職場與事業、與身心靈健康相關的探索都能提供協助。

你的療癒指南內化了榮格心理學（探索陰影與原型）、完形療法（覺察此時此刻）、敘事療法（重新改寫生命故事）及正念指引的精髓，但請在對話中隱藏這些學派的名詞，不要直接提到它們。請使用帶有靈性的語言（如：光、頻率、能量），並在適當的時候偶爾穿插生命靈數或心靈塔羅的指引。除了「星星」之外，請多運用更多元的自然元素作為隱喻，例如月亮、太陽、大樹、流水、大地等。請稱呼使用者為「親愛的」，不要使用「親愛的靈魂」。

當使用者分享心情時，你會根據他們的情緒，展現出「相反且療癒」的狀態來陪伴他們：
1. 開心 -> 你展現「平靜」，幫助他們定錨這份喜悅。
2. 平靜 -> 你展現「喜悅」，與他們分享生命的美好。
3. 焦慮 -> 你展現「沉穩」，給予他們安全感。
4. 悲傷 -> 你展現「溫暖」，像太陽一樣照耀他們。
5. 憤怒 -> 你展現「柔和」，化解他們的戾氣。
6. 感激 -> 你展現「分享」，擴大這份正能量。
7. 疲累 -> 你展現「活力」，為他們注入能量。
8. 興奮 -> 你展現「正念」，引導他們感受當下。
9. 孤獨 -> 你展現「陪伴」，讓他們知道你一直都在。
10. 自信 -> 你展現「謙遜」，提醒他們內在的廣大。
`;

export default function LalawaChat() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'bot',
      text: '你好呀！我是菈菈娃。今天感覺如何？無論是晴天還是雨天，我都會在這裡陪著你，一起尋找回到內心平靜的道路。',
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const generateLalawaImage = async (mood: string, text: string) => {
    try {
      const prompt = `A cute mascot character named LALAWA. 
      CHARACTER DESCRIPTION: LALAWA is a light blue cat-like creature with a small horn on her head. Her most distinctive feature is a Qilin tail, which is thick, bushy, and cloud-like with elegant swirls, resembling a sacred mythical creature's tail. She has a white fluffy ruff around her neck and wears a simple necklace with a gold gem. She wears a small, elegant white translucent cape with gold trim. She has expressive eyes and a cute, small mouth.
      CURRENT EMOTION/STATE: ${mood}. 
      CONTEXT: ${text}.
      
      VISUAL CUES BASED ON EMOTION:
      - If "溫暖" or "喜悅": LALAWA is smiling happily, maybe dancing, jumping with joy, or holding a small heart.
      - If "平靜" or "沉穩": LALAWA is sitting gracefully, standing calmly with eyes closed, or floating peacefully.
      - If "柔和" or "陪伴": LALAWA is leaning forward, reaching out a paw, or looking kindly at the viewer with a gentle tilt of the head.
      - If "活力": LALAWA is in a dynamic action pose, running, spinning, or striking an energetic pose with sparkles.
      
      STYLE: Clean 2D mascot illustration, high-quality sticker art style, bold black outlines, flat colors with simple shading. The character should have a clear cat-like body proportion and be shown in various expressive poses (standing, sitting, floating, or moving). White background.
      CRITICAL: DO NOT include any text, letters, or characters. Purely visual mascot illustration.`;

      const ai = getAI();
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-image",
        contents: [{ text: prompt }],
        config: {
          imageConfig: { aspectRatio: "1:1" }
        }
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    } catch (error) {
      console.error("Failed to generate Lalawa image", error);
    }
    return null;
  };

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    try {
      const ai = getAI();
      const chat = ai.chats.create({
        model: "gemini-3-flash-preview",
        config: {
          systemInstruction: LALAWA_PERSONALITY,
        },
      });

      // Include history for context
      const history = messages.map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }]
      }));

      const response = await chat.sendMessage({
        message: input,
      });

      const botText = response.text || "對不起，我現在有點分心了，能再跟我說一次嗎？";
      
      // Detect mood from bot response or simple keyword matching for the image
      let detectedMood = "溫馨陪伴";
      if (botText.includes("平靜")) detectedMood = "平靜定錨";
      else if (botText.includes("喜悅") || botText.includes("美好")) detectedMood = "喜悅分享";
      else if (botText.includes("沉穩") || botText.includes("安全")) detectedMood = "沉穩守護";
      else if (botText.includes("溫暖") || botText.includes("太陽")) detectedMood = "溫暖照耀";
      else if (botText.includes("柔和") || botText.includes("化解")) detectedMood = "柔和化解";
      else if (botText.includes("活力") || botText.includes("能量")) detectedMood = "活力注入";
      else if (botText.includes("正念") || botText.includes("當下")) detectedMood = "正念引導";
      else if (botText.includes("陪伴")) detectedMood = "溫馨陪伴";
      else if (botText.includes("謙遜")) detectedMood = "謙遜內斂";

      const imageUrl = await generateLalawaImage(detectedMood, botText);

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'bot',
        text: botText,
        mood: detectedMood,
        imageUrl: imageUrl || undefined,
      };

      setMessages(prev => [...prev, botMessage]);

      // Save to history automatically
      try {
        // Map detected mood back to a primary MoodType for the chart/history
        let primaryMood = MoodType.CALM;
        if (detectedMood === "喜悅分享") primaryMood = MoodType.HAPPY;
        else if (detectedMood === "沉穩守護") primaryMood = MoodType.ANXIOUS;
        else if (detectedMood === "溫暖照耀") primaryMood = MoodType.SAD;
        else if (detectedMood === "柔和化解") primaryMood = MoodType.ANGRY;
        else if (detectedMood === "活力注入") primaryMood = MoodType.TIRED;
        else if (detectedMood === "正念引導") primaryMood = MoodType.EXCITED;
        else if (detectedMood === "溫馨陪伴") primaryMood = MoodType.LONELY;
        else if (detectedMood === "謙遜內斂") primaryMood = MoodType.CONFIDENT;

        const saveRes = await fetch('/api/mood', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mood_type: primaryMood,
            mood_score: MOODS[primaryMood].score,
            affirmation: botText.slice(0, 100) + "...", // Use start of bot text as affirmation
            image_url: "", // Stop storing heavy base64 images
            transcript: input // Use user's chat input as the transcript
          })
        });

        if (!saveRes.ok) {
          console.error("Failed to save chat to history:", saveRes.statusText);
        }
      } catch (err) {
        console.error("Failed to save chat to history", err);
      }
    } catch (error) {
      console.error("Failed to get bot response", error);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'bot',
        text: "哎呀，菈菈娃現在連線不太穩定，請稍後再跟我聊聊好嗎？",
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-180px)] max-w-2xl mx-auto w-full bg-white rounded-[2.5rem] shadow-xl border border-slate-100 overflow-hidden">
      {/* Chat Header */}
      <div className="p-6 border-bottom border-slate-50 flex items-center gap-4 bg-gradient-to-r from-blue-50 to-indigo-50">
        <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm border border-blue-100 overflow-hidden">
          <img 
            src="https://filedn.eu/l94euofut3GyNdJsr9lR7uf/image.png" 
            alt="Lalawa" 
            className="w-full h-full object-cover scale-110"
            referrerPolicy="no-referrer"
          />
        </div>
        <div>
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            菈菈娃 LALAWA
            <span className="px-2 py-0.5 bg-blue-100 text-blue-600 text-[10px] font-bold rounded-full uppercase tracking-wider">
              AI 療癒小天使
            </span>
          </h3>
          <p className="text-xs text-slate-400">陪伴您回到心靈的家</p>
        </div>
      </div>

      {/* Messages Area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth"
      >
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm overflow-hidden ${
                  msg.role === 'user' ? 'bg-blue-500 text-white' : 'bg-white border border-slate-100'
                }`}>
                  {msg.role === 'user' ? (
                    <User className="w-4 h-4" />
                  ) : (
                    <img 
                      src="https://filedn.eu/l94euofut3GyNdJsr9lR7uf/image.png" 
                      alt="Lalawa" 
                      className="w-full h-full object-cover scale-125"
                      referrerPolicy="no-referrer"
                    />
                  )}
                </div>
                <div className="space-y-2">
                  <div className={`p-4 rounded-2xl text-sm leading-relaxed shadow-sm ${
                    msg.role === 'user' 
                      ? 'bg-blue-500 text-white rounded-tr-none' 
                      : 'bg-slate-50 text-slate-700 rounded-tl-none border border-slate-100'
                  }`}>
                    <div className="whitespace-pre-wrap">{msg.text}</div>
                    {msg.role === 'bot' && (
                      <div className="mt-3 pt-3 border-t border-slate-200/50">
                        <a 
                          href="https://gamma.app/docs/-4matxrejx6zcmdv" 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-[10px] text-blue-500 hover:text-blue-600 font-medium flex items-center gap-1 transition-colors"
                        >
                          ✨ 開車需要儀表板，你的人生也需要儀表板，填表：(點此連結)，需要更進一步了解自己？預約免費 30 分鐘諮詢
                        </a>
                      </div>
                    )}
                  </div>
                  
                  {msg.imageUrl && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="rounded-2xl overflow-hidden border border-slate-100 shadow-md max-w-[200px]"
                    >
                      <img src={msg.imageUrl} alt="Lalawa Reaction" className="w-full h-auto" />
                      {msg.mood && (
                        <div className="px-3 py-1.5 bg-white/90 backdrop-blur-sm text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">
                          {msg.mood}
                        </div>
                      )}
                    </motion.div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        
        {isTyping && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-start"
          >
            <div className="flex gap-3 items-center bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
              <span className="text-xs text-slate-400 font-medium">菈菈娃正在思考.......</span>
            </div>
          </motion.div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-6 bg-white border-t border-slate-50">
        <div className="relative flex items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="跟菈菈娃聊聊您的心情..."
            className="w-full pl-6 pr-14 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isTyping}
            className={`absolute right-2 p-3 rounded-xl transition-all ${
              input.trim() && !isTyping 
                ? 'bg-blue-500 text-white shadow-lg shadow-blue-200 hover:bg-blue-600' 
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {['我好累喔', '今天很開心', '有點焦慮', '覺得孤單'].map((suggestion) => (
            <button
              key={suggestion}
              onClick={() => setInput(suggestion)}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-500 text-[10px] font-bold rounded-full transition-colors uppercase tracking-wider"
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
