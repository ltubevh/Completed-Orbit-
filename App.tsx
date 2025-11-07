
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AppState, PlayState, VideoScript, AudioAssets, QuizQuestion, HistoryItem, YouTubeAssets } from './types';
import { generateVideoScript, generateAllAudio, generateYouTubeAssets, generateThumbnail } from './services/geminiService';
import { TopicInput } from './components/TopicInput';
import { Loader } from './components/Loader';
import { playAudio } from './utils/audioUtils';
import { IconBell, IconComment, IconLike, IconShare, IconSubscribe, IconCopy, IconDownload, IconTrash } from './constants';
import { useTypingEffect } from './hooks/useTypingEffect';
import { DigitalTimer } from './components/DigitalTimer';
import { ParticleSystem } from './components/ParticleSystem';
import { DynamicBackground } from './components/DynamicBackground';

const HISTORY_KEY = 'orbit-quiz-history';


// --- Sub-components for stages --- //

const GlitchText = ({ text, className }: { text: string; className?: string }) => {
  return (
    <div className={`relative ${className}`} data-text={text}>
      {text}
      <div className="absolute top-0 left-0 w-full h-full bg-transparent animate-glitch-1" data-text={text}></div>
      <div className="absolute top-0 left-0 w-full h-full bg-transparent animate-glitch-2" data-text={text}></div>
    </div>
  );
};

