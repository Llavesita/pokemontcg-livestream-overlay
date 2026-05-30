import { useEffect, useState, useRef } from "react";
import { GameState } from "../types";
import { socket } from "../socket";
import { PlayerPanel } from "../components/PlayerPanel";
import { motion, AnimatePresence } from "motion/react";
import { MatchTimer } from "../components/MatchTimer";
import confetti from "canvas-confetti";

const PrizeBox = ({
  prizes,
  side,
  theme = "default",
}: {
  prizes: number;
  side: "left" | "right";
  theme?: "default" | "retro-neon" | "team-rocket";
}) => {
  return (
    <div
      className={`flex flex-col items-center py-2.5 px-[5px] gap-[5px] h-fit z-10
      ${theme === "retro-neon" ? "bg-gradient-to-b from-[#1a0033] to-[#2c0044] shadow-[0_5px_15px_rgba(255,0,128,0.5)] border-[#ff0080]/80" : theme === "team-rocket" ? "bg-gradient-to-b from-[#1c1c1c] to-[#000000] shadow-[0_5px_15px_rgba(255,0,0,0.5)] border-[#ff0000]/80" : "bg-gradient-to-b from-[#114b94] to-[#042861] shadow-[0_5px_15px_rgba(0,0,0,0.5)] border-[#3885e3]/80"}
      ${side === "left" ? "rounded-br-[10px] border-r-[2px] border-b-[2px]" : "rounded-bl-[10px] border-l-[2px] border-b-[2px]"}`}
    >
      {Array.from({ length: 6 }).map((_, i) => {
        const isRemaining = i < prizes;
        return (
          <div key={i} className="w-[17px] h-[17px]">
            {isRemaining ? (
              <svg
                viewBox="0 0 100 100"
                className={`w-full h-full drop-shadow-[0_2px_3px_rgba(0,0,0,0.6)] ${theme === "retro-neon" ? "filter drop-shadow-[0_0_5px_#00ffcc]" : theme === "team-rocket" ? "filter drop-shadow-[0_0_5px_#ff0000]" : ""}`}
              >
                <defs>
                  <mask id={`pokeball-mask-${side}-${i}`}>
                    <rect width="100" height="100" fill="white" />
                    <rect x="0" y="44" width="100" height="12" fill="black" />
                    <circle cx="50" cy="50" r="18" fill="black" />
                  </mask>
                </defs>
                <circle
                  cx="50"
                  cy="50"
                  r="48"
                  fill={
                    theme === "retro-neon"
                      ? "#00ffcc"
                      : theme === "team-rocket"
                        ? "#ff0000"
                        : "white"
                  }
                  mask={`url(#pokeball-mask-${side}-${i})`}
                />
                <circle
                  cx="50"
                  cy="50"
                  r="9"
                  fill={
                    theme === "retro-neon"
                      ? "#00ffcc"
                      : theme === "team-rocket"
                        ? "#ff0000"
                        : "white"
                  }
                />
              </svg>
            ) : (
              <svg viewBox="0 0 100 100" className="w-full h-full opacity-60">
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="transparent"
                  stroke={
                    theme === "retro-neon"
                      ? "#ff0080"
                      : theme === "team-rocket"
                        ? "#ff0000"
                        : "#02102e"
                  }
                  strokeWidth="8"
                />
                <rect
                  x="4"
                  y="46"
                  width="92"
                  height="8"
                  fill={
                    theme === "retro-neon"
                      ? "#ff0080"
                      : theme === "team-rocket"
                        ? "#ff0000"
                        : "#02102e"
                  }
                />
                <circle
                  cx="50"
                  cy="50"
                  r="18"
                  fill="transparent"
                  stroke={
                    theme === "retro-neon"
                      ? "#ff0080"
                      : theme === "team-rocket"
                        ? "#ff0000"
                        : "#02102e"
                  }
                  strokeWidth="8"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="5"
                  fill={
                    theme === "retro-neon"
                      ? "#ff0080"
                      : theme === "team-rocket"
                        ? "#ff0000"
                        : "#02102e"
                  }
                />
              </svg>
            )}
          </div>
        );
      })}
    </div>
  );
};

