import React, { useState, useEffect, useRef } from 'react';
import { Settings, Play, RotateCcw, Timer, CheckCircle2, XCircle } from 'lucide-react';

type GameState = 'config' | 'playing' | 'finished';

interface Range {
  min: number;
  max: number;
}

interface GameSettings {
  duration: number;
  addition: boolean;
  addRange1: Range;
  addRange2: Range;
  subtraction: boolean;
  multiplication: boolean;
  multRange1: Range;
  multRange2: Range;
  division: boolean;
  binary: boolean;
  binRange: Range;
  hex: boolean;
  hexRange: Range;
}

interface Problem {
  question: string;
  answer: number;
}

const DEFAULT_SETTINGS: GameSettings = {
  duration: 120,
  addition: true,
  addRange1: { min: 2, max: 100 },
  addRange2: { min: 2, max: 100 },
  subtraction: true,
  multiplication: true,
  multRange1: { min: 2, max: 12 },
  multRange2: { min: 2, max: 100 },
  division: true,
  binary: false,
  binRange: { min: 0, max: 255 },
  hex: false,
  hexRange: { min: 0, max: 255 },
};

const isAnyOpEnabled = (s: GameSettings) =>
  s.addition || s.subtraction || s.multiplication || s.division || s.binary || s.hex;

const DURATIONS = [30, 60, 120, 300, 600];

