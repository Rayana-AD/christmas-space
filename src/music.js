const PLAYLIST = [
  { name: '铃儿响叮当', src: '/music/jingle-bells.mp3' },
  { name: '装饰大厅', src: '/music/deck-the-halls-band.mp3' },
  { name: '平安夜', src: '/music/silent-night.mp3' },
  { name: '圣诞树', src: '/music/o-christmas-tree.mp3' },
  { name: '普世欢腾', src: '/music/joy-to-the-world.mp3' },
  { name: '新生王歌', src: '/music/hark-the-herald.mp3' },
  { name: '圣善夜', src: '/music/o-holy-night.mp3' }
];

export class ChristmasMusic {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.analyser = null;
    this.meter = null;
    this.playing = false;
    this.outdoor = false;
    this.muted = false;
    this.volume = 0.32;
    this.songIndex = 0;
    this.bgm = null;
    this.bgmSource = null;
  }

  ensure() {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.musicBus = this.ctx.createGain();
    this.sfxBus = this.ctx.createGain();
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.meter = new Uint8Array(this.analyser.frequencyBinCount);
    this.musicBus.gain.value = 0.9;
    this.sfxBus.gain.value = 1;
    this.musicBus.connect(this.master);
    this.sfxBus.connect(this.master);
    this.master.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
    this.bgm = new Audio();
    this.bgm.preload = 'auto';
    this.bgm.crossOrigin = 'anonymous';
    this.bgm.addEventListener('ended', () => this.nextSong());
    this.applyGain();
  }

  connectBgm() {
    if (!this.ctx || !this.bgm || this.bgmSource) return;
    try {
      this.bgmSource = this.ctx.createMediaElementSource(this.bgm);
      this.bgmSource.connect(this.musicBus);
      this.bgm.volume = 1;
    } catch {
      this.bgm.volume = this.muted ? 0 : this.volume;
    }
  }

  applyGain() {
    if (this.master) this.master.gain.value = this.muted ? 0 : this.volume;
    if (this.bgm && !this.bgmSource) this.bgm.volume = this.muted ? 0 : this.volume;
  }

  async unlock() {
    this.ensure();
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    return this.ctx.state === 'running';
  }

  loadSong(index) {
    this.songIndex = (index + PLAYLIST.length) % PLAYLIST.length;
    this.bgm.src = PLAYLIST[this.songIndex].src;
  }

  async playCurrent() {
    this.connectBgm();
    try {
      await this.bgm.play();
      return true;
    } catch {
      return false;
    }
  }

  async nextSong() {
    if (!this.playing) return;
    this.loadSong(this.songIndex + 1);
    await this.playCurrent();
  }

  async start() {
    const ready = await this.unlock();
    this.connectBgm();
    if (!this.playing) {
      this.playing = true;
      this.loadSong(0);
    }
    const played = await this.playCurrent();
    return ready && played;
  }

  async resume() {
    const ready = await this.unlock();
    if (this.playing && this.bgm?.paused) await this.playCurrent();
    return ready;
  }

  setMuted(muted) {
    this.muted = muted;
    this.applyGain();
  }

  setVolume(volume) {
    this.volume = Math.min(1, Math.max(0, volume));
    this.applyGain();
  }

  setOutdoor(outdoor) {
    this.outdoor = outdoor;
  }

  currentSong() {
    return PLAYLIST[this.songIndex]?.name || '';
  }

  level() {
    if (!this.analyser || !this.meter) return 0;
    this.analyser.getByteFrequencyData(this.meter);
    const sum = this.meter.reduce((total, value) => total + value, 0);
    return sum / this.meter.length;
  }

  state() {
    if (this.bgm && !this.bgm.paused) return 'running';
    return this.ctx?.state || 'none';
  }

  tone(freq, time, duration, type, volume) {
    if (!this.ctx || !this.sfxBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0002), time + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain).connect(this.sfxBus);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  bell(time) {
    [784, 988, 1175, 1568].forEach((freq, index) => {
      this.tone(freq, time + index * 0.045, 0.75, 'sine', 0.32);
    });
  }

  chime() {
    if (!this.ctx) return;
    this.bell(this.ctx.currentTime);
  }

  pickup() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.tone(740, now, 0.16, 'triangle', 0.9);
    this.tone(988, now + 0.07, 0.2, 'sine', 0.75);
    this.tone(1318, now + 0.14, 0.22, 'sine', 0.5);
  }

  drop() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.tone(392, now, 0.18, 'triangle', 0.75);
    this.tone(294, now + 0.08, 0.24, 'sine', 0.6);
    this.tone(196, now + 0.14, 0.22, 'triangle', 0.38);
  }

  fanfare() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [523, 659, 784, 1046].forEach((freq, index) => {
      this.tone(freq, now + index * 0.12, 0.45, 'triangle', 0.7);
    });
  }

  whoosh() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.tone(180, now, 0.16, 'sawtooth', 0.12);
    this.tone(420, now + 0.03, 0.12, 'triangle', 0.08);
  }
}
