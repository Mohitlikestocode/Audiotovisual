/**
 * VoiceVista — Interactive Template Canvas System
 * Beautiful templates with draggable/resizable elements
 */

class TemplateRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width;
        this.height = canvas.height;

        // Template settings
        this.template = 'aurora';
        this.title = '';
        this.subtitle = '';
        this.logo = null;
        this.caption = '';

        // Interactive elements - can be moved/resized
        this.elements = {
            logo: { x: 960, y: 400, width: 200, height: 200, visible: false },
            title: { x: 960, y: 600, fontSize: 72, visible: true },
            subtitle: { x: 960, y: 680, fontSize: 36, visible: false },
            caption: { x: 960, y: 950, fontSize: 42, visible: true }
        };

        // Animation state
        this.particles = [];
        this.animationFrame = null;
        this.time = 0;

        // Initialize
        this.initParticles();
    }

    initParticles() {
        this.particles = [];
        for (let i = 0; i < 100; i++) {
            this.particles.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                size: Math.random() * 3 + 1,
                speedX: (Math.random() - 0.5) * 0.3,
                speedY: -Math.random() * 0.5 - 0.2,
                opacity: Math.random() * 0.6 + 0.2,
                hue: Math.random() * 40 + 260 // Purple-blue range
            });
        }
    }

    setTemplate(templateName) {
        this.template = templateName;
        this.initParticles();
    }

    setTitle(title) {
        this.title = title;
        this.elements.title.visible = !!title;
    }

    setSubtitle(subtitle) {
        this.subtitle = subtitle;
        this.elements.subtitle.visible = !!subtitle;
    }

    setLogo(logoImage) {
        this.logo = logoImage;
        if (logoImage) {
            // Calculate aspect ratio
            const maxSize = 200;
            let w = logoImage.width;
            let h = logoImage.height;
            if (w > maxSize || h > maxSize) {
                const ratio = Math.min(maxSize / w, maxSize / h);
                w *= ratio;
                h *= ratio;
            }
            this.elements.logo.width = w;
            this.elements.logo.height = h;
            this.elements.logo.visible = true;
        } else {
            this.elements.logo.visible = false;
        }
    }

    setLogoPosition(x, y) {
        this.elements.logo.x = x;
        this.elements.logo.y = y;
    }

    setLogoSize(scale) {
        if (this.logo) {
            this.elements.logo.width = this.logo.width * scale;
            this.elements.logo.height = this.logo.height * scale;
        }
    }

    setCaption(caption) {
        this.caption = caption;
    }

    setTitleFontSize(size) {
        this.elements.title.fontSize = size;
    }

    // Main render loop
    render() {
        this.time += 0.016;
        this.ctx.clearRect(0, 0, this.width, this.height);

        // Render template background
        switch (this.template) {
            case 'aurora':
                this.renderAurora();
                break;
            case 'midnight':
                this.renderMidnight();
                break;
            case 'nebula':
                this.renderNebula();
                break;
            case 'carbon':
                this.renderCarbon();
                break;
            default:
                this.renderAurora();
        }

        // Render elements in order
        this.renderLogo();
        this.renderTitle();
        this.renderSubtitle();
        this.renderCaption();
    }

    // AURORA TEMPLATE - Beautiful northern lights effect
    renderAurora() {
        // Deep dark base
        const baseGradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        baseGradient.addColorStop(0, '#0a0a12');
        baseGradient.addColorStop(0.5, '#0d0d1a');
        baseGradient.addColorStop(1, '#080810');
        this.ctx.fillStyle = baseGradient;
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Aurora waves
        for (let i = 0; i < 3; i++) {
            this.ctx.beginPath();
            const yOffset = 200 + i * 100;
            const amplitude = 50 + i * 20;
            const frequency = 0.003 + i * 0.001;

            this.ctx.moveTo(0, yOffset);
            for (let x = 0; x <= this.width; x += 10) {
                const y = yOffset + Math.sin(x * frequency + this.time + i) * amplitude;
                this.ctx.lineTo(x, y);
            }
            this.ctx.lineTo(this.width, this.height);
            this.ctx.lineTo(0, this.height);
            this.ctx.closePath();

            const auroraGradient = this.ctx.createLinearGradient(0, yOffset - amplitude, 0, this.height);
            const hue = 180 + i * 40 + Math.sin(this.time * 0.5) * 20;
            auroraGradient.addColorStop(0, `hsla(${hue}, 70%, 50%, 0.15)`);
            auroraGradient.addColorStop(0.3, `hsla(${hue + 30}, 60%, 40%, 0.08)`);
            auroraGradient.addColorStop(1, 'transparent');
            this.ctx.fillStyle = auroraGradient;
            this.ctx.fill();
        }

        // Subtle stars
        this.renderStars();

        // Center glow
        const glow = this.ctx.createRadialGradient(
            this.width / 2, this.height * 0.4, 0,
            this.width / 2, this.height * 0.4, 500
        );
        glow.addColorStop(0, 'rgba(100, 200, 255, 0.1)');
        glow.addColorStop(1, 'transparent');
        this.ctx.fillStyle = glow;
        this.ctx.fillRect(0, 0, this.width, this.height);
    }

    // MIDNIGHT TEMPLATE - Clean, professional dark
    renderMidnight() {
        // Pure dark gradient
        const gradient = this.ctx.createRadialGradient(
            this.width / 2, this.height / 2, 0,
            this.width / 2, this.height / 2, this.width * 0.7
        );
        gradient.addColorStop(0, '#151520');
        gradient.addColorStop(0.5, '#0d0d14');
        gradient.addColorStop(1, '#08080c');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Subtle animated accent lines
        this.ctx.strokeStyle = 'rgba(139, 92, 246, 0.3)';
        this.ctx.lineWidth = 2;

        // Top accent
        const topY = 60;
        this.ctx.beginPath();
        this.ctx.moveTo(0, topY);
        for (let x = 0; x <= this.width; x += 5) {
            const wave = Math.sin(x * 0.01 + this.time * 2) * 3;
            this.ctx.lineTo(x, topY + wave);
        }
        this.ctx.stroke();

        // Bottom accent
        const bottomY = this.height - 60;
        this.ctx.beginPath();
        this.ctx.moveTo(0, bottomY);
        for (let x = 0; x <= this.width; x += 5) {
            const wave = Math.sin(x * 0.01 + this.time * 2 + Math.PI) * 3;
            this.ctx.lineTo(x, bottomY + wave);
        }
        this.ctx.stroke();

        // Corner accents
        this.ctx.strokeStyle = 'rgba(139, 92, 246, 0.4)';
        this.ctx.lineWidth = 3;

        // Top left
        this.ctx.beginPath();
        this.ctx.moveTo(40, 100);
        this.ctx.lineTo(40, 70);
        this.ctx.lineTo(70, 70);
        this.ctx.stroke();

        // Top right
        this.ctx.beginPath();
        this.ctx.moveTo(this.width - 40, 100);
        this.ctx.lineTo(this.width - 40, 70);
        this.ctx.lineTo(this.width - 70, 70);
        this.ctx.stroke();

        // Bottom left
        this.ctx.beginPath();
        this.ctx.moveTo(40, this.height - 100);
        this.ctx.lineTo(40, this.height - 70);
        this.ctx.lineTo(70, this.height - 70);
        this.ctx.stroke();

        // Bottom right
        this.ctx.beginPath();
        this.ctx.moveTo(this.width - 40, this.height - 100);
        this.ctx.lineTo(this.width - 40, this.height - 70);
        this.ctx.lineTo(this.width - 70, this.height - 70);
        this.ctx.stroke();

        // Vignette
        const vignette = this.ctx.createRadialGradient(
            this.width / 2, this.height / 2, this.height * 0.3,
            this.width / 2, this.height / 2, this.height
        );
        vignette.addColorStop(0, 'transparent');
        vignette.addColorStop(1, 'rgba(0, 0, 0, 0.6)');
        this.ctx.fillStyle = vignette;
        this.ctx.fillRect(0, 0, this.width, this.height);
    }

    // NEBULA TEMPLATE - Cosmic particle effect
    renderNebula() {
        // Deep space background
        const gradient = this.ctx.createLinearGradient(0, 0, this.width, this.height);
        gradient.addColorStop(0, '#050508');
        gradient.addColorStop(0.3, '#0a0515');
        gradient.addColorStop(0.6, '#0f0520');
        gradient.addColorStop(1, '#050510');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Update and draw particles
        for (let p of this.particles) {
            p.x += p.speedX;
            p.y += p.speedY;

            // Wrap around
            if (p.y < 0) p.y = this.height;
            if (p.x < 0) p.x = this.width;
            if (p.x > this.width) p.x = 0;

            // Draw particle glow
            const glowGrad = this.ctx.createRadialGradient(
                p.x, p.y, 0, p.x, p.y, p.size * 6
            );
            glowGrad.addColorStop(0, `hsla(${p.hue}, 80%, 60%, ${p.opacity})`);
            glowGrad.addColorStop(0.5, `hsla(${p.hue}, 80%, 60%, ${p.opacity * 0.3})`);
            glowGrad.addColorStop(1, 'transparent');
            this.ctx.fillStyle = glowGrad;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size * 6, 0, Math.PI * 2);
            this.ctx.fill();

            // Draw particle core
            this.ctx.fillStyle = `hsla(${p.hue}, 80%, 80%, ${p.opacity})`;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
        }

        // Draw connections
        this.ctx.strokeStyle = 'rgba(139, 92, 246, 0.15)';
        this.ctx.lineWidth = 1;
        for (let i = 0; i < this.particles.length; i++) {
            for (let j = i + 1; j < this.particles.length; j++) {
                const dx = this.particles[i].x - this.particles[j].x;
                const dy = this.particles[i].y - this.particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 120) {
                    this.ctx.globalAlpha = (1 - dist / 120) * 0.4;
                    this.ctx.beginPath();
                    this.ctx.moveTo(this.particles[i].x, this.particles[i].y);
                    this.ctx.lineTo(this.particles[j].x, this.particles[j].y);
                    this.ctx.stroke();
                }
            }
        }
        this.ctx.globalAlpha = 1;

        // Central nebula glow
        const nebulaGlow = this.ctx.createRadialGradient(
            this.width / 2, this.height / 2, 0,
            this.width / 2, this.height / 2, 600
        );
        nebulaGlow.addColorStop(0, 'rgba(139, 92, 246, 0.15)');
        nebulaGlow.addColorStop(0.5, 'rgba(99, 102, 241, 0.08)');
        nebulaGlow.addColorStop(1, 'transparent');
        this.ctx.fillStyle = nebulaGlow;
        this.ctx.fillRect(0, 0, this.width, this.height);
    }

    // CARBON TEMPLATE - Sleek carbon fiber look
    renderCarbon() {
        // Dark base
        this.ctx.fillStyle = '#0a0a0a';
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Carbon fiber pattern
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
        this.ctx.lineWidth = 1;
        const spacing = 20;

        // Diagonal lines
        for (let i = -this.height; i < this.width + this.height; i += spacing) {
            this.ctx.beginPath();
            this.ctx.moveTo(i, 0);
            this.ctx.lineTo(i + this.height, this.height);
            this.ctx.stroke();

            this.ctx.beginPath();
            this.ctx.moveTo(i, 0);
            this.ctx.lineTo(i - this.height, this.height);
            this.ctx.stroke();
        }

        // Animated accent bar
        const barY = this.height / 2;
        const barWidth = 400 + Math.sin(this.time * 2) * 50;
        const barGradient = this.ctx.createLinearGradient(
            this.width / 2 - barWidth / 2, 0,
            this.width / 2 + barWidth / 2, 0
        );
        barGradient.addColorStop(0, 'transparent');
        barGradient.addColorStop(0.3, 'rgba(139, 92, 246, 0.5)');
        barGradient.addColorStop(0.5, 'rgba(59, 130, 246, 0.5)');
        barGradient.addColorStop(0.7, 'rgba(139, 92, 246, 0.5)');
        barGradient.addColorStop(1, 'transparent');

        this.ctx.fillStyle = barGradient;
        this.ctx.fillRect(this.width / 2 - barWidth / 2, barY - 2, barWidth, 4);

        // Glow effect
        const glowGradient = this.ctx.createRadialGradient(
            this.width / 2, this.height / 2, 0,
            this.width / 2, this.height / 2, 500
        );
        glowGradient.addColorStop(0, 'rgba(139, 92, 246, 0.08)');
        glowGradient.addColorStop(1, 'transparent');
        this.ctx.fillStyle = glowGradient;
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Corner decorations
        this.ctx.strokeStyle = 'rgba(139, 92, 246, 0.5)';
        this.ctx.lineWidth = 2;

        const cornerSize = 100;

        // Top left
        this.ctx.beginPath();
        this.ctx.moveTo(50, 50 + cornerSize);
        this.ctx.lineTo(50, 50);
        this.ctx.lineTo(50 + cornerSize, 50);
        this.ctx.stroke();

        // Top right
        this.ctx.beginPath();
        this.ctx.moveTo(this.width - 50, 50 + cornerSize);
        this.ctx.lineTo(this.width - 50, 50);
        this.ctx.lineTo(this.width - 50 - cornerSize, 50);
        this.ctx.stroke();

        // Bottom left
        this.ctx.beginPath();
        this.ctx.moveTo(50, this.height - 50 - cornerSize);
        this.ctx.lineTo(50, this.height - 50);
        this.ctx.lineTo(50 + cornerSize, this.height - 50);
        this.ctx.stroke();

        // Bottom right
        this.ctx.beginPath();
        this.ctx.moveTo(this.width - 50, this.height - 50 - cornerSize);
        this.ctx.lineTo(this.width - 50, this.height - 50);
        this.ctx.lineTo(this.width - 50 - cornerSize, this.height - 50);
        this.ctx.stroke();
    }

    // Helper: Render subtle stars
    renderStars() {
        const starCount = 50;
        for (let i = 0; i < starCount; i++) {
            const x = (i * 137.5) % this.width;
            const y = (i * 73.3) % (this.height * 0.6);
            const twinkle = (Math.sin(this.time * 2 + i) + 1) / 2;
            const opacity = 0.3 + twinkle * 0.4;
            const size = 1 + twinkle;

            this.ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
            this.ctx.beginPath();
            this.ctx.arc(x, y, size, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }

    // Render logo
    renderLogo() {
        if (!this.logo || !this.elements.logo.visible) return;

        const el = this.elements.logo;
        const x = el.x - el.width / 2;
        const y = el.y - el.height / 2;

        // Shadow
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        this.ctx.shadowBlur = 30;
        this.ctx.shadowOffsetY = 10;

        this.ctx.drawImage(this.logo, x, y, el.width, el.height);

        this.ctx.shadowBlur = 0;
        this.ctx.shadowOffsetY = 0;
    }

    // Render title
    renderTitle() {
        if (!this.title || !this.elements.title.visible) return;

        const el = this.elements.title;

        this.ctx.save();
        this.ctx.font = `bold ${el.fontSize}px "Space Grotesk", "Inter", sans-serif`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';

        // Glow effect
        this.ctx.shadowColor = 'rgba(139, 92, 246, 0.5)';
        this.ctx.shadowBlur = 20;

        // Gradient text
        const gradient = this.ctx.createLinearGradient(
            el.x - 200, el.y, el.x + 200, el.y
        );
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.5, '#e0e7ff');
        gradient.addColorStop(1, '#ffffff');
        this.ctx.fillStyle = gradient;

        this.ctx.fillText(this.title, el.x, el.y);
        this.ctx.restore();
    }

    // Render subtitle
    renderSubtitle() {
        if (!this.subtitle || !this.elements.subtitle.visible) return;

        const el = this.elements.subtitle;

        this.ctx.save();
        this.ctx.font = `500 ${el.fontSize}px "Inter", sans-serif`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';

        this.ctx.fillText(this.subtitle, el.x, el.y);
        this.ctx.restore();
    }

    // Render caption (subtitles)
    renderCaption() {
        if (!this.caption) return;

        const el = this.elements.caption;

        this.ctx.save();
        this.ctx.font = `600 ${el.fontSize}px "Inter", sans-serif`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';

        // Measure text for background
        const metrics = this.ctx.measureText(this.caption);
        const padding = 30;
        const bgWidth = metrics.width + padding * 2;
        const bgHeight = el.fontSize + padding;

        // Background pill
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
        this.roundRect(
            el.x - bgWidth / 2,
            el.y - bgHeight / 2,
            bgWidth,
            bgHeight,
            bgHeight / 2
        );
        this.ctx.fill();

        // Border
        this.ctx.strokeStyle = 'rgba(139, 92, 246, 0.4)';
        this.ctx.lineWidth = 2;
        this.roundRect(
            el.x - bgWidth / 2,
            el.y - bgHeight / 2,
            bgWidth,
            bgHeight,
            bgHeight / 2
        );
        this.ctx.stroke();

        // Text
        this.ctx.fillStyle = '#ffffff';
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        this.ctx.shadowBlur = 4;
        this.ctx.fillText(this.caption, el.x, el.y);

        this.ctx.restore();
    }

    // Helper: Rounded rectangle
    roundRect(x, y, w, h, r) {
        this.ctx.beginPath();
        this.ctx.moveTo(x + r, y);
        this.ctx.lineTo(x + w - r, y);
        this.ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        this.ctx.lineTo(x + w, y + h - r);
        this.ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        this.ctx.lineTo(x + r, y + h);
        this.ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        this.ctx.lineTo(x, y + r);
        this.ctx.quadraticCurveTo(x, y, x + r, y);
        this.ctx.closePath();
    }

    // Animation control
    startAnimation() {
        const animate = () => {
            this.render();
            this.animationFrame = requestAnimationFrame(animate);
        };
        animate();
    }

    stopAnimation() {
        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
            this.animationFrame = null;
        }
    }
}

window.TemplateRenderer = TemplateRenderer;
