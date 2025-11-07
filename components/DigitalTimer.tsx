import React from 'react';

interface DigitalTimerProps {
  timeLeft: number;
}

export const DigitalTimer: React.FC<DigitalTimerProps> = ({ timeLeft }) => {
  const minutes = Math.floor(timeLeft / 60).toString().padStart(2, '0');
  const seconds = (timeLeft % 60).toString().padStart(2, '0');

  let colorClass = 'text-green-400';
  if (timeLeft <= 5) colorClass = 'text-red-500';
  else if (timeLeft <= 10) colorClass = 'text-yellow-400';

  return (
    <div className={`p-4 bg-gray-900/50 rounded-lg border-2 border-gray-700`}>
        <span className={`text-5xl font-orbitron font-bold ${colorClass}`}>
            {minutes}:{seconds}
        </span>
    </div>
  );
};