const IntroOutroScreen = ({ isIntro, part }: { isIntro: boolean, part: number }) => {
    const title = isIntro ? `PART ${part}` : "Thanks for Watching!";
    const subtitle = isIntro ? "Get ready for the challenge!" : "See you in the next video!";

    return (
        <div className="w-full h-full flex flex-col items-center justify-center text-white p-8 animate-fadeIn">
            <div className="flex flex-col items-center text-center">
                 <div className="w-64 h-64 md:w-80 md:h-80 rounded-full border-4 border-purple-500 flex items-center justify-center mb-8 bg-gray-900 shadow-lg shadow-purple-500/50">
                    <span className="font-orbitron text-8xl md:text-9xl font-bold glitch-logo animate-multicolor-glow">PRO</span>
                </div>
                <GlitchText text={title} className="text-5xl md:text-7xl font-orbitron font-bold mb-4" />
                <p className="text-xl md:text-2xl text-gray-300 mb-12">{subtitle}</p>
                <div className="flex space-x-4 md:space-x-8 text-purple-400">
                    <div className="flex flex-col items-center space-y-2 animate-bounce-slow">
                        <IconSubscribe className="w-10 h-10 md:w-14 md:h-14" />
                        <span className="font-bold">SUBSCRIBE</span>
                    </div>
                    <div className="flex flex-col items-center space-y-2 animate-bounce-slow" style={{animationDelay: '100ms'}}>
                        <IconBell className="w-10 h-10 md:w-14 md:h-14" />
                        <span className="font-bold">NOTIFY</span>
                    </div>
                    <div className="flex flex-col items-center space-y-2 animate-bounce-slow" style={{animationDelay: '200ms'}}>
                        <IconLike className="w-10 h-10 md:w-14 md:h-14" />
                        <span className="font-bold">LIKE</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

const MultiColorHighlightedText = ({ text }: { text: string }) => {
    const colorMap: { [key: string]: string } = {
        r: 'text-red-400',
        g: 'text-green-400',
        y: 'text-yellow-400',
        b: 'text-blue-400',
    };

    const parts = text.split(/(\*\*r\{.+?\}\*\*|\*\*g\{.+?\}\*\*|\*\*b\{.+?\}\*\*|\*\*y\{.+?\}\*\*)/g);

    return (
        <>
            {parts.map((part, i) => {
                if (!part) return null;
                const colorMatch = part.match(/^\*\*([rgyb])\{(.+?)\}\*\*$/);
                if (colorMatch) {
                    const [, colorKey, content] = colorMatch;
                    const className = colorMap[colorKey] || 'text-yellow-400';
                    return <span key={i} className={`${className} font-bold`}>{content}</span>;
                }
                return part;
            })}
        </>
    );
};

const QuestionDisplay = ({ question, timer, showAnswer, isExplaining, isShowingExample, isDisplaying, qNumber, userAnswer, onAnswerSelect }: { question: QuizQuestion; timer: number; showAnswer: boolean; isExplaining: boolean; isShowingExample: boolean; isDisplaying: boolean; qNumber: number; userAnswer: number | null | undefined; onAnswerSelect: (index: number) => void; }) => {
    const questionText = useTypingEffect(question.question, 30, !showAnswer && !isExplaining && !isShowingExample);
    const explanationText = useTypingEffect(question.explanation, 30, isExplaining);
    const exampleText = useTypingEffect(question.example, 30, isShowingExample);
    
    const isInteractive = isDisplaying && !showAnswer;

    return (
        <div className="w-full h-full flex flex-col items-center justify-center text-white p-8 animate-fadeIn">
            <div className="w-full max-w-6xl flex flex-col items-center h-full p-4">
                <div className="flex-grow w-full flex flex-col items-center justify-center relative">
                     <div className="absolute top-4 left-4 text-2xl font-orbitron text-gray-500">
                        Q{qNumber}/10
                    </div>
                    {isExplaining ? (
                         <div className="text-center">
                             <h3 className="text-2xl font-bold text-purple-400 mb-4">Explanation</h3>
                             <p className="text-3xl leading-relaxed"><MultiColorHighlightedText text={explanationText} /></p>
                         </div>
                    ) : isShowingExample ? (
                         <div className="text-center">
                             <h3 className="text-2xl font-bold text-teal-400 mb-4">Example</h3>
                             <p className="text-3xl leading-relaxed"><MultiColorHighlightedText text={exampleText} /></p>
                         </div>
                    ) : (
                        <>
                         <div className="absolute top-4 right-4">
                           {isDisplaying && <DigitalTimer timeLeft={timer} />}
                         </div>
                         <h2 className="text-4xl font-bold text-center mb-12 min-h-[100px]">
                           {questionText}
                         </h2>
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                            {question.options.map((option, index) => {
                                const isCorrect = index === question.correctAnswerIndex;
                                const isUserChoice = showAnswer && userAnswer === index;

                                const baseStyle = "border-2 rounded-lg p-6 text-2xl text-left transition-all duration-500 transform backdrop-blur-sm bg-black/30";
                                const hoverStyle = "hover:scale-105 hover:border-purple-400";
                                const cursorStyle = isInteractive ? "cursor-pointer" : "cursor-default";
                                let stateStyle = "border-gray-600";

                                if(showAnswer) {
                                    if(isCorrect) {
                                        stateStyle = "border-green-500 bg-green-500/20 scale-110 shadow-lg shadow-green-500/50";
                                    } else if (isUserChoice) {
                                        stateStyle = "border-red-500 bg-red-500/20 opacity-70";
                                    } else {
                                        stateStyle = "border-gray-700 bg-black/20 opacity-50";
                                    }
                                }
                                
                                return (
                                <div key={index} className={`${baseStyle} ${isInteractive ? hoverStyle : ''} ${stateStyle} ${cursorStyle}`} onClick={() => isInteractive && onAnswerSelect(index)}>
                                    <span className="font-orbitron font-bold mr-4 text-purple-400">{String.fromCharCode(65 + index)}:</span>
                                    <span>{option}</span>
                                    {showAnswer && isCorrect && <ParticleSystem type="diamond" active={true} count={30} />}
                                </div>
                                );
                            })}
                         </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}

const ResultsScreen = ({ score, total }: { score: number; total: number }) => {
    let feedback = '';
    let particleType: 'diamond' | 'star' | 'like' | null = null;
    if (score === 10) { feedback = 'PERFECT SCORE!'; particleType = 'diamond'; }
    else if (score >= 9) { feedback = 'EXCELLENT!'; particleType = 'star'; }
    else if (score >= 8) { feedback = 'GREAT JOB!'; particleType = 'like'; }
    else { feedback = 'GOOD EFFORT!'; }

    const formattedScore = score.toString().padStart(2, '0');

    return (
         <div className="w-full h-full flex flex-col items-center justify-center text-white p-8 animate-fadeIn">
            <div className="relative text-center">
                 {particleType && <ParticleSystem type={particleType} active={true} count={100} />}
                 <GlitchText text="RESULTS" className="text-6xl font-orbitron mb-8"/>
                 <p className="text-9xl font-orbitron font-black mb-4">
                    <span className="font-roboto">{formattedScore}</span>
                    <span className="mx-2">/</span>
                    <span className="font-roboto">{total}</span>
                 </p>
                 <p className="text-5xl font-bold text-purple-400 animate-pulse">{feedback}</p>
                 <p className="text-xl text-gray-300 mt-8">Let us know your score in the comments!</p>
            </div>
         </div>
    );
};

const HomeworkScreen = ({ homework }: { homework: string }) => {
    const typedHomework = useTypingEffect(homework, 40, true);
    return (
        <div className="w-full h-full flex flex-col items-center justify-center text-white p-8 animate-fadeIn">
            <div className="text-center">
                <h2 className="text-5xl font-orbitron font-bold mb-8">HOMEWORK</h2>
                <p className="text-3xl max-w-4xl leading-normal">{typedHomework}</p>
                <p className="text-xl text-gray-400 mt-8">Post your answer in the comments below!</p>
            </div>
        </div>
    );
};

const VideoInfoScreen = ({ item, onBack }: { item: HistoryItem, onBack: () => void }) => {
    const [metadata, setMetadata] = useState<Omit<YouTubeAssets, 'thumbnail'> | null>(null);
    const [thumbnails, setThumbnails] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [generatingMore, setGeneratingMore] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [copiedStates, setCopiedStates] = useState<Record<string, boolean>>({});

    useEffect(() => {
        const fetchAssets = async () => {
            try {
                setLoading(true);
                setError(null);
                const [meta, initialThumbnail] = await Promise.all([
                    generateYouTubeAssets(item.script),
                    generateThumbnail(item.script),
                ]);
                setMetadata(meta);
                setThumbnails([initialThumbnail]);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to generate assets.');
            } finally {
                setLoading(false);
            }
        };
        fetchAssets();
    }, [item]);

    const handleGenerateMore = async () => {
        setGeneratingMore(true);
        try {
            const newThumbnail = await generateThumbnail(item.script);
            setThumbnails(prev => [...prev, newThumbnail]);
        } catch (err) {
            console.error("Failed to generate another thumbnail", err);
        } finally {
            setGeneratingMore(false);
        }
    };
    
    const handleCopy = (text: string, id: string) => {
        navigator.clipboard.writeText(text);
        setCopiedStates(prev => ({ ...prev, [id]: true }));
        setTimeout(() => {
            setCopiedStates(prev => ({ ...prev, [id]: false }));
        }, 2000);
    };

    const handleDownload = (base64Image: string, filename: string) => {
        const link = document.createElement('a');
        link.href = `data:image/png;base64,${base64Image}`;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const renderAssetSection = (title: string, content: string[], type: string) => (
        <div className="mb-8">
            <h3 className="text-2xl font-orbitron text-purple-400 mb-4">{title}</h3>
            {content.map((text, index) => (
                <div key={`${type}-${index}`} className="group relative bg-gray-800 p-4 rounded-lg mb-3">
                    <p className="text-gray-300 whitespace-pre-wrap">{text}</p>
                    <button 
                        onClick={() => handleCopy(text, `${type}-${index}`)}
                        className="absolute top-2 right-2 p-2 bg-gray-700 rounded-md opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                        aria-label={`Copy ${type}`}
                    >
                        {copiedStates[`${type}-${index}`] ? <span className="text-green-400 text-xs">Copied!</span> : <IconCopy className="w-5 h-5" />}
                    </button>
                </div>
            ))}
        </div>
    );
    
    return (
        <div className="w-full h-full text-white p-8 overflow-y-auto bg-black/80 backdrop-blur-sm">
            <div className="max-w-7xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <h1 className="text-4xl font-orbitron">Video Assets: <span className="text-purple-400">{item.script.topic} - Part {item.script.part}</span></h1>
                    <button onClick={onBack} className="px-6 py-2 bg-purple-600 rounded-lg hover:bg-purple-700">Back to History</button>
                </div>

                {loading && <Loader status="Generating YouTube assets..." />}
                {error && <div className="text-red-500 text-center p-4 bg-red-900/50 rounded-lg">{error}</div>}
                
                {metadata && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div>
                            {renderAssetSection('Titles', metadata.titles, 'title')}
                            {renderAssetSection('Descriptions', metadata.descriptions, 'description')}
                            <div className="mb-8">
                                <h3 className="text-2xl font-orbitron text-purple-400 mb-4">Tags</h3>
                                <div className="group relative bg-gray-800 p-4 rounded-lg">
                                    <p className="text-gray-300">{metadata.tags.join(', ')}</p>
                                     <button 
                                        onClick={() => handleCopy(metadata.tags.join(', '), 'tags')}
                                        className="absolute top-2 right-2 p-2 bg-gray-700 rounded-md opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                                        aria-label="Copy tags"
                                    >
                                        {copiedStates['tags'] ? <span className="text-green-400 text-xs">Copied!</span> : <IconCopy className="w-5 h-5" />}
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div>
                             <div className="flex justify-between items-center mb-4">
                                <h3 className="text-2xl font-orbitron text-purple-400">Thumbnails</h3>
                                <button onClick={handleGenerateMore} disabled={generatingMore} className="px-4 py-2 text-sm bg-purple-600 rounded-lg hover:bg-purple-700 disabled:bg-gray-600">
                                    {generatingMore ? 'Generating...' : 'Generate Another'}
                                </button>
                             </div>
                            <div className="space-y-4">
                                {thumbnails.map((thumb, index) => (
                                    <div key={index} className="relative group">
                                        <img src={`data:image/png;base64,${thumb}`} alt={`Generated Thumbnail ${index + 1}`} className="rounded-lg w-full aspect-video object-cover border-2 border-gray-700" />
                                        <div 
                                            className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            <button 
                                                onClick={() => handleDownload(thumb, `thumbnail_part_${item.script.part}_${index + 1}.png`)}
                                                className="p-4 bg-gray-900/70 rounded-full text-white hover:bg-purple-700/70"
                                                aria-label="Download thumbnail"
                                            >
                                                <IconDownload className="w-10 h-10" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

const HistoryScreen = ({ history, onPlay, onBack, onContinue, onDeletePart }: { history: Record<string, HistoryItem[]>, onPlay: (topic: string, startIndex: number) => void, onBack: () => void, onContinue: (topic: string) => void, onDeletePart: (topic: string, index: number) => void; }) => {
    const [infoItem, setInfoItem] = useState<HistoryItem | null>(null);
    const topics = Object.keys(history);

    if (infoItem) {
        return <VideoInfoScreen item={infoItem} onBack={() => setInfoItem(null)} />;
    }

    return (
        <div className="w-full h-full text-white p-8 overflow-y-auto bg-black/80 backdrop-blur-sm">
            <div className="max-w-4xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <h1 className="text-5xl font-orbitron">History</h1>
                    <button onClick={onBack} className="px-6 py-2 bg-purple-600 rounded-lg hover:bg-purple-700">Back</button>
                </div>
                {topics.length === 0 ? (
                    <p className="text-center text-gray-400 text-xl">No videos generated yet.</p>
                ) : (
                    <div className="space-y-6">
                        {topics.map(topic => (
                            <div key={topic} className="bg-gray-900/80 p-6 rounded-lg">
                                <h2 className="text-3xl font-bold mb-4">{topic}</h2>
                                <div className="space-y-2 mb-4">
                                    {history[topic].map((item, index) => (
                                        <div key={index} className="flex items-center justify-between bg-gray-800 hover:bg-gray-700 rounded transition-colors group">
                                            <button onClick={() => onPlay(topic, index)} className="text-left flex-grow p-3">
                                                Part {item.script.part}
                                            </button>
                                            <div className="flex items-center opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                                                <button onClick={() => setInfoItem(item)} className="ml-4 px-3 py-1 text-sm bg-purple-700 hover:bg-purple-600 rounded">
                                                    Info
                                                </button>
                                                 <button onClick={() => onDeletePart(topic, index)} className="ml-2 mr-2 p-2 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-full" aria-label={`Delete Part ${item.script.part}`}>
                                                    <IconTrash className="w-5 h-5"/>
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <button onClick={() => onContinue(topic)} className="w-full p-3 bg-purple-600 hover:bg-purple-700 rounded font-bold">
                                    Continue Series (Generate Part {history[topic].length + 1})
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};


const App: React.FC = () => {
    const [appState, setAppState] = useState<AppState>(AppState.IDLE);
    const [playState, setPlayState] = useState<PlayState>(PlayState.INTRO);

    const [error, setError] = useState<string | null>(null);
    const [loaderStatus, setLoaderStatus] = useState('');
    
    const [history, setHistory] = useState<Record<string, HistoryItem[]>>({});
    const [playlist, setPlaylist] = useState<HistoryItem[]>([]);
    const [currentPartIndex, setCurrentPartIndex] = useState(0);
    const [currentAudioAssets, setCurrentAudioAssets] = useState<AudioAssets | null>(null);


    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [userAnswers, setUserAnswers] = useState<(number | null)[]>([]);
    const [score, setScore] = useState(0);

    const [showAnswer, setShowAnswer] = useState(false);
    const [timer, setTimer] = useState(0);
    const timerIntervalRef = useRef<number | null>(null);
    
    const isGenerating = useRef(false);
    const generationQueue = useRef<string[]>([]);

    const audioContextRef = useRef<AudioContext | null>(null);
    const currentAudioSourceRef = useRef<AudioBufferSourceNode | null>(null);
    
    const currentPart = playlist[currentPartIndex];
    const currentQuestion = currentPart?.script.questions[currentQuestionIndex];
    
    // --- History & Generation Management --- //
    useEffect(() => {
        try {
            const savedHistoryJSON = localStorage.getItem(HISTORY_KEY);
            if (savedHistoryJSON) {
                const loadedHistory = JSON.parse(savedHistoryJSON);
                
                // One-time migration/cleanup step to remove audio from old history items
                let needsUpdate = false;
                for (const topic in loadedHistory) {
                    if (Array.isArray(loadedHistory[topic])) {
                        loadedHistory[topic].forEach((item: any) => {
                            if (item && typeof item === 'object' && item.hasOwnProperty('audio')) {
                                delete item.audio;
                                needsUpdate = true;
                            }
                        });
                    }
                }

                setHistory(loadedHistory);

                if (needsUpdate) {
                    localStorage.setItem(HISTORY_KEY, JSON.stringify(loadedHistory));
                    console.log("Cleaned up audio from localStorage history to free up space.");
                }
            }
        } catch (e) {
            console.error("Failed to load or clean history from localStorage. Clearing it.", e);
            localStorage.removeItem(HISTORY_KEY);
        }
    }, []);

    const saveHistory = useCallback((newHistory: Record<string, HistoryItem[]>) => {
        setHistory(newHistory);
        localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
    }, []);

    const handleDeletePart = useCallback((topic: string, partIndex: number) => {
        const partNumber = history[topic]?.[partIndex]?.script.part;
        if (!partNumber) return;

        if (window.confirm(`Are you sure you want to delete Part ${partNumber} of "${topic}"? This cannot be undone.`)) {
            const newHistory = JSON.parse(JSON.stringify(history)); // Deep copy
            newHistory[topic].splice(partIndex, 1);
            if (newHistory[topic].length === 0) {
                delete newHistory[topic];
            }
            saveHistory(newHistory);
        }
    }, [history, saveHistory]);
    
    const processGenerationQueue = useCallback(async () => {
        if (isGenerating.current || generationQueue.current.length === 0) return;

        isGenerating.current = true;
        const topic = generationQueue.current.shift();
        if (!topic) {
            isGenerating.current = false;
            return;
        }

        try {
            const existingParts = history[topic] || [];
            const nextPartNum = existingParts.length + 1;
            const prevQuestions = existingParts.flatMap(item => item.script.questions.map(q => q.question));

            const script = await generateVideoScript(topic, nextPartNum, prevQuestions);
            
            const newItem = { script };
            const updatedHistory = { ...history, [topic]: [...existingParts, newItem] };
            saveHistory(updatedHistory);

        } catch (err) {
            console.error("Background generation failed:", err);
        } finally {
            isGenerating.current = false;
            processGenerationQueue();
        }
    }, [history, saveHistory]);

    const startGeneration = useCallback(async (topic: string) => {
        if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        setAppState(AppState.GENERATING);
        setError(null);
        
        isGenerating.current = true;
        try {
            const existingParts = history[topic] || [];
            const nextPartNum = existingParts.length + 1;
            const prevQuestions = existingParts.flatMap(item => item.script.questions.map(q => q.question));

            setLoaderStatus(`Generating script for ${topic} - Part ${nextPartNum}...`);
            const script = await generateVideoScript(topic, nextPartNum, prevQuestions);
            
            setLoaderStatus(`Generating audio for ${topic} - Part ${nextPartNum}...`);
            const audio = await generateAllAudio(script, setLoaderStatus);
            
            const newItem = { script }; // No audio in history item
            const updatedHistory = { ...history, [topic]: [...existingParts, newItem] };
            saveHistory(updatedHistory);
            
            setPlaylist([newItem]);
            setCurrentPartIndex(0);
            setCurrentAudioAssets(audio);
            resetForNewPart();
            setAppState(AppState.PLAYING);
            setPlayState(PlayState.INTRO);
            
            if (!generationQueue.current.includes(topic)) generationQueue.current.push(topic);

        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
            setAppState(AppState.ERROR);
        } finally {
            isGenerating.current = false;
            processGenerationQueue();
        }
    }, [history, processGenerationQueue, saveHistory]);

    const handleGenerateOrContinue = (topic: string) => {
        const existingParts = history[topic] || [];
        if (existingParts.length > 0) {
            playFromHistory(topic, 0);
        } else {
            startGeneration(topic);
        }
    };
    
    const loadAndPlayPart = async (item: HistoryItem) => {
        if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        }

        // Always generate audio on demand for playback from history.
        setAppState(AppState.GENERATING);
        setLoaderStatus(`Generating audio for Part ${item.script.part}...`);
        try {
            const audio = await generateAllAudio(item.script, (status) => {
                setLoaderStatus(`Part ${item.script.part}: ${status}`);
            });
            setCurrentAudioAssets(audio);

            resetForNewPart();
            setAppState(AppState.PLAYING);
            setPlayState(PlayState.INTRO);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load or generate audio.');
            setAppState(AppState.ERROR);
        }
    };

    const playFromHistory = (topic: string, startIndex: number) => {
        const partsToPlay = history[topic];
        if (partsToPlay && partsToPlay.length > 0) {
            setPlaylist(partsToPlay);
            setCurrentPartIndex(startIndex);
            loadAndPlayPart(partsToPlay[startIndex]);
            
            if (startIndex === partsToPlay.length - 1) {
                 if (!generationQueue.current.includes(topic)) generationQueue.current.push(topic);
                 processGenerationQueue();
            }
        }
    };

    // --- Audio & State Machine --- //

    const cleanupAudio = useCallback(() => {
        if (currentAudioSourceRef.current) {
            currentAudioSourceRef.current.onended = null;
            currentAudioSourceRef.current.stop();
            currentAudioSourceRef.current = null;
        }
    }, []);

    const play = useCallback((base64: string, onEnd: () => void) => {
        if (!audioContextRef.current) return;
        cleanupAudio();
        playAudio(base64, audioContextRef.current, onEnd).then(source => {
            currentAudioSourceRef.current = source;
        }).catch(() => onEnd());
    }, [cleanupAudio]);
    
    const startTimer = (duration: number) => {
        setTimer(duration);
        if(timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = window.setInterval(() => {
            setTimer(prev => {
                if(prev <= 1) {
                    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
                    setPlayState(PlayState.ANSWER_REVEAL);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    };

    const handleAnswerSelect = (selectedIndex: number) => {
        if (showAnswer) return;

        if (timerIntervalRef.current) {
            clearInterval(timerIntervalRef.current);
            timerIntervalRef.current = null;
        }

        setUserAnswers(prev => {
            const newAnswers = [...prev];
            newAnswers[currentQuestionIndex] = selectedIndex;
            return newAnswers;
        });

        setPlayState(PlayState.ANSWER_REVEAL);
    };

    const resetForNewPart = () => {
        setCurrentQuestionIndex(0);
        setUserAnswers([]);
        setScore(0);
        setShowAnswer(false);
        cleanupAudio();
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    }
    
    useEffect(() => {
        if (appState !== AppState.PLAYING || !currentPart || !currentAudioAssets) return;

        const { script } = currentPart;
        const audio = currentAudioAssets;

        let cleanupTimer: number | null = null;

        if (playState === PlayState.INTRO) {
            play(audio.intro, () => setPlayState(PlayState.QUESTION_INTRO));
        } else if (playState === PlayState.QUESTION_INTRO) {
            setShowAnswer(false);
            if(currentQuestionIndex >= script.questions.length) {
                // Calculate score based on userAnswers
                const finalScore = userAnswers.reduce((acc, answer, index) => {
                    if (answer === script.questions[index].correctAnswerIndex) {
                        return acc + 1;
                    }
                    return acc;
                }, 0);
                setScore(finalScore);
                setPlayState(PlayState.RESULTS);
            } else {
                play(audio.questionIntros[currentQuestionIndex], () => setPlayState(PlayState.QUESTION_AUDIO));
            }
        } else if (playState === PlayState.QUESTION_AUDIO && currentQuestion) {
             const playAllOptions = (index = 0) => {
                if (index >= currentQuestion.options.length) {
                    setPlayState(PlayState.QUESTION_DISPLAY);
                    return;
                }
                play(audio.options[currentQuestionIndex][index], () => playAllOptions(index + 1));
            };
            play(audio.questions[currentQuestionIndex], () => playAllOptions());
        }
        else if (playState === PlayState.QUESTION_DISPLAY && currentQuestion) {
            startTimer(currentQuestion.time);
        } else if (playState === PlayState.ANSWER_REVEAL && currentQuestion) {
            if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
            setShowAnswer(true);
            const answerAudio = audio.options[currentQuestionIndex][currentQuestion.correctAnswerIndex];
            play(audio.answerIntros[currentQuestionIndex], () => {
                play(answerAudio, () => setPlayState(PlayState.EXPLANATION));
            });
        } else if (playState === PlayState.EXPLANATION) {
            play(audio.explanationIntros[currentQuestionIndex], () => {
                play(audio.explanations[currentQuestionIndex], () => {
                     setPlayState(PlayState.EXAMPLE);
                });
            });
        } else if (playState === PlayState.EXAMPLE) {
            if (currentQuestion && currentQuestion.example && audio.examples[currentQuestionIndex]) {
                play(audio.exampleIntros[currentQuestionIndex], () => {
                    play(audio.examples[currentQuestionIndex], () => {
                        setCurrentQuestionIndex(prev => prev + 1);
                        setPlayState(PlayState.QUESTION_INTRO);
                    });
                });
            } else {
                setCurrentQuestionIndex(prev => prev + 1);
                setPlayState(PlayState.QUESTION_INTRO);
            }
        } else if (playState === PlayState.RESULTS) {
            let feedbackAudio;
            if (score === 10) feedbackAudio = audio.resultsFeedback.score_10;
            else if (score === 9) feedbackAudio = audio.resultsFeedback.score_9;
            else if (score === 8) feedbackAudio = audio.resultsFeedback.score_8;
            else if (score === 7) feedbackAudio = audio.resultsFeedback.score_7;
            else if (score === 6) feedbackAudio = audio.resultsFeedback.score_6;
            else if (score === 5) feedbackAudio = audio.resultsFeedback.score_5;
            else feedbackAudio = audio.resultsFeedback.score_4_and_below;
            play(feedbackAudio, () => setPlayState(PlayState.HOMEWORK));
        } else if (playState === PlayState.HOMEWORK) {
            play(audio.homework, () => setPlayState(PlayState.OUTRO));
        } else if (playState === PlayState.OUTRO) {
            play(audio.outro, () => setPlayState(PlayState.PART_TRANSITION));
        } else if (playState === PlayState.PART_TRANSITION) {
            const playNextPart = () => {
                const topic = currentPart.script.topic;
                const currentPartNumber = currentPart.script.part;
                const nextPartInHistory = history[topic]?.find(p => p.script.part === currentPartNumber + 1);

                if (nextPartInHistory) {
                    const playlistHasNextPart = playlist.some(p => p.script.part === currentPartNumber + 1);
                    if (!playlistHasNextPart) {
                        setPlaylist(prev => [...prev, nextPartInHistory]);
                    }
                    setCurrentPartIndex(prev => prev + 1);
                    loadAndPlayPart(nextPartInHistory);
                } else {
                    setAppState(AppState.IDLE);
                }
            };
            
            if (currentPartIndex < playlist.length - 1) {
                 cleanupTimer = window.setTimeout(() => {
                    setCurrentPartIndex(prev => prev + 1);
                    loadAndPlayPart(playlist[currentPartIndex + 1]);
                }, 3000);
            } else {
                cleanupTimer = window.setTimeout(playNextPart, 3000);
            }
        }
        
        return () => {
           if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
           if (cleanupTimer) clearTimeout(cleanupTimer);
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [appState, playState, currentPart, currentQuestionIndex, currentAudioAssets, history, playlist]);


    // --- Render Logic --- //
    const renderContent = () => {
        switch (appState) {
            case AppState.IDLE:
                return <TopicInput onGenerate={handleGenerateOrContinue} onShowHistory={() => setAppState(AppState.HISTORY)} isLoading={isGenerating.current} />;
            case AppState.HISTORY:
                return <HistoryScreen history={history} onPlay={playFromHistory} onBack={() => setAppState(AppState.IDLE)} onContinue={startGeneration} onDeletePart={handleDeletePart} />;
            case AppState.GENERATING:
                return <Loader status={loaderStatus} />;
            case AppState.ERROR:
                return (
                    <div className="w-full h-full flex flex-col items-center justify-center text-white p-8 animate-fadeIn">
                        <h2 className="text-4xl text-red-500 font-orbitron mb-4">Generation Failed</h2>
                        <p className="text-lg mb-6 max-w-2xl">{error}</p>
                        <button onClick={() => setAppState(AppState.IDLE)} className="px-6 py-2 bg-purple-600 rounded-lg hover:bg-purple-700">Go Home</button>
                    </div>
                );
            case AppState.PLAYING:
                if (!currentPart) return null;
                if (playState === PlayState.PART_TRANSITION) return <div className="w-full h-full bg-black/50 flex items-center justify-center"><Loader status={`Loading Part ${currentPart.script.part + 1}...`} /></div>;

                switch (playState) {
                    case PlayState.INTRO:
                    case PlayState.OUTRO:
                        return <IntroOutroScreen isIntro={playState === PlayState.INTRO} part={currentPart.script.part} />;
                    case PlayState.QUESTION_INTRO:
                        return <div className="w-full h-full flex flex-col items-center justify-center text-white p-8 animate-fadeIn"><h2 className="text-4xl font-bold animate-pulse">Get Ready...</h2></div>;
                    case PlayState.QUESTION_AUDIO:
                    case PlayState.QUESTION_DISPLAY:
                    case PlayState.ANSWER_REVEAL:
                    case PlayState.EXPLANATION:
                    case PlayState.EXAMPLE:
                         if (!currentQuestion) return null;
                         return <QuestionDisplay question={currentQuestion} timer={timer} showAnswer={showAnswer} isExplaining={playState === PlayState.EXPLANATION} isShowingExample={playState === PlayState.EXAMPLE} isDisplaying={playState === PlayState.QUESTION_DISPLAY} qNumber={currentQuestionIndex + 1} userAnswer={userAnswers[currentQuestionIndex]} onAnswerSelect={handleAnswerSelect} />;
                    case PlayState.RESULTS:
                        return <ResultsScreen score={score} total={currentPart.script.questions.length || 10} />;
                    case PlayState.HOMEWORK:
                        return <HomeworkScreen homework={currentPart.script.homework} />;
                    default:
                        return null;
                }
        }
    };

    return (
        <main className="h-screen w-screen bg-gray-900 text-white overflow-hidden">
            <DynamicBackground />
            <div className="relative w-full h-full z-10">
                {renderContent()}
            </div>
             <div className="absolute bottom-4 right-4 text-xs text-gray-600 font-roboto">
                Orbit: AI YouTube Quiz Video Generator
            </div>
             <div className="absolute bottom-4 left-4 flex items-center space-x-2 text-gray-600">
                <span className="font-orbitron text-lg">PRO</span>
                <div className="flex space-x-1">
                    <IconLike className="w-4 h-4" />
                    <IconComment className="w-4 h-4" />
                    <IconShare className="w-4 h-4" />
                </div>
            </div>
        </main>
    );
};

export default App;