const TopDeckAnimation = ({ triggerKey }: { triggerKey: number }) => {
  const [isVisible, setIsVisible] = useState(false);
  const previousKey = useRef(triggerKey);

  useEffect(() => {
    if (triggerKey !== previousKey.current) {
      previousKey.current = triggerKey;
      if (triggerKey > 0) {
        setIsVisible(true);
        const timer = setTimeout(() => setIsVisible(false), 3000);
        return () => clearTimeout(timer);
      }
    }
  }, [triggerKey]);

  return (
    <AnimatePresence>
      {isVisible && (
        <>
          <motion.div
            key={`flash-${triggerKey}`}
            className="absolute inset-[-20%] z-40 bg-white mix-blend-overlay pointer-events-none"
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1, delay: 0.1 }}
          />
          <motion.div
            key={`text-${triggerKey}`}
            initial={{ scale: 0.1, opacity: 0, rotate: -15, y: 50, z: 0 }}
            animate={{ scale: [1.2, 1], opacity: 1, rotate: 0, y: 0, z: 0 }}
            exit={{
              scale: 1.5,
              opacity: 0,
              filter: "blur(10px)",
              y: -50,
              z: 0,
            }}
            transition={{
              duration: 0.6,
              ease: [0.34, 1.56, 0.64, 1],
              exit: { duration: 0.4 },
            }}
            className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none"
            style={{
              willChange: "transform, opacity, filter",
              backfaceVisibility: "hidden",
            }}
          >
            <div className="flex flex-col items-center">
              <span className="text-[120px] font-black italic text-white drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)] leading-none text-center">
                ¡TOP
              </span>
              <span className="text-[180px] font-black italic text-white drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)] leading-none text-center mt-[-20px]">
                DECK!
              </span>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

const WinnerAnimation = ({ gameState }: { gameState: GameState }) => {
  const [isVisible, setIsVisible] = useState(false);
  const p1Wins = gameState.player1.prizes <= 0;
  const p2Wins = gameState.player2.prizes <= 0;
  const winner = p1Wins
    ? gameState.player1.name || "Jugador 1"
    : p2Wins
      ? gameState.player2.name || "Jugador 2"
      : null;

  useEffect(() => {
    if (winner) {
      setIsVisible(true);

      const duration = 10000;
      const animationEnd = Date.now() + duration;
      const defaults = {
        startVelocity: 20,
        spread: 360,
        ticks: 100,
        zIndex: 1000,
        origin: { y: -0.1 },
      };

      const interval: any = setInterval(function () {
        const timeLeft = animationEnd - Date.now();
        if (timeLeft <= 0) return clearInterval(interval);

        confetti({
          ...defaults,
          particleCount: 30,
          origin: { x: Math.random(), y: -0.1 },
        });
      }, 250);

      const timer = setTimeout(() => setIsVisible(false), 10000);
      return () => {
        clearTimeout(timer);
        clearInterval(interval);
      };
    } else {
      setIsVisible(false);
    }
  }, [winner]);

  return (
    <AnimatePresence>
      {winner && isVisible && (
        <motion.div
          key="victory-screen"
          className="absolute inset-0 z-[100] flex items-center justify-center pointer-events-none bg-black/60 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            initial={{ scale: 0.5, opacity: 0, y: 50 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ type: "spring", bounce: 0.5, duration: 0.8 }}
            className="flex flex-col items-center"
          >
            <span
              className="text-[120px] font-black italic drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)] leading-none text-center text-white"
              style={{ WebkitTextStroke: "2px #000" }}
            >
              {winner.toUpperCase()}
            </span>
            <span
              className="text-[180px] font-black italic text-white drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)] leading-none text-center mt-[-10px]"
              style={{ WebkitTextStroke: "3px #000" }}
            >
              ¡GANÓ!
            </span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export function DisplayPage() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [topDeckKey, setTopDeckKey] = useState(0);

  useEffect(() => {
    if (gameState?.topDeckTrigger) {
      setTopDeckKey(gameState.topDeckTrigger);
    }
  }, [gameState?.topDeckTrigger]);

  useEffect(() => {
    // Listen for state updates
    socket.on("state-update", (state: GameState) => {
      setGameState(state);
    });

    socket.on("trigger-event", (eventData: any) => {
      if (eventData.type) {
        window.dispatchEvent(
          new CustomEvent(eventData.type, { detail: eventData.detail }),
        );
      }
    });

    // Request initial state if we miss the connection emit
    fetch("/api/state")
      .then((res) => res.json())
      .then((state) => {
        setGameState(state);
      });

    return () => {
      socket.off("state-update");
      socket.off("trigger-event");
    };
  }, []);

  // Preload images into browser cache
  useEffect(() => {
    if (!gameState) return;
    const urls = new Set<string>();

    if (gameState.stadium?.imageUrl) urls.add(gameState.stadium.imageUrl);
    if ((gameState.stadium as any)?.fallbackImageUrl)
      urls.add((gameState.stadium as any).fallbackImageUrl);

    [...gameState.player1.deck, ...gameState.player2.deck].forEach((card) => {
      if (card.imageUrl) urls.add(card.imageUrl);
      if (card.fallbackImageUrl) urls.add(card.fallbackImageUrl);
    });

    urls.forEach((url) => {
      const img = new Image();
      img.src = url;
    });
  }, [gameState]);

  if (!gameState) {
    return (
      <div className="h-screen w-full flex items-center justify-center text-white bg-black">
        Cargando...
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-screen flex items-center justify-center overflow-hidden transition-colors duration-500 antialiased ${gameState.theme === "retro-neon" ? "bg-transparent" : gameState.theme === "team-rocket" ? "bg-transparent" : "bg-gray-900/20"}`}
    >
      <TopDeckAnimation triggerKey={topDeckKey} />
      <div
        className={`relative bg-transparent font-sans select-none shadow-2xl ${gameState.theme === "retro-neon" ? "font-mono" : gameState.theme === "team-rocket" ? "font-sans" : ""}`}
        style={{
          width: "1920px",
          height: "1080px",
          transform:
            "scale(min(calc(100vw / 1920), calc(100vh / 1080))) translateZ(0)",
          transformOrigin: "center center",
          backfaceVisibility: "hidden",
          WebkitFontSmoothing: "antialiased",
          willChange: "transform",
          filter: gameState.layoutConfig?.antialias ? "blur(0.3px) drop-shadow(0 0 1px rgba(0,0,0,0.01))" : "none",
        }}
      >
        <WinnerAnimation gameState={gameState} />
        {gameState.theme === "retro-neon" && (
          <div
            className="absolute inset-0 pointer-events-none opacity-20 bg-[linear-gradient(transparent_90%,#ff0080_100%)] bg-[length:100%_4px] mix-blend-screen"
            style={{
              maskImage:
                "linear-gradient(to right, black 420px, transparent 420px, transparent calc(100% - 420px), black calc(100% - 420px))",
              WebkitMaskImage:
                "linear-gradient(to right, black 420px, transparent 420px, transparent calc(100% - 420px), black calc(100% - 420px))",
            }}
          />
        )}

        {/* Player 1 Left */}
        <div className="absolute top-0 left-0 h-full w-[420px] flex">
          <PlayerPanel
            player={gameState.player1}
            side="left"
            layoutConfig={gameState.layoutConfig}
            playerKey="player1"
            theme={gameState.theme}
          />
          {/* Prize Box Left */}
          <PrizeBox
            prizes={gameState.player1.prizes}
            side="left"
            theme={gameState.theme}
          />
        </div>

        {/* Stadium Top Center */}
        <AnimatePresence>
          {gameState.stadium?.name && (
            <motion.div
              key={gameState.stadium.name}
              initial={{ y: -100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -100, opacity: 0 }}
              transition={{ type: "spring", stiffness: 100, damping: 15 }}
              className={`absolute top-0 left-1/2 -translate-x-1/2 w-[400px] h-[80px] backdrop-blur-sm rounded-b-3xl border-[3px] border-t-0 shadow-2xl flex items-center justify-center overflow-hidden z-20 ${gameState.theme === "retro-neon" ? "bg-[#1a0033]/90 border-[#ff0080] shadow-[0_0_20px_#ff0080]" : gameState.theme === "team-rocket" ? "bg-black/90 border-[#ff0000] shadow-[0_0_20px_#ff0000]" : "bg-[#0c2350]/90 border-[#3885e3]"}`}
            >
              {gameState.stadium.imageUrl && (
                <img
                  src={gameState.stadium.imageUrl}
                  alt={gameState.stadium.name}
                  onError={(e) => {
                    if (
                      (gameState.stadium as any).fallbackImageUrl &&
                      e.currentTarget.src !==
                        (gameState.stadium as any).fallbackImageUrl
                    ) {
                      e.currentTarget.src = (
                        gameState.stadium as any
                      ).fallbackImageUrl;
                    }
                  }}
                  className="absolute inset-0 z-0 w-full h-full object-cover object-[center_40%]"
                  style={{ transform: "scale(1.2)" }}
                />
              )}
              <div
                className={`absolute inset-0 bg-gradient-to-t ${gameState.theme === "retro-neon" ? "from-[#1a0033]/90" : gameState.theme === "team-rocket" ? "from-black/90" : "from-black/80"} via-black/40 to-transparent z-10`}
              />

              <div className="relative z-20 w-full px-6 flex flex-col items-center justify-center pt-2 pb-1">
                <span
                  className={`text-white text-[28px] font-black uppercase tracking-wider drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] leading-none text-center ${gameState.theme === "retro-neon" ? "textShadow-[0_0_10px_#00ffcc] text-[#00ffcc]" : gameState.theme === "team-rocket" ? "textShadow-[0_0_10px_#ff0000] text-white" : ""}`}
                >
                  {gameState.stadium.name}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Match Info Bottom Center */}
        <div
          className={`absolute bottom-0 left-1/2 -translate-x-1/2 px-8 py-2 rounded-t-xl font-bold flex gap-4 text-lg border-2 border-b-0 min-w-[300px] justify-center items-center backdrop-blur-sm transition-colors duration-500 
        ${gameState.theme === "retro-neon" ? "bg-[#1a0033]/90 text-[#00ffcc] border-[#ff0080] shadow-[0_0_20px_#ff0080]" : gameState.theme === "team-rocket" ? "bg-[#141414]/90 text-[#ff0000] border-[#ff0000] shadow-[0_0_20px_#ff0000]" : "bg-[#0c2350] text-white border-blue-400"}`}
        >
          <span>{gameState.matchInfo.title}</span>
          <div
            className={`w-px h-6 ${gameState.theme === "retro-neon" ? "bg-[#ff0080]" : gameState.theme === "team-rocket" ? "bg-[#ff0000]" : "bg-blue-400"}`}
          ></div>
          <span
            className={
              gameState.theme === "retro-neon"
                ? "text-[#ff0080]"
                : gameState.theme === "team-rocket"
                  ? "text-[#ff0000]"
                  : ""
            }
          >
            <MatchTimer matchInfo={gameState.matchInfo} />
          </span>
        </div>

        {/* Player 2 Right */}
        <div className="absolute top-0 right-0 h-full w-[420px] flex flex-row-reverse">
          <PlayerPanel
            player={gameState.player2}
            side="right"
            layoutConfig={gameState.layoutConfig}
            playerKey="player2"
            theme={gameState.theme}
          />
          {/* Prize Box Right */}
          <PrizeBox
            prizes={gameState.player2.prizes}
            side="right"
            theme={gameState.theme}
          />
        </div>
      </div>
    </div>
  );
}
