import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { GameState, PlayerState, PokemonCard, EnergyType } from "../types";
import { socket } from "../socket";
import { parseDecklist, fetchPokemonCardByName } from "../lib/pokemonApi";

import { EnergyIcon } from "../components/EnergyIcon";

export function ControlPage() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [mobileTab, setMobileTab] = useState<"player1" | "player2">("player1");
  const [decklistInput, setDecklistInput] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [importTarget, setImportTarget] = useState<"player1" | "player2">(
    "player1",
  );
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    // Initial load
    fetch("/api/state")
      .then((res) => res.json())
      .then((serverState: GameState) => {
        const localDataStr = localStorage.getItem("tcgGameState");
        if (localDataStr) {
          try {
            const localState: GameState = JSON.parse(localDataStr);
            const serverDate = serverState.lastUpdated || 0;
            const localDate = localState.lastUpdated || 0;

            if (localDate > serverDate) {
              // Local is newer (assume server rebooted and lost state)
              console.log("Restoring newer state from localStorage");
              setGameState(localState);
              socket.emit("update-state", localState);
              return;
            }
          } catch (e) {
            console.error("Failed to parse local state", e);
          }
        }
        setGameState(serverState);
      });

    // Listen for updates (in case another control panel is open)
    const onUpdate = (state: GameState) => {
      setGameState(state);
      localStorage.setItem("tcgGameState", JSON.stringify(state));
    };
    socket.on("state-update", onUpdate);

    const handleFaint = (e: any) => {
      setGameState((prev) => {
        if (!prev) return prev;
        const targetPlayer = e.detail.playerKey as "player1" | "player2";
        const copy = JSON.parse(JSON.stringify(prev));
        if (e.detail.slot === "active") {
          copy[targetPlayer].activePokemonId = null;
          copy[targetPlayer].activeDamage = 0;
          copy[targetPlayer].activeBonusHp = 0;
          copy[targetPlayer].activeEnergies = [];
          copy[targetPlayer].activeConditions = {
            poisoned: false,
            burned: false,
            asleep: false,
            paralyzed: false,
            confused: false,
          };
        } else {
          const idx = e.detail.benchIdx;
          copy[targetPlayer].bench[idx] = {
            id: null,
            damage: 0,
            bonusHp: 0,
            energies: [],
          };
        }
        socket.emit("update-state", copy);
        return copy;
      });
    };
    window.addEventListener("doFaintSlot", handleFaint);

    return () => {
      socket.off("state-update", onUpdate);
      window.removeEventListener("doFaintSlot", handleFaint);
    };
  }, []);

  const pushState = (
    stateUpdater: GameState | ((prev: GameState) => GameState),
  ) => {
    setGameState((prev) => {
      const newState =
        typeof stateUpdater === "function" ? stateUpdater(prev) : stateUpdater;
      newState.lastUpdated = Date.now();
      localStorage.setItem("tcgGameState", JSON.stringify(newState));
      socket.emit("update-state", newState);
      return newState;
    });
  };

  const handleImport = async () => {
    if (!decklistInput.trim() || !gameState) return;
    setIsImporting(true);

    try {
      const { pokemon } = await parseDecklist(decklistInput);
      const newDeck: PokemonCard[] = [];

      // Fetch sequentially to prevent rate limits from concurrent requests (TCGDex / PokemonTCG)
      const fetchPromises = [];
      for (let idx = 0; idx < pokemon.length; idx++) {
        const p = pokemon[idx];
        const cardData = await fetchPokemonCardByName(p.name, p.set, p.number);
        const cards: PokemonCard[] = [];
        if (cardData) {
          for (let i = 0; i < p.count; i++) {
            cards.push({
              ...cardData,
              setCode: p.set || "",
              id: `${cardData.id}-${idx}-${i}-${Date.now()}`,
            });
          }
        } else {
          for (let i = 0; i < p.count; i++) {
            cards.push({
              id: `dummy-${p.name}-${idx}-${i}-${Date.now()}`,
              name: p.name,
              supertype: p.supertype,
              setCode: p.set || "",
              hp: 100,
              imageUrl: "",
              attacks: [{ name: "Ataque", cost: ["Colorless"], damage: "50" }],
            });
          }
        }
        fetchPromises.push(cards);

        // Small delay to ensure we are courteous to the public APIs
        await new Promise((r) => setTimeout(r, 400));
      }

      fetchPromises.forEach((cards) => newDeck.push(...cards));

      // Update player state
      const newState = { ...gameState };
      newState[importTarget].deck = newDeck;
      // Clear board since deck changed
      newState[importTarget].activePokemonId = null;
      newState[importTarget].activeDamage = 0;
      newState[importTarget].bench = Array(8)
        .fill(null)
        .map(() => ({ id: null, damage: 0, energies: [] }));

      pushState(newState);
      setDecklistInput("");
    } catch (err) {
      console.error("Import failed:", err);
      alert("Error procesando decklist. Por favor verifica el formato.");
    }

    setIsImporting(false);
  };

  if (!gameState) return <div className="p-8 text-white">Cargando...</div>;

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 font-sans w-full flex flex-col gap-4">
      {/* Reset Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div className="bg-gray-800 border-[3px] border-red-500/50 p-6 rounded-xl max-w-sm w-full text-center shadow-2xl">
            <h2 className="text-xl font-bold text-white mb-2">
              ¿Finalizar Duelo?
            </h2>
            <p className="text-gray-400 mb-6 text-sm">
              Esta acción reiniciará todos los datos de ambos jugadores y no se
              puede deshacer.
            </p>
            <div className="flex gap-4">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 bg-gray-700 hover:bg-gray-600 border border-gray-600 text-white py-2 rounded font-bold transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={async () => {
                  setShowResetConfirm(false);
                  const res = await fetch("/api/reset", { method: "POST" });
                  const resetState = await res.json();
                  pushState(resetState);
                }}
                className="flex-1 bg-red-600 hover:bg-red-500 text-white py-2 rounded font-bold shadow-[0_0_15px_rgba(220,38,38,0.5)] transition-colors"
              >
                Sí, Reiniciar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div className="bg-gray-800 border border-gray-700 p-6 rounded-xl max-w-3xl w-full shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-blue-300">
                Ajustes de Layout (Cartas)
              </h2>
              <button onClick={() => setShowSettings(false)} className="text-gray-400 hover:text-white font-bold text-xl">
                ✕
              </button>
            </div>
            
            {gameState.layoutConfig && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                {Object.entries({
                  activeEx: "Activo (EX)",
                  activeNonEx: "Activo (No EX)",
                  benchEx: "Banca (EX)",
                  benchNonEx: "Banca (No EX)",
                }).map(([keyPrefix, label]) => (
                  <div
                    key={keyPrefix}
                    className="bg-gray-900 p-3 rounded border border-gray-700 text-xs"
                  >
                    <div className="font-bold text-purple-300 mb-3">{label}</div>
                    <div className="flex flex-col gap-3">
                      <label className="flex items-center gap-2">
                        <span className="w-16 text-gray-400">Zoom (%):</span>
                        <input
                          type="number"
                          className="w-full bg-gray-800 border border-gray-600 rounded px-2 py-1 text-white"
                          value={
                            (gameState.layoutConfig as any)[`${keyPrefix}Zoom`]
                          }
                          onChange={(e) =>
                            pushState({
                              ...gameState,
                              layoutConfig: {
                                ...gameState.layoutConfig!,
                                [`${keyPrefix}Zoom`]: Number(e.target.value),
                              },
                            })
                          }
                        />
                      </label>
                      <label className="flex items-center gap-2">
                        <span className="w-16 text-gray-400">Pos Y (%):</span>
                        <input
                          type="number"
                          className="w-full bg-gray-800 border border-gray-600 rounded px-2 py-1 text-white"
                          value={(gameState.layoutConfig as any)[`${keyPrefix}Y`]}
                          onChange={(e) =>
                            pushState({
                              ...gameState,
                              layoutConfig: {
                                ...gameState.layoutConfig!,
                                [`${keyPrefix}Y`]: Number(e.target.value),
                              },
                            })
                          }
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mb-6 bg-gray-900 p-4 rounded border border-gray-700">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-5 h-5 accent-blue-500"
                  checked={!!gameState.layoutConfig?.antialias}
                  onChange={(e) =>
                    pushState({
                      ...gameState,
                      layoutConfig: {
                        ...gameState.layoutConfig!,
                        antialias: e.target.checked,
                      },
                    })
                  }
                />
                <div>
                  <div className="font-bold text-blue-300">Suavizado de Alta Calidad Temporal (Antialiasing)</div>
                  <div className="text-xs text-gray-400">Reduce bordes pixelados y textos aserrados. Útil si las imágenes se ven de baja calidad en OBS.</div>
                </div>
              </label>
            </div>

            <div className="border-t border-gray-700 pt-4 flex flex-col sm:flex-row justify-between items-center gap-4">
              <span className="text-sm text-gray-400">Los ajustes se guardan automáticamente y son permanentes.</span>
              <button 
                onClick={async () => {
                  if (confirm("¿Estás seguro de que deseas cerrar la aplicación y apagar el servidor por completo?")) {
                    try {
                      await fetch('/api/shutdown', { method: 'POST' });
                    } catch(e) {}
                    window.close();
                  }
                }}
                className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded font-bold text-sm"
              >
                Cerrar Aplicación y Servidor
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-gray-800 p-4 rounded-lg flex flex-col xl:flex-row items-center justify-between border border-gray-700 gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Link to="/" className="text-gray-400 hover:text-white transition-colors bg-gray-700 hover:bg-gray-600 rounded-full p-1" title="Volver al inicio">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          </Link>
          <h1 className="text-2xl font-bold text-blue-400 text-center xl:text-left">
            Panel de Control
          </h1>
          <button onClick={() => setShowSettings(true)} className="ml-2 text-gray-400 hover:text-white bg-gray-700 hover:bg-gray-600 rounded-full p-2 transition-colors" title="Ajustes y Servidor">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
        </div>
        <div className="flex flex-wrap gap-4 items-center justify-center w-full xl:w-auto">
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <select
              value={importTarget}
              onChange={(e) =>
                setImportTarget(e.target.value as "player1" | "player2")
              }
              className="bg-gray-900 border border-gray-600 rounded px-2 py-1 text-sm"
            >
              <option value="player1">Jugador 1</option>
              <option value="player2">Jugador 2</option>
            </select>
            <textarea
              rows={1}
              placeholder="Pegar Decklist..."
              className="bg-gray-900 border border-gray-600 rounded px-2 py-1 w-full sm:w-64 text-sm resize-none h-8"
              value={decklistInput}
              onChange={(e) => setDecklistInput(e.target.value)}
            />
            <button
              onClick={handleImport}
              disabled={isImporting || !decklistInput.trim()}
              className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 px-4 py-1 rounded font-bold text-sm w-full sm:w-auto"
            >
              {isImporting ? "Cargando..." : "Importar"}
            </button>
          </div>

          <div className="hidden xl:block h-6 w-px bg-gray-600 mx-2"></div>

          <div className="flex flex-wrap sm:flex-nowrap gap-2 items-center w-full sm:w-auto mt-2 xl:mt-0">
            <input
              type="text"
              value={gameState.matchInfo.title}
              onChange={(e) =>
                pushState({
                  ...gameState,
                  matchInfo: { ...gameState.matchInfo, title: e.target.value },
                })
              }
              className="bg-gray-900 text-white px-3 py-1 border border-gray-600 rounded flex-1 xl:flex-none min-w-[150px]"
              placeholder="Título"
            />

            <div className="flex items-center gap-1 bg-gray-900 border border-gray-600 rounded px-1 shrink-0">
              <input
                type="text"
                value={gameState.matchInfo.timer}
                onChange={(e) =>
                  pushState({
                    ...gameState,
                    matchInfo: {
                      ...gameState.matchInfo,
                      timer: e.target.value,
                    },
                  })
                }
                disabled={gameState.matchInfo.timerRunning}
                className="bg-transparent text-white w-16 px-1 py-1 text-center disabled:opacity-50"
                placeholder="50:00"
              />
              {!gameState.matchInfo.timerRunning ? (
                <button
                  onClick={() => {
                    let seconds = 3000;
                    const m = gameState.matchInfo.timer.match(/^(\d+):(\d+)$/);
                    if (m) {
                      seconds = parseInt(m[1]) * 60 + parseInt(m[2]);
                    } else if (!isNaN(parseInt(gameState.matchInfo.timer))) {
                      seconds = parseInt(gameState.matchInfo.timer) * 60;
                    }
                    pushState({
                      ...gameState,
                      matchInfo: {
                        ...gameState.matchInfo,
                        timerSeconds: seconds,
                        timerRunning: true,
                        timerUpdatedAt: Date.now(),
                      },
                    });
                  }}
                  className="bg-green-600 hover:bg-green-500 text-white px-2 py-0.5 rounded text-xs"
                >
                  ▶
                </button>
              ) : (
                <button
                  onClick={() => {
                    const elapsed = Math.floor(
                      (Date.now() -
                        (gameState.matchInfo.timerUpdatedAt || Date.now())) /
                        1000,
                    );
                    const remaining = Math.max(
                      0,
                      (gameState.matchInfo.timerSeconds || 0) - elapsed,
                    );
                    const mins = Math.floor(remaining / 60);
                    const secs = remaining % 60;
                    const formatted = `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
                    pushState({
                      ...gameState,
                      matchInfo: {
                        ...gameState.matchInfo,
                        timer: formatted,
                        timerSeconds: remaining,
                        timerRunning: false,
                      },
                    });
                  }}
                  className="bg-yellow-600 hover:bg-yellow-500 text-white px-2 py-0.5 rounded text-xs"
                >
                  ❚❚
                </button>
              )}
            </div>
          </div>

          <div className="hidden xl:block h-6 w-px bg-gray-600 mx-2"></div>

          <div className="flex gap-2 items-center bg-gray-900 px-2 py-2 border border-gray-600 rounded w-full sm:w-auto mt-2 xl:mt-0">
            <span className="text-sm font-bold text-gray-400 whitespace-nowrap">
              Tema:
            </span>
            <select
              value={gameState.theme || "default"}
              onChange={(e) =>
                pushState({ ...gameState, theme: e.target.value as any })
              }
              className="bg-gray-800 text-white border border-gray-600 rounded p-1 text-sm"
            >
              <option value="default">Default</option>
              <option value="retro-neon">Retro Neon</option>
              <option value="team-rocket">Team Rocket</option>
            </select>
          </div>

          <div className="hidden xl:block h-6 w-px bg-gray-600 mx-2"></div>

          <div className="flex gap-2 items-center bg-gray-900 px-2 py-2 border border-gray-600 rounded w-full sm:w-auto mt-2 xl:mt-0">
            <button
              onClick={() =>
                pushState({ ...gameState, topDeckTrigger: Date.now() })
              }
              className="bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 text-white font-black px-4 py-1.5 rounded shadow-lg transform active:scale-95 transition-transform"
            >
              ¡TOP DECK!
            </button>
          </div>

          <div className="hidden xl:block h-6 w-px bg-gray-600 mx-2"></div>

          <div className="flex gap-2 items-center bg-gray-900 px-2 py-2 border border-gray-600 rounded w-full sm:w-auto mt-2 xl:mt-0">
            <span className="text-sm font-bold text-gray-400 whitespace-nowrap">
              Estadio en Juego:
            </span>
            <select
              value={gameState.stadium?.name || ""}
              onChange={(e) => {
                const cardName = e.target.value;
                if (!cardName) {
                  pushState({ ...gameState, stadium: undefined });
                  return;
                }
                const allCards = [
                  ...gameState.player1.deck,
                  ...gameState.player2.deck,
                ];
                const card = allCards.find((c) => c.name === cardName);
                if (card) {
                  pushState({
                    ...gameState,
                    stadium: {
                      name: card.name,
                      imageUrl: card.imageUrl,
                      fallbackImageUrl: card.fallbackImageUrl,
                    },
                  });
                }
              }}
              className="bg-gray-800 text-white border border-gray-600 rounded p-1 text-sm flex-1 xl:w-48"
            >
              <option value="">-- Sin Estadio --</option>
              {Array.from(
                new Map(
                  [...gameState.player1.deck, ...gameState.player2.deck]
                    .filter(
                      (c) =>
                        c.supertype === "Trainer" &&
                        (c.subtypes?.includes("Stadium") ||
                          c.name.toLowerCase().includes("estadio") ||
                          c.name.toLowerCase().includes("stadium")),
                    )
                    .map((c) => [c.name, c]),
                ).values(),
              ).map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setShowResetConfirm(true)}
            className="bg-red-600 hover:bg-red-500 text-white px-4 py-1 rounded font-bold text-sm ml-2"
          >
            Finalizar Duelo
          </button>
        </div>
      </div>

      <div className="flex lg:hidden bg-gray-800 p-1 rounded-lg border border-gray-700 w-full shrink-0">
        <button
          onClick={() => setMobileTab("player1")}
          className={`flex-1 py-2 text-sm font-bold rounded-md transition-colors ${mobileTab === "player1" ? "bg-cyan-600 text-white shadow-sm" : "text-gray-400 hover:text-white"}`}
        >
          Mostrar Player 1
        </button>
        <button
          onClick={() => setMobileTab("player2")}
          className={`flex-1 py-2 text-sm font-bold rounded-md transition-colors ${mobileTab === "player2" ? "bg-indigo-600 text-white shadow-sm" : "text-gray-400 hover:text-white"}`}
        >
          Mostrar Player 2
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 items-start w-full">
        <div
          className={`w-full lg:flex-1 min-w-0 ${mobileTab === "player1" ? "block" : "hidden"} lg:block`}
        >
          <PlayerControl
            playerKey="player1"
            player={gameState.player1}
            updatePlayer={(p) =>
              pushState((prev) => ({
                ...prev,
                player1: typeof p === "function" ? p(prev.player1) : p,
              }))
            }
            updateOpponent={(p) =>
              pushState((prev) => ({
                ...prev,
                player2: typeof p === "function" ? p(prev.player2) : p,
              }))
            }
          />
        </div>
        <div
          className={`w-full lg:flex-1 min-w-0 ${mobileTab === "player2" ? "block" : "hidden"} lg:block`}
        >
          <PlayerControl
            playerKey="player2"
            player={gameState.player2}
            updatePlayer={(p) =>
              pushState((prev) => ({
                ...prev,
                player2: typeof p === "function" ? p(prev.player2) : p,
              }))
            }
            updateOpponent={(p) =>
              pushState((prev) => ({
                ...prev,
                player1: typeof p === "function" ? p(prev.player1) : p,
              }))
            }
          />
        </div>
      </div>
    </div>
  );
}

interface PlayerControlProps {
  playerKey: string;
  player: PlayerState;
  updatePlayer: (p: PlayerState | ((prev: PlayerState) => PlayerState)) => void;
  updateOpponent: (
    p: PlayerState | ((prev: PlayerState) => PlayerState),
  ) => void;
}

function PlayerControl({
  playerKey,
  player,
  updatePlayer,
  updateOpponent,
}: PlayerControlProps) {
  const [discardState, setDiscardState] = useState<{
    countToDiscard: number;
    selectedToDiscard: number[];
  } | null>(null);

  const [knockoutState, setKnockoutState] = useState<{
    isBench: boolean;
    index?: number;
  } | null>(null);

  const update = (
    updates:
      | Partial<PlayerState>
      | ((prev: PlayerState) => Partial<PlayerState>),
  ) => {
    updatePlayer((prev) => ({
      ...prev,
      ...(typeof updates === "function" ? updates(prev) : updates),
    }));
  };

  const deckEnergies = Array.from(
    new Set(
      player.deck
        .filter((c) => c.supertype === "Energy")
        .map((c) => {
          const nameStr = c.name.toLowerCase();
          if (
            nameStr.includes("team rocket") ||
            nameStr.includes("rocket's energy")
          )
            return "TeamRocket";
          if (nameStr.includes("fuego") || nameStr.includes("fire"))
            return "Fuego";
          if (nameStr.includes("agua") || nameStr.includes("water"))
            return "Agua";
          if (nameStr.includes("planta") || nameStr.includes("grass"))
            return "Planta";
          if (
            nameStr.includes("rayo") ||
            nameStr.includes("lightning") ||
            nameStr.includes("electric")
          )
            return "Rayo";
          if (
            nameStr.includes("psíquica") ||
            nameStr.includes("psychic") ||
            nameStr.includes("psiquica")
          )
            return "Psíquica";
          if (nameStr.includes("lucha") || nameStr.includes("fighting"))
            return "Lucha";
          if (
            nameStr.includes("oscura") ||
            nameStr.includes("darkness") ||
            nameStr.includes("siniestra")
          )
            return "Oscura";
          if (nameStr.includes("metál") || nameStr.includes("metal"))
            return "Metal";
          if (nameStr.includes("hada") || nameStr.includes("fairy"))
            return "Hada";
          if (nameStr.includes("incolora") || nameStr.includes("colorless"))
            return "Incolora";
          if (nameStr.includes("especial") || nameStr.includes("special"))
            return "Iris";
          return "Iris";
        }),
    ),
  );
  if (deckEnergies.includes("Iris") && !deckEnergies.includes("Incolora")) {
    deckEnergies.push("Incolora");
  }
  if (deckEnergies.length === 0) deckEnergies.push("Incolora", "Iris");

  const uniquePokemon = Array.from(
    new Map(
      player.deck
        .filter((c) => c.supertype === "Pokémon")
        .map((c) => [c.name + "|" + (c.setCode || ""), c]),
    ).values(),
  );

  const handleEvoution = (slotType: "active" | "bench", benchIdx?: number) => {
    // We will bind a dropdown explicitly inside the UI inline instead
  };

  const EnergyAttacher = ({
    energies,
    onUpdate,
  }: {
    energies: string[];
    onUpdate: (e: string[]) => void;
  }) => (
    <div className="flex flex-col gap-1 w-full shrink-0">
      <div className="flex gap-1 flex-wrap min-h-[20px] bg-black/40 p-1 rounded-sm items-center">
        {energies.length === 0 && (
          <span className="text-[10px] text-gray-500 italic">Sin energías</span>
        )}
        {energies.map((e, i) => (
          <button
            key={i}
            onClick={() => onUpdate(energies.filter((_, idx) => idx !== i))}
            className="hover:scale-110 transition-transform"
            title="Quitar energía"
          >
            <EnergyIcon type={e} className="w-4 h-4 text-[9px]" />
          </button>
        ))}
      </div>
      <div className="flex gap-1 flex-wrap">
        {deckEnergies.map((t) => (
          <button
            key={t}
            onClick={() => onUpdate([...energies, t])}
            className="hover:scale-110 transition-transform opacity-70 hover:opacity-100"
            title={`Añadir ${t}`}
          >
            <EnergyIcon type={t} className="w-5 h-5 text-[10px]" />
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className={`relative flex-1 w-full rounded-lg p-4 border flex flex-col gap-4 h-auto ${playerKey === 'player1' ? 'bg-blue-900/20 border-blue-800/40' : 'bg-red-900/20 border-red-800/40'}`}>
      <h2 className={`text-xl font-bold capitalize ${playerKey === 'player1' ? 'text-blue-300' : 'text-red-300'}`}>
        {playerKey === 'player1' ? 'Jugador 1' : 'Jugador 2'}
      </h2>

      {/* Basics Info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-gray-400">Nombre</label>
          <input
            type="text"
            value={player.name}
            onChange={(e) => update({ name: e.target.value })}
            className="w-full bg-gray-900 border border-gray-600 rounded px-2 py-1 text-sm font-bold"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs text-gray-400">País</label>
            <input
              type="text"
              value={player.countryCode}
              onChange={(e) =>
                update({ countryCode: e.target.value.toUpperCase() })
              }
              maxLength={2}
              className="w-full bg-gray-900 border border-gray-600 rounded px-2 py-1 text-sm font-bold uppercase text-center"
            />
          </div>
          <div>
            <label className="text-xs text-gray-400">Récord</label>
            <input
              type="text"
              value={player.record}
              onChange={(e) => update({ record: e.target.value })}
              placeholder="0/0/0"
              className="w-full bg-gray-900 border border-gray-600 rounded px-2 py-1 text-sm text-center"
            />
          </div>
        </div>
        <div>
          <label className="text-xs text-gray-400">Puntaje (Mejor de 3)</label>
          <div className="flex gap-2">
            {[0, 1, 2].map((s) => (
              <button
                key={s}
                onClick={() => update({ score: s })}
                className={`flex-1 py-1 rounded border font-bold ${player.score === s ? "bg-blue-600 border-blue-400" : "bg-gray-700 border-gray-600"}`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-xs text-gray-400">Premios Restantes</label>
          <div className="flex gap-1 justify-between flex-wrap">
            {[0, 1, 2, 3, 4, 5, 6].map((p) => (
              <button
                key={p}
                onClick={() => update({ prizes: p })}
                className={`w-8 h-8 rounded border flex items-center justify-center font-bold text-sm ${player.prizes === p ? "bg-green-600 border-green-400" : "bg-gray-700 border-gray-600"}`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-gray-700 my-2"></div>

      {/* Showcase Card */}
      <div className="mb-2 p-2 bg-purple-900/30 border border-purple-500/50 rounded">
        <label className="text-xs text-purple-300 font-bold block mb-1">
          Mostrar Carta en Pantalla (Tapará la banca)
        </label>
        <select
          value={player.showcaseCardId || ""}
          onChange={(e) => update({ showcaseCardId: e.target.value || null })}
          className="w-full bg-gray-800 text-white border border-purple-500/50 rounded p-1 text-sm font-semibold truncate"
        >
          <option value="">-- No mostrar ninguna --</option>
          {player.deck.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} {c.supertype ? `(${c.supertype})` : ""}
            </option>
          ))}
        </select>
      </div>

      {/* Turn Status */}
      <div>
        <label className="text-xs text-gray-400 mb-1 block">
          Estados de Turno
        </label>
        <div className="flex flex-wrap sm:flex-nowrap justify-between gap-2">
          <button
            onClick={() =>
              update({
                statuses: {
                  ...player.statuses,
                  energy: !player.statuses.energy,
                },
              })
            }
            className={`flex-1 w-full sm:w-auto py-2 rounded font-bold text-xs ${player.statuses.energy ? "bg-cyan-600 text-white" : "bg-gray-700 text-gray-400"}`}
          >
            ENERGÍA
          </button>
          <button
            onClick={() =>
              update({
                statuses: {
                  ...player.statuses,
                  supporter: !player.statuses.supporter,
                },
              })
            }
            className={`flex-1 w-full sm:w-auto py-2 rounded font-bold text-xs ${player.statuses.supporter ? "bg-red-600 text-white" : "bg-gray-700 text-gray-400"}`}
          >
            PARTIDARIO
          </button>
          <button
            onClick={() =>
              update({
                statuses: {
                  ...player.statuses,
                  retreat: !player.statuses.retreat,
                },
              })
            }
            className={`flex-1 w-full sm:w-auto py-2 rounded font-bold text-xs ${player.statuses.retreat ? "bg-gray-500 text-white" : "bg-gray-700 text-gray-400"}`}
          >
            RETIRADA
          </button>
        </div>
      </div>

      <div className="border-t border-gray-700 my-2"></div>

      {/* Active Pokemon Editor */}
      <h3 className="font-bold text-lg text-yellow-500">Mesa en Vivo</h3>

      <div className="bg-gray-900 border-2 border-yellow-500/50 p-2 rounded">
        <label className="text-xs text-gray-400">
          Pokémon Activo (Cambiar retiene DMG p/Evolución/Cambio)
        </label>
        <select
          value={
            player.activePokemonId
              ? (() => {
                  const ac = player.deck.find(
                    (c) => c.id === player.activePokemonId,
                  );
                  return ac ? ac.name + "|" + (ac.setCode || "") : "";
                })()
              : ""
          }
          onChange={(e) => {
            const val = e.target.value;
            if (!val) {
              update({ activePokemonId: null });
              return;
            }
            const [name, setCode] = val.split("|");
            const card = player.deck.find(
              (c) =>
                c.name === name &&
                c.supertype === "Pokémon" &&
                (c.setCode || "") === setCode,
            );
            update({ activePokemonId: card ? card.id : null });
          }}
          className="w-full bg-gray-800 text-white border border-gray-600 rounded p-1 mb-2 font-semibold truncate min-w-0"
        >
          <option value="">-- Ninguno --</option>
          {uniquePokemon.map((c) => (
            <option
              key={c.name + "|" + (c.setCode || "")}
              value={c.name + "|" + (c.setCode || "")}
            >
              {c.name} {c.setCode ? `(${c.setCode})` : ""}
            </option>
          ))}
        </select>

        {player.activePokemonId ? (
          <div className="flex gap-2 mb-2 w-full">
            <button
              onClick={() => {
                const card = player.deck.find(
                  (c) => c.id === player.activePokemonId,
                );
                if (card) {
                  setKnockoutState({ isBench: false });
                }
              }}
              className="bg-red-900 border border-red-500 text-red-200 text-xs px-2 py-1 rounded font-bold hover:bg-red-800 flex-1 flex items-center justify-center gap-1 shadow-sm"
            >
              <span className="text-sm -mt-0.5">☠️</span> Debilitar
            </button>

            <div className="flex-1 relative">
              <select
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) return;
                  const [name, setCode] = val.split("|");
                  const card = player.deck.find(
                    (c) =>
                      c.name === name &&
                      c.supertype === "Pokémon" &&
                      (c.setCode || "") === setCode,
                  );

                  if (card) {
                    window.dispatchEvent(
                      new CustomEvent("doEvolveSlot", {
                        detail: { playerKey, slot: "active" },
                      }),
                    );
                    socket.emit("trigger-event", {
                      type: "doEvolveSlot",
                      detail: { playerKey, slot: "active" },
                    });
                    setTimeout(() => {
                      update((prev) => ({
                        activePokemonId: card.id,
                      }));
                    }, 1000);
                  }
                  e.target.value = "";
                }}
                className="appearance-none bg-blue-600 border border-blue-400 text-white text-xs px-2 py-1 rounded font-bold hover:bg-blue-500 w-full flex items-center justify-center shadow-sm cursor-pointer text-center"
                style={{ textAlignLast: "center" }}
              >
                <option value="" className="bg-gray-800 text-white">
                  ✨ Evolucionar ▾
                </option>
                {uniquePokemon.map((c) => (
                  <option
                    className="bg-gray-800 text-white"
                    key={c.name + "|" + (c.setCode || "")}
                    value={c.name + "|" + (c.setCode || "")}
                  >
                    {c.name} {c.setCode ? `(${c.setCode})` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : null}

        {player.activePokemonId && (
          <div className="flex flex-col gap-2 mt-2">
            <div className="flex flex-wrap items-center gap-2 bg-black/40 p-2 rounded">
              <span className="text-sm text-gray-300">Daño (1x = 10):</span>
              <input
                type="number"
                step="10"
                min="0"
                value={player.activeDamage}
                onChange={(e) =>
                  update({ activeDamage: parseInt(e.target.value) || 0 })
                }
                className="w-20 bg-gray-800 border border-gray-600 rounded px-2 py-1 text-red-400 font-bold"
              />
              <span className="text-sm text-green-300 ml-2">Vida Extra:</span>
              <select
                value={player.activeBonusHp || 0}
                onChange={(e) =>
                  update({ activeBonusHp: parseInt(e.target.value) || 0 })
                }
                className="w-20 bg-gray-800 border border-gray-600 rounded px-2 py-1 text-green-400 font-bold"
              >
                {[
                  0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130,
                  140, 150,
                ].map((val) => (
                  <option key={val} value={val}>
                    +{val}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1 bg-black/40 p-2 rounded">
              <span className="text-xs text-gray-400 mb-1">
                Estados Especiales:
              </span>
              <div className="flex flex-wrap gap-1">
                <button
                  onClick={() =>
                    update({
                      activeConditions: {
                        ...player.activeConditions,
                        poisoned: !player.activeConditions?.poisoned,
                      },
                    })
                  }
                  className={`px-2 py-1 text-xs rounded border ${player.activeConditions?.poisoned ? "bg-purple-900 border-purple-500 text-purple-200" : "bg-gray-800 border-gray-700 text-gray-500"}`}
                >
                  Envenenado
                </button>
                <button
                  onClick={() =>
                    update({
                      activeConditions: {
                        ...player.activeConditions,
                        burned: !player.activeConditions?.burned,
                      },
                    })
                  }
                  className={`px-2 py-1 text-xs rounded border ${player.activeConditions?.burned ? "bg-orange-900 border-orange-500 text-orange-200" : "bg-gray-800 border-gray-700 text-gray-500"}`}
                >
                  Quemado
                </button>
                <button
                  onClick={() =>
                    update({
                      activeConditions: {
                        ...player.activeConditions,
                        asleep: !player.activeConditions?.asleep,
                      },
                    })
                  }
                  className={`px-2 py-1 text-xs rounded border ${player.activeConditions?.asleep ? "bg-blue-900 border-blue-500 text-blue-200" : "bg-gray-800 border-gray-700 text-gray-500"}`}
                >
                  Dormido
                </button>
                <button
                  onClick={() =>
                    update({
                      activeConditions: {
                        ...player.activeConditions,
                        paralyzed: !player.activeConditions?.paralyzed,
                      },
                    })
                  }
                  className={`px-2 py-1 text-xs rounded border ${player.activeConditions?.paralyzed ? "bg-yellow-900 border-yellow-500 text-yellow-200" : "bg-gray-800 border-gray-700 text-gray-500"}`}
                >
                  Paralizado
                </button>
                <button
                  onClick={() =>
                    update({
                      activeConditions: {
                        ...player.activeConditions,
                        confused: !player.activeConditions?.confused,
                      },
                    })
                  }
                  className={`px-2 py-1 text-xs rounded border ${player.activeConditions?.confused ? "bg-pink-900 border-pink-500 text-pink-200" : "bg-gray-800 border-gray-700 text-gray-500"}`}
                >
                  Confundido
                </button>
                <div className="flex flex-col gap-1 bg-black/40 p-2 rounded">
                  <span className="text-xs text-gray-400 mb-1 block">
                    Energías Activas
                  </span>
                  <EnergyAttacher
                    energies={player.activeEnergies || []}
                    onUpdate={(en) => update({ activeEnergies: en })}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bench Editor */}
      <div className="mt-2">
        <div className="flex justify-between items-center mb-1">
          <label className="text-xs text-gray-400">Banca</label>
          <div className="flex items-center gap-3">
            <label className="text-xs flex items-center gap-1 cursor-pointer">
              <input
                type="checkbox"
                checked={player.showExtraBench || false}
                onChange={(e) => {
                  const showExtraBench = e.target.checked;
                  if (!showExtraBench) {
                    const activePokemonCount = player.bench.filter(
                      (slot) => slot.id !== null,
                    ).length;
                    if (activePokemonCount > 5) {
                      setDiscardState({
                        countToDiscard: activePokemonCount - 5,
                        selectedToDiscard: [],
                      });
                      return;
                    } else {
                      const activeSlots = player.bench.filter(
                        (slot) => slot.id !== null,
                      );
                      const newBench: typeof player.bench = Array(8)
                        .fill(null)
                        .map(() => ({ id: null, damage: 0 }));
                      activeSlots.forEach((slot, i) => (newBench[i] = slot));
                      update({
                        showExtraBench: false,
                        showcaseExtraBench: false,
                        bench: newBench,
                      });
                      return;
                    }
                  }
                  update({
                    showExtraBench,
                    ...(showExtraBench ? {} : { showcaseExtraBench: false }),
                  });
                }}
              />
              Habilitar 8 espacios
            </label>
            {player.showExtraBench && (
              <button
                onClick={() =>
                  update({ showcaseExtraBench: !player.showcaseExtraBench })
                }
                className={`text-[10px] px-2 py-0.5 rounded-sm font-bold ${player.showcaseExtraBench ? "bg-purple-600 hover:bg-purple-500 text-white" : "bg-gray-600 hover:bg-gray-500 text-gray-200"}`}
              >
                {player.showcaseExtraBench
                  ? "Ocultar Extras"
                  : "Mostrar Extras On-Screen"}
              </button>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2 mt-1 min-w-0">
          {player.bench
            .slice(0, player.showExtraBench ? 8 : 5)
            .map((slot, idx) => (
              <div
                key={idx}
                className="flex flex-col gap-1 bg-gray-900 p-2 rounded border border-gray-700 min-w-0"
              >
                <div className="flex gap-1 items-center flex-wrap sm:flex-nowrap min-w-0 w-full overflow-hidden">
                  <button
                    onClick={() => {
                      const newBench = [...player.bench];
                      const benchSlot = newBench[idx];
                      const oldActiveId = player.activePokemonId;
                      const oldActiveDmg = player.activeDamage;
                      const oldActiveBonusHp = player.activeBonusHp;
                      const oldActiveEnergies = player.activeEnergies || [];

                      newBench[idx] = {
                        id: oldActiveId,
                        damage: oldActiveDmg,
                        bonusHp: oldActiveBonusHp || 0,
                        energies: oldActiveEnergies,
                      };

                      update({
                        activePokemonId: benchSlot.id,
                        activeDamage: benchSlot.damage,
                        activeBonusHp: benchSlot.bonusHp || 0,
                        activeEnergies: benchSlot.energies || [],
                        activeConditions: {
                          poisoned: false,
                          burned: false,
                          asleep: false,
                          paralyzed: false,
                          confused: false,
                        },
                        bench: newBench,
                      });
                    }}
                    title="Promote to Active"
                    className="w-6 h-6 shrink-0 flex items-center justify-center bg-blue-600 hover:bg-blue-500 rounded font-bold text-white shadow"
                  >
                    ↑
                  </button>
                  <span className="text-gray-500 font-bold w-4 text-center shrink-0">
                    {idx + 1}.
                  </span>
                  <select
                    value={
                      slot.id
                        ? (() => {
                            const bc = player.deck.find(
                              (c) => c.id === slot.id,
                            );
                            return bc ? bc.name + "|" + (bc.setCode || "") : "";
                          })()
                        : ""
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      const newBench = [...player.bench];
                      if (!val) {
                        newBench[idx] = {
                          id: null,
                          damage: newBench[idx].damage,
                          bonusHp: newBench[idx].bonusHp,
                        };
                      } else {
                        const [name, setCode] = val.split("|");
                        const card = player.deck.find(
                          (c) =>
                            c.name === name &&
                            c.supertype === "Pokémon" &&
                            (c.setCode || "") === setCode,
                        );
                        newBench[idx] = {
                          id: card ? card.id : null,
                          damage: newBench[idx].damage,
                          bonusHp: newBench[idx].bonusHp,
                          energies: newBench[idx].energies,
                        };
                      }
                      update({ bench: newBench });
                    }}
                    className="flex-1 min-w-0 bg-gray-800 text-white border border-gray-600 rounded p-1 text-sm font-semibold truncate"
                  >
                    <option value="">-- Vacío --</option>
                    {uniquePokemon.map((c) => (
                      <option
                        key={c.name + "|" + (c.setCode || "")}
                        value={c.name + "|" + (c.setCode || "")}
                      >
                        {c.name} {c.setCode ? `(${c.setCode})` : ""}
                      </option>
                    ))}
                  </select>
                  {slot.id && (
                    <div className="flex gap-1 items-center shrink-0">
                      <input
                        type="number"
                        step="10"
                        min="0"
                        placeholder="dmg"
                        title="Contadores de Daño"
                        value={slot.damage}
                        onChange={(e) => {
                          const newBench = [...player.bench];
                          newBench[idx] = {
                            ...newBench[idx],
                            damage: parseInt(e.target.value) || 0,
                          };
                          update({ bench: newBench });
                        }}
                        className="w-14 sm:w-16 bg-gray-800 border border-gray-600 rounded px-1 py-1 text-sm text-red-400 text-center"
                      />
                      <select
                        title="Vida Extra"
                        value={slot.bonusHp || 0}
                        onChange={(e) => {
                          const newBench = [...player.bench];
                          newBench[idx] = {
                            ...newBench[idx],
                            bonusHp: parseInt(e.target.value) || 0,
                          };
                          update({ bench: newBench });
                        }}
                        className="w-16 sm:w-20 bg-gray-800 border border-gray-600 rounded px-1 py-1 text-sm text-green-400 text-center appearance-none"
                      >
                        {[
                          0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120,
                          130, 140, 150,
                        ].map((val) => (
                          <option key={val} value={val}>
                            +{val}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
                {slot.id && (
                  <div className="w-full flex gap-1 mt-1">
                    <button
                      onClick={() => {
                        const card = player.deck.find((c) => c.id === slot.id);
                        if (card) {
                          setKnockoutState({ isBench: true, index: idx });
                        }
                      }}
                      className="bg-red-900 border border-red-500 text-red-200 text-[10px] px-1 py-1 rounded font-bold hover:bg-red-800 flex-1 shadow-sm uppercase tracking-wider text-center shrink-0 min-w-[70px]"
                    >
                      ☠️ Debilitar
                    </button>

                    <div className="flex-1 relative">
                      <select
                        onChange={(e) => {
                          const val = e.target.value;
                          if (!val) return;
                          const [name, setCode] = val.split("|");
                          const card = player.deck.find(
                            (c) =>
                              c.name === name &&
                              c.supertype === "Pokémon" &&
                              (c.setCode || "") === setCode,
                          );

                          if (card) {
                            window.dispatchEvent(
                              new CustomEvent("doEvolveSlot", {
                                detail: {
                                  playerKey,
                                  slot: "bench",
                                  benchIdx: idx,
                                },
                              }),
                            );
                            socket.emit("trigger-event", {
                              type: "doEvolveSlot",
                              detail: {
                                playerKey,
                                slot: "bench",
                                benchIdx: idx,
                              },
                            });
                            setTimeout(() => {
                              update((prev) => {
                                const newBench = [...prev.bench];
                                newBench[idx] = {
                                  ...newBench[idx],
                                  id: card.id,
                                };
                                return { bench: newBench };
                              });
                            }, 1000);
                          }
                          e.target.value = "";
                        }}
                        className="appearance-none bg-blue-600 border border-blue-400 text-white text-[10px] px-1 py-1 rounded font-bold hover:bg-blue-500 w-full flex items-center justify-center shadow-sm uppercase tracking-wider h-[22px] cursor-pointer text-center"
                        style={{ textAlignLast: "center" }}
                      >
                        <option value="" className="bg-gray-800 text-white">
                          ✨ EVO ▾
                        </option>
                        {uniquePokemon.map((c) => (
                          <option
                            className="bg-gray-800 text-white"
                            key={c.name + "|" + (c.setCode || "")}
                            value={c.name + "|" + (c.setCode || "")}
                          >
                            {c.name} {c.setCode ? `(${c.setCode})` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
                {slot.id && (
                  <div className="w-full bg-black/30 p-1 mt-1 rounded-sm">
                    <EnergyAttacher
                      energies={slot.energies || []}
                      onUpdate={(en) => {
                        const newBench = [...player.bench];
                        newBench[idx] = { ...newBench[idx], energies: en };
                        update({ bench: newBench });
                      }}
                    />
                  </div>
                )}
              </div>
            ))}
        </div>
      </div>

      {/* Deck Builder Section (Simplified for now - edit raw json basically or simple form) */}
      <div className="border-t border-gray-700 my-2 pt-2">
        <div className="flex justify-between items-center mb-2">
          <h3 className="font-bold text-gray-300">Lista de Cartas</h3>
          <button
            onClick={() => {
              const newCard: PokemonCard = {
                id: Date.now().toString(),
                name: "Nuevo Pokémon",
                hp: 100,
                imageUrl: "",
                attacks: [],
              };
              update({ deck: [...player.deck, newCard] });
            }}
            className="bg-green-600 hover:bg-green-500 text-xs px-2 py-1 rounded"
          >
            + Agregar Carta
          </button>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {player.deck.length === 0 && (
            <div className="text-gray-500 text-sm italic">
              Sin cartas agregadas.
            </div>
          )}
          {player.deck.map((card, idx) => (
            <div
              key={card.id}
              className="min-w-[200px] max-w-[200px] bg-gray-900 border border-gray-700 rounded p-2 text-xs flex flex-col gap-1 shrink-0"
            >
              <input
                value={card.name}
                onChange={(e) => {
                  const nd = [...player.deck];
                  nd[idx].name = e.target.value;
                  update({ deck: nd });
                }}
                className="bg-gray-800 px-1 py-0.5 rounded w-full font-bold"
                placeholder="Nombre"
              />
              <div className="flex gap-1 items-center">
                <span className="text-[10px] text-gray-400">PV:</span>
                <input
                  type="number"
                  value={card.hp}
                  onChange={(e) => {
                    const nd = [...player.deck];
                    nd[idx].hp = parseInt(e.target.value) || 0;
                    update({ deck: nd });
                  }}
                  className="bg-gray-800 px-1 py-0.5 rounded w-16"
                />
              </div>
              <input
                value={card.imageUrl}
                onChange={(e) => {
                  const nd = [...player.deck];
                  nd[idx].imageUrl = e.target.value;
                  update({ deck: nd });
                }}
                className="bg-gray-800 px-1 py-0.5 rounded w-full text-[10px]"
                placeholder="URL de Imagen (cuadrada/horizontal)"
              />

              {/* Simplified attack editor (just name and damage for now to save space, assuming generic cost) */}
              <div className="mt-1">
                <div className="flex justify-between text-[10px] text-gray-400 mb-1">
                  Atq
                  <button
                    onClick={() => {
                      const nd = [...player.deck];
                      nd[idx].attacks.push({
                        name: "Ataque",
                        cost: ["Colorless"],
                        damage: "0",
                      });
                      update({ deck: nd });
                    }}
                    className="text-green-400 hover:text-green-300"
                  >
                    +
                  </button>
                </div>
                {card.attacks.map((atk, aidx) => (
                  <div
                    key={aidx}
                    className="flex gap-1 mb-1 items-center bg-gray-800 p-0.5 rounded"
                  >
                    <button
                      onClick={() => {
                        const nd = [...player.deck];
                        nd[idx].attacks.splice(aidx, 1);
                        update({ deck: nd });
                      }}
                      className="text-red-500 px-1 hover:bg-gray-700 rounded"
                    >
                      X
                    </button>
                    <input
                      value={atk.name}
                      onChange={(e) => {
                        const nd = [...player.deck];
                        nd[idx].attacks[aidx].name = e.target.value;
                        update({ deck: nd });
                      }}
                      className="bg-transparent w-full outline-none leading-none"
                    />
                    <input
                      value={atk.damage}
                      onChange={(e) => {
                        const nd = [...player.deck];
                        nd[idx].attacks[aidx].damage = e.target.value;
                        update({ deck: nd });
                      }}
                      className="bg-transparent w-8 text-right font-bold text-red-300 outline-none leading-none"
                    />
                  </div>
                ))}
              </div>

              {/* Abilities */}
              <div className="mt-1">
                <div className="flex item-center text-[10px] gap-1 text-gray-400">
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!card.ability}
                      onChange={(e) => {
                        const nd = [...player.deck];
                        nd[idx].ability = e.target.checked
                          ? { name: "Nombre Habilidad", type: "Ability" }
                          : undefined;
                        update({ deck: nd });
                      }}
                    />{" "}
                    ¿Tiene Habil.?
                  </label>
                </div>
                {card.ability && (
                  <div className="flex mt-1">
                    <input
                      value={card.ability.name}
                      onChange={(e) => {
                        const nd = [...player.deck];
                        if (nd[idx].ability)
                          nd[idx].ability!.name = e.target.value;
                        update({ deck: nd });
                      }}
                      className="bg-gray-800 px-1 py-0.5 rounded w-full text-blue-300"
                    />
                  </div>
                )}
              </div>

              <div className="mt-auto pt-2 flex justify-end">
                <button
                  onClick={() => {
                    const nd = [...player.deck];
                    nd.splice(idx, 1);
                    // Also clear active/bench if this card is deleted
                    const updates: Partial<PlayerState> = { deck: nd };
                    if (player.activePokemonId === card.id) {
                      updates.activePokemonId = null;
                      updates.activeDamage = 0;
                    }
                    const nb = [...player.bench];
                    let benchChanged = false;
                    nb.forEach((b, i) => {
                      if (b.id === card.id) {
                        nb[i] = { id: null, damage: 0 };
                        benchChanged = true;
                      }
                    });
                    if (benchChanged) updates.bench = nb;
                    update(updates);
                  }}
                  className="text-red-400 hover:text-red-300 text-[10px] underline"
                >
                  Eliminar Carta
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {discardState && (
        <div className="fixed inset-0 bg-black/80 z-[100] flex flex-col items-center justify-center p-6 backdrop-blur-sm">
          <h3 className="text-xl font-bold text-red-400 mb-2">
            Desactivar Banca Extra
          </h3>
          <p className="text-gray-200 text-center mb-6">
            Tienes demasiados Pokémon en banca. Por favor selecciona{" "}
            <span className="font-bold text-white text-lg">
              {discardState.countToDiscard}
            </span>{" "}
            Pokémon para descartar.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full max-w-2xl mb-8">
            {player.bench.slice(0, 8).map((slot, idx) => {
              if (!slot.id) return null;
              const card = player.deck.find((c) => c.id === slot.id);
              if (!card) return null;

              const isSelected = discardState.selectedToDiscard.includes(idx);

              return (
                <button
                  key={idx}
                  onClick={() => {
                    if (isSelected) {
                      setDiscardState((prev) =>
                        prev
                          ? {
                              ...prev,
                              selectedToDiscard: prev.selectedToDiscard.filter(
                                (i) => i !== idx,
                              ),
                            }
                          : null,
                      );
                    } else if (
                      discardState.selectedToDiscard.length <
                      discardState.countToDiscard
                    ) {
                      setDiscardState((prev) =>
                        prev
                          ? {
                              ...prev,
                              selectedToDiscard: [
                                ...prev.selectedToDiscard,
                                idx,
                              ],
                            }
                          : null,
                      );
                    }
                  }}
                  className={`flex flex-col items-center gap-2 p-2 rounded border-2 transition-all ${
                    isSelected
                      ? "border-red-500 bg-red-900/40 transform scale-105"
                      : "border-gray-600 bg-gray-800 hover:border-gray-400"
                  } ${
                    !isSelected &&
                    discardState.selectedToDiscard.length >=
                      discardState.countToDiscard
                      ? "opacity-50 cursor-not-allowed"
                      : ""
                  }`}
                >
                  <span className="text-xs font-bold text-gray-400 absolute top-1 left-2">
                    Espacio {idx + 1}
                  </span>
                  {card.imageUrl ? (
                    <img
                      src={card.imageUrl}
                      alt={card.name}
                      className="w-20 h-auto rounded"
                    />
                  ) : (
                    <div className="w-20 h-28 bg-gray-700 rounded flex items-center justify-center text-[10px] text-center p-1">
                      {card.name}
                    </div>
                  )}
                  <div className="text-xs font-bold text-center mt-1 truncate w-full">
                    {card.name}
                  </div>
                  {isSelected && (
                    <div className="absolute inset-0 bg-red-500/20 flex flex-col items-center justify-center rounded">
                      <span className="text-red-500 font-extrabold text-4xl drop-shadow-md">
                        X
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex gap-4">
            <button
              onClick={() => {
                setDiscardState(null);
                // Revert toggle
                update({ showExtraBench: true });
              }}
              className="px-6 py-2 rounded bg-gray-700 hover:bg-gray-600 text-white font-bold transition-colors"
            >
              Cancelar
            </button>
            <button
              disabled={
                discardState.selectedToDiscard.length <
                discardState.countToDiscard
              }
              onClick={() => {
                if (
                  discardState.selectedToDiscard.length <
                  discardState.countToDiscard
                )
                  return;

                // Clear the selected slots
                const activeSlots = player.bench.filter(
                  (slot) => slot.id !== null,
                );
                const slotsToKeep = player.bench.filter(
                  (slot, idx) =>
                    slot.id !== null &&
                    !discardState.selectedToDiscard.includes(idx),
                );

                const newBench: typeof player.bench = Array(8)
                  .fill(null)
                  .map(() => ({ id: null, damage: 0 }));
                slotsToKeep.forEach((slot, i) => (newBench[i] = slot));

                update({
                  showExtraBench: false,
                  showcaseExtraBench: false,
                  bench: newBench,
                });
                setDiscardState(null);
              }}
              className={`px-6 py-2 rounded font-bold transition-colors ${
                discardState.selectedToDiscard.length >=
                discardState.countToDiscard
                  ? "bg-red-600 hover:bg-red-500 text-white"
                  : "bg-red-900 border border-red-800 text-red-500 cursor-not-allowed"
              }`}
            >
              Descartar y Mover
            </button>
          </div>
        </div>
      )}

      {knockoutState && (
        <div className="fixed inset-0 bg-black/80 z-[100] flex flex-col items-center justify-center p-6 backdrop-blur-sm">
          <h3 className="text-2xl font-black text-red-500 mb-2 drop-shadow-md">
            ¡DEBILITAR!
          </h3>
          <p className="text-gray-200 text-center mb-6 max-w-md">
            ¿Cuántos premios vale este Pokémon? Se restarán de los premios del
            jugador contrario.
          </p>

          <div className="flex gap-4 mb-8">
            {[1, 2, 3, 4].map((val) => (
              <button
                key={val}
                onClick={() => {
                  // Get current target pokemon to show full HP damage
                  const isBench = knockoutState.isBench;
                  const targetSlot = isBench
                    ? player.bench[knockoutState.index!]
                    : {
                        id: player.activePokemonId,
                        damage: player.activeDamage,
                        bonusHp: player.activeBonusHp,
                      };
                  const card = player.deck.find((c) => c.id === targetSlot.id);

                  if (card) {
                    if (isBench) {
                      update((prev) => {
                        const newBench = [...prev.bench];
                        newBench[knockoutState.index!] = {
                          ...newBench[knockoutState.index!],
                          damage: card.hp + (targetSlot.bonusHp || 0),
                        };
                        return { bench: newBench };
                      });
                    } else {
                      update((prev) => ({
                        activeDamage: card.hp + (targetSlot.bonusHp || 0),
                      }));
                    }

                    setTimeout(() => {
                      window.dispatchEvent(
                        new CustomEvent("doFaintSlot", {
                          detail: {
                            playerKey,
                            slot: isBench ? "bench" : "active",
                            benchIdx: knockoutState.index,
                          },
                        }),
                      );
                      /* global socket */
                      if (
                        typeof window !== "undefined" &&
                        (window as any).socket
                      ) {
                        (window as any).socket.emit("trigger-event", {
                          type: "doFaintSlot",
                          detail: {
                            playerKey,
                            slot: isBench ? "bench" : "active",
                            benchIdx: knockoutState.index,
                          },
                        });
                      }

                      // Update opponent prizes
                      updateOpponent((prevOpp) => ({
                        ...prevOpp,
                        prizes: Math.max(0, prevOpp.prizes - val),
                      }));

                      // After fade-out animation finishes (1500ms), clear the spot
                      setTimeout(() => {
                        if (isBench) {
                          update((prev) => {
                            const nb2 = [...prev.bench];
                            nb2[knockoutState.index!] = {
                              id: null,
                              damage: 0,
                              energies: [],
                            };
                            return { bench: nb2 };
                          });
                        } else {
                          update((prev) => ({
                            activePokemonId: null,
                            activeDamage: 0,
                            activeEnergies: [],
                            statuses: {
                              energy: true,
                              supporter: true,
                              retreat: true,
                            },
                          }));
                        }
                      }, 1500);
                    }, 3000);
                  }
                  setKnockoutState(null);
                }}
                className="w-16 h-16 rounded-full bg-red-900 border-2 border-red-500 text-white font-black text-2xl hover:bg-red-700 hover:scale-110 shadow-[0_0_15px_#ef444488] transition-all"
              >
                {val}
              </button>
            ))}
          </div>

          <button
            onClick={() => setKnockoutState(null)}
            className="px-6 py-2 rounded bg-gray-700 hover:bg-gray-600 text-white font-bold transition-colors"
          >
            Cancelar
          </button>
        </div>
      )}
    </div>
  );
}
