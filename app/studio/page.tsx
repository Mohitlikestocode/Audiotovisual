'use client';

import { useState, useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Upload, Type, Image as ImageIcon, Download, Settings, Play, Pause, ChevronLeft, Plus, Wand2 } from 'lucide-react';
import Link from 'next/link';

// Dynamically import EditorCanvas to avoid SSR issues with Konva
const EditorCanvas = dynamic(() => import('../../components/canvas/EditorCanvas'), {
    ssr: false,
    loading: () => <div className="text-gray-500">Loading Canvas...</div>
});

const DEFAULT_ELEMENTS = [
    {
        id: 'title-1',
        type: 'text',
        text: 'VOICEVISTA',
        x: 400,
        y: 200,
        fontSize: 60,
        fontFamily: 'Space Grotesk',
        fill: '#ffffff',
        align: 'center',
        width: 400
    },
    {
        id: 'subtitle-1',
        type: 'text',
        text: 'Double click to edit',
        x: 400,
        y: 280,
        fontSize: 24,
        fontFamily: 'Inter',
        fill: '#cccccc',
        align: 'center',
        width: 300
    }
];

export default function StudioPage() {
    /* State */
    const [activeTab, setActiveTab] = useState('text');
    const [isPlaying, setIsPlaying] = useState(false);
    const [elements, setElements] = useState<any[]>(DEFAULT_ELEMENTS);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
    const [audioUrl, setAudioUrl] = useState<string | null>(null);
    const [isExporting, setIsExporting] = useState(false);
    const [exportProgress, setExportProgress] = useState(0);
    const [isProcessing, setIsProcessing] = useState(false);
    const [processingProgress, setProcessingProgress] = useState(0);
    const [audioDuration, setAudioDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    
    // Undo/Redo state
    const [history, setHistory] = useState<any[][]>([DEFAULT_ELEMENTS]);
    const [historyIndex, setHistoryIndex] = useState(0);
    
    // Text editing state
    const [selectedFont, setSelectedFont] = useState('Space Grotesk');
    const [selectedColor, setSelectedColor] = useState('#ffffff');
    const [selectedFontSize, setSelectedFontSize] = useState(24);

    /* Refs */
    const stageRef = useCallback((node: any) => {
        setStageNode(node);
    }, []);
    const [stageNode, setStageNode] = useState<any>(null);
    const audioRef = useCallback((node: HTMLAudioElement | null) => {
        if (node && audioUrl) {
            node.crossOrigin = 'anonymous';
            node.src = audioUrl;
            node.preload = 'auto';
            node.load();
            
            const checkDuration = () => {
                if (node.duration && isFinite(node.duration) && node.duration > 0) {
                    console.log('✓ Duration:', node.duration, 's');
                    setAudioDuration(node.duration);
                    return true;
                }
                return false;
            };
            
            if (!checkDuration()) {
                setTimeout(checkDuration, 100);
                setTimeout(checkDuration, 300);
                setTimeout(checkDuration, 500);
                setTimeout(checkDuration, 1000);
                setTimeout(checkDuration, 2000);
            }
        }
        setAudioElement(node);
    }, [audioUrl]);
    const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);

    /* Actions */
    useEffect(() => {
        if (audioElement && audioUrl) {
            const handleMetadata = () => {
                const duration = audioElement.duration;
                if (duration && isFinite(duration) && duration > 0) {
                    console.log('Duration loaded:', duration);
                    setAudioDuration(duration);
                }
            };
            
            // Try immediately
            if (audioElement.duration && isFinite(audioElement.duration) && audioElement.duration > 0) {
                setAudioDuration(audioElement.duration);
            } else {
                // Add listeners for async loading
                audioElement.addEventListener('loadedmetadata', handleMetadata);
                audioElement.addEventListener('durationchange', handleMetadata);
                audioElement.addEventListener('canplay', handleMetadata);
                
                return () => {
                    audioElement.removeEventListener('loadedmetadata', handleMetadata);
                    audioElement.removeEventListener('durationchange', handleMetadata);
                    audioElement.removeEventListener('canplay', handleMetadata);
                };
            }
        }
    }, [audioElement, audioUrl]);
    
    /* Undo/Redo Actions */
    const updateElements = (newElements: any[]) => {
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(newElements);
        setHistory(newHistory);
        setHistoryIndex(newHistory.length - 1);
        setElements(newElements);
    };
    
    const handleUndo = () => {
        if (historyIndex > 0) {
            const newIndex = historyIndex - 1;
            setHistoryIndex(newIndex);
            setElements(history[newIndex]);
        }
    };
    
    const handleRedo = () => {
        if (historyIndex < history.length - 1) {
            const newIndex = historyIndex + 1;
            setHistoryIndex(newIndex);
            setElements(history[newIndex]);
        }
    };
    const addText = (text: string, fontSize: number) => {
        const newId = `text-${Date.now()}`;
        const newElement = {
            id: newId,
            type: 'text',
            text,
            x: 400,
            y: 225,
            fontSize,
            fontFamily: selectedFont,
            fill: selectedColor,
            width: 200
        };
        updateElements([...elements, newElement]);
        setSelectedId(newId);
    };

    const addImage = (imageUrl: string, width?: number, height?: number) => {
        const newId = `image-${Date.now()}`;
        // If dimensions not provided, use original or default
        const w = width || 200;
        const h = height || 150;
        
        const newElement = {
            id: newId,
            type: 'image',
            src: imageUrl,
            x: 300,
            y: 150,
            width: w,
            height: h
        };
        updateElements([...elements, newElement]);
        setSelectedId(newId);
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !file.type.startsWith('image/')) return;
        
        // Get original image dimensions
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const imageUrl = event.target?.result as string;
                // Preserve original aspect ratio but scale down if too large
                let width = img.naturalWidth;
                let height = img.naturalHeight;
                const maxWidth = 400;
                const maxHeight = 300;
                
                if (width > maxWidth || height > maxHeight) {
                    const aspectRatio = width / height;
                    if (width > maxWidth) {
                        width = maxWidth;
                        height = width / aspectRatio;
                    }
                    if (height > maxHeight) {
                        height = maxHeight;
                        width = height * aspectRatio;
                    }
                }
                addImage(imageUrl, width, height);
            };
            img.src = event.target?.result as string;
        };
        reader.readAsDataURL(file);
    };

    const handleTextEdit = (id: string, newText: string) => {
        const nextElements = elements.map((el) => {
            if (el.id === id) {
                return { ...el, text: newText };
            }
            return el;
        });
        updateElements(nextElements);
    };
    
    const updateSelectedElementProperty = (property: string, value: any) => {
        if (!selectedId) {
            console.warn('No element selected');
            return;
        }
        const nextElements = elements.map((el) => {
            if (el.id === selectedId) {
                console.log('Updating element', selectedId, 'property:', property, 'value:', value);
                return { ...el, [property]: value };
            }
            return el;
        });
        updateElements(nextElements);
    };
    
    const addVisualizer = () => {
        const newId = `visualizer-${Date.now()}`;
        const newElement = {
            id: newId,
            type: 'visualizer',
            x: 100,
            y: 100,
            width: 600,
            height: 100,
            barCount: 40,
            color: '#8b5cf6',
            audioUrl: audioUrl
        };
        updateElements([...elements, newElement]);
        setSelectedId(newId);
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsProcessing(true);
        setProcessingProgress(0);

        try {
            if (file.type.startsWith('video/')) {
                // Extract audio
                const blob = await import('@/lib/video-processing').then(m => 
                    m.VideoProcessingService.extractAudio(file, (pct) => setProcessingProgress(pct))
                );
                setAudioBlob(blob);
                const url = URL.createObjectURL(blob);
                setAudioUrl(url);
                setActiveTab('text'); // Move to text tab
            } else if (file.type.startsWith('audio/')) {
                setAudioBlob(file);
                const url = URL.createObjectURL(file);
                setAudioUrl(url);
                setActiveTab('text');
                setProcessingProgress(100);
            }
        } catch (error) {
            console.error('Error processing file:', error);
            alert('Failed to process file. Please try again.');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleExport = async () => {
        if (!audioBlob || !stageNode) {
            alert('Please load audio and design your canvas first');
            return;
        }

        setIsExporting(true);
        setExportProgress(0);

        try {
            console.log('=== STARTING EXPORT ===');
            console.log('Audio blob:', audioBlob.size, 'bytes');
            console.log('Duration:', audioDuration, 'seconds');
            console.log('Stage node:', !!stageNode);

            // Get canvas from Konva stage
            let canvas: HTMLCanvasElement | null = null;

            // Try method 1: querySelector
            canvas = stageNode.content.querySelector('canvas');
            if (canvas) {
                console.log('✓ Found canvas via querySelector');
            }

            // Try method 2: Konva getCanvas
            if (!canvas && stageNode.getCanvas) {
                const konvaCanvas = stageNode.getCanvas();
                if (konvaCanvas && konvaCanvas._canvas) {
                    canvas = konvaCanvas._canvas;
                    console.log('✓ Found canvas via Konva getCanvas');
                }
            }

            // Try method 3: Direct canvas from stage
            if (!canvas && stageNode.canvas) {
                canvas = stageNode.canvas;
                console.log('✓ Found canvas via stage.canvas');
            }

            if (!canvas) {
                throw new Error('Cannot find canvas element in stage');
            }

            console.log('Canvas size:', canvas.width, 'x', canvas.height);
            console.log('Canvas visible:', canvas.offsetParent !== null);

            // Check if canvas has any content
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                throw new Error('Cannot get canvas context');
            }

            const duration = Math.max(audioDuration, 5);
            console.log('Exporting with duration:', duration, 'seconds');

            const blob = await import('@/lib/video-processing').then(m =>
                m.VideoProcessingService.exportVideo(
                    audioBlob,
                    canvas as HTMLCanvasElement,
                    duration,
                    (pct) => {
                        console.log('Progress:', pct, '%');
                        setExportProgress(pct);
                    }
                )
            );

            console.log('Export function returned blob:', blob.size, 'bytes');

            if (blob.size === 0) {
                throw new Error('Exported video is empty - no data was captured');
            }

            // Force WebM download; MP4 recording is unreliable in browsers
            const ext = 'webm';
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `voicevista-export.${ext}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            console.log('✅ Export complete, file size:', blob.size);
            alert('Video exported successfully!');
        } catch (e) {
            console.error('❌ Export failed:', e);
            alert('Export failed: ' + String(e));
        } finally {
            setIsExporting(false);
            setExportProgress(0);
        }
    };

    const togglePlay = async () => {
        console.log('Toggle play - audioElement:', !!audioElement, 'audioUrl:', !!audioUrl, 'isPlaying:', isPlaying);
        
        if (!audioElement) {
            console.error('Audio element not ready');
            alert('Audio element not initialized. Please wait for audio to load.');
            return;
        }
        
        if (!audioUrl) {
            console.error('No audio URL');
            alert('No audio loaded. Please upload audio/video first.');
            return;
        }
        
        try {
            if (isPlaying) {
                console.log('Pausing audio');
                audioElement.pause();
                setIsPlaying(false);
            } else {
                console.log('Playing audio, current src:', audioElement.src, 'duration:', audioElement.duration);
                const playPromise = audioElement.play();
                if (playPromise !== undefined) {
                    await playPromise;
                    setIsPlaying(true);
                }
            }
        } catch (error) {
            console.error('Audio playback error:', error);
            alert('Cannot play audio: ' + String(error));
        }
    };

    const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!audioElement || !audioDuration || !isFinite(audioDuration)) {
            console.error('Cannot seek: audioElement=', !!audioElement, 'duration=', audioDuration, 'isFinite=', isFinite(audioDuration || 0));
            return;
        }
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const percentage = Math.max(0, Math.min(1, x / rect.width)); // Clamp 0-1
        const newTime = percentage * audioDuration;
        console.log('Seeking to:', newTime, 'of', audioDuration);
        audioElement.currentTime = newTime;
        setCurrentTime(newTime);
    };

    return (
        <div className="h-screen bg-black text-white flex flex-col overflow-hidden">

            {/* Audio Player */}
            {audioUrl && (
                <audio
                    src={audioUrl}
                    ref={audioRef}
                    onEnded={() => {
                        console.log('Audio ended');
                        setIsPlaying(false);
                    }}
                    onPlay={() => {
                        console.log('Audio started playing');
                        setIsPlaying(true);
                    }}
                    onPause={() => {
                        console.log('Audio paused');
                        setIsPlaying(false);
                    }}
                    onLoadedMetadata={(e) => {
                        const audio = e.target as HTMLAudioElement;
                        if (audio.duration && isFinite(audio.duration) && audio.duration > 0) {
                            console.log('Audio loadedmetadata - duration:', audio.duration);
                            setAudioDuration(audio.duration);
                        }
                    }}
                    onTimeUpdate={(e) => {
                        const audio = e.target as HTMLAudioElement;
                        setCurrentTime(audio.currentTime);
                    }}
                    onLoadStart={() => {
                        console.log('Audio loadstart');
                    }}
                    onCanPlay={() => {
                        console.log('Audio canplay');
                    }}
                    onError={(e) => {
                        const audio = e.target as HTMLAudioElement;
                        console.error('Audio error:', audio.error, 'src:', audio.src);
                        alert('Error loading audio: ' + String(audio.error));
                    }}
                    preload="auto"
                />
            )}

            {/* Top Bar */}
            <header className="h-14 border-b border-white/10 bg-black flex items-center justify-between px-4 z-20">
                <div className="flex items-center gap-4">
                    <Link href="/" className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                        <ChevronLeft className="w-5 h-5 text-gray-400" />
                    </Link>
                    <span className="font-space font-bold text-sm">Untitled Project</span>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={handleExport}
                        disabled={isExporting || !audioBlob}
                        className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${isExporting || !audioBlob ? 'bg-gray-800 text-gray-500' : 'bg-purple-600 hover:bg-purple-500'}`}
                    >
                        {isExporting ? `Exporting ${exportProgress}%` : <><Download className="w-4 h-4" /> Export Video</>}
                    </button>
                </div>
            </header>

            <div className="flex-1 flex overflow-hidden">

                {/* Left Sidebar */}
                <aside className="w-72 border-r border-white/10 bg-[#0A0A0A] flex flex-col z-10">
                    <div className="flex border-b border-white/5 overflow-x-auto">
                        <TabButton icon={<Upload size={18} />} label="Upload" active={activeTab === 'upload'} onClick={() => setActiveTab('upload')} />
                        <TabButton icon={<Type size={18} />} label="Text" active={activeTab === 'text'} onClick={() => setActiveTab('text')} />
                        <TabButton icon={<ImageIcon size={18} />} label="Media" active={activeTab === 'media'} onClick={() => setActiveTab('media')} />
                        <TabButton icon={<Wand2 size={18} />} label="Fx" active={activeTab === 'fx'} onClick={() => setActiveTab('fx')} />
                    </div>

                    <div className="flex-1 p-4 overflow-y-auto custom-scrollbar">
                        {activeTab === 'upload' && (
                            <div className="space-y-6">
                                <div>
                                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Audio Source</h3>
                                    <label className={`border border-dashed border-white/20 rounded-xl p-8 hover:bg-white/5 transition-colors cursor-pointer text-center group block ${isProcessing ? 'opacity-50 pointer-events-none' : ''}`}>
                                        <input type="file" className="hidden" accept="audio/*,video/*" onChange={handleFileUpload} disabled={isProcessing} />
                                        <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                                            {isProcessing ? (
                                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                            ) : (
                                                <Upload className="w-5 h-5" />
                                            )}
                                        </div>
                                        <p className="text-sm font-medium text-gray-300">
                                            {isProcessing ? `Processing... ${processingProgress}%` : 'Click to upload audio/video'}
                                        </p>
                                        <p className="text-xs text-gray-600 mt-1">MP3, WAV, AAC, MP4, WebM</p>
                                    </label>
                                    {audioBlob && !isProcessing && (
                                        <div className="mt-4 p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                                            <div className="text-center text-xs text-green-400">✓ Audio Loaded</div>
                                            <div className="text-center text-xs text-gray-400 mt-1">Duration: {isFinite(audioDuration) && audioDuration > 0 ? Math.floor(audioDuration) : '...'}s</div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {activeTab === 'text' && (
                            <div className="space-y-3">
                                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Add Text</h3>
                                <button
                                    onClick={() => addText('Heading', 60)}
                                    className="w-full py-4 px-4 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 text-left transition-colors group"
                                >
                                    <h1 className="text-3xl font-bold font-space group-hover:text-purple-400 transition-colors">Add a Heading</h1>
                                </button>
                                <button
                                    onClick={() => addText('Subheading', 32)}
                                    className="w-full py-3 px-4 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 text-left transition-colors group"
                                >
                                    <p className="text-lg font-medium group-hover:text-purple-400 transition-colors">Add a Subheading</p>
                                </button>
                                <button
                                    onClick={() => addText('Body Text', 18)}
                                    className="w-full py-3 px-4 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 text-left transition-colors group"
                                >
                                    <p className="text-sm text-gray-400 group-hover:text-purple-400 transition-colors">Add a little bit of body text</p>
                                </button>
                            </div>
                        )}

                        {activeTab === 'media' && (
                            <div className="space-y-3">
                                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Upload Images</h3>
                                <label className="border border-dashed border-white/20 rounded-xl p-6 hover:bg-white/5 transition-colors cursor-pointer text-center group block">
                                    <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                                    <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                                        <ImageIcon className="w-5 h-5" />
                                    </div>
                                    <p className="text-sm font-medium text-gray-300">Upload Image</p>
                                    <p className="text-xs text-gray-600 mt-1">PNG, JPG, GIF</p>
                                </label>
                                <div className="mt-4">
                                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Uploaded Images</h3>
                                    <div className="grid grid-cols-2 gap-2">
                                        {elements.filter(el => el.type === 'image').map(el => (
                                            <div key={el.id} className="aspect-square bg-white/5 rounded-lg border border-white/5 overflow-hidden hover:border-purple-500 cursor-pointer transition-colors" onClick={() => setSelectedId(el.id)}>
                                                <img src={el.src} alt="Uploaded" className="w-full h-full object-cover" />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'fx' && (
                            <div className="space-y-4">
                                <div>
                                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Fonts</h3>
                                    <div className="grid grid-cols-2 gap-2">
                                        {['Space Grotesk', 'Inter', 'Arial', 'Georgia', 'Times New Roman', 'Courier New', 'Verdana', 'Comic Sans MS'].map((font) => (
                                            <button
                                                key={font}
                                                onClick={() => setSelectedFont(font)}
                                                className={`px-3 py-2 rounded-lg text-xs transition-colors ${selectedFont === font ? 'bg-purple-500 text-white' : 'bg-white/5 hover:bg-white/10'}`}
                                                style={{ fontFamily: font }}
                                            >
                                                {font.split(' ')[0]}
                                            </button>
                                        ))}
                                    </div>
                                    {selectedId && elements.find(el => el.id === selectedId)?.type === 'text' && (
                                        <button
                                            onClick={() => updateSelectedElementProperty('fontFamily', selectedFont)}
                                            className="w-full mt-2 px-3 py-2 bg-purple-500/20 hover:bg-purple-500/30 rounded-lg text-xs text-purple-300 transition-colors"
                                        >
                                            Apply Font to Selected
                                        </button>
                                    )}
                                </div>

                                <div>
                                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Colors</h3>
                                    <div className="grid grid-cols-5 gap-2">
                                        {['#ffffff', '#000000', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff', '#ff6600', '#9933ff', '#ff3333', '#33ff33', '#3333ff', '#ffcc00', '#ff33cc', '#00ffcc', '#cccccc', '#666666', '#ff9900', '#99ff00'].map((color) => (
                                            <button
                                                key={color}
                                                onClick={() => setSelectedColor(color)}
                                                className="w-8 h-8 rounded-lg border-2 transition-all"
                                                style={{
                                                    backgroundColor: color,
                                                    borderColor: selectedColor === color ? 'white' : 'transparent'
                                                }}
                                            />
                                        ))}
                                    </div>
                                    {selectedId && elements.find(el => el.id === selectedId)?.type === 'text' && (
                                        <button
                                            onClick={() => updateSelectedElementProperty('fill', selectedColor)}
                                            className="w-full mt-2 px-3 py-2 bg-purple-500/20 hover:bg-purple-500/30 rounded-lg text-xs text-purple-300 transition-colors"
                                        >
                                            Apply Color to Selected
                                        </button>
                                    )}
                                </div>

                                <div>
                                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Effects</h3>
                                    <button
                                        onClick={addVisualizer}
                                        className="w-full px-4 py-3 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 rounded-lg text-sm text-purple-300 transition-colors flex items-center gap-2 justify-center"
                                    >
                                        <Wand2 size={16} /> Add Audio Visualizer
                                    </button>
                                </div>

                                <div>
                                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Undo/Redo</h3>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={handleUndo}
                                            disabled={historyIndex === 0}
                                            className="flex-1 px-3 py-2 bg-white/5 hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-xs transition-colors"
                                        >
                                            ↶ Undo
                                        </button>
                                        <button
                                            onClick={handleRedo}
                                            disabled={historyIndex === history.length - 1}
                                            className="flex-1 px-3 py-2 bg-white/5 hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-xs transition-colors"
                                        >
                                            ↷ Redo
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </aside>

                {/* Main Canvas Area */}
                <main className="flex-1 bg-[#111] relative flex items-center justify-center overflow-hidden">

                    {/* No Audio Message */}
                    {!audioUrl && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                            <div className="text-center space-y-3 bg-black/40 backdrop-blur-sm p-8 rounded-2xl border border-white/10">
                                <Upload className="w-12 h-12 mx-auto text-purple-400 opacity-50" />
                                <p className="text-gray-400 text-sm">Upload audio or video to get started</p>
                                <p className="text-gray-600 text-xs">Go to Upload tab on the left</p>
                            </div>
                        </div>
                    )}

                    {/* Canvas Wrapper */}
                    <div className="relative shadow-2xl border border-white/10">
                        {/* @ts-ignore */}
                        <EditorCanvas
                            elements={elements}
                            setElements={updateElements}
                            selectedId={selectedId}
                            selectElement={setSelectedId}
                            onTextEdit={handleTextEdit}
                            onUndo={handleUndo}
                            onRedo={handleRedo}
                            ref={stageRef}
                        />
                    </div>

                    {/* Timeline / Playback Controls (Bottom Overlay) */}
                    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-black/80 backdrop-blur-md rounded-full border border-white/10 px-6 py-3 flex items-center gap-6 shadow-xl z-20">
                        <button
                            className={`hover:text-purple-400 transition-colors ${!audioUrl ? 'opacity-50 cursor-not-allowed' : ''}`}
                            onClick={togglePlay}
                            disabled={!audioUrl}
                            title={!audioUrl ? 'Upload audio first' : isPlaying ? 'Pause' : 'Play'}
                        >
                            {isPlaying ? <Pause className="fill-current w-5 h-5" /> : <Play className="fill-current w-5 h-5" />}
                        </button>
                        <div className="text-xs font-mono text-gray-400">
                            {Math.floor(currentTime)}s / {isFinite(audioDuration) && audioDuration > 0 ? Math.floor(audioDuration) : '?'}s
                        </div>
                        {audioUrl && audioDuration > 0 && (
                            <div 
                                className="w-32 h-1 bg-white/10 rounded-full overflow-hidden cursor-pointer hover:h-1.5 transition-all"
                                onClick={handleSeek}
                                title="Click to seek"
                            >
                                <div 
                                    className="h-full bg-purple-500 transition-all duration-100"
                                    style={{ width: `${(currentTime / audioDuration) * 100}%` }}
                                />
                            </div>
                        )}
                    </div>

                </main>

                {/* Right Sidebar (Properties) */}
                <aside className="w-64 border-l border-white/10 bg-[#0A0A0A] flex flex-col z-10">
                    <div className="p-4 border-b border-white/5">
                        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Properties</h3>
                    </div>

                    <div className="p-4">
                        {selectedId ? (
                            <div className="space-y-4">
                                <div className="text-sm text-gray-400 mb-2">Selected: <span className="text-white font-mono">{selectedId}</span></div>

                                {/* Example Property Controls */}
                                <div>
                                    <label className="text-xs text-gray-500 block mb-1">Opacity</label>
                                    <input type="range" className="w-full accent-purple-500 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer" />
                                </div>

                                <button
                                    onClick={() => {
                                        setElements(elements.filter(e => e.id !== selectedId));
                                        setSelectedId(null);
                                    }}
                                    className="w-full py-2 bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded-lg text-xs font-medium transition-colors"
                                >
                                    Delete Element
                                </button>
                            </div>
                        ) : (
                            <div className="text-center text-gray-600 text-sm mt-10">
                                Select an element on the canvas to edit its properties
                            </div>
                        )}
                    </div>
                </aside>

            </div>
        </div>
    );
}

function TabButton({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className={`flex-1 py-4 flex flex-col items-center gap-1.5 text-[10px] font-medium transition-colors ${active ? 'text-purple-400 bg-white/5 border-b-2 border-purple-500' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
        >
            {icon}
            {label}
        </button>
    );
}
