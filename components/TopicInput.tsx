
import React, { useState } from 'react';

interface TopicInputProps {
  onGenerate: (topic: string) => void;
  onShowHistory: () => void;
  isLoading: boolean;
}

export const TopicInput: React.FC<TopicInputProps> = ({ onGenerate, onShowHistory, isLoading }) => {
  const [topic, setTopic] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (topic.trim() && !isLoading) {
      onGenerate(topic.trim());
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-full w-full max-w-2xl mx-auto p-4 text-center">
      <h1 className="text-5xl md:text-7xl font-bold font-orbitron mb-4 text-white animate-pulse">ORBIT</h1>
      <p className="text-lg md:text-xl text-gray-300 mb-8">AI-Powered Video Generator for the 'Pro' YouTube Channel</p>
      <form onSubmit={handleSubmit} className="w-full">
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Enter quiz topic (e.g., 'The Solar System')"
          className="w-full px-6 py-4 text-lg text-white bg-gray-800 border-2 border-purple-500 rounded-full focus:outline-none focus:ring-4 focus:ring-purple-400 focus:border-purple-400 transition-all duration-300"
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={isLoading || !topic.trim()}
          className="mt-6 w-full px-8 py-4 text-xl font-bold text-white bg-purple-600 rounded-full hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105"
        >
          {isLoading ? 'Generating...' : 'Generate or Continue Series'}
        </button>
      </form>
       <button
          onClick={onShowHistory}
          disabled={isLoading}
          className="mt-4 text-purple-400 hover:text-purple-300 disabled:text-gray-500 transition-colors"
        >
          View Generation History
        </button>
    </div>
  );
};
