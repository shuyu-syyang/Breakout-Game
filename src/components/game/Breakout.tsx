import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Heart, Play, RotateCcw, Pause } from 'lucide-react';
import { GameEngine } from './GameEngine';
import { GAME_WIDTH, GAME_HEIGHT, PADDLE_SPEED } from './constants';
import { GameStatus } from './types';

export const BreakoutGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const requestRef = useRef<number>(0);
  
  // React state 只用於 UI 顯示與狀態切換
  const [gameState, setGameState] = useState<{
    score: number;
    lives: number;
    status: GameStatus;
  }>({
    score: 0,
    lives: 3,
    status: GameStatus.START
  });

  const keysPressed = useRef<{ [key: string]: boolean }>({});

  useEffect(() => {
    if (!canvasRef.current) return;

    // 初始化引擎
    const engine = new GameEngine(canvasRef.current);
    engineRef.current = engine;

    const gameLoop = () => {
      if (engineRef.current) {
        // 處理鍵盤輸入
        let paddleMove = undefined;
        const currentGameState = engineRef.current.getGameState();
        
        if (keysPressed.current['ArrowLeft'] || keysPressed.current['a']) {
          paddleMove = currentGameState.paddle.x - PADDLE_SPEED;
        } else if (keysPressed.current['ArrowRight'] || keysPressed.current['d']) {
          paddleMove = currentGameState.paddle.x + PADDLE_SPEED;
        }

        // 更新引擎
        engineRef.current.update({ paddleX: paddleMove });
        engineRef.current.render();

        // 僅同步必要的狀態到 React 以供 UI 顯示
        const newState = engineRef.current.getGameState();
        setGameState({
          score: newState.score,
          lives: newState.lives,
          status: newState.status
        });
      }
      requestRef.current = requestAnimationFrame(gameLoop);
    };

    requestRef.current = requestAnimationFrame(gameLoop);

    // 事件監聽
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current[e.key] = true;
      if (e.key === ' ' && engineRef.current) {
        const status = engineRef.current.getGameState().status;
        if (status === GameStatus.START || status === GameStatus.PAUSED) {
          engineRef.current.setStatus(GameStatus.PLAYING);
        } else if (status === GameStatus.PLAYING) {
          engineRef.current.setStatus(GameStatus.PAUSED);
        }
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.key] = false;
    };
    const handleMouseMove = (e: MouseEvent) => {
      if (!canvasRef.current || !engineRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const root = document.documentElement;
      const mouseX = e.clientX - rect.left - root.scrollLeft;
      engineRef.current.update({ paddleX: mouseX - engineRef.current.getGameState().paddle.width / 2 });
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    canvasRef.current.addEventListener('mousemove', handleMouseMove);

    return () => {
      cancelAnimationFrame(requestRef.current);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      if (canvasRef.current) {
        canvasRef.current.removeEventListener('mousemove', handleMouseMove);
      }
    };
  }, []);

  const handleStart = () => {
    if (engineRef.current) {
      if (gameState.status === GameStatus.GAMEOVER || gameState.status === GameStatus.WON) {
        engineRef.current.reset();
      }
      engineRef.current.setStatus(GameStatus.PLAYING);
    }
  };

  const handleTogglePause = () => {
    if (engineRef.current) {
      const status = engineRef.current.getGameState().status;
      engineRef.current.setStatus(status === GameStatus.PLAYING ? GameStatus.PAUSED : GameStatus.PLAYING);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#0F172A] text-[#F8FAFC] p-4 font-sans">
      <div className="text-center mb-8">
        <h1 className="text-5xl font-black tracking-[4px] text-[#F472B6] drop-shadow-[0_0_10px_#F472B6] mb-1">
          NEON BREAKOUT
        </h1>
        <p className="text-[#94A3B8] text-sm uppercase tracking-widest font-medium">Vite + React + TypeScript</p>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-[800px] mb-6 flex items-center justify-between"
      >
        <div className="bg-[#0F172A]/80 border border-[#38BDF8] px-5 py-3 rounded-lg flex flex-col min-w-[120px]">
          <span className="text-[10px] uppercase font-bold text-[#94A3B8] mb-1">Score</span>
          <span className="text-2xl font-bold text-[#38BDF8] font-mono leading-none">
            {gameState.score.toString().padStart(5, '0')}
          </span>
        </div>

        <div className="bg-[#0F172A]/80 border border-[#38BDF8] px-5 py-3 rounded-lg flex flex-col min-w-[120px] items-end">
          <span className="text-[10px] uppercase font-bold text-[#94A3B8] mb-1">Lives</span>
          <div className="flex gap-1.5 items-center h-6">
            {[...Array(3)].map((_, i) => (
              <Heart 
                key={i} 
                size={18} 
                className={i < gameState.lives ? "fill-[#F472B6] text-[#F472B6] drop-shadow-[0_0_5px_#F472B6]" : "text-slate-800"} 
              />
            ))}
          </div>
        </div>
      </motion.div>

      <div className="relative rounded-xl border-4 border-[#334155] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)] overflow-hidden scale-95 md:scale-100">
        <canvas
          id="breakout-canvas"
          ref={canvasRef}
          width={GAME_WIDTH}
          height={GAME_HEIGHT}
          className="bg-[#020617] cursor-none"
        />

        <AnimatePresence>
          {gameState.status !== GameStatus.PLAYING && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center bg-[#0F172A]/90 backdrop-blur-sm"
            >
              <div className="text-center p-12 rounded-2xl bg-[#0F172A] border-2 border-[#38BDF8] shadow-[0_0_30px_rgba(56,189,248,0.3)] max-w-sm w-full mx-4">
                {gameState.status === GameStatus.START && (
                  <>
                    <h2 className="text-5xl font-black mb-4 text-[#F8FAFC] tracking-tighter">READY?</h2>
                    <p className="text-[#94A3B8] mb-8 text-sm">
                      Use Mouse or Arrow Keys to move the paddle
                    </p>
                    <button
                      id="btn-start"
                      onClick={handleStart}
                      className="w-full py-4 bg-[#F472B6] hover:bg-[#EC4899] text-white rounded-full font-bold text-lg transition-transform hover:scale-105 active:scale-95 shadow-lg"
                    >
                      START GAME
                    </button>
                  </>
                )}

                {gameState.status === GameStatus.PAUSED && (
                  <>
                    <h2 className="text-5xl font-black mb-8 text-[#38BDF8] tracking-tighter">PAUSED</h2>
                    <button
                      id="btn-resume"
                      onClick={handleStart}
                      className="w-full py-4 bg-[#38BDF8] hover:bg-[#0EA5E9] text-white rounded-full font-bold transition-transform hover:scale-105 active:scale-95 shadow-lg"
                    >
                      RESUME
                    </button>
                  </>
                )}

                {gameState.status === GameStatus.GAMEOVER && (
                  <>
                    <h2 className="text-5xl font-black mb-2 text-[#EF4444] tracking-tighter">GAME OVER</h2>
                    <p className="text-[#94A3B8] mb-8 uppercase tracking-widest text-xs">Final Score</p>
                    <div className="text-4xl font-bold text-white font-mono mb-8">{gameState.score}</div>
                    <button
                      id="btn-retry"
                      onClick={handleStart}
                      className="w-full py-4 bg-[#F8FAFC] hover:bg-white text-[#0F172A] rounded-full font-bold transition-transform hover:scale-105 active:scale-95"
                    >
                      TRY AGAIN
                    </button>
                  </>
                )}

                {gameState.status === GameStatus.WON && (
                  <>
                    <h2 className="text-5xl font-black mb-2 text-[#FBBF24] tracking-tighter">VICTORY!</h2>
                    <p className="text-[#94A3B8] mb-8">YOU CLEARED THE GRID</p>
                    <button
                      id="btn-win-replay"
                      onClick={handleStart}
                      className="w-full py-4 bg-[#FBBF24] hover:bg-[#F59E0B] text-[#0F172A] rounded-full font-bold transition-transform hover:scale-105 active:scale-95 uppercase tracking-widest"
                    >
                      PLAY AGAIN
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-8 text-[#64748B] text-sm font-medium tracking-wide uppercase">
        Press <span className="text-[#38BDF8]">[SPACE]</span> or Click to launch the ball
      </div>
    </div>
  );
};
