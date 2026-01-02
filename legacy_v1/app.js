/**
 * VoiceVista — Main Application Controller
 * Now with proper audio file transcription
 */

class VoiceVistaApp {
    constructor() {
        this.currentStep = 1;
        this.audioBlob = null;
        this.selectedTemplate = 'aurora';
        this.title = '';
        this.subtitle = '';
        this.logoImage = null;
        this.captionsEnabled = true;
        this.isPlaying = false;
        this.isExporting = false;
        this.captions = []; // Transcribed captions
        this.captionSyncInterval = null;

        this.templateRenderer = null;
        this.captionGenerator = null;
        this.videoProcessor = null;
        this.elements = {};

        this.init();
    }

    init() {
        this.cacheElements();
        this.initModules();
        this.bindEvents();
        this.updateUI();
        console.log('VoiceVista initialized');
    }

    cacheElements() {
        this.elements = {
            steps: document.querySelectorAll('.step'),
            uploadSection: document.getElementById('uploadSection'),
            customizeSection: document.getElementById('customizeSection'),
            exportSection: document.getElementById('exportSection'),
            uploadZone: document.getElementById('uploadZone'),
            fileInput: document.getElementById('fileInput'),
            fileInfo: document.getElementById('fileInfo'),
            fileName: document.getElementById('fileName'),
            fileSize: document.getElementById('fileSize'),
            removeFile: document.getElementById('removeFile'),
            processingStatus: document.getElementById('processingStatus'),
            processingText: document.getElementById('processingText'),
            toStep2: document.getElementById('toStep2'),
            backToStep1: document.getElementById('backToStep1'),
            templateGrid: document.getElementById('templateGrid'),
            templateCards: document.querySelectorAll('.template-card'),
            videoTitle: document.getElementById('videoTitle'),
            videoSubtitle: document.getElementById('videoSubtitle'),
            logoUploadZone: document.getElementById('logoUploadZone'),
            logoInput: document.getElementById('logoInput'),
            logoUploadContent: document.getElementById('logoUploadContent'),
            logoPreview: document.getElementById('logoPreview'),
            logoSizeGroup: document.getElementById('logoSizeGroup'),
            logoSize: document.getElementById('logoSize'),
            captionsEnabled: document.getElementById('captionsEnabled'),
            toStep3: document.getElementById('toStep3'),
            backToStep2: document.getElementById('backToStep2'),
            playPreview: document.getElementById('playPreview'),
            pausePreview: document.getElementById('pausePreview'),
            captionStatus: document.getElementById('captionStatus'),
            captionStatusText: document.getElementById('captionStatusText'),
            exportProgress: document.getElementById('exportProgress'),
            progressFill: document.getElementById('progressFill'),
            progressText: document.getElementById('progressText'),
            exportBtn: document.getElementById('exportBtn'),
            previewCanvas: document.getElementById('previewCanvas'),
            canvasPlaceholder: document.getElementById('canvasPlaceholder'),
            audioPlayer: document.getElementById('audioPlayer')
        };
    }

    initModules() {
        this.templateRenderer = new TemplateRenderer(this.elements.previewCanvas);

        this.captionGenerator = new CaptionGenerator();
        this.captionGenerator.onStatus((status, message) => {
            if (this.elements.captionStatusText) {
                this.elements.captionStatusText.textContent = message;
            }
        });

        this.videoProcessor = new VideoProcessor();
        this.videoProcessor.setProgressCallback((progress) => {
            this.elements.progressFill.style.width = progress + '%';
        });
        this.videoProcessor.setStatusCallback((status) => {
            if (this.elements.processingText) {
                this.elements.processingText.textContent = status;
            }
            if (this.elements.progressText) {
                this.elements.progressText.textContent = status;
            }
        });
    }

