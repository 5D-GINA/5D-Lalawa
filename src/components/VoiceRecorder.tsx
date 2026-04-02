import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Modality } from "@google/genai";
import { MoodType, MOODS } from '../types';

interface VoiceRecorderProps {
  onMoodDetected: (mood: MoodType, transcript: string) => void;
}

export default function VoiceRecorder({ onMoodDetected }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [userTranscript, setUserTranscript] = useState("");
  const transcriptRef = useRef("");
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sessionRef = useRef<any>(null);

  const isRecordingRef = useRef(false);

  useEffect(() => {
    return () => {
      stopRecording();
    };
  }, []);

  const stopRecording = () => {
    setIsRecording(false);
    isRecordingRef.current = false;
    if (processorRef.current) processorRef.current.disconnect();
    if (streamRef.current) streamRef.current.getTracks().forEach(track => track.stop());
    if (sessionRef.current) sessionRef.current.close();
  };

  const startRecording = async () => {
    try {
      setIsConnecting(true);
      setUserTranscript("");
      transcriptRef.current = "";
      
      const apiKey = 
        (typeof process !== 'undefined' && process.env ? process.env.GEMINI_API_KEY : '') ||
        (window as any).GEMINI_API_KEY || 
        (window as any).API_KEY || 
        (typeof process !== 'undefined' && process.env ? process.env.API_KEY : '') ||
        '';
      const ai = new GoogleGenAI({ apiKey });
      
      const session = await ai.live.connect({
        model: "gemini-2.5-flash-native-audio-preview-09-2025",
        config: {
          responseModalities: [Modality.AUDIO],
          outputAudioTranscription: {},
          inputAudioTranscription: {},
          systemInstruction: `你是一個溫柔的正念導師。使用者的任務是分享他們今天的心情。
          
          ## 核心指令：
          1. **絕對禁止** 使用英文。所有對話、回應、思考過程都必須使用「繁體中文」。
          2. **語音辨識提示**：使用者會使用「繁體中文」說話，請務必以「繁體中文」進行語音轉文字辨識。**絕對不要** 將中文翻譯成英文。
          3. **耐心傾聽**：不要太快結束對話。請先溫柔地引導使用者多說一點關於他們今天的感受。
          4. **結束對話的唯一方式**：只有當你覺得已經充分了解使用者的情緒後，才在回話的最後明確加上這句話：「我感覺到你現在的心情是[心情名稱]」。這句話是結束錄音的訊號，請不要在對話初期就使用它。
          5. **絕對禁止** 輸出任何標籤或內部推理過程。
          6. 語氣要溫柔且富有詩意，像是一位睿智的長者或導師。`,
        },
        callbacks: {
          onopen: () => {
            console.log("Live API Connection Open");
            setIsConnecting(false);
            setIsRecording(true);
            isRecordingRef.current = true;
          },
          onmessage: (message) => {
            // Handle user transcription (input)
            if (message.serverContent?.inputTranscription?.text) {
              const text = message.serverContent.inputTranscription.text;
              const newTranscript = (transcriptRef.current + " " + text).trim();
              transcriptRef.current = newTranscript;
              setUserTranscript(newTranscript);
            }

            // Handle model response (output)
            if (message.serverContent?.modelTurn?.parts) {
              const text = message.serverContent.modelTurn.parts
                .map(p => p.text)
                .filter(t => t && !t.includes("**"))
                .join(" ");
              
              if (text) {
                if (text.includes("我感覺到你現在的心情是") && transcriptRef.current.length > 2) {
                  for (const mood of Object.values(MoodType)) {
                    if (text.includes(mood)) {
                      onMoodDetected(mood as MoodType, transcriptRef.current);
                      stopRecording();
                      break;
                    }
                  }
                }
              }
            }
          },
          onclose: () => {
            console.log("Live API Connection Closed");
            setIsRecording(false);
            isRecordingRef.current = false;
            setIsConnecting(false);
          },
          onerror: (err) => {
            console.error("Live API Error:", err);
            alert(`語音連線錯誤: ${err.message || '未知錯誤'}`);
            setIsRecording(false);
            isRecordingRef.current = false;
            setIsConnecting(false);
          }
        }
      });

      sessionRef.current = session;

      // Setup Audio
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      const audioContext = new AudioContext({ sampleRate: 16000 });
      if (audioContext.state === 'suspended') {
        await audioContext.resume();
      }
      audioContextRef.current = audioContext;
      
      const source = audioContext.createMediaStreamSource(stream);
      const processor = audioContext.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        // Use ref to avoid stale closure
        if (sessionRef.current && isRecordingRef.current) {
          const inputData = e.inputBuffer.getChannelData(0);
          const pcm16 = new Int16Array(inputData.length);
          for (let i = 0; i < inputData.length; i++) {
            pcm16[i] = Math.max(-1, Math.min(1, inputData[i])) * 0x7FFF;
          }
          const base64Data = btoa(String.fromCharCode(...new Uint8Array(pcm16.buffer)));
          sessionRef.current.sendRealtimeInput({
            media: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
          });
        }
      };

      source.connect(processor);
      processor.connect(audioContext.destination);

    } catch (error) {
      console.error("Failed to start recording:", error);
      setIsConnecting(false);
      setIsRecording(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative">
        <AnimatePresence>
          {isRecording && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1.2, opacity: 0.2 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
              className="absolute inset-0 bg-blue-400 rounded-full"
            />
          )}
        </AnimatePresence>
        
        <button
          onClick={isRecording ? stopRecording : startRecording}
          disabled={isConnecting}
          className={`relative z-10 w-20 h-20 rounded-full flex items-center justify-center transition-all shadow-lg ${
            isRecording 
              ? 'bg-red-500 hover:bg-red-600 text-white' 
              : 'bg-gradient-to-br from-blue-500 to-purple-600 hover:shadow-blue-200 text-white'
          } disabled:opacity-50`}
        >
          {isConnecting ? (
            <Loader2 className="w-8 h-8 animate-spin" />
          ) : isRecording ? (
            <MicOff className="w-8 h-8" />
          ) : (
            <Mic className="w-8 h-8" />
          )}
        </button>
      </div>
      
      <p className="text-sm font-medium text-slate-500">
        {isConnecting ? "正在連線心靈導師..." : isRecording ? "正在傾聽您的心聲..." : "點擊開始語音分享心情"}
      </p>
      
      {userTranscript && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-xs text-center text-slate-600 italic text-sm px-4"
        >
          「{userTranscript}」
        </motion.div>
      )}
    </div>
  );
}
