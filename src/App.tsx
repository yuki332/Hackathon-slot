/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, RotateCw, Timer, Target, Cpu, Lightbulb, Volume2, Settings, Plus, Trash2, X, Save } from 'lucide-react';

// --- Default Theme Data ---
const DEFAULT_TARGETS = [
  "織田信長", "限界大学生", "1限の単位を落としかけている人", 
  "理不尽なバイト先の店長", "オカン", "教授", "近所の小学生", 
  "徳川家康", "マッチングアプリで初デートの人", "深夜3時のゲーマー",
  "スーパーの店員さん", "忘れ物が多い小学生", "AIに支配されたくない人"
];

const DEFAULT_DEVICES = [
  "Alexa（スマートスピーカー）", "GPS（位置情報）", "ボタンが1つしかない謎のデバイス", 
  "ブロックチェーン", "顔認証AI", "歩数計", "ドローン", "スマートウォッチ", 
  "VRゴーグル", "レトロなゲームボーイ", "脳波センサー", "スマート耳栓", "ARグラス"
];

const DEFAULT_SITUATIONS = [
  "絶対に使いたくないクソアプリ", "合法的にサボるためのシステム", "言い訳を完璧にするガジェット", 
  "生活が最高に不便になるツール", "強引に空気を良くする仕組み", "無駄に壮大な機能", 
  "物理的に解決するデバイス", "明日から世界が変わる（気がする）ツール", "地味に助かる魔法の箱",
  "メンタルを最強にする装置", "1秒で笑顔にするガジェット"
];

// --- Audio Utility ---
const playAlarmSound = () => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioContext();
    const duration = 1.5;
    
    // Create oscillator
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'square';
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.1);
    osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.2);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.3);
    
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (e) {
    console.error("Audio error:", e);
  }
};

// --- Components ---

const SlotColumn = ({ 
  label, 
  labelColor,
  items, 
  isSpinning, 
  result, 
  icon: Icon 
}: { 
  label: string, 
  labelColor: string,
  items: string[], 
  isSpinning: boolean, 
  result: string,
  icon: any
}) => {
  const [displayItem, setDisplayItem] = useState(result);

  useEffect(() => {
    let interval: any;
    if (isSpinning) {
      interval = setInterval(() => {
        setDisplayItem(items[Math.floor(Math.random() * items.length)]);
      }, 50);
    } else {
      setDisplayItem(result);
    }
    return () => clearInterval(interval);
  }, [isSpinning, result, items]);

  return (
    <div className="bg-slate-900 rounded-3xl border-2 border-slate-800 h-full p-6 flex flex-col items-center relative overflow-hidden neon-border">
      <span className={`absolute top-6 left-8 text-[11px] font-bold tracking-[0.2em] uppercase z-10 ${labelColor}`}>
        {label}
      </span>
      
      <div className="slot-column-container w-full h-full flex items-center justify-center py-10">
        <AnimatePresence mode="wait">
          {isSpinning ? (
            <motion.div
              key="spinning"
              initial={{ opacity: 0.5, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="text-2xl md:text-3xl font-bold text-center text-slate-300 italic"
            >
              {displayItem}
            </motion.div>
          ) : (
            <motion.div
              key="result"
              initial={{ scale: 0.5, y: 50, opacity: 0 }}
              animate={{ 
                scale: [1, 1.1, 1], 
                y: 0, 
                opacity: 1,
                filter: ["brightness(1)", "brightness(1.5)", "brightness(1.2)"]
              }}
              transition={{ 
                duration: 0.6,
                ease: [0.175, 0.885, 0.32, 1.275]
              }}
              className="text-3xl md:text-4xl font-bold text-center text-white leading-tight result-shine px-4"
            >
              {result}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Shine Effect on Reveal */}
      {!isSpinning && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.3, 0] }}
          transition={{ duration: 1 }}
          className="absolute inset-0 bg-gradient-to-t from-white/10 to-transparent pointer-events-none"
        />
      )}
    </div>
  );
};

