/**
 * VoiceVista — Caption Generation System
 * Generates captions FROM the audio file using Whisper (browser-based AI)
 * 
 * Uses @xenova/transformers to run OpenAI Whisper model in the browser
 * This is 100% FREE and runs entirely client-side
 */

class CaptionGenerator {
    constructor() {
        this.pipeline = null;
        this.isLoading = false;
        this.isReady = false;
        this.onProgress = null;
        this.onCaption = null;
        this.onStatusChange = null;
        this.captions = []; // Array of {start, end, text}
        this.currentIndex = 0;
    }

    async initialize() {
        if (this.isReady) return true;
        if (this.isLoading) return false;

        this.isLoading = true;
        this.updateStatus('loading', 'Loading AI model (first time only, ~50MB)...');

        try {
            // Dynamically import transformers.js
            const { pipeline } = await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.1');

            this.updateStatus('loading', 'Initializing speech recognition...');

            // Create automatic speech recognition pipeline
            // Using tiny model for faster loading
            this.pipeline = await pipeline(
                'automatic-speech-recognition',
                'Xenova/whisper-tiny.en',
                {
                    progress_callback: (progress) => {
                        if (progress.status === 'downloading') {
                            const percent = Math.round((progress.loaded / progress.total) * 100);
                            this.updateStatus('loading', `Downloading model: ${percent}%`);
                        }
                    }
                }
            );

            this.isReady = true;
            this.isLoading = false;
            this.updateStatus('ready', 'AI model ready!');
            return true;

        } catch (error) {
            console.error('Failed to load Whisper:', error);
            this.isLoading = false;
            this.updateStatus('error', 'Failed to load AI model: ' + error.message);
            return false;
        }
    }

    // Transcribe audio blob to get all captions
    async transcribeAudio(audioBlob) {
        if (!this.isReady) {
            const loaded = await this.initialize();
            if (!loaded) return [];
        }

        this.updateStatus('transcribing', 'Transcribing audio...');

        try {
            // Convert blob to array buffer
            const arrayBuffer = await audioBlob.arrayBuffer();

            // Decode audio
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

            // Get audio data (mono, 16kHz as required by Whisper)
            const sampleRate = 16000;
            const offlineContext = new OfflineAudioContext(1, audioBuffer.duration * sampleRate, sampleRate);
            const source = offlineContext.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(offlineContext.destination);
            source.start(0);

            const resampledBuffer = await offlineContext.startRendering();
            const audioData = resampledBuffer.getChannelData(0);

            this.updateStatus('transcribing', 'Running speech recognition...');

            // Run Whisper with word-level timestamps
            const result = await this.pipeline(audioData, {
                return_timestamps: 'word',
                chunk_length_s: 30,
                stride_length_s: 5
            });

            // Process results into caption segments
            this.captions = this.processTranscription(result);

            this.updateStatus('ready', `Transcribed ${this.captions.length} segments`);
            console.log('Captions:', this.captions);

            await audioContext.close();

            return this.captions;

        } catch (error) {
            console.error('Transcription failed:', error);
            this.updateStatus('error', 'Transcription failed: ' + error.message);
            return [];
        }
    }

    // Process Whisper output into timed caption segments
    processTranscription(result) {
        const captions = [];

        if (result.chunks && result.chunks.length > 0) {
            // Group words into sentences/phrases (every ~5-8 words)
            let currentCaption = {
                start: 0,
                end: 0,
                text: ''
            };
            let wordCount = 0;

            for (const chunk of result.chunks) {
                if (wordCount === 0) {
                    currentCaption.start = chunk.timestamp[0] || 0;
                }

                currentCaption.text += chunk.text;
                currentCaption.end = chunk.timestamp[1] || chunk.timestamp[0] + 0.5;
                wordCount++;

                // Create new segment every 6 words or at sentence end
                if (wordCount >= 6 || chunk.text.match(/[.!?]$/)) {
                    captions.push({
                        start: currentCaption.start,
                        end: currentCaption.end,
                        text: currentCaption.text.trim()
                    });

                    currentCaption = { start: 0, end: 0, text: '' };
                    wordCount = 0;
                }
            }

            // Add remaining text
            if (currentCaption.text.trim()) {
                captions.push(currentCaption);
            }
        } else if (result.text) {
            // Fallback: single caption for entire audio
            captions.push({
                start: 0,
                end: 10,
                text: result.text.trim()
            });
        }

        return captions;
    }

    // Get caption for specific time
    getCaptionAtTime(timeSeconds) {
        for (const caption of this.captions) {
            if (timeSeconds >= caption.start && timeSeconds <= caption.end + 0.5) {
                return caption.text;
            }
        }
        return '';
    }

    // Start syncing captions with audio playback
    startSync(audioElement, onCaption) {
        this.currentIndex = 0;
        this.onCaption = onCaption;

        const syncInterval = setInterval(() => {
            if (audioElement.paused || audioElement.ended) {
                clearInterval(syncInterval);
                if (onCaption) onCaption('');
                return;
            }

            const currentTime = audioElement.currentTime;
            const caption = this.getCaptionAtTime(currentTime);

            if (onCaption) {
                onCaption(caption);
            }
        }, 100); // Check every 100ms

        return syncInterval;
    }

    updateStatus(status, message) {
        console.log('CaptionGenerator:', status, message);
        if (this.onStatusChange) {
            this.onStatusChange(status, message);
        }
    }

    onStatus(callback) {
        this.onStatusChange = callback;
    }

    getAllCaptions() {
        return this.captions;
    }

    clearCaptions() {
        this.captions = [];
        this.currentIndex = 0;
    }

    // Generate SRT format
    generateSRT() {
        let srt = '';
        this.captions.forEach((caption, i) => {
            srt += `${i + 1}\n`;
            srt += `${this.formatSRTTime(caption.start)} --> ${this.formatSRTTime(caption.end)}\n`;
            srt += `${caption.text}\n\n`;
        });
        return srt;
    }

    formatSRTTime(seconds) {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = Math.floor(seconds % 60);
        const ms = Math.round((seconds % 1) * 1000);
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
    }
}

window.CaptionGenerator = CaptionGenerator;
