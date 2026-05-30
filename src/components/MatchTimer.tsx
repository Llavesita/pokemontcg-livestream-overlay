import { useEffect, useState } from 'react';
import { GameState } from '../types';

export function MatchTimer({ matchInfo }: { matchInfo: GameState['matchInfo'] }) {
  const [displayTime, setDisplayTime] = useState(matchInfo.timer);

  useEffect(() => {
    if (!matchInfo.timerRunning || matchInfo.timerUpdatedAt === undefined || matchInfo.timerSeconds === undefined) {
      setDisplayTime(matchInfo.timer);
      return;
    }

    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - matchInfo.timerUpdatedAt!) / 1000);
      const remaining = Math.max(0, matchInfo.timerSeconds! - elapsed);
      const mins = Math.floor(remaining / 60);
      const secs = remaining % 60;
      setDisplayTime(`${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
    }, 500);

    return () => clearInterval(interval);
  }, [matchInfo]);

  return <>{displayTime}</>;
}
