const ICE = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
};

export class VoiceChat {
  constructor(socket) {
    this.socket = socket;
    this.peers = new Map();
    this.localStream = null;
    this.audioCtx = null;
    this.muted = false;
    this.enabled = false;
  }

  async start(options = {}) {
    this.audioCtx = new AudioContext();
    if (options.enabled === false) {
      this.localStream = null;
      this.enabled = false;
      this.muted = true;
    } else {
      try {
        this.localStream = options.stream || await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
          video: false
        });
        this.enabled = true;
        this.muted = Boolean(options.muted);
        this.setMuted(this.muted);
      } catch {
        this.localStream = null;
        this.enabled = false;
      }
    }
    this.setupMeter();

    this.socket.on('voice-offer', async ({ from, sdp }) => {
      const peer = this.ensurePeer(from, false);
      await peer.pc.setRemoteDescription(sdp);
      const answer = await peer.pc.createAnswer();
      await peer.pc.setLocalDescription(answer);
      this.socket.emit('voice-answer', { to: from, sdp: peer.pc.localDescription });
    });

    this.socket.on('voice-answer', async ({ from, sdp }) => {
      const peer = this.peers.get(from);
      if (!peer) return;
      await peer.pc.setRemoteDescription(sdp);
    });

    this.socket.on('voice-ice', async ({ from, candidate }) => {
      const peer = this.peers.get(from);
      if (!peer) return;
      try {
        await peer.pc.addIceCandidate(candidate);
      } catch {
        // Candidate may arrive before the remote description is ready.
      }
    });

    this.socket.on('player-left', (id) => this.closePeer(id));
  }

  ensurePeer(id, initiator) {
    if (this.peers.has(id)) return this.peers.get(id);

    const pc = new RTCPeerConnection(ICE);
    const peer = { pc, gain: null, audio: null };
    this.peers.set(id, peer);

    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => pc.addTrack(track, this.localStream));
    } else {
      pc.addTransceiver('audio', { direction: 'recvonly' });
    }

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.socket.emit('voice-ice', { to: id, candidate: event.candidate });
      }
    };

    pc.ontrack = (event) => {
      const stream = event.streams[0];
      if (!stream || !this.audioCtx) return;
      const source = this.audioCtx.createMediaStreamSource(stream);
      const gain = this.audioCtx.createGain();
      gain.gain.value = 1;
      source.connect(gain).connect(this.audioCtx.destination);
      peer.gain = gain;
      peer.audio = stream;
    };

    if (initiator) {
      pc.onnegotiationneeded = async () => {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        this.socket.emit('voice-offer', { to: id, sdp: pc.localDescription });
      };
    }

    return peer;
  }

  async call(id) {
    this.ensurePeer(id, true);
  }

  setupMeter() {
    if (!this.audioCtx || !this.localStream) {
      this.analyser = null;
      return;
    }
    const source = this.audioCtx.createMediaStreamSource(this.localStream);
    this.analyser = this.audioCtx.createAnalyser();
    this.analyser.fftSize = 256;
    source.connect(this.analyser);
    this.meterData = new Uint8Array(this.analyser.frequencyBinCount);
  }

  getVolume() {
    if (!this.analyser || this.muted) return 0;
    this.analyser.getByteFrequencyData(this.meterData);
    const sum = this.meterData.reduce((total, value) => total + value, 0);
    return Math.min(1, sum / this.meterData.length / 90);
  }

  async enableMic() {
    if (this.localStream) {
      this.enabled = true;
      this.setMuted(false);
      return true;
    }
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: false
      });
      this.enabled = true;
      this.muted = false;
      this.setupMeter();
      this.peers.forEach((peer) => {
        this.localStream.getTracks().forEach((track) => peer.pc.addTrack(track, this.localStream));
      });
      return true;
    } catch {
      this.enabled = false;
      return false;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    this.localStream?.getAudioTracks().forEach((track) => {
      track.enabled = !muted;
    });
  }

  updateProximity(local, remotes) {
    this.peers.forEach((peer, id) => {
      if (!peer.gain) return;
      const remote = remotes.get(id);
      if (!remote) {
        peer.gain.gain.value = 0;
        return;
      }
      const dx = local.x - remote.x;
      const dz = local.z - remote.z;
      const dist = Math.hypot(dx, dz);
      const volume = dist < 2.2 ? 1 : dist > 9 ? 0 : 1 - (dist - 2.2) / 6.8;
      peer.gain.gain.value = volume;
    });
  }

  closePeer(id) {
    const peer = this.peers.get(id);
    if (!peer) return;
    peer.pc.close();
    this.peers.delete(id);
  }
}