    bindEvents() {
        // Upload
        this.elements.uploadZone.addEventListener('click', () => this.elements.fileInput.click());
        this.elements.uploadZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.elements.uploadZone.classList.add('dragover');
        });
        this.elements.uploadZone.addEventListener('dragleave', () => {
            this.elements.uploadZone.classList.remove('dragover');
        });
        this.elements.uploadZone.addEventListener('drop', (e) => {
            e.preventDefault();
            this.elements.uploadZone.classList.remove('dragover');
            if (e.dataTransfer.files.length > 0) {
                this.handleFileUpload(e.dataTransfer.files[0]);
            }
        });
        this.elements.fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.handleFileUpload(e.target.files[0]);
            }
        });
        this.elements.removeFile.addEventListener('click', () => this.clearFile());

        // Navigation
        this.elements.toStep2.addEventListener('click', () => this.goToStep(2));
        this.elements.backToStep1.addEventListener('click', () => this.goToStep(1));
        this.elements.toStep3.addEventListener('click', () => this.goToStep(3));
        this.elements.backToStep2.addEventListener('click', () => this.goToStep(2));

        // Templates
        this.elements.templateCards.forEach(card => {
            card.addEventListener('click', () => this.selectTemplate(card.dataset.template));
        });

        // Title/Subtitle
        this.elements.videoTitle.addEventListener('input', (e) => {
            this.title = e.target.value;
            this.templateRenderer.setTitle(this.title);
        });
        if (this.elements.videoSubtitle) {
            this.elements.videoSubtitle.addEventListener('input', (e) => {
                this.subtitle = e.target.value;
                this.templateRenderer.setSubtitle(this.subtitle);
            });
        }

        // Logo
        this.elements.logoUploadZone.addEventListener('click', () => this.elements.logoInput.click());
        this.elements.logoInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) this.handleLogoUpload(e.target.files[0]);
        });
        if (this.elements.logoSize) {
            this.elements.logoSize.addEventListener('input', (e) => {
                this.templateRenderer.setLogoSize(parseInt(e.target.value) / 100);
            });
        }

        // Captions
        this.elements.captionsEnabled.addEventListener('change', (e) => {
            this.captionsEnabled = e.target.checked;
        });

        // Preview
        this.elements.playPreview.addEventListener('click', () => this.playPreview());
        this.elements.pausePreview.addEventListener('click', () => this.pausePreview());
        this.elements.audioPlayer.addEventListener('ended', () => this.stopPreview());

        // Export
        this.elements.exportBtn.addEventListener('click', () => this.exportVideo());
    }

    async handleFileUpload(file) {
        const isVideo = file.type.startsWith('video/');
        const isAudio = file.type.startsWith('audio/');

        if (!isVideo && !isAudio) {
            alert('Please upload a video or audio file');
            return;
        }

        this.elements.uploadZone.classList.add('hidden');
        this.elements.fileInfo.classList.remove('hidden');
        this.elements.fileName.textContent = file.name;
        this.elements.fileSize.textContent = this.formatFileSize(file.size);
        this.elements.processingStatus.classList.remove('hidden');

        try {
            if (isVideo) {
                // Extract audio
                this.audioBlob = await this.videoProcessor.extractAudio(file);
            } else {
                this.audioBlob = file;
            }

            // Generate captions from audio
            if (this.captionsEnabled) {
                this.elements.processingText.textContent = 'Generating captions (first time loads AI model)...';
                this.captions = await this.captionGenerator.transcribeAudio(this.audioBlob);
                console.log('Generated', this.captions.length, 'caption segments');
            }

            this.elements.audioPlayer.src = URL.createObjectURL(this.audioBlob);
            this.elements.processingStatus.classList.add('hidden');
            this.elements.toStep2.disabled = false;

        } catch (error) {
            console.error('Processing failed:', error);
            this.elements.processingText.textContent = 'Error: ' + error.message;
        }
    }

    clearFile() {
        this.audioBlob = null;
        this.captions = [];
        this.elements.uploadZone.classList.remove('hidden');
        this.elements.fileInfo.classList.add('hidden');
        this.elements.processingStatus.classList.add('hidden');
        this.elements.toStep2.disabled = true;
        this.elements.fileInput.value = '';
        this.elements.audioPlayer.src = '';
    }

    handleLogoUpload(file) {
        if (!file.type.startsWith('image/')) {
            alert('Please upload an image');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                this.logoImage = img;
                this.templateRenderer.setLogo(img);
                this.elements.logoUploadContent.classList.add('hidden');
                this.elements.logoPreview.classList.remove('hidden');
                this.elements.logoPreview.src = e.target.result;
                if (this.elements.logoSizeGroup) {
                    this.elements.logoSizeGroup.classList.remove('hidden');
                }
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    selectTemplate(name) {
        this.selectedTemplate = name;
        this.elements.templateCards.forEach(card => {
            card.classList.toggle('selected', card.dataset.template === name);
        });
        this.templateRenderer.setTemplate(name);
    }

    goToStep(step) {
        this.currentStep = step;
        this.updateUI();

        if (step >= 2) {
            this.elements.canvasPlaceholder.classList.add('hidden');
            this.elements.previewCanvas.classList.add('visible');
            this.templateRenderer.startAnimation();
        } else {
            this.templateRenderer.stopAnimation();
            this.elements.canvasPlaceholder.classList.remove('hidden');
            this.elements.previewCanvas.classList.remove('visible');
        }
    }

    updateUI() {
        this.elements.steps.forEach(step => {
            const num = parseInt(step.dataset.step);
            step.classList.remove('active', 'completed');
            if (num === this.currentStep) step.classList.add('active');
            else if (num < this.currentStep) step.classList.add('completed');
        });

        this.elements.uploadSection.classList.toggle('active', this.currentStep === 1);
        this.elements.customizeSection.classList.toggle('active', this.currentStep === 2);
        this.elements.exportSection.classList.toggle('active', this.currentStep === 3);
    }

    playPreview() {
        if (this.isPlaying) return;
        this.isPlaying = true;

        this.elements.playPreview.style.display = 'none';
        this.elements.pausePreview.style.display = 'flex';

        this.elements.audioPlayer.play();

        // Sync captions during playback
        if (this.captions.length > 0) {
            this.captionSyncInterval = setInterval(() => {
                const time = this.elements.audioPlayer.currentTime;
                let caption = '';
                for (const cap of this.captions) {
                    if (time >= cap.start && time <= cap.end + 0.5) {
                        caption = cap.text;
                        break;
                    }
                }
                this.templateRenderer.setCaption(caption);
            }, 100);
        }

        this.elements.captionStatusText.textContent = this.captions.length > 0
            ? `Playing with ${this.captions.length} caption segments`
            : 'Playing audio...';
    }

    pausePreview() {
        if (!this.isPlaying) return;
        this.isPlaying = false;

        this.elements.playPreview.style.display = 'flex';
        this.elements.pausePreview.style.display = 'none';

        this.elements.audioPlayer.pause();

        if (this.captionSyncInterval) {
            clearInterval(this.captionSyncInterval);
            this.captionSyncInterval = null;
        }

        this.elements.captionStatusText.textContent = 'Paused';
    }

    stopPreview() {
        this.isPlaying = false;
        this.elements.playPreview.style.display = 'flex';
        this.elements.pausePreview.style.display = 'none';

        if (this.captionSyncInterval) {
            clearInterval(this.captionSyncInterval);
            this.captionSyncInterval = null;
        }

        this.templateRenderer.setCaption('');
        this.elements.captionStatusText.textContent = 'Finished';
    }

    async exportVideo() {
        if (this.isExporting || !this.audioBlob) return;

        this.isExporting = true;
        this.elements.exportBtn.disabled = true;
        this.elements.exportProgress.classList.remove('hidden');
        this.elements.progressFill.style.width = '0%';

        try {
            const videoBlob = await this.videoProcessor.createVideo(
                this.audioBlob,
                this.elements.previewCanvas,
                this.captions,
                this.templateRenderer
            );

            const filename = this.title
                ? `${this.title.replace(/[^a-z0-9]/gi, '_')}.webm`
                : 'voicevista_video.webm';

            this.videoProcessor.downloadBlob(videoBlob, filename);
            this.elements.progressText.textContent = 'Download started! ✓';

        } catch (error) {
            console.error('Export failed:', error);
            this.elements.progressText.textContent = 'Export failed: ' + error.message;
        } finally {
            this.isExporting = false;
            this.elements.exportBtn.disabled = false;
            setTimeout(() => this.elements.exportProgress.classList.add('hidden'), 4000);
        }
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return (bytes / Math.pow(k, i)).toFixed(1) + ' ' + sizes[i];
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.app = new VoiceVistaApp();
});