export default function App() {
  const [lists, setLists] = useState<{
    targets: string[],
    devices: string[]
  }>(() => {
    const saved = localStorage.getItem('hackathon-slots-data');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Clean up legacy data if situations exists
        if (parsed.situations) delete parsed.situations;
        return parsed;
      } catch (e) {
        console.error("Failed to parse saved theme data", e);
      }
    }
    return {
      targets: [...DEFAULT_TARGETS],
      devices: [...DEFAULT_DEVICES]
    };
  });

  const [theme, setTheme] = useState({
    target: lists.targets[0] || "",
    device: lists.devices[0] || ""
  });
  const [isSpinning, setIsSpinning] = useState(false);
  const [time, setTime] = useState(300); // 5 minutes default
  const [isEditingTime, setIsEditingTime] = useState(false);
  const [editMins, setEditMins] = useState("05");
  const [editSecs, setEditSecs] = useState("00");
  const [isActive, setIsActive] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const timerRef = useRef<any>(null);

  // Persistence
  useEffect(() => {
    localStorage.setItem('hackathon-slots-data', JSON.stringify(lists));
  }, [lists]);

  const startSpin = () => {
    if (isSpinning) return;
    if (lists.targets.length === 0 || lists.devices.length === 0) {
      alert("お題リストが空です。設定から追加してください。");
      return;
    }
    setIsSpinning(true);
    
    setTimeout(() => {
      setTheme({
        target: lists.targets[Math.floor(Math.random() * lists.targets.length)],
        device: lists.devices[Math.floor(Math.random() * lists.devices.length)]
      });
      setIsSpinning(false);
    }, 2000);
  };

  const toggleTimer = () => {
    if (isEditingTime) handleSaveTime();
    setIsActive(!isActive);
  };

  const handleEditTime = () => {
    if (isActive) setIsActive(false);
    const mins = Math.floor(time / 60);
    const secs = time % 60;
    setEditMins(String(mins).padStart(2, '0'));
    setEditSecs(String(secs).padStart(2, '0'));
    setIsEditingTime(true);
  };

  const handleSaveTime = () => {
    const mins = parseInt(editMins) || 0;
    const secs = parseInt(editSecs) || 0;
    setTime(mins * 60 + secs);
    setIsEditingTime(false);
  };

  const resetAll = () => {
    setIsActive(false);
    setIsEditingTime(false);
    setTime(300);
  };

  useEffect(() => {
    if (isActive && time > 0) {
      timerRef.current = setInterval(() => {
        setTime((prev) => prev - 1);
      }, 1000);
    } else if (time === 0) {
      setIsActive(false);
      playAlarmSound();
      clearInterval(timerRef.current);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isActive, time]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans overflow-hidden flex flex-col p-8 select-none">
      
      {/* Header */}
      <header className="flex justify-between items-end mb-12">
        <div className="flex flex-col">
          <h1 className="text-6xl font-black italic tracking-tighter bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-yellow-400 bg-clip-text text-transparent">
            HACKATHON SLOT
          </h1>
          <div className="flex items-center gap-4 mt-1">
            <p className="text-slate-400 font-medium tracking-widest text-xs uppercase">Infinite Ideation Engine v2.0</p>
            <button 
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center gap-1.5 px-2 py-1 bg-slate-900 border border-slate-800 rounded-md text-[10px] font-bold text-slate-500 hover:text-cyan-400 hover:border-cyan-400/30 transition-all uppercase tracking-wider"
            >
              <Settings size={12} />
              Manage Themes
            </button>
          </div>
        </div>
        <div className="flex flex-col items-end">
          {isEditingTime ? (
            <div className="flex items-center gap-1 text-7xl font-mono font-bold text-yellow-400">
              <input 
                type="text" 
                value={editMins}
                onChange={(e) => setEditMins(e.target.value.slice(0, 2).replace(/\D/g, ''))}
                onBlur={handleSaveTime}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveTime()}
                autoFocus
                className="w-[1.2ch] bg-white/10 rounded outline-none text-center"
              />
              <span>:</span>
              <input 
                type="text" 
                value={editSecs}
                onChange={(e) => setEditSecs(e.target.value.slice(0, 2).replace(/\D/g, ''))}
                onBlur={handleSaveTime}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveTime()}
                className="w-[1.2ch] bg-white/10 rounded outline-none text-center"
              />
            </div>
          ) : (
            <div 
              onClick={handleEditTime}
              className={`text-7xl font-mono font-bold tabular-nums leading-none transition-colors duration-300 cursor-pointer hover:text-white ${time === 0 ? 'text-red-500 animate-bounce' : 'text-yellow-400'}`}
              title="Click to edit time"
            >
              {formatTime(time)}
            </div>
          )}
          <div className="text-[10px] text-slate-500 uppercase tracking-widest mt-2 font-bold">
            {isEditingTime ? 'Press enter or click away to save' : 'Click time to edit duration'}
          </div>
        </div>
      </header>

      {/* Main Section: Slots */}
      <main className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-8 mb-12 items-center">
        <SlotColumn 
          label="Target User" 
          labelColor="text-cyan-400"
          items={lists.targets} 
          isSpinning={isSpinning} 
          result={theme.target}
          icon={Target}
        />
        <SlotColumn 
          label="What" 
          labelColor="text-fuchsia-500"
          items={lists.devices} 
          isSpinning={isSpinning} 
          result={theme.device}
          icon={Cpu}
        />
      </main>

      {/* Settings Modal */}
      <AnimatePresence>
        {isSettingsOpen && (
          <ThemeSettings 
            lists={lists} 
            setLists={setLists} 
            onClose={() => setIsSettingsOpen(false)} 
          />
        )}
      </AnimatePresence>

      {/* Controls Footer */}
      <footer className="flex gap-6 justify-center items-center h-32 bg-slate-900/50 rounded-full border border-slate-800 px-12">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={startSpin}
          disabled={isSpinning}
          className={`group relative px-12 py-5 font-black rounded-full overflow-hidden transition-all shadow-[0_0_20px_rgba(255,255,255,0.1)] flex items-center gap-3 text-xl
            ${isSpinning ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-white text-slate-950'}
          `}
        >
          <RotateCw className={isSpinning ? 'animate-spin' : ''} />
          {isSpinning ? 'SPINNING...' : 'SPIN THE REELS'}
        </motion.button>

        <div className="w-px h-12 bg-slate-800" />

        <button 
          onClick={toggleTimer}
          className={`px-10 py-5 border-2 font-bold rounded-full transition-all flex items-center gap-3 text-lg
            ${isActive 
              ? 'border-red-500 text-red-500 bg-red-500/10' 
              : 'border-slate-700 text-slate-300 hover:bg-slate-800'}
          `}
        >
          <div className={`w-3 h-3 rounded-full transition-colors ${isActive ? 'bg-red-500 animate-pulse' : 'bg-slate-500'}`} />
          {isActive ? 'STOP BRAINSTORMING' : 'START BRAINSTORMING'}
        </button>

        <button 
          onClick={resetAll}
          className="p-5 text-slate-600 hover:text-slate-400 transition-colors flex items-center gap-2"
          title="Reset Everything"
        >
          <RotateCw size={24} />
          <span className="text-[10px] font-bold uppercase tracking-tighter">Reset</span>
        </button>
      </footer>
    </div>
  );
}

