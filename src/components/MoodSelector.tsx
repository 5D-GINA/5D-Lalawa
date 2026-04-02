import React from 'react';
import { MoodType, MOODS } from '../types';
import { motion } from 'motion/react';

interface MoodSelectorProps {
  onSelect: (mood: MoodType) => void;
  selectedMood?: MoodType;
}

export default function MoodSelector({ onSelect, selectedMood }: MoodSelectorProps) {
  return (
    <div className="grid grid-cols-5 gap-3 w-full max-w-md mx-auto">
      {Object.values(MOODS).map((mood) => (
        <motion.button
          key={mood.type}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => onSelect(mood.type)}
          className={`flex flex-col items-center p-3 rounded-2xl border transition-all ${
            selectedMood === mood.type
              ? 'bg-white border-blue-400 shadow-md scale-105'
              : 'bg-white/40 border-transparent hover:bg-white/60'
          }`}
        >
          <span className="text-2xl mb-1">{mood.emoji}</span>
          <span className="text-[10px] font-medium text-slate-600">{mood.type}</span>
        </motion.button>
      ))}
    </div>
  );
}
