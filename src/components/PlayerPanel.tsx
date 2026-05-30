import { useState, useEffect } from "react";
import { PlayerState, PokemonCard, LayoutConfig } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { EnergyBar, EnergyIcon as OriginalEnergyIcon } from "./EnergyIcon";

const EnergyIcon = (props: { type: string; className?: string; key?: any }) => (
  <OriginalEnergyIcon type={props.type} className={props.className} />
);

const EvolutionRays = () => {
  const rays = Array.from({ length: 80 }).map((_, i) => ({
    id: i,
    angle: Math.random() * 360,
    delay: Math.random() * 2.0,
    duration: 0.2 + Math.random() * 0.3,
    length: 30 + Math.random() * 60,
    height: 1.5 + Math.random() * 1.5,
    distance: 120 + Math.random() * 200,
  }));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 1, 0] }}
      exit={{ opacity: 0 }}
      transition={{ duration: 3, times: [0, 0.15, 0.6, 1] }}
      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-0 h-0 z-[60] pointer-events-none overflow-visible"
    >
      <motion.div 
         initial={{ scale: 0, opacity: 0 }}
         animate={{ scale: [0, 3, 5], opacity: [0, 1, 0] }}
         transition={{ duration: 1.5, repeat: 1, ease: "easeOut" }}
         className="absolute -top-12 -left-12 w-24 h-24 rounded-full bg-white blur-xl"
      />
      {rays.map((ray) => (
        <div
          key={ray.id}
          className="absolute top-0 left-0 origin-left z-10"
          style={{ transform: `rotate(${ray.angle}deg)` }}
        >
          <motion.div
            style={{ 
               width: `${ray.length}px`, 
               height: `${ray.height}px`,
               background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.8) 50%, rgba(255,255,255,1) 80%, rgba(255,255,255,0) 100%)',
               boxShadow: '0 0 6px 1px rgba(255,255,255,0.6)',
               borderRadius: '50%'
            }}
            initial={{ x: 10, y: '-50%', opacity: 0 }}
            animate={{ x: [10, ray.distance], opacity: [0, 1, 0] }}
            transition={{ duration: ray.duration, delay: ray.delay, ease: 'easeOut' }}
          />
        </div>
      ))}
    </motion.div>
  );
};

const getHpColorClass = (current: number, max: number) => {
  const ratio = current / max;
  if (ratio > 0.5) return "bg-green-500";
  if (ratio > 0.2) return "bg-yellow-400";
  return "bg-red-500";
};

interface PlayerPanelProps {
  player: PlayerState;
  side: "left" | "right";
  layoutConfig?: LayoutConfig;
  playerKey: "player1" | "player2";
  theme?: "default" | "retro-neon" | "team-rocket";
}

