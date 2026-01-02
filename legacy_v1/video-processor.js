/**
 * VoiceVista — Video Processing System
 * Fixed audio extraction and video export with proper duration
 */

class VideoProcessor {
    constructor() {
        this.onProgress = null;
        this.onStatus = null;
    }

    updateStatus(status) {
        console.log('VideoProcessor:', status);
        if (this.onStatus) {
            this.onStatus(status);
        }
    }

    // Extract audio from video file
    async extractAudio(videoFile) {
        console.log('Extracting audio from:', videoFile.name);
        this.updateStatus('Loading video...');

        return new Promise((resolve, reject) => {
            const video = document.createElement('video');
            video.preload = 'auto';
            const videoURL = URL.createObjectURL(videoFile);
            video.src = videoURL;

            video.addEventListener('loadedmetadata', async () => {
                console.log('Video duration:', video.duration);
                this.updateStatus(`Extracting audio (${Math.round(video.duration)}s)...`);

                try {
                    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                    const source = audioContext.createMediaElementSource(video);
                    const dest = audioContext.createMediaStreamDestination();
                    source.connect(dest);

                    const mediaRecorder = new MediaRecorder(dest.stream, {
                        mimeType: 'audio/webm;codecs=opus',
                        audioBitsPerSecond: 128000
                    });

                    const chunks = [];
                    mediaRecorder.ondataavailable = (e) => {
                        if (e.data.size > 0) chunks.push(e.data);
                    };

                    mediaRecorder.onstop = () => {
                        const audioBlob = new Blob(chunks, { type: 'audio/webm' });
                        console.log('Audio extracted:', audioBlob.size, 'bytes');
                        this.updateStatus('Audio ready!');
                        URL.revokeObjectURL(videoURL);
                        audioContext.close();
                        resolve(audioBlob);
                    };

                    mediaRecorder.start(100);
                    video.volume = 0;
                    video.playbackRate = 8;
                    video.currentTime = 0;

                    const duration = video.duration;
                    const progressInterval = setInterval(() => {
                        const pct = Math.round((video.currentTime / duration) * 100);
                        this.updateStatus(`Extracting: ${pct}%`);
                        if (this.onProgress) this.onProgress(pct);
                    }, 200);

                    video.play();

                    video.addEventListener('ended', () => {
                        clearInterval(progressInterval);
                        setTimeout(() => mediaRecorder.stop(), 200);
                    });

                } catch (err) {
                    URL.revokeObjectURL(videoURL);
                    reject(err);
                }
            });

            video.addEventListener('error', () => {
                URL.revokeObjectURL(videoURL);
                reject(new Error('Failed to load video'));
            });
        });
    }

    // Create video with proper duration matching audio
    async createVideo(audioBlob, canvasElement, captions, templateRenderer) {
        this.updateStatus('Preparing export...');

        return new Promise((resolve, reject) => {
            const canvasStream = canvasElement.captureStream(30);
            const audioElement = document.createElement('audio');
            const audioURL = URL.createObjectURL(audioBlob);
            audioElement.src = audioURL;

            audioElement.addEventListener('loadedmetadata', async () => {
                const totalDuration = audioElement.duration;
                console.log('Export duration:', totalDuration);
                this.updateStatus(`Recording ${Math.round(totalDuration)}s video...`);

                try {
                    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                    await audioContext.resume();

                    const source = audioContext.createMediaElementSource(audioElement);
                    const recordingDest = audioContext.createMediaStreamDestination();
                    source.connect(recordingDest);
                    source.connect(audioContext.destination);

                    const audioTrack = recordingDest.stream.getAudioTracks()[0];
                    const combinedStream = new MediaStream([
                        ...canvasStream.getVideoTracks(),
                        audioTrack
                    ]);

                    const mimeType = 'video/webm;codecs=vp8,opus';
                    const mediaRecorder = new MediaRecorder(combinedStream, {
                        mimeType,
                        videoBitsPerSecond: 5000000,
                        audioBitsPerSecond: 128000
                    });

                    const chunks = [];
                    mediaRecorder.ondataavailable = (e) => {
                        if (e.data.size > 0) chunks.push(e.data);
                    };

                    mediaRecorder.onstop = () => {
                        const videoBlob = new Blob(chunks, { type: mimeType });
                        console.log('Video created:', videoBlob.size, 'bytes');
                        this.updateStatus('Export complete!');
                        URL.revokeObjectURL(audioURL);
                        audioContext.close();
                        resolve(videoBlob);
                    };

                    // Start recording
                    mediaRecorder.start(500);
                    audioElement.currentTime = 0;
                    audioElement.volume = 1;
                    audioElement.play();

                    // Sync captions during export
                    let captionSyncInterval = null;
                    if (captions && captions.length > 0) {
                        captionSyncInterval = setInterval(() => {
                            const currentTime = audioElement.currentTime;
                            let currentCaption = '';
                            for (const cap of captions) {
                                if (currentTime >= cap.start && currentTime <= cap.end + 0.5) {
                                    currentCaption = cap.text;
                                    break;
                                }
                            }
                            templateRenderer.setCaption(currentCaption);
                        }, 100);
                    }

                    // Track progress
                    const progressInterval = setInterval(() => {
                        const pct = Math.round((audioElement.currentTime / totalDuration) * 100);
                        this.updateStatus(`Recording: ${pct}%`);
                        if (this.onProgress) this.onProgress(pct);
                    }, 500);

                    // Stop when done
                    audioElement.addEventListener('ended', () => {
                        clearInterval(progressInterval);
                        if (captionSyncInterval) clearInterval(captionSyncInterval);
                        templateRenderer.setCaption('');
                        setTimeout(() => mediaRecorder.stop(), 500);
                    });

                } catch (err) {
                    URL.revokeObjectURL(audioURL);
                    reject(err);
                }
            });

            audioElement.addEventListener('error', () => {
                URL.revokeObjectURL(audioURL);
                reject(new Error('Failed to load audio'));
            });
        });
    }

    downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    setProgressCallback(callback) {
        this.onProgress = callback;
    }

    setStatusCallback(callback) {
        this.onStatus = callback;
    }
}

window.VideoProcessor = VideoProcessor;
