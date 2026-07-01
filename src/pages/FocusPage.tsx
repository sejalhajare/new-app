import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/stores';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Music, Droplets, Wind, TreePine, Coffee } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { formatDuration } from '@/utils/helpers';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const POMODORO_WORK     = 25 * 60;
const POMODORO_BREAK    = 5 * 60;
const POMODORO_LONG     = 15 * 60;

type TimerMode = 'work' | 'break' | 'long_break';
type SoundType = 'none' | 'rain' | 'forest' | 'white_noise' | 'cafe' | 'ocean';

const SOUNDS: { key: SoundType; label: string; icon: React.ReactNode; color: string }[] = [
  { key: 'none',        label: 'Silence',     icon: <VolumeX size={18} />,    color: '#9CA3AF' },
  { key: 'rain',        label: 'Rain',         icon: <Droplets size={18} />,   color: '#60A5FA' },
  { key: 'forest',      label: 'Forest',       icon: <TreePine size={18} />,   color: '#34D399' },
  { key: 'white_noise', label: 'White Noise',  icon: <Wind size={18} />,       color: '#C084FC' },
  { key: 'cafe',        label: 'Café',         icon: <Coffee size={18} />,     color: '#F59E0B' },
  { key: 'ocean',       label: 'Ocean',        icon: <Music size={18} />,      color: '#22D3EE' },
];

function useAudioGenerator(soundType: SoundType, playing: boolean) {
  const audioCtxRef    = useRef<AudioContext | null>(null);
  const sourceRef      = useRef<AudioBufferSourceNode | AudioNode | null>(null);
  const gainRef        = useRef<GainNode | null>(null);

  const stop = () => {
    try {
      gainRef.current?.gain.setTargetAtTime(0, audioCtxRef.current?.currentTime || 0, 0.3);
      setTimeout(() => { try { (sourceRef.current as any)?.stop?.(); } catch {} }, 500);
    } catch {}
  };

  useEffect(() => {
    if (soundType === 'none' || !playing) { stop(); return; }

    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    audioCtxRef.current = ctx;
    const gain = ctx.createGain();
    gain.gain.value = 0.3;
    gain.connect(ctx.destination);
    gainRef.current = gain;

    let src: AudioNode;

    if (soundType === 'rain' || soundType === 'white_noise') {
      const bufLen = ctx.sampleRate * 2;
      const buf    = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const data   = buf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;
      if (soundType === 'rain') {
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 500;
        filter.Q.value = 0.4;
        const s = ctx.createBufferSource();
        s.buffer = buf;
        s.loop   = true;
        s.connect(filter);
        filter.connect(gain);
        s.start();
        src = s;
      } else {
        const s = ctx.createBufferSource();
        s.buffer = buf;
        s.loop   = true;
        s.connect(gain);
        s.start();
        src = s;
      }
    } else if (soundType === 'forest') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 200;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.1;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 50;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      osc.connect(gain);
      lfo.start();
      osc.start();
      src = osc;
    } else {
      // ocean / cafe — use oscillator approximation
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = soundType === 'ocean' ? 150 : 300;
      osc.connect(gain);
      osc.start();
      src = osc;
    }

    sourceRef.current = src;
    gain.gain.setTargetAtTime(0.3, ctx.currentTime + 0.1, 0.5);

    return () => {
      stop();
      setTimeout(() => { try { ctx.close(); } catch {} }, 600);
    };
  }, [soundType, playing]);
}

