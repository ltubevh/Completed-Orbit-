
import React from 'react';

interface LoaderProps {
  status: string;
}

export const Loader: React.FC<LoaderProps> = ({ status }) => {
  return (
    <div className="flex flex-col items-center justify-center h-full text-white text-center p-4">
      <div className="w-24 h-24 border-8 border-t-purple-500 border-gray-700 rounded-full animate-spin mb-6"></div>
      <h2 className="text-3xl font-orbitron font-bold mb-2">Generating Video...</h2>
      <p className="text-lg text-gray-400">{status}</p>
    </div>
  );
};
