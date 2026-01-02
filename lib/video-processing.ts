export class VideoProcessingService {
    /**
     * Extracts audio from a video file as a Blob.
     */
    static async extractAudio(videoFile: File, onProgress?: (pct: number) => void): Promise<Blob> {
        return new Promise((resolve, reject) => {
            const video = document.createElement('video');
            video.preload = 'metadata';
            // Don't mute - we need audio to flow through for extraction
            const videoURL = URL.createObjectURL(videoFile);
            video.src = videoURL;

            video.addEventListener('loadedmetadata', async () => {
                try {
                    const duration = video.duration;
                    console.log('Video duration:', duration);

                    // Create audio context
                    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
                    const source = audioContext.createMediaElementSource(video);
                    const dest = audioContext.createMediaStreamDestination();
                    source.connect(dest);

                    // Start recording - use timeslice for more reliable recording
                    const mediaRecorder = new MediaRecorder(dest.stream, {
                        mimeType: 'audio/webm;codecs=opus',
                        // @ts-ignore
                        audioBitsPerSecond: 128000
                    });

                    const chunks: BlobPart[] = [];
                    mediaRecorder.ondataavailable = (e) => {
                        if (e.data.size > 0) {
                            chunks.push(e.data);
                            console.log('Audio chunk received:', e.data.size, 'bytes');
                        }
                    };

                    mediaRecorder.onstop = () => {
                        const audioBlob = new Blob(chunks, { type: 'audio/webm' });
                        console.log('Audio extraction complete. Total size:', audioBlob.size, 'bytes');
                        URL.revokeObjectURL(videoURL);
                        audioContext.close();
                        resolve(audioBlob);
                    };

                    mediaRecorder.onerror = (e) => {
                        console.error('MediaRecorder error:', e);
                        reject(e);
                    };

                    // Start recording with timeslice for chunked data
                    mediaRecorder.start(100); // Request data every 100ms
                    
                    // Play at normal speed to ensure complete audio capture
                    video.playbackRate = 1.0;
                    video.currentTime = 0;

                    const progressInterval = setInterval(() => {
                        const pct = Math.round((video.currentTime / duration) * 100);
                        if (onProgress) onProgress(pct);
                        console.log('Progress:', pct + '%', 'Time:', video.currentTime.toFixed(2) + 's');
                        
                        if (video.currentTime >= duration - 0.1 || video.ended) {
                            clearInterval(progressInterval);
                        }
                    }, 200);

                    await video.play();

                    video.addEventListener('ended', () => {
                        console.log('Video playback ended');
                        clearInterval(progressInterval);
                        // Wait a bit to ensure all data is captured
                        setTimeout(() => {
                            if (mediaRecorder.state !== 'inactive') {
                                mediaRecorder.stop();
                            }
                        }, 500);
                    });

                    // Fallback: stop recording if video seems stuck
                    setTimeout(() => {
                        if (video.currentTime < duration - 1 && !video.ended) {
                            console.warn('Video playback timeout, forcing stop');
                            clearInterval(progressInterval);
                            video.pause();
                            if (mediaRecorder.state !== 'inactive') {
                                mediaRecorder.stop();
                            }
                        }
                    }, (duration + 5) * 1000); // Duration + 5 seconds buffer

                } catch (err) {
                    console.error('Audio extraction error:', err);
                    URL.revokeObjectURL(videoURL);
                    reject(err);
                }
            });

            video.addEventListener('error', (e) => {
                console.error('Video loading error:', e);
                reject(e);
            });
        });
    }

    /**
     * Exports the canvas + audio as a video file.
     */
    static async exportVideo(
        audioBlob: Blob,
        canvasElement: HTMLCanvasElement,
        duration: number,
        onProgress?: (pct: number) => void
    ): Promise<Blob> {
        return new Promise((resolve, reject) => {
            try {
                console.log('=== EXPORT START ===');
                console.log('Canvas:', canvasElement.width, 'x', canvasElement.height);
                console.log('Canvas visible:', canvasElement.offsetParent !== null);
                console.log('Canvas pixels:', canvasElement.getContext('2d')?.canvas.width);
                
                // Verify canvas has content
                const ctx = canvasElement.getContext('2d');
                if (!ctx) {
                    throw new Error('Cannot get canvas context');
                }

                // Capture video via an offscreen canvas to guarantee a live track
                const offscreen = document.createElement('canvas');
                offscreen.width = canvasElement.width;
                offscreen.height = canvasElement.height;
                const offctx = offscreen.getContext('2d');
                if (!offctx) {
                    throw new Error('Cannot create offscreen context');
                }

                const redraw = () => {
                    offctx.clearRect(0, 0, offscreen.width, offscreen.height);
                    offctx.drawImage(canvasElement, 0, 0);
                };
                redraw();
                const redrawInterval = setInterval(redraw, 1000 / 30); // keep frames flowing

                const videoStream = offscreen.captureStream(30);
                const videoTracks = videoStream.getVideoTracks();
                if (!videoTracks.length) {
                    clearInterval(redrawInterval);
                    throw new Error('No video tracks in stream');
                }
                console.log('✓ Video stream created (offscreen)');

                // Prepare audio
                console.log('Setting up audio...');
                const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
                const audioEl = new Audio();
                audioEl.crossOrigin = 'anonymous';
                audioEl.src = URL.createObjectURL(audioBlob);
                audioEl.preload = 'auto';

                if (audioCtx.state === 'suspended') {
                    audioCtx.resume().catch(err => console.warn('Audio context resume failed:', err));
                }

                const audioSource = audioCtx.createMediaElementSource(audioEl);
                const audioDest = audioCtx.createMediaStreamDestination();
                audioSource.connect(audioDest);
                audioSource.connect(audioCtx.destination); // let user hear playback

                const audioTracks = audioDest.stream.getAudioTracks();
                if (!audioTracks.length) {
                    throw new Error('No audio tracks produced');
                }
                console.log('✓ Audio track ready');

                // Combine video + audio into one stream
                const outputStream = new MediaStream();
                videoStream.getVideoTracks().forEach(t => outputStream.addTrack(t));
                audioTracks.forEach(t => outputStream.addTrack(t));
                console.log('Output stream tracks:', outputStream.getTracks().length);

                // Choose mime (force WebM; MP4 recording is unreliable across browsers)
                let mimeType = 'video/webm;codecs=vp8,opus';
                if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')) {
                    mimeType = 'video/webm;codecs=vp9,opus';
                    console.log('✓ Using WebM VP9 recorder');
                } else if (MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')) {
                    mimeType = 'video/webm;codecs=vp8,opus';
                    console.log('✓ Using WebM VP8 recorder');
                } else if (MediaRecorder.isTypeSupported('video/webm')) {
                    mimeType = 'video/webm';
                    console.log('✓ Using basic WebM recorder');
                } else {
                    console.warn('No WebM MIME supported, letting browser choose');
                    mimeType = '';
                }

                const recorder = new MediaRecorder(outputStream, {
                    mimeType,
                    videoBitsPerSecond: 2500000,
                    audioBitsPerSecond: 128000
                });

                const chunks: Blob[] = [];
                recorder.ondataavailable = (e) => {
                    console.log('ondataavailable size:', e.data.size, 'type:', e.data.type);
                    if (e.data.size > 0) {
                        chunks.push(e.data);
                        console.log('📹 Chunk stored:', e.data.size, 'bytes, total:', chunks.length);
                    }
                };

                recorder.onerror = (e) => {
                    console.error('❌ Recorder error:', e.error);
                    reject(e.error);
                };

                let requestInterval: ReturnType<typeof setInterval> | null = null;

                recorder.onstart = () => {
                    console.log('🔴 Recorder started');
                    // Force periodic data flushes in case timeslice is ignored
                    requestInterval = setInterval(() => {
                        if (recorder.state === 'recording') {
                            recorder.requestData();
                        }
                    }, 1000);
                };

                // Play audio first, then start recording to ensure tracks are live
                console.log('▶️ Playing audio...');
                audioEl.muted = false;
                audioEl.play().then(() => {
                    console.log('Audio playback started, starting recorder');
                    recorder.start(1000);
                }).catch(err => {
                    console.error('Audio play failed:', err);
                    // Even if audio fails to autoplay, start recording video so we get chunks
                    recorder.start(1000);
                });

                // Track progress by actual time
                const startTime = Date.now();
                const progressInterval = setInterval(() => {
                    const elapsed = (Date.now() - startTime) / 1000;
                    const progress = Math.min(100, Math.round((elapsed / duration) * 100));
                    if (onProgress) onProgress(progress);
                }, 250);

                // Stop when audio ends
                audioEl.addEventListener('ended', () => {
                    console.log('🏁 Audio ended');
                    clearInterval(progressInterval);
                    setTimeout(() => {
                        if (recorder.state === 'recording') {
                            console.log('Stopping recorder (audio ended)');
                            recorder.requestData();
                            recorder.stop();
                        }
                    }, 500);
                });

                // Or stop on timeout (duration + 5 second buffer)
                const stopTimeout = (duration + 5) * 1000;
                setTimeout(() => {
                    clearInterval(progressInterval);
                    if (recorder.state === 'recording') {
                        console.log('🛑 Stopping recorder (timeout)');
                        recorder.requestData();
                        recorder.stop();
                    }
                }, stopTimeout);

                // When recording stops
                recorder.onstop = () => {
                    console.log('✅ Recording stopped');
                    console.log('Total chunks:', chunks.length);
                    
                    if (requestInterval) clearInterval(requestInterval);
                    clearInterval(redrawInterval);

                    const blobType = mimeType || 'video/webm';
                    const blob = new Blob(chunks, { type: blobType });
                    console.log('📦 Final blob size:', blob.size, 'bytes', 'type:', blob.type);

                    // Cleanup
                    audioCtx.close();
                    outputStream.getTracks().forEach(t => t.stop());

                    if (blob.size === 0) {
                        console.error('❌ BLOB IS EMPTY! Chunks collected:', chunks.length);
                        chunks.forEach((c, i) => console.log('  Chunk', i, ':', c.size, 'bytes'));
                        reject(new Error('Video blob is empty - no chunks were recorded'));
                    } else {
                        console.log('✅ SUCCESS! Blob has data');
                        resolve(blob);
                    }
                };

            } catch (err) {
                console.error('❌ Export error:', err);
                reject(err);
            }
        });
    }
}
