/**
 * Dominion Apex - Spatial Audio Engine
 */

class AudioEngine {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.assets = {};
        this.voicePool = [];
        this.maxVoices = 10;
        
        window.gainNodeMaster = this.ctx.createGain();
        window.gainNodeMusic = this.ctx.createGain();
        window.gainNodeSFX = this.ctx.createGain();

        const savedMaster = localStorage.getItem('rts_vol_master') || '1';
        const savedMusic = localStorage.getItem('rts_vol_music') || '0.5';
        const savedSFX = localStorage.getItem('rts_vol_sfx') || '1';

        window.gainNodeMaster.gain.value = parseFloat(savedMaster);
        window.gainNodeMusic.gain.value = parseFloat(savedMusic);
        window.gainNodeSFX.gain.value = parseFloat(savedSFX);

        window.gainNodeMusic.connect(window.gainNodeMaster);
        window.gainNodeSFX.connect(window.gainNodeMaster);
        window.gainNodeMaster.connect(this.ctx.destination);

        this.bgMusic = null;
    }

    async loadAssets() {
        const sounds = {
            'ambient_town': '/audio/ambient.mp3',
            'sword_clash': '/audio/sword.wav',
            'gunshot': '/audio/gun.wav',
            'explosion': '/audio/boom.wav',
            'wall_collapse': '/audio/wall.wav'
        };

        for (const [key, url] of Object.entries(sounds)) {
            try {
                const response = await fetch(url);
                const arrayBuffer = await response.arrayBuffer();
                this.assets[key] = await this.ctx.decodeAudioData(arrayBuffer);
            } catch (err) {
                console.warn(`[Audio] Failed to load ${key}:`, err);
            }
        }
    }

    playBackgroundMusic(trackKey) {
        if (!this.assets[trackKey]) return;
        if (this.bgMusic) this.bgMusic.stop();

        const source = this.ctx.createBufferSource();
        source.buffer = this.assets[trackKey];
        source.loop = true;

        source.connect(window.gainNodeMusic);
        source.start();
        this.bgMusic = source;
    }

    playSpatialSFX(soundKey, targetX, targetY, camera) {
        if (!this.assets[soundKey]) return;
        
        // Voice Limiter
        if (this.voicePool.length >= this.maxVoices) {
            const oldest = this.voicePool.shift();
            oldest.stop();
        }

        const source = this.ctx.createBufferSource();
        source.buffer = this.assets[soundKey];

        // Spatial Math
        const centerX = window.innerWidth / 2;
        const screenX = targetX + camera.x;
        const distanceX = screenX - centerX;
        
        // Volume Falloff (Exponential)
        const distance = Math.sqrt(Math.pow(targetX - (-camera.x + centerX), 2));
        const volume = Math.max(0, Math.exp(-distance / 500));
        
        const gainNode = this.ctx.createGain();
        gainNode.gain.value = volume;

        // Stereo Panning
        const pan = Math.max(-1, Math.min(1, distanceX / centerX));
        const panner = this.ctx.createStereoPanner();
        panner.pan.value = pan;

        source.connect(panner).connect(gainNode).connect(window.gainNodeSFX);
        source.start();
        
        this.voicePool.push(source);
        source.onended = () => {
            this.voicePool = this.voicePool.filter(v => v !== source);
        };
    }
}

const audioEngine = new AudioEngine();
window.audioEngine = audioEngine;
创新