export default function App() {
  const [gameState, setGameState] = useState<GameState>('config');
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [currentProblem, setCurrentProblem] = useState<Problem | null>(null);
  const [userInput, setUserInput] = useState<string>('');
  
  const inputRef = useRef<HTMLInputElement>(null);

  // --- GAME LOGIC ---

  const generateProblem = () => {
    const activeOps: string[] = [];
    if (settings.addition) activeOps.push('+');
    if (settings.subtraction) activeOps.push('-');
    if (settings.multiplication) activeOps.push('*');
    if (settings.division) activeOps.push('/');
    if (settings.binary) activeOps.push('bin');
    if (settings.hex) activeOps.push('hex');

    if (activeOps.length === 0) return;

    const op = activeOps[Math.floor(Math.random() * activeOps.length)];
    
    const getRand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

    let num1, num2, answer;

    switch (op) {
      case '+':
        num1 = getRand(settings.addRange1.min, settings.addRange1.max);
        num2 = getRand(settings.addRange2.min, settings.addRange2.max);
        answer = num1 + num2;
        setCurrentProblem({ question: `${num1} + ${num2}`, answer });
        break;
      case '-':
        // Addition in reverse: x + y = z -> z - x = y
        num1 = getRand(settings.addRange1.min, settings.addRange1.max);
        num2 = getRand(settings.addRange2.min, settings.addRange2.max);
        answer = num2;
        setCurrentProblem({ question: `${num1 + num2} - ${num1}`, answer });
        break;
      case '*':
        num1 = getRand(settings.multRange1.min, settings.multRange1.max);
        num2 = getRand(settings.multRange2.min, settings.multRange2.max);
        answer = num1 * num2;
        setCurrentProblem({ question: `${num1} × ${num2}`, answer });
        break;
      case '/':
        // Multiplication in reverse: x * y = z -> z / x = y
        num1 = getRand(settings.multRange1.min, settings.multRange1.max);
        if (num1 === 0) num1 = 1; // Prevent division by zero
        num2 = getRand(settings.multRange2.min, settings.multRange2.max);
        answer = num2;
        setCurrentProblem({ question: `${num1 * num2} ÷ ${num1}`, answer });
        break;
      case 'bin':
        // Clamp to non-negative so the binary string never shows a minus sign
        answer = getRand(Math.max(0, settings.binRange.min), Math.max(0, settings.binRange.max));
        setCurrentProblem({ question: `${answer.toString(2)}₂`, answer });
        break;
      case 'hex':
        answer = getRand(Math.max(0, settings.hexRange.min), Math.max(0, settings.hexRange.max));
        setCurrentProblem({ question: `${answer.toString(16).toUpperCase()}₁₆`, answer });
        break;
    }
  };

  const startGame = () => {
    if (!isAnyOpEnabled(settings)) {
      alert("Please select at least one operation!");
      return;
    }
    setScore(0);
    setTimeLeft(settings.duration);
    setGameState('playing');
    generateProblem();
    setUserInput('');
  };

  useEffect(() => {
    if (gameState === 'playing' && inputRef.current) {
      inputRef.current.focus();
    }
  }, [gameState, currentProblem]);

  useEffect(() => {
    if (gameState !== 'playing') return;

    const timer = window.setTimeout(() => {
      if (timeLeft > 0) {
        setTimeLeft((prev) => prev - 1);
      } else {
        setGameState('finished');
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [timeLeft, gameState]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setUserInput(val);

    if (currentProblem && parseInt(val) === currentProblem.answer) {
      setScore((prev) => prev + 1);
      setUserInput('');
      generateProblem();
    }
  };

  const handleRangeChange = (opType: string, field: 'min'|'max', value: string) => {
    const num = parseInt(value) || 0;
    setSettings(prev => ({
      ...prev,
      [opType]: {
        ...prev[opType as keyof GameSettings] as Range,
        [field]: num
      }
    }));
  };

  // --- UI COMPONENTS ---

  const renderConfig = () => (
    <div className="w-full max-w-md mx-auto space-y-6 pb-12 animate-fade-in">
      <div className="bg-pastel-yellow rounded-4xl p-8 shadow-sm">
        <h1 className="text-4xl font-extrabold tracking-tight mb-2">Mental Math Drills</h1>
        <p className="text-gray-800 opacity-80 leading-snug">
          A fast-paced speed drill. You have {settings.duration} seconds to solve as many problems as you can.
        </p>
      </div>

      <div className="space-y-4">
        {/* Addition Card */}
        <div className={`rounded-3xl p-5 transition-colors ${settings.addition ? 'bg-pastel-pink' : 'bg-white/60 grayscale opacity-60'}`}>
          <div className="flex items-center justify-between mb-3">
            <label className="flex items-center space-x-3 text-lg font-bold cursor-pointer">
              <input type="checkbox" checked={settings.addition} onChange={(e) => setSettings({...settings, addition: e.target.checked})} className="w-5 h-5 rounded-md accent-black" />
              <span>Addition</span>
            </label>
          </div>
          <div className="flex items-center space-x-2 text-sm font-medium">
             <span>(</span>
             <input type="number" value={settings.addRange1.min} onChange={(e) => handleRangeChange('addRange1', 'min', e.target.value)} className="w-12 bg-white/50 rounded-lg p-1 text-center" />
             <span>to</span>
             <input type="number" value={settings.addRange1.max} onChange={(e) => handleRangeChange('addRange1', 'max', e.target.value)} className="w-12 bg-white/50 rounded-lg p-1 text-center" />
             <span>) + (</span>
             <input type="number" value={settings.addRange2.min} onChange={(e) => handleRangeChange('addRange2', 'min', e.target.value)} className="w-12 bg-white/50 rounded-lg p-1 text-center" />
             <span>to</span>
             <input type="number" value={settings.addRange2.max} onChange={(e) => handleRangeChange('addRange2', 'max', e.target.value)} className="w-12 bg-white/50 rounded-lg p-1 text-center" />
             <span>)</span>
          </div>
        </div>

        {/* Subtraction Card */}
        <div className={`rounded-3xl p-5 transition-colors ${settings.subtraction ? 'bg-pastel-blue' : 'bg-white/60 grayscale opacity-60'}`}>
          <label className="flex items-center space-x-3 text-lg font-bold cursor-pointer mb-1">
            <input type="checkbox" checked={settings.subtraction} onChange={(e) => setSettings({...settings, subtraction: e.target.checked})} className="w-5 h-5 rounded-md accent-black" />
            <span>Subtraction</span>
          </label>
          <p className="text-sm opacity-70 ml-8 font-medium">Addition problems in reverse.</p>
        </div>

        {/* Multiplication Card */}
        <div className={`rounded-3xl p-5 transition-colors ${settings.multiplication ? 'bg-pastel-purple' : 'bg-white/60 grayscale opacity-60'}`}>
           <div className="flex items-center justify-between mb-3">
            <label className="flex items-center space-x-3 text-lg font-bold cursor-pointer">
              <input type="checkbox" checked={settings.multiplication} onChange={(e) => setSettings({...settings, multiplication: e.target.checked})} className="w-5 h-5 rounded-md accent-black" />
              <span>Multiplication</span>
            </label>
          </div>
          <div className="flex items-center space-x-2 text-sm font-medium">
             <span>(</span>
             <input type="number" value={settings.multRange1.min} onChange={(e) => handleRangeChange('multRange1', 'min', e.target.value)} className="w-12 bg-white/50 rounded-lg p-1 text-center" />
             <span>to</span>
             <input type="number" value={settings.multRange1.max} onChange={(e) => handleRangeChange('multRange1', 'max', e.target.value)} className="w-12 bg-white/50 rounded-lg p-1 text-center" />
             <span>) × (</span>
             <input type="number" value={settings.multRange2.min} onChange={(e) => handleRangeChange('multRange2', 'min', e.target.value)} className="w-12 bg-white/50 rounded-lg p-1 text-center" />
             <span>to</span>
             <input type="number" value={settings.multRange2.max} onChange={(e) => handleRangeChange('multRange2', 'max', e.target.value)} className="w-12 bg-white/50 rounded-lg p-1 text-center" />
             <span>)</span>
          </div>
        </div>

        {/* Division Card */}
        <div className={`rounded-3xl p-5 transition-colors ${settings.division ? 'bg-pastel-green' : 'bg-white/60 grayscale opacity-60'}`}>
          <label className="flex items-center space-x-3 text-lg font-bold cursor-pointer mb-1">
            <input type="checkbox" checked={settings.division} onChange={(e) => setSettings({...settings, division: e.target.checked})} className="w-5 h-5 rounded-md accent-black" />
            <span>Division</span>
          </label>
          <p className="text-sm opacity-70 ml-8 font-medium">Multiplication problems in reverse.</p>
        </div>

        {/* Binary → Decimal Card */}
        <div className={`rounded-3xl p-5 transition-colors ${settings.binary ? 'bg-pastel-orange' : 'bg-white/60 grayscale opacity-60'}`}>
          <label className="flex items-center space-x-3 text-lg font-bold cursor-pointer mb-1">
            <input type="checkbox" checked={settings.binary} onChange={(e) => setSettings({...settings, binary: e.target.checked})} className="w-5 h-5 rounded-md accent-black" />
            <span>Binary → Decimal</span>
          </label>
          <p className="text-sm opacity-70 ml-8 font-medium mb-3">Convert base-2 to base-10.</p>
          <div className="flex items-center space-x-2 text-sm font-medium">
             <span>Values (</span>
             <input type="number" min={0} value={settings.binRange.min} onChange={(e) => handleRangeChange('binRange', 'min', e.target.value)} className="w-14 bg-white/50 rounded-lg p-1 text-center" />
             <span>to</span>
             <input type="number" min={0} value={settings.binRange.max} onChange={(e) => handleRangeChange('binRange', 'max', e.target.value)} className="w-14 bg-white/50 rounded-lg p-1 text-center" />
             <span>)</span>
          </div>
        </div>

        {/* Hex → Decimal Card */}
        <div className={`rounded-3xl p-5 transition-colors ${settings.hex ? 'bg-pastel-teal' : 'bg-white/60 grayscale opacity-60'}`}>
          <label className="flex items-center space-x-3 text-lg font-bold cursor-pointer mb-1">
            <input type="checkbox" checked={settings.hex} onChange={(e) => setSettings({...settings, hex: e.target.checked})} className="w-5 h-5 rounded-md accent-black" />
            <span>Hex → Decimal</span>
          </label>
          <p className="text-sm opacity-70 ml-8 font-medium mb-3">Convert base-16 to base-10.</p>
          <div className="flex items-center space-x-2 text-sm font-medium">
             <span>Values (</span>
             <input type="number" min={0} value={settings.hexRange.min} onChange={(e) => handleRangeChange('hexRange', 'min', e.target.value)} className="w-14 bg-white/50 rounded-lg p-1 text-center" />
             <span>to</span>
             <input type="number" min={0} value={settings.hexRange.max} onChange={(e) => handleRangeChange('hexRange', 'max', e.target.value)} className="w-14 bg-white/50 rounded-lg p-1 text-center" />
             <span>)</span>
          </div>
        </div>
      </div>

      {/* Footer Controls */}
      <div className="bg-white rounded-4xl p-6 shadow-sm flex items-center justify-between">
        <div className="flex flex-col">
          <label className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-1">Duration</label>
          <select 
            className="bg-gray-100 rounded-xl px-4 py-2 font-bold text-lg outline-none focus:ring-2 focus:ring-black"
            value={settings.duration}
            onChange={(e) => setSettings({...settings, duration: parseInt(e.target.value)})}
          >
            {DURATIONS.map(d => <option key={d} value={d}>{d} seconds</option>)}
          </select>
        </div>
        
        <button 
          onClick={startGame}
          className="bg-black text-white px-8 py-4 rounded-full font-bold text-lg hover:bg-gray-800 transition-transform active:scale-95 flex items-center shadow-lg shadow-black/20"
        >
          <Play className="w-5 h-5 mr-2" /> Start
        </button>
      </div>
    </div>
  );

  const renderPlaying = () => (
    <div className="w-full max-w-md mx-auto flex flex-col h-[80vh] justify-center space-y-8 animate-fade-in">
      <div className="flex justify-between items-center bg-white rounded-full px-6 py-4 shadow-sm">
        <div className="flex items-center text-xl font-bold">
          <Timer className="w-6 h-6 mr-2 text-pastel-pink" />
          {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
        </div>
        <div className="flex items-center text-xl font-bold">
          <CheckCircle2 className="w-6 h-6 mr-2 text-pastel-green" />
          Score: {score}
        </div>
      </div>

      <div className="bg-pastel-yellow rounded-[3rem] p-12 shadow-sm flex flex-col items-center justify-center min-h-75">
        <h2 className={`font-black mb-8 tracking-tighter text-center w-full ${(currentProblem?.question.length ?? 0) > 8 ? 'text-4xl break-all' : 'text-6xl whitespace-nowrap'}`}>
          {currentProblem?.question}
        </h2>
        <input
          ref={inputRef}
          type="number"
          value={userInput}
          onChange={handleInputChange}
          className="w-full text-center text-4xl font-bold bg-white/60 rounded-3xl py-4 px-6 outline-none focus:bg-white focus:ring-4 focus:ring-black/5 transition-all"
          placeholder="Answer"
        />
      </div>

      <button 
        onClick={() => setGameState('config')}
        className="mx-auto flex items-center text-gray-500 hover:text-black font-semibold transition-colors"
      >
        <XCircle className="w-5 h-5 mr-2" /> End Early
      </button>
    </div>
  );

  const renderFinished = () => (
    <div className="w-full max-w-md mx-auto flex flex-col items-center justify-center h-[80vh] space-y-6 animate-fade-in">
      <div className="bg-pastel-purple rounded-[3rem] p-12 shadow-sm text-center w-full">
        <h2 className="text-3xl font-extrabold mb-2 text-gray-900">Time's Up!</h2>
        <p className="text-gray-700 font-medium mb-8">Here is how you did:</p>
        
        <div className="bg-white/60 rounded-3xl p-8 mb-8">
          <span className="block text-sm font-bold text-gray-500 uppercase tracking-widest mb-2">Final Score</span>
          <span className="text-7xl font-black text-black">{score}</span>
        </div>

        <div className="flex justify-center space-x-4">
          <button 
            onClick={() => setGameState('config')}
            className="bg-white text-black p-4 rounded-full shadow-sm hover:bg-gray-50 transition-transform active:scale-95"
            title="Settings"
          >
            <Settings className="w-6 h-6" />
          </button>
          <button 
            onClick={startGame}
            className="bg-black text-white px-8 py-4 rounded-full font-bold text-lg hover:bg-gray-800 transition-transform active:scale-95 flex items-center shadow-lg shadow-black/20"
          >
            <RotateCcw className="w-5 h-5 mr-2" /> Play Again
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-app-bg text-black p-4 sm:p-8 font-sans selection:bg-pastel-pink">
      {gameState === 'config' && renderConfig()}
      {gameState === 'playing' && renderPlaying()}
      {gameState === 'finished' && renderFinished()}
    </div>
  );
}