export const FocusPage: React.FC = () => {
  const { profile } = useAuthStore();
  const [timerMode, setTimerMode]   = useState<TimerMode>('work');
  const [timeLeft, setTimeLeft]     = useState(POMODORO_WORK);
  const [running, setRunning]       = useState(false);
  const [sessions, setSessions]     = useState(0);
  const [sound, setSound]           = useState<SoundType>('none');
  const [soundPlaying, setSoundPlaying] = useState(false);
  const [sessionStart, setSessionStart] = useState<Date | null>(null);
  const [sessionHistory, setSessionHistory] = useState<{ duration: number; mode: string; timestamp: Date }[]>([]);
  const intervalRef = useRef<ReturnType<typeof setInterval>>();

  useAudioGenerator(sound, soundPlaying);

  const totalTime = timerMode === 'work' ? POMODORO_WORK : timerMode === 'break' ? POMODORO_BREAK : POMODORO_LONG;
  const progress  = ((totalTime - timeLeft) / totalTime) * 100;
  const radius    = 120;
  const circumference = 2 * Math.PI * radius;
  const strokeDash    = circumference - (progress / 100) * circumference;

  useEffect(() => {
    if (running) {
      if (!sessionStart) setSessionStart(new Date());
      intervalRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(intervalRef.current);
            setRunning(false);
            handleComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [running]);

  const handleComplete = async () => {
    const duration = timerMode === 'work' ? 25 : timerMode === 'break' ? 5 : 15;
    toast.success(timerMode === 'work' ? '🎉 Pomodoro complete! Take a break.' : '⏰ Break over! Back to work.');

    const hist = { duration, mode: timerMode, timestamp: new Date() };
    setSessionHistory(prev => [hist, ...prev.slice(0, 9)]);

    if (timerMode === 'work' && profile?.uid) {
      setSessions(s => s + 1);
      try {
        await addDoc(collection(db, 'focusSessions'), {
          userId:    profile.uid,
          type:      'pomodoro',
          duration,
          completed: true,
          startedAt: sessionStart,
          endedAt:   serverTimestamp(),
        });
        await addDoc(collection(db, 'studyLogs'), {
          userId:   profile.uid,
          date:     format(new Date(), 'yyyy-MM-dd'),
          duration,
          type:     'focus',
        });
      } catch (err) { console.error(err); }
    }

    // Auto switch mode
    if (timerMode === 'work') {
      const next = sessions > 0 && sessions % 4 === 3 ? 'long_break' : 'break';
      switchMode(next);
    } else {
      switchMode('work');
    }
  };

  const switchMode = (mode: TimerMode) => {
    setTimerMode(mode);
    setTimeLeft(mode === 'work' ? POMODORO_WORK : mode === 'break' ? POMODORO_BREAK : POMODORO_LONG);
    setRunning(false);
    setSessionStart(null);
  };

  const reset = () => {
    setRunning(false);
    setTimeLeft(totalTime);
    setSessionStart(null);
  };

  const minutes = Math.floor(timeLeft / 60).toString().padStart(2, '0');
  const seconds = (timeLeft % 60).toString().padStart(2, '0');

  const modeColors: Record<TimerMode, string> = {
    work:       '#F48FB1',
    break:      '#34D399',
    long_break: '#60A5FA',
  };
  const color = modeColors[timerMode];

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-6">
        <h1 className="font-display font-bold text-2xl text-gray-800 dark:text-gray-100">⏱️ Focus Zone</h1>
        <p className="text-sm text-gray-500">Stay focused, achieve more</p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Timer */}
        <motion.div className="lg:col-span-2" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <Card className="text-center">
            {/* Mode Selector */}
            <div className="flex gap-2 justify-center mb-8">
              {([['work', '🍅 Focus'], ['break', '☕ Break'], ['long_break', '🌿 Long Break']] as [TimerMode, string][]).map(([m, label]) => (
                <button key={m} onClick={() => switchMode(m)}
                  className={`px-4 py-2 rounded-2xl text-sm font-semibold transition-all ${
                    timerMode === m ? 'text-white shadow-soft' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-200 bg-pink-50/50 dark:bg-white/10'
                  }`}
                  style={timerMode === m ? { background: `linear-gradient(135deg, ${color}cc, ${color})` } : {}}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Circular Timer */}
            <div className="relative inline-flex items-center justify-center mb-8">
              <svg width={280} height={280} className="transform -rotate-90">
                <circle cx={140} cy={140} r={radius} fill="none" stroke="rgba(244,114,182,0.1)" strokeWidth={12} />
                <circle
                  cx={140} cy={140} r={radius}
                  fill="none"
                  stroke={color}
                  strokeWidth={12}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDash}
                  className="timer-ring"
                  style={{ filter: `drop-shadow(0 0 8px ${color}66)` }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="text-6xl font-display font-black text-gray-800 dark:text-gray-100 tabular-nums">
                  {minutes}:{seconds}
                </div>
                <div className="text-sm font-medium mt-1" style={{ color }}>
                  {timerMode === 'work' ? '🍅 Focus Time' : timerMode === 'break' ? '☕ Short Break' : '🌿 Long Break'}
                </div>
                <div className="text-xs text-gray-400 mt-1">Session {sessions + 1}</div>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-4">
              <Button variant="ghost" size="icon" onClick={reset} icon={<RotateCcw size={20} />} />
              <motion.button
                onClick={() => setRunning(!running)}
                className="w-16 h-16 rounded-full flex items-center justify-center text-white shadow-pink transition-all"
                style={{ background: `linear-gradient(135deg, ${color}cc, ${color})` }}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.95 }}
              >
                {running ? <Pause size={26} /> : <Play size={26} className="ml-1" />}
              </motion.button>
              <button
                onClick={() => setSoundPlaying(!soundPlaying)}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${soundPlaying ? 'bg-pink-100 dark:bg-pink-900/30 text-pink-500' : 'bg-gray-100 dark:bg-white/10 text-gray-400'}`}
              >
                {soundPlaying ? <Volume2 size={20} /> : <VolumeX size={20} />}
              </button>
            </div>

            {/* Stats */}
            <div className="flex justify-center gap-8 mt-8 pt-6 border-t border-pink-100/50 dark:border-white/5">
              <div className="text-center">
                <div className="text-2xl font-display font-bold gradient-text">{sessions}</div>
                <div className="text-xs text-gray-400">Completed</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-display font-bold gradient-text">{formatDuration(sessions * 25)}</div>
                <div className="text-xs text-gray-400">Total Focus</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-display font-bold gradient-text">{Math.round(sessions / 4)}</div>
                <div className="text-xs text-gray-400">Long Breaks</div>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Side Panel */}
        <div className="space-y-4">
          {/* Sound Picker */}
          <Card>
            <h3 className="font-display font-bold text-gray-800 dark:text-gray-100 mb-4">🎵 Ambient Sound</h3>
            <div className="grid grid-cols-3 gap-2">
              {SOUNDS.map(s => (
                <button key={s.key} onClick={() => setSound(s.key)}
                  className={`flex flex-col items-center gap-1.5 p-2.5 rounded-2xl text-xs font-semibold transition-all ${
                    sound === s.key ? 'text-white shadow-soft' : 'bg-pink-50/50 dark:bg-white/10 text-gray-500 hover:bg-pink-100/60'
                  }`}
                  style={sound === s.key ? { background: `linear-gradient(135deg, ${s.color}cc, ${s.color})` } : {}}
                >
                  {s.icon}
                  {s.label}
                </button>
              ))}
            </div>
          </Card>

          {/* Session History */}
          <Card>
            <h3 className="font-display font-bold text-gray-800 dark:text-gray-100 mb-3">📊 Today's Sessions</h3>
            {sessionHistory.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">No sessions yet. Start focusing! 🍅</p>
            ) : (
              <div className="space-y-2">
                {sessionHistory.map((s, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ background: modeColors[s.mode as TimerMode] }} />
                      <span className="text-gray-600 dark:text-gray-300 capitalize">{s.mode.replace('_', ' ')}</span>
                    </div>
                    <span className="text-gray-400">{s.duration}min</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Tips */}
          <Card>
            <h3 className="font-display font-bold text-gray-800 dark:text-gray-100 mb-3">💡 Focus Tips</h3>
            <div className="space-y-2">
              {[
                'Put your phone in another room',
                'Close unnecessary tabs',
                'Drink water every 25 mins',
                'Stand up during breaks',
              ].map((tip, i) => (
                <div key={i} className="flex items-start gap-2 text-sm text-gray-500 dark:text-gray-400">
                  <span className="text-pink-400 mt-0.5">•</span>
                  {tip}
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