// --- Theme Management Component ---
const ThemeSettings = ({ 
  lists, 
  setLists, 
  onClose 
}: { 
  lists: any, 
  setLists: any, 
  onClose: () => void 
}) => {
  const [activeTab, setActiveTab] = useState<'targets' | 'devices'>('targets');
  const [newItemText, setNewItemText] = useState("");

  const addItem = () => {
    if (!newItemText.trim()) return;
    setLists((prev: any) => ({
      ...prev,
      [activeTab]: [...prev[activeTab], newItemText.trim()]
    }));
    setNewItemText("");
  };

  const deleteItem = (index: number) => {
    setLists((prev: any) => ({
      ...prev,
      [activeTab]: prev[activeTab].filter((_: any, i: number) => i !== index)
    }));
  };

  const updateItem = (index: number, newText: string) => {
    setLists((prev: any) => ({
      ...prev,
      [activeTab]: prev[activeTab].map((item: any, i: number) => i === index ? newText : item)
    }));
  };

  const resetToDefault = () => {
    if (confirm("全てのリストを初期状態に戻しますか？")) {
      setLists({
        targets: [...DEFAULT_TARGETS],
        devices: [...DEFAULT_DEVICES]
      });
    }
  };

  const tabs = [
    { id: 'targets', label: 'Target User (誰に)', color: 'text-cyan-400', border: 'border-cyan-400/30' },
    { id: 'devices', label: 'What (何で)', color: 'text-fuchsia-400', border: 'border-fuchsia-400/30' }
  ];

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-slate-950/80 backdrop-blur-md"
    >
      <motion.div 
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        className="bg-slate-900 border-2 border-slate-800 rounded-[2.5rem] w-full max-w-2xl h-[80vh] flex flex-col overflow-hidden neon-border shadow-2xl"
      >
        {/* Modal Header */}
        <div className="p-8 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
          <div>
            <h2 className="text-2xl font-black italic uppercase tracking-tight">Manage Slots</h2>
            <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-1">Customize your hackathon engine</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400"
          >
            <X size={24} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-900/30">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex-1 py-4 text-[10px] font-black uppercase tracking-[0.2em] transition-all relative
                ${activeTab === tab.id ? `${tab.color} bg-slate-800/40` : 'text-slate-500 hover:text-slate-300'}
              `}
            >
              {tab.label}
              {activeTab === tab.id && (
                <motion.div 
                  layoutId="activeTabUnderline"
                  className={`absolute bottom-0 left-0 right-0 h-0.5 bg-current`}
                />
              )}
            </button>
          ))}
        </div>

        {/* List Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-2 custom-scrollbar">
          {lists[activeTab].map((item: string, index: number) => (
            <div key={index} className="flex gap-2 group">
              <input 
                type="text"
                value={item}
                onChange={(e) => updateItem(index, e.target.value)}
                className="flex-1 bg-slate-800/50 border border-slate-700/50 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-500/50 transition-all font-medium"
              />
              <button 
                onClick={() => deleteItem(index)}
                className="p-3 text-slate-600 hover:text-red-400 transition-colors hover:bg-red-400/10 rounded-xl"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}

          {lists[activeTab].length === 0 && (
            <div className="text-center py-12 text-slate-600 font-medium italic">
              リストは空です。新しいお題を追加してください。
            </div>
          )}
        </div>

        {/* Footer: Add & Reset */}
        <div className="p-6 border-t border-slate-800 bg-slate-900/50 flex gap-4">
          <div className="flex-1 relative">
            <input 
              type="text"
              placeholder="新しいお題を追加..."
              value={newItemText}
              onChange={(e) => setNewItemText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addItem()}
              className="w-full bg-slate-800 border-2 border-slate-700 rounded-2xl px-5 py-4 focus:outline-none focus:border-cyan-500/50 transition-all text-sm font-bold"
            />
            <button 
              onClick={addItem}
              className="absolute right-2 top-2 bottom-2 px-4 bg-cyan-500 text-slate-950 rounded-xl font-black text-xs uppercase hover:bg-cyan-400 transition-all flex items-center gap-1"
            >
              <Plus size={16} />
              Add
            </button>
          </div>
          <button 
            onClick={resetToDefault}
            className="px-6 py-4 border-2 border-slate-700 rounded-2xl text-[10px] font-black uppercase text-slate-500 hover:text-white hover:border-slate-500 transition-all"
          >
            Reset All
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