export function PlayerPanel({
  player,
  side,
  layoutConfig,
  playerKey,
  theme,
}: PlayerPanelProps) {
  const [knockoutActive, setKnockoutActive] = useState(false);
  const [evolveActive, setEvolveActive] = useState(false);
  const [knockoutBench, setKnockoutBench] = useState<Record<number, boolean>>(
    {},
  );
  const [evolveBench, setEvolveBench] = useState<Record<number, boolean>>({});

  useEffect(() => {
    const handleEvolve = (e: any) => {
      if (e.detail.playerKey !== playerKey) return;
      if (e.detail.slot === "active") {
        setEvolveActive(true);
        setTimeout(() => setEvolveActive(false), 3000);
      } else {
        const idx = e.detail.benchIdx;
        setEvolveBench((prev) => ({ ...prev, [idx]: true }));
        setTimeout(
          () => setEvolveBench((prev) => ({ ...prev, [idx]: false })),
          3000,
        );
      }
    };
    const handleKnockout = (e: any) => {
      if (e.detail.playerKey !== playerKey) return;
      if (e.detail.slot === "active") {
        setKnockoutActive(true);
        setTimeout(() => setKnockoutActive(false), 2000);
      } else {
        const idx = e.detail.benchIdx;
        setKnockoutBench((prev) => ({ ...prev, [idx]: true }));
        setTimeout(
          () => setKnockoutBench((prev) => ({ ...prev, [idx]: false })),
          2000,
        );
      }
    };
    window.addEventListener("doEvolveSlot", handleEvolve);
    window.addEventListener("doFaintSlot", handleKnockout);
    return () => {
      window.removeEventListener("doEvolveSlot", handleEvolve);
      window.removeEventListener("doFaintSlot", handleKnockout);
    };
  }, [playerKey]);

  const activePokemon = player.deck.find(
    (c) => c.id === player.activePokemonId,
  );
  const isExPokemon = (name?: string) =>
    name ? name.toLowerCase().includes(" ex") : false;
  const showcaseCard = player.showcaseCardId
    ? player.deck.find((c) => c.id === player.showcaseCardId)
    : undefined;

  // General bench slots in the main display is always 5.
  const benchSlots = player.bench.slice(0, 5);
  const extraBenchSlots = player.showExtraBench ? player.bench.slice(5, 8) : [];

  // Layout resolution
  const getLayout = (isActive: boolean, isEx: boolean) => {
    if (!layoutConfig) return { zoom: 100, y: 50 };
    if (isActive) {
      return isEx
        ? { zoom: layoutConfig.activeExZoom, y: layoutConfig.activeExY }
        : { zoom: layoutConfig.activeNonExZoom, y: layoutConfig.activeNonExY };
    } else {
      return isEx
        ? { zoom: layoutConfig.benchExZoom, y: layoutConfig.benchExY }
        : { zoom: layoutConfig.benchNonExZoom, y: layoutConfig.benchNonExY };
    }
  };

  const EmptyPokeball = () => (
    <div
      className={`w-full h-full flex items-center justify-center relative overflow-hidden bg-gradient-to-b ${theme === "retro-neon" ? "from-[#1c0022] to-[#0f0015]" : theme === "team-rocket" ? "from-[#4a0008] to-[#120000]" : "from-[#0a2e5c] to-[#041226]"}`}
    >
      {/* Subtle stars */}
      <div
        className={`absolute inset-[-100%] animate-diagonal-pan ${theme === "retro-neon" ? "opacity-20" : theme === "team-rocket" ? "opacity-30" : "opacity-30"}`}
        style={{
          backgroundImage: `radial-gradient(circle, ${theme === "retro-neon" ? "#ff0080" : theme === "team-rocket" ? "#ff0000" : "white"} 1px, transparent 1px)`,
          backgroundSize: "20px 20px",
        }}
      ></div>
      {/* Pokeball icon via CSS circles */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
        className={`relative w-24 h-24 rounded-full border-[8px] bg-transparent flex items-center justify-center ${theme === "retro-neon" ? "border-[#00ffcc]/30 shadow-[0_0_20px_rgba(0,255,204,0.3)]" : theme === "team-rocket" ? "border-[#ff0000]/40 shadow-[0_0_25px_rgba(255,0,0,0.5)]" : "border-white/20 shadow-[0_0_30px_rgba(255,255,255,0.1)]"}`}
      >
        <div
          className={`absolute w-full h-[8px] top-1/2 -translate-y-1/2 ${theme === "retro-neon" ? "bg-[#00ffcc]/30" : theme === "team-rocket" ? "bg-[#ff0000]/40" : "bg-white/20"}`}
        ></div>
        <div
          className={`relative w-8 h-8 rounded-full border-[8px] z-10 ${theme === "retro-neon" ? "border-[#00ffcc]/30 bg-[#0f0015]" : theme === "team-rocket" ? "border-[#ff0000]/40 bg-[#120000]" : "border-white/20 bg-[#061833]"}`}
        ></div>
      </motion.div>
    </div>
  );

  return (
    <div
      className={`flex-1 flex flex-col border-[3px] overflow-hidden transition-colors duration-500
      ${theme === "retro-neon" ? "bg-gradient-to-b from-[#1a0033] to-[#2c0044] border-[#00ffcc]" : theme === "team-rocket" ? "bg-gradient-to-b from-[#1a1a1a] to-[#0d0d0d] border-[#ff0000]" : "bg-gradient-to-b from-[#0a2e5c] to-[#061833] border-blue-400"} 
      ${side === "left" ? "border-l-0 rounded-br-2xl" : "border-r-0 rounded-bl-2xl"}`}
    >
      {/* Header */}
      <div
        className={`flex items-center px-4 py-2 border-b-[3px] text-white transition-colors duration-500
        ${theme === "retro-neon" ? "bg-[#2c0044] border-[#ff0080]" : theme === "team-rocket" ? "bg-[#1f1f1f] border-[#ff0000]" : "bg-[#052659] border-[#1e5296]"} 
        ${side === "left" ? "" : "flex-row-reverse text-right"}`}
      >
        {/* Country and Record */}
        <div
          className={`flex flex-col text-[11px] font-bold ${side === "right" ? "items-end" : "items-start"}`}
        >
          <div
            className={`text-white px-2 py-[2px] rounded-md shadow-sm border shadow-inner mb-0.5 transition-colors duration-500
             ${theme === "retro-neon" ? "bg-[#ff0080] border-[#cc0066] shadow-[0_0_10px_#ff0080]" : theme === "team-rocket" ? "bg-[#ff0000] border-[#990000] shadow-[0_0_15px_#ff0000]" : "bg-gradient-to-b from-[#8ebae8] to-[#518bcf] border-[#3b72b0]"}`}
            style={{ textShadow: "0px 1px 2px rgba(0,0,0,0.5)" }}
          >
            {player.countryCode}
          </div>
          <div
            className={`text-white drop-shadow-md tracking-wider ${theme === "retro-neon" ? "text-[#00ffcc] text-shadow-[0_0_5px_#00ffcc]" : theme === "team-rocket" ? "text-white text-shadow-[0_0_5px_#ff0000]" : ""}`}
          >
            {player.record}
          </div>
        </div>

        {/* Name */}
        <div
          className={`flex-1 px-4 leading-[1.1] font-black tracking-wide drop-shadow-lg flex flex-col justify-center ${side === "left" ? "items-start" : "items-end"} text-xl transition-colors duration-500
           ${theme === "retro-neon" ? "text-[#00ffcc] text-shadow-[0_0_10px_#00ffcc]" : theme === "team-rocket" ? "text-white text-shadow-[0_0_10px_#ff0000]" : "text-white"}`}
        >
          {[
            player.name.split(" ")[0],
            player.name.split(" ").slice(1).join(" "),
          ]
            .filter(Boolean)
            .map((part, i) => (
              <div key={i} className="uppercase">
                {part}
              </div>
            ))}
        </div>

        {/* Score */}
        <div
          className={`text-[54px] leading-none font-black px-2 drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] transition-colors duration-500
           ${theme === "retro-neon" ? "text-[#ff0080] text-shadow-[0_0_15px_#ff0080]" : theme === "team-rocket" ? "text-[#ff0000] text-shadow-[0_0_15px_#ff0000]" : "text-white"}`}
        >
          {player.score}
        </div>
      </div>

      {/* Active Pokemon Area */}
      <div
        className={`p-3 border-b-2 relative bg-black/20 ${theme === "retro-neon" ? "border-[#ff0080]/50" : theme === "team-rocket" ? "border-[#ff0000]/50" : "border-blue-700/50"}`}
      >
        <AnimatePresence>
          {evolveActive && <EvolutionRays />}
        </AnimatePresence>

        <div className="relative rounded-xl overflow-hidden shadow-lg p-[3px]">
          <div
            className={`absolute inset-[-150%] animate-[spin_3s_linear_infinite] ${theme === "retro-neon" ? "bg-[conic-gradient(from_0deg,transparent_0_300deg,rgba(0,255,204,1)_360deg)]" : theme === "team-rocket" ? "bg-[conic-gradient(from_0deg,transparent_0_300deg,rgba(255,0,0,1)_360deg)]" : "bg-[conic-gradient(from_0deg,transparent_0_300deg,rgba(161,196,253,1)_360deg)]"} pointer-events-none opacity-80 z-0`}
          />
          <div
            className={`absolute inset-[3px] rounded-[9px] ring-2 ring-inset z-0 ${theme === "retro-neon" ? "bg-[#150022] ring-[#ff0080]" : theme === "team-rocket" ? "bg-[#121212] ring-[#ff0000]" : "bg-[#02133b] ring-[#488be3]"}`}
          />

          <AnimatePresence>
            {evolveActive && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 1, 0] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 3, times: [0, 0.15, 0.6, 1] }}
                className="absolute inset-[3px] z-50 bg-white pointer-events-none rounded-[9px]"
                style={{ mixBlendMode: "normal" }}
              />
            )}
          </AnimatePresence>

          <div className="relative z-10 w-full h-full">
            <AnimatePresence mode="popLayout" initial={false}>
              {activePokemon ? (
                <motion.div
                  key={activePokemon.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.05 }}
                  transition={{ duration: 0.3 }}
                  className={`flex flex-col gap-1 relative ${Math.max(0, activePokemon.hp + (player.activeBonusHp || 0) - player.activeDamage) === 0 ? "grayscale animate-shake" : ""}`}
                >
                  {/* Header strip in the card */}
                  <div
                    className={`text-white px-2 py-0.5 text-center font-bold text-sm rounded-t-[6px] rounded-b-sm ${theme === "retro-neon" ? "bg-[#ff0080]" : theme === "team-rocket" ? "bg-[#ff0000]" : "bg-[#488be3]"}`}
                  >
                    {activePokemon.name}
                  </div>

                  {/* Image Wrapper */}
                  <div className="border-[2px] border-white rounded-sm overflow-hidden bg-black/50 mx-1 relative">
                    {/* Status conditions layers */}
                    <AnimatePresence>
                      {player.activeConditions?.poisoned && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="absolute inset-0 z-20 pointer-events-none transition-opacity duration-300"
                        >
                          <motion.div
                            animate={{ opacity: [0.2, 0.6, 0.2] }}
                            transition={{
                              duration: 2,
                              repeat: Infinity,
                              ease: "easeInOut",
                            }}
                            className="absolute inset-0 bg-purple-600/50 mix-blend-multiply"
                          />
                          <div className="absolute inset-x-0 bottom-0 h-[60%] bg-[radial-gradient(ellipse_at_bottom,_var(--tw-gradient-stops))] from-purple-500/80 via-purple-700/60 to-transparent animate-pulse mix-blend-multiply border-b-[8px] border-purple-500 blur-sm"></div>
                          <div className="absolute w-full h-full inset-0 overflow-hidden">
                            {[...Array(15)].map((_, i) => (
                              <motion.div
                                key={i}
                                className="absolute rounded-full bg-purple-400 mix-blend-screen"
                                style={{
                                  left: `${Math.random() * 100}%`,
                                  bottom: "-10%",
                                  width: `${Math.random() * 20 + 5}px`,
                                  height: `${Math.random() * 20 + 5}px`,
                                }}
                                animate={{ y: [0, -250], opacity: [0, 0.9, 0] }}
                                transition={{
                                  duration: 1.5 + Math.random() * 2,
                                  repeat: Infinity,
                                  delay: Math.random() * 2,
                                  ease: "linear",
                                }}
                              />
                            ))}
                          </div>
                        </motion.div>
                      )}
                      {player.activeConditions?.burned && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="absolute inset-0 z-20 pointer-events-none transition-opacity duration-300"
                        >
                          <motion.div
                            animate={{ opacity: [0.2, 0.7, 0.2] }}
                            transition={{
                              duration: 1.5,
                              repeat: Infinity,
                              ease: "easeInOut",
                            }}
                            className="absolute inset-0 bg-red-600/50 mix-blend-overlay"
                          />
                          <div className="absolute inset-x-0 bottom-0 h-[60%] bg-[radial-gradient(ellipse_at_bottom,_var(--tw-gradient-stops))] from-orange-600/70 via-red-600/40 to-transparent mix-blend-overlay"></div>
                          <div className="absolute w-full h-full inset-0 overflow-hidden">
                            {[...Array(12)].map((_, i) => (
                              <motion.div
                                key={i}
                                className="absolute rounded-t-full bg-orange-400 blur-[2px] mix-blend-screen"
                                style={{
                                  left: `${Math.random() * 100}%`,
                                  bottom: "-10%",
                                  width: `${Math.random() * 15 + 5}px`,
                                  height: `${Math.random() * 30 + 10}px`,
                                }}
                                animate={{
                                  y: [0, -200],
                                  x: [0, Math.random() * 20 - 10],
                                  opacity: [0, 0.9, 0],
                                  scaleY: [1, 1.5],
                                }}
                                transition={{
                                  duration: 0.8 + Math.random() * 1,
                                  repeat: Infinity,
                                  delay: Math.random() * 1,
                                  ease: "easeOut",
                                }}
                              />
                            ))}
                            {[...Array(6)].map((_, i) => (
                              <motion.div
                                key={`smoke-${i}`}
                                className="absolute rounded-full bg-gray-400 blur-md mix-blend-screen"
                                style={{
                                  left: `${Math.random() * 100}%`,
                                  bottom: "0%",
                                  width: `${Math.random() * 20 + 15}px`,
                                  height: `${Math.random() * 20 + 15}px`,
                                }}
                                animate={{
                                  y: [0, -250],
                                  x: [0, Math.random() * 40 - 20],
                                  opacity: [0, 0.7, 0],
                                }}
                                transition={{
                                  duration: 1.5 + Math.random() * 2,
                                  repeat: Infinity,
                                  delay: Math.random() * 2,
                                  ease: "linear",
                                }}
                              />
                            ))}
                          </div>
                        </motion.div>
                      )}
                      {player.activeConditions?.paralyzed && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="absolute inset-0 z-20 pointer-events-none mix-blend-overlay bg-yellow-400/30 transition-opacity duration-300"
                        >
                          <motion.div
                            animate={{ opacity: [0, 0.4, 0, 0.6, 0] }}
                            transition={{
                              duration: 2,
                              repeat: Infinity,
                              ease: "linear",
                            }}
                            className="absolute inset-0 bg-yellow-300"
                          />
                          <div className="absolute w-full h-full inset-0 overflow-hidden">
                            {[...Array(6)].map((_, i) => (
                              <motion.div
                                key={i}
                                className="absolute bg-yellow-100"
                                style={{
                                  left: `${Math.random() * 100}%`,
                                  top: `${Math.random() * 100}%`,
                                  width: "4px",
                                  height: `${Math.random() * 40 + 20}px`,
                                  transform: `rotate(${Math.random() * 45 - 22.5}deg)`,
                                }}
                                animate={{ opacity: [0, 1, 0] }}
                                transition={{
                                  duration: 0.2,
                                  repeat: Infinity,
                                  delay: Math.random() * 3,
                                }}
                              />
                            ))}
                          </div>
                        </motion.div>
                      )}
                      {player.activeConditions?.asleep && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="absolute inset-0 z-20 pointer-events-none transition-opacity duration-300 overflow-hidden"
                        >
                          {[...Array(15)].map((_, i) => {
                            const size = Math.random() * 1.5 + 0.5;
                            return (
                              <motion.div
                                key={i}
                                className="absolute text-white font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,1)]"
                                style={{
                                  left: `${Math.random() * 100}%`,
                                  bottom: "-10%",
                                  fontSize: `${size}rem`,
                                }}
                                animate={{
                                  y: [0, -250],
                                  x: [
                                    0,
                                    40 * Math.sin(i * 2),
                                    -40 * Math.cos(i * 2),
                                  ],
                                  opacity: [0, 1, 0],
                                }}
                                transition={{
                                  duration: 3 + Math.random() * 3,
                                  repeat: Infinity,
                                  delay: Math.random() * 3,
                                  ease: "easeInOut",
                                }}
                              >
                                Z
                              </motion.div>
                            );
                          })}
                        </motion.div>
                      )}
                      {player.activeConditions?.confused && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="absolute inset-0 z-20 pointer-events-none transition-opacity duration-300 overflow-hidden"
                        >
                          {[...Array(15)].map((_, i) => {
                            const size = Math.random() * 2 + 1;
                            return (
                              <motion.div
                                key={i}
                                className="absolute text-white font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
                                style={{
                                  left: `${Math.random() * 100}%`,
                                  bottom: "-10%",
                                  fontSize: `${size}rem`,
                                }}
                                animate={{
                                  y: [0, -250],
                                  x: [0, Math.random() * 60 - 30],
                                  rotate: [-20, 20, -20],
                                  opacity: [0, 1, 0],
                                }}
                                transition={{
                                  duration: 2.5 + Math.random() * 2,
                                  repeat: Infinity,
                                  delay: Math.random() * 3,
                                  ease: "easeOut",
                                }}
                              >
                                ?
                              </motion.div>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="relative w-full aspect-[8/5] overflow-hidden">
                      {/* Bonus HP Indicator */}
                      {(player.activeBonusHp ?? 0) > 0 && (
                        <div className="absolute top-0 right-0 m-1 bg-green-500 text-white text-[12px] font-black px-2 py-[2px] rounded-sm z-30 shadow-md">
                          +{player.activeBonusHp} HP
                        </div>
                      )}
                      <EnergyBar
                        energies={player.activeEnergies || []}
                        className="w-5 h-5 text-[10px]"
                      />
                      {activePokemon.imageUrl ? (
                        (() => {
                          const isEx = isExPokemon(activePokemon.name);
                          const l = getLayout(true, isEx);
                          return (
                            <motion.img
                              initial={false}
                              animate={{
                                opacity: knockoutActive ? 0 : 1,
                                y: knockoutActive ? 50 : 0,
                                scale: knockoutActive ? 0.9 : l.zoom / 100,
                                filter: knockoutActive
                                  ? "grayscale(100%)"
                                  : "grayscale(0%)",
                              }}
                              transition={{
                                duration: knockoutActive ? 1.5 : 0.3,
                                ease: "easeIn",
                              }}
                              src={activePokemon.imageUrl}
                              alt={activePokemon.name}
                              onError={(e: any) => {
                                if (
                                  activePokemon.fallbackImageUrl &&
                                  e.currentTarget.src !==
                                    activePokemon.fallbackImageUrl
                                ) {
                                  e.currentTarget.src =
                                    activePokemon.fallbackImageUrl;
                                }
                              }}
                              className="absolute inset-0 w-full h-full object-cover origin-[center_20%]"
                              style={{ objectPosition: `center ${l.y}%` }}
                            />
                          );
                        })()
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-500 font-bold relative z-10">
                          SIN ARTE
                        </div>
                      )}
                    </div>
                  </div>

                  {/* HP Bar */}
                  <div className={`text-white mx-1 my-0.5 rounded-sm overflow-hidden relative h-[24px] flex items-center justify-end px-2 shadow-inner border ${theme === 'retro-neon' ? 'bg-[#2c0044] border-[#ff0080]' : theme === 'team-rocket' ? 'bg-[#1f1f1f] border-[#ff0000]' : 'bg-[#1e5296] border-blue-400'}`}>
                    {/* Background fill representing current HP */}
                    <div
                      className={`absolute left-0 top-0 h-full transition-all duration-500 ease-out ${getHpColorClass(Math.max(0, activePokemon.hp + (player.activeBonusHp || 0) - player.activeDamage), activePokemon.hp + (player.activeBonusHp || 0))}`}
                      style={{
                        width: `${Math.min(100, Math.max(0, ((activePokemon.hp + (player.activeBonusHp || 0) - player.activeDamage) / (activePokemon.hp + (player.activeBonusHp || 0))) * 100))}%`,
                      }}
                    ></div>
                    <span className="relative z-10 font-bold text-sm drop-shadow-md tracking-wider">
                      <span
                        className={
                          player.activeDamage > 0 &&
                          Math.max(
                            0,
                            activePokemon.hp +
                              (player.activeBonusHp || 0) -
                              player.activeDamage,
                          ) !== 0
                            ? "text-red-300"
                            : ""
                        }
                      >
                        {Math.max(
                          0,
                          activePokemon.hp +
                            (player.activeBonusHp || 0) -
                            player.activeDamage,
                        )}
                      </span>
                      /{activePokemon.hp + (player.activeBonusHp || 0)}
                    </span>
                  </div>

                  {/* Moves/Abilities Fixed 2-Slot Layout */}
                  <div className="flex flex-col gap-1.5 mx-1 mb-1">
                    {[0, 1].map((slotIndex) => {
                      let content = null;
                      if (slotIndex === 0) {
                        if (activePokemon.ability) {
                          content = (
                            <div className="flex items-center gap-3 px-1 w-full">
                              <div className="bg-[#fc576a] text-white px-2.5 py-0.5 rounded-full font-extrabold text-[10px] uppercase tracking-wide shadow-sm">
                                {activePokemon.ability.type || "Ability"}
                              </div>
                              <div className="text-[#fc576a] font-bold text-sm truncate flex-1 drop-shadow-sm">
                                {activePokemon.ability.name}
                              </div>
                            </div>
                          );
                        } else if (activePokemon.attacks.length > 0) {
                          const attack = activePokemon.attacks[0];
                          content = (
                            <div className="flex items-center gap-2 px-1 w-full">
                              <div className="flex flex-wrap gap-[2px] min-w-[52px]">
                                {!attack.cost || attack.cost.length === 0 ? (
                                  <EnergyIcon type="None" />
                                ) : (
                                  attack.cost.map((en, idx) => (
                                    <EnergyIcon key={idx} type={en} />
                                  ))
                                )}
                              </div>
                              <div className="text-white font-bold text-sm flex-1 truncate">
                                {attack.name}
                              </div>
                              {attack.damage && (
                                <div className="text-white font-bold text-sm pl-2">
                                  {attack.damage}
                                </div>
                              )}
                            </div>
                          );
                        }
                      } else {
                        let attack = null;
                        if (
                          activePokemon.ability &&
                          activePokemon.attacks.length > 0
                        ) {
                          attack = activePokemon.attacks[0];
                        } else if (
                          !activePokemon.ability &&
                          activePokemon.attacks.length > 1
                        ) {
                          attack = activePokemon.attacks[1];
                        }
                        if (attack) {
                          content = (
                            <div className="flex items-center gap-2 px-1 w-full">
                              <div className="flex flex-wrap gap-[2px] min-w-[52px]">
                                {!attack.cost || attack.cost.length === 0 ? (
                                  <EnergyIcon type="None" />
                                ) : (
                                  attack.cost.map((en, idx) => (
                                    <EnergyIcon key={idx} type={en} />
                                  ))
                                )}
                              </div>
                              <div className="text-white font-bold text-sm flex-1 truncate">
                                {attack.name}
                              </div>
                              {attack.damage && (
                                <div className="text-white font-bold text-sm pl-2">
                                  {attack.damage}
                                </div>
                              )}
                            </div>
                          );
                        }
                      }

                      return (
                        <div
                          key={slotIndex}
                          className={`rounded-full h-[30px] flex items-center px-1 shadow-sm border ${theme === 'retro-neon' ? 'bg-[#2c0044] border-[#ff0080]' : theme === 'team-rocket' ? 'bg-[#1f1f1f] border-[#ff0000]' : 'bg-[#0b2457] border-[#16387a]'}`}
                        >
                          {content}
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="empty-active"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="relative w-full"
                >
                  {/* Invisible scaffolding to match populated height perfectly */}
                  <div className="flex flex-col gap-1 opacity-0 pointer-events-none">
                    <div className="px-2 py-0.5 text-sm font-bold">&nbsp;</div>
                    <div className="mx-1 border-[2px] border-transparent">
                      <div className="w-full aspect-[8/5]"></div>
                    </div>
                    <div className="mx-1 my-0.5 h-[24px]"></div>
                    <div className="flex flex-col gap-1.5 mx-1 mb-1">
                      <div className="h-[30px]"></div>
                      <div className="h-[30px]"></div>
                    </div>
                  </div>
                  {/* Actual empty display filling the space */}
                  <div className="absolute inset-0 rounded overflow-hidden">
                    <EmptyPokeball />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Bench Area */}
      <div className="flex-1 p-2 overflow-hidden flex flex-col gap-1.5 relative">
        <AnimatePresence>
          {showcaseCard && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className={`absolute inset-0 z-50 backdrop-blur-sm flex flex-col items-center justify-center p-4 shadow-xl border-t-2 ${theme === 'retro-neon' ? 'bg-[#1a0033]/90 border-[#ff0080]' : theme === 'team-rocket' ? 'bg-[#141414]/90 border-[#ff0000]' : 'bg-[#061833]/90 border-blue-400'}`}
            >
              {showcaseCard.imageUrl ? (
                <img
                  src={showcaseCard.imageUrl}
                  alt={showcaseCard.name}
                  onError={(e) => {
                    if (
                      showcaseCard.fallbackImageUrl &&
                      e.currentTarget.src !== showcaseCard.fallbackImageUrl
                    ) {
                      e.currentTarget.src = showcaseCard.fallbackImageUrl;
                    }
                  }}
                  className="h-full max-h-[85%] w-auto object-contain rounded-xl shadow-2xl border-[3px] border-white/20"
                />
              ) : (
                <div className="text-xl font-bold text-white uppercase tracking-widest border-2 border-white/20 p-8 rounded-xl bg-black/50 text-center">
                  {showcaseCard.name}
                  <br />
                  <span className="text-sm opacity-50 text-gray-300">
                    SIN ARTE
                  </span>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {player.showcaseExtraBench && extraBenchSlots.length > 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className={`absolute inset-[3px] z-40 backdrop-blur-md rounded-xl p-2 shadow-2xl border-2 flex flex-col gap-1.5 overflow-hidden ${theme === 'retro-neon' ? 'bg-[#1a0033]/95 border-[#ff0080]/50' : theme === 'team-rocket' ? 'bg-[#141414]/95 border-[#ff0000]/50' : 'bg-[#0c2350]/95 border-purple-500/50'}`}
            >
              {/* Background Spin Effect */}
              <div
                className={`absolute inset-[-150%] animate-[spin_4s_linear_infinite] ${theme === "retro-neon" ? "bg-[conic-gradient(from_0deg,transparent_0_240deg,rgba(255,0,128,0.4)_360deg)]" : theme === "team-rocket" ? "bg-[conic-gradient(from_0deg,transparent_0_240deg,rgba(255,0,0,0.4)_360deg)]" : "bg-[conic-gradient(from_0deg,transparent_0_240deg,rgba(168,85,247,0.4)_360deg)]"} pointer-events-none opacity-80 z-0`}
              />
              <div
                className={`absolute inset-[2px] rounded-lg ring-1 ring-inset z-0 ${theme === "retro-neon" ? "bg-[#1a0033] ring-[#ff0080]" : theme === "team-rocket" ? "bg-[#111111] ring-[#ff0000]" : "bg-[#0c2350] ring-purple-500"}`}
              />

              <div className="relative z-10 w-full flex-1 flex flex-col min-h-0 pb-1 px-1">
                <div
                  className={`text-center font-bold text-[11px] pb-1 tracking-widest uppercase drop-shadow-md mb-1 rounded-sm
                 ${theme === "retro-neon" ? "text-[#ff0080] bg-gradient-to-r from-transparent via-[#ff0080]/30 to-transparent" : theme === "team-rocket" ? "text-[#ff0000] bg-gradient-to-r from-transparent via-[#ff0000]/30 to-transparent" : "text-purple-300 bg-gradient-to-r from-transparent via-[#883fb1]/50 to-transparent"}`}
                >
                  Banca Extra
                </div>
                <div className="flex-1 flex flex-col gap-1.5 min-h-0">
                  {Array.from({ length: 5 }).map((_, idx) => {
                    const slot = extraBenchSlots[idx];
                    const card = slot
                      ? player.deck.find((c) => c.id === slot.id)
                      : undefined;
                    if (!slot || !card)
                      return (
                        <div
                          key={`extra-bench-${idx}`}
                          className="flex-1 min-h-0 relative opacity-0 invisible"
                        />
                      );

                    return (
                      <div
                        key={`extra-bench-${idx}`}
                        className="flex-1 min-h-0 relative overflow-hidden flex"
                      >
                        <motion.div
                          className={`absolute inset-0 rounded-lg p-[2px] overflow-hidden shadow-md z-10 ${Math.max(0, card.hp + (slot.bonusHp || 0) - slot.damage) === 0 ? "grayscale animate-shake" : ""}`}
                        >
                          <div
                            className={`absolute inset-[-150%] animate-[spin_4s_linear_infinite] ${theme === "retro-neon" ? "bg-[conic-gradient(from_0deg,transparent_0_240deg,rgba(0,255,204,0.8)_360deg)]" : theme === "team-rocket" ? "bg-[conic-gradient(from_0deg,transparent_0_240deg,rgba(255,0,0,0.8)_360deg)]" : "bg-[conic-gradient(from_0deg,transparent_0_240deg,rgba(168,85,247,0.8)_360deg)]"} pointer-events-none opacity-60 z-0`}
                            style={{ animationDelay: `${idx * -0.5}s` }}
                          />
                          <div
                            className={`absolute inset-[2px] rounded-[6px] ring-1 ring-inset z-0 ${theme === "retro-neon" ? "bg-[#150022] ring-[#00ffcc]" : theme === "team-rocket" ? "bg-[#1a1a1a] ring-[#ff0000]" : "bg-[#1a0f3b] ring-purple-600"}`}
                          />
                          <div className="relative z-10 w-full h-full flex">
                            {/* Image crop */}
                            <div
                              className={`h-full aspect-[8/5] shrink-0 bg-black relative overflow-hidden rounded-sm border-[2px] ${theme === "retro-neon" ? "border-[#ff0080]" : theme === "team-rocket" ? "border-[#ff0000]" : "border-white"}`}
                            >
                              <EnergyBar
                                energies={slot.energies || []}
                                className="w-4 h-4 text-[9px]"
                              />
                              {/* Bonus HP Indicator */}
                              {(slot.bonusHp ?? 0) > 0 && (
                                <div className="absolute top-0 right-0 m-[2px] bg-green-500 text-white text-[9px] font-black px-1.5 py-[1px] rounded-sm z-30 shadow-md">
                                  +{slot.bonusHp} HP
                                </div>
                              )}
                              {card.imageUrl ? (
                                <img
                                  src={card.imageUrl}
                                  alt={card.name}
                                  onError={(e) => {
                                    if (
                                      card.fallbackImageUrl &&
                                      e.currentTarget.src !==
                                        card.fallbackImageUrl
                                    ) {
                                      e.currentTarget.src =
                                        card.fallbackImageUrl;
                                    }
                                  }}
                                  className="absolute inset-0 w-full h-full object-cover origin-[center_20%]"
                                  style={(() => {
                                    const isEx = isExPokemon(card.name);
                                    const l = getLayout(false, isEx);
                                    return {
                                      objectPosition: `center ${l.y}%`,
                                      transform: `scale(${l.zoom / 100})`,
                                    };
                                  })()}
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[8px] text-gray-500 relative z-10">
                                  SIN ARTE
                                </div>
                              )}
                              {Math.max(
                                0,
                                card.hp + (slot.bonusHp || 0) - slot.damage,
                              ) === 0 && (
                                <div className="absolute inset-0 bg-red-900/40 mix-blend-multiply z-20" />
                              )}
                            </div>

                            {/* Right Side Content */}
                            <div className="flex-1 flex flex-col pl-2 text-xs justify-between gap-[2px] overflow-hidden pr-0.5">
                              {/* Name Pill */}
                              <div className="bg-[#5292de] text-white font-bold text-[13px] rounded-full px-2 py-[2px] shadow-sm text-center truncate leading-tight w-full mt-[1px]">
                                {card.name}
                              </div>

                              {/* Slot 1: Ability or first attack if multiple */}
                              <div className="flex-1 flex flex-col justify-center gap-[2px]">
                                <div className="flex items-center min-h-[16px]">
                                  {card.ability ? (
                                    <div className="flex items-center gap-1.5 w-full">
                                      <div className="bg-[#fc576a] text-white px-2 rounded-full font-black text-[10px] uppercase shadow-sm shrink-0 py-[1.5px] leading-none">
                                        {card.ability.type || "Ability"}
                                      </div>
                                      <div className="text-[#fc576a] font-bold text-[12px] truncate flex-1 leading-tight">
                                        {card.ability.name}
                                      </div>
                                    </div>
                                  ) : card.attacks.length > 1 ? (
                                    <div className="flex items-center gap-1.5 w-full">
                                      <div className="flex shrink-0 gap-[2px] min-w-[34px]">
                                        {card.attacks[0].cost.map(
                                          (en, eIdx) => (
                                            <EnergyIcon key={eIdx} type={en} />
                                          ),
                                        )}
                                      </div>
                                      <span className="text-white font-bold text-[12px] truncate flex-1 leading-tight">
                                        {card.attacks[0].name}
                                      </span>
                                      {card.attacks[0].damage && (
                                        <span className="text-white font-bold text-[12px] ml-auto shrink-0 pl-1 leading-tight">
                                          {card.attacks[0].damage}
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <div className="h-full w-full"></div>
                                  )}
                                </div>

                                {/* Slot 2: Main Attack */}
                                <div className="flex items-center min-h-[16px]">
                                  {(() => {
                                    let attack =
                                      card.attacks.length > 0
                                        ? card.attacks[card.attacks.length - 1]
                                        : null;
                                    if (card.ability && card.attacks.length > 0)
                                      attack = card.attacks[0];

                                    if (!attack)
                                      return (
                                        <div className="h-full w-full"></div>
                                      );

                                    return (
                                      <div className="flex items-center gap-1.5 w-full">
                                        <div className="flex shrink-0 gap-[2px] min-w-[34px]">
                                          {!attack.cost ||
                                          attack.cost.length === 0 ? (
                                            <EnergyIcon type="None" />
                                          ) : (
                                            attack.cost.map((en, eIdx) => (
                                              <EnergyIcon
                                                key={eIdx}
                                                type={en}
                                              />
                                            ))
                                          )}
                                        </div>
                                        <span className="text-white font-bold text-[12px] truncate flex-1 leading-tight">
                                          {attack.name}
                                        </span>
                                        {attack.damage && (
                                          <span className="text-white font-bold text-[13px] ml-auto shrink-0 leading-tight pl-1">
                                            {attack.damage}
                                          </span>
                                        )}
                                      </div>
                                    );
                                  })()}
                                </div>
                              </div>

                              {/* HP Bar */}
                              <div className="bg-[#1e5296] border border-[#2b5ba3] h-[16px] rounded-[3px] relative overflow-hidden flex items-center justify-end px-1.5 shadow-inner shrink-0 mb-[1px]">
                                <div
                                  className={`absolute left-0 top-0 h-full transition-all duration-500 ease-out ${getHpColorClass(Math.max(0, card.hp + (slot.bonusHp || 0) - slot.damage), card.hp + (slot.bonusHp || 0))}`}
                                  style={{
                                    width: `${Math.min(100, Math.max(0, ((card.hp + (slot.bonusHp || 0) - slot.damage) / (card.hp + (slot.bonusHp || 0))) * 100))}%`,
                                  }}
                                ></div>
                                <span className="relative z-10 text-[11px] font-bold text-white mt-px pr-0.5 drop-shadow-md tracking-wider">
                                  <span
                                    className={
                                      slot.damage > 0 &&
                                      Math.max(
                                        0,
                                        card.hp +
                                          (slot.bonusHp || 0) -
                                          slot.damage,
                                      ) !== 0
                                        ? "text-red-300"
                                        : ""
                                    }
                                  >
                                    {Math.max(
                                      0,
                                      card.hp +
                                        (slot.bonusHp || 0) -
                                        slot.damage,
                                    )}
                                  </span>
                                  /{card.hp + (slot.bonusHp || 0)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {benchSlots.map((slot, idx) => {
          const card = player.deck.find((c) => c.id === slot.id);

          return (
            <div
              key={`bench-wrapper-${idx}`}
              className="flex-1 min-h-0 relative flex"
            >
              <AnimatePresence>
                {evolveBench[idx] && <EvolutionRays />}
              </AnimatePresence>
              
              <AnimatePresence>
                {evolveBench[idx] && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0, 1, 1, 0] }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 3, times: [0, 0.15, 0.6, 1] }}
                    className="absolute inset-0 z-50 bg-white pointer-events-none rounded-lg"
                    style={{ mixBlendMode: "normal" }}
                  />
                )}
              </AnimatePresence>
              <AnimatePresence mode="popLayout" initial={false}>
                {!card ? (
                  <motion.div
                    key={`empty-${idx}`}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.2 }}
                    className={`absolute inset-0 border-2 rounded-xl p-[2px] flex items-center justify-center shadow-sm font-bold uppercase tracking-widest text-sm overflow-hidden ${theme === 'retro-neon' ? 'bg-[#1a0033]/30 border-[#ff0080]/30 text-[#ff0080]/40' : theme === 'team-rocket' ? 'bg-[#141414]/50 border-[#ff0000]/30 text-[#ff0000]/40' : 'bg-[#124282]/30 border-blue-400/30 text-blue-200/40'}`}
                  >
                    <div
                      className="absolute inset-0 opacity-10"
                      style={{
                        backgroundImage:
                          "radial-gradient(circle, white 1px, transparent 1px)",
                        backgroundSize: "10px 10px",
                      }}
                    ></div>
                    VACÍO
                  </motion.div>
                ) : (
                  <motion.div
                    key={`card-${card.id}-${idx}`}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.1 }}
                    transition={{ duration: 0.3 }}
                    className={`absolute inset-0 rounded-lg p-[2px] overflow-hidden shadow-md z-10 ${Math.max(0, card.hp + (slot.bonusHp || 0) - slot.damage) === 0 ? "grayscale animate-shake" : ""}`}
                  >
                    <div
                      className={`absolute inset-[-150%] animate-[spin_4s_linear_infinite] ${theme === "retro-neon" ? "bg-[conic-gradient(from_0deg,transparent_0_240deg,rgba(0,255,204,0.8)_360deg)]" : theme === "team-rocket" ? "bg-[conic-gradient(from_0deg,transparent_0_240deg,rgba(255,0,0,0.8)_360deg)]" : "bg-[conic-gradient(from_0deg,transparent_0_240deg,rgba(161,196,253,0.8)_360deg)]"} pointer-events-none opacity-60 z-0`}
                      style={{ animationDelay: `${idx * -0.5}s` }}
                    />
                    <div
                      className={`absolute inset-[2px] rounded-[6px] ring-1 ring-inset z-0 ${theme === "retro-neon" ? "bg-[#150022] ring-[#00ffcc]" : theme === "team-rocket" ? "bg-[#1a1a1a] ring-[#ff0000]" : "bg-[#051e4a] ring-[#2b5ba3]"}`}
                    />
                    <div className="relative z-10 w-full h-full flex">
                      {/* Image crop */}
                      <div
                        className={`h-full aspect-[8/5] shrink-0 bg-black relative overflow-hidden rounded-sm border-[2px] ${theme === "retro-neon" ? "border-[#ff0080]" : theme === "team-rocket" ? "border-[#ff0000]" : "border-white"}`}
                      >
                        <EnergyBar
                          energies={slot.energies || []}
                          className="w-4 h-4 text-[9px]"
                        />
                        {/* Bonus HP Indicator */}
                        {(slot.bonusHp ?? 0) > 0 && (
                          <div className="absolute top-0 right-0 m-[2px] bg-green-500 text-white text-[9px] font-black px-1.5 py-[1px] rounded-sm z-30 shadow-md">
                            +{slot.bonusHp} HP
                          </div>
                        )}
                        {card.imageUrl ? (
                          (() => {
                            const isEx = isExPokemon(card.name);
                            const l = getLayout(false, isEx);
                            return (
                              <motion.img
                                initial={false}
                                animate={{
                                  opacity: knockoutBench[idx] ? 0 : 1,
                                  y: knockoutBench[idx] ? 30 : 0,
                                  scale: knockoutBench[idx]
                                    ? 0.9
                                    : l.zoom / 100,
                                  filter: knockoutBench[idx]
                                    ? "grayscale(100%)"
                                    : "grayscale(0%)",
                                }}
                                transition={{
                                  duration: knockoutBench[idx] ? 1.5 : 0.3,
                                  ease: "easeIn",
                                }}
                                src={card.imageUrl}
                                alt={card.name}
                                onError={(e: any) => {
                                  if (
                                    card.fallbackImageUrl &&
                                    e.currentTarget.src !==
                                      card.fallbackImageUrl
                                  ) {
                                    e.currentTarget.src = card.fallbackImageUrl;
                                  }
                                }}
                                className="absolute inset-0 w-full h-full object-cover origin-[center_20%]"
                                style={{ objectPosition: `center ${l.y}%` }}
                              />
                            );
                          })()
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[8px] text-gray-500 relative z-10">
                            SIN ARTE
                          </div>
                        )}
                      </div>

                      {/* Right Side Content */}
                      <div className="flex-1 flex flex-col pl-2 text-xs justify-between gap-[2px] overflow-hidden pr-0.5">
                        {/* Name Pill */}
                        <div className="bg-[#5292de] text-white font-bold text-[13px] rounded-full px-2 py-[2px] shadow-sm text-center truncate leading-tight w-full mt-[1px]">
                          {card.name}
                        </div>

                        {/* Slot 1: Ability or first attack if multiple */}
                        <div className="flex-1 flex flex-col justify-center gap-[2px]">
                          <div className="flex items-center min-h-[16px]">
                            {card.ability ? (
                              <div className="flex items-center gap-1.5 w-full">
                                <div className="bg-[#fc576a] text-white px-2 rounded-full font-black text-[10px] uppercase shadow-sm shrink-0 py-[1.5px] leading-none">
                                  {card.ability.type || "Ability"}
                                </div>
                                <div className="text-[#fc576a] font-bold text-[12px] truncate flex-1 leading-tight">
                                  {card.ability.name}
                                </div>
                              </div>
                            ) : card.attacks.length > 1 ? (
                              <div className="flex items-center gap-1.5 w-full">
                                <div className="flex shrink-0 gap-[2px] min-w-[34px]">
                                  {card.attacks[0].cost.map((en, eIdx) => (
                                    <EnergyIcon key={eIdx} type={en} />
                                  ))}
                                </div>
                                <span className="text-white font-bold text-[12px] truncate flex-1 leading-tight">
                                  {card.attacks[0].name}
                                </span>
                                {card.attacks[0].damage && (
                                  <span className="text-white font-bold text-[12px] ml-auto shrink-0 pl-1 leading-tight">
                                    {card.attacks[0].damage}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className="h-full w-full"></div>
                            )}
                          </div>

                          {/* Slot 2: Main Attack */}
                          <div className="flex items-center min-h-[16px]">
                            {(() => {
                              let attack =
                                card.attacks.length > 0
                                  ? card.attacks[card.attacks.length - 1]
                                  : null;
                              if (card.ability && card.attacks.length > 0)
                                attack = card.attacks[0];

                              if (!attack)
                                return <div className="h-full w-full"></div>;

                              return (
                                <div className="flex items-center gap-1.5 w-full">
                                  <div className="flex shrink-0 gap-[2px] min-w-[34px]">
                                    {!attack.cost ||
                                    attack.cost.length === 0 ? (
                                      <EnergyIcon type="None" />
                                    ) : (
                                      attack.cost.map((en, eIdx) => (
                                        <EnergyIcon key={eIdx} type={en} />
                                      ))
                                    )}
                                  </div>
                                  <span className="text-white font-bold text-[12px] truncate flex-1 leading-tight">
                                    {attack.name}
                                  </span>
                                  {attack.damage && (
                                    <span className="text-white font-bold text-[13px] ml-auto shrink-0 leading-tight pl-1">
                                      {attack.damage}
                                    </span>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                        </div>

                        {/* HP Bar */}
                        <div className="bg-[#1e5296] border border-[#2b5ba3] h-[16px] rounded-[3px] relative overflow-hidden flex items-center justify-end px-1.5 shadow-inner shrink-0 mb-[1px]">
                          <div
                            className={`absolute left-0 top-0 h-full transition-all duration-500 ease-out ${getHpColorClass(Math.max(0, card.hp + (slot.bonusHp || 0) - slot.damage), card.hp + (slot.bonusHp || 0))}`}
                            style={{
                              width: `${Math.min(100, Math.max(0, ((card.hp + (slot.bonusHp || 0) - slot.damage) / (card.hp + (slot.bonusHp || 0))) * 100))}%`,
                            }}
                          ></div>
                          <span className="relative z-10 text-[11px] font-bold text-white mt-px pr-0.5 drop-shadow-md tracking-wider">
                            <span
                              className={
                                slot.damage > 0 &&
                                Math.max(
                                  0,
                                  card.hp + (slot.bonusHp || 0) - slot.damage,
                                ) !== 0
                                  ? "text-red-300"
                                  : ""
                              }
                            >
                              {Math.max(
                                0,
                                card.hp + (slot.bonusHp || 0) - slot.damage,
                              )}
                            </span>
                            /{card.hp + (slot.bonusHp || 0)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Status Bar (Energy/Supporter/Retreat) */}
      <div className={`h-[46px] w-full border-t-[3px] flex flex-col justify-center items-center mt-auto shrink-0 z-10 px-6 py-2 ${theme === 'retro-neon' ? 'bg-[#2c0044] border-[#ff0080]' : theme === 'team-rocket' ? 'bg-[#1f1f1f] border-[#ff0000]' : 'bg-[#032b69] border-[#2968b5]'}`}>
        {/* Top line */}
        <div className="w-full h-px bg-white/80 mb-1"></div>
        <div className="flex w-full items-center justify-between font-black text-[13px] tracking-wider font-sans uppercase">
          <span
            className={`transition-colors drop-shadow-md ${player.statuses.energy ? "text-white" : theme === 'retro-neon' ? "text-[#ff0080]/80" : theme === 'team-rocket' ? "text-[#ff0000]/80" : "text-[#5ca0db]"}`}
          >
            ENERGÍA
          </span>
          <span
            className={`transition-colors drop-shadow-md ${player.statuses.supporter ? "text-white" : theme === 'retro-neon' ? "text-[#ff0080]/80" : theme === 'team-rocket' ? "text-[#ff0000]/80" : "text-[#5ca0db]"}`}
          >
            PARTIDARIO
          </span>
          <span
            className={`transition-colors drop-shadow-md ${player.statuses.retreat ? "text-white" : theme === 'retro-neon' ? "text-[#ff0080]/80" : theme === 'team-rocket' ? "text-[#ff0000]/80" : "text-[#5ca0db]"}`}
          >
            RETIRADA
          </span>
        </div>
        {/* Bottom line */}
        <div className="w-full h-px bg-white/80 mt-1"></div>
      </div>
    </div>
  );
}
