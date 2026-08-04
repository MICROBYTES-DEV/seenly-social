/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

class WebRTCVideoCall extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.localStream = null;
    this.peerConnection = null;
    this.isMuted = false;
    this.isVideoOff = false;
    this.myid = this.getAttribute('myid') || '';
    this.targetid = this.getAttribute('targetid') || '';
    this.callType = this.getAttribute('call-type') || 'video'; // 'video' or 'voice'

    this.rtcConfig = {
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    };

    this.callStartTime = 0;
    this.timerInterval = null;

    this.handleSignalBound = this.handleSignal.bind(this);

    this.render();
  }

  async connectedCallback() {
    // Re-read attributes here since they may not be set during constructor
    this.myid = this.getAttribute('myid') || this.myid || '';
    this.targetid = this.getAttribute('targetid') || this.targetid || '';
    this.callType = this.getAttribute('call-type') || this.callType || 'video';

    this.statusEl = this.shadowRoot.querySelector('.status-text');
    this.timeEl = this.shadowRoot.querySelector('.time-text');
    this.localVideo = this.shadowRoot.querySelector('.local-video');
    this.remoteVideo = this.shadowRoot.querySelector('.remote-video');
    this.voiceAvatar = this.shadowRoot.querySelector('.voice-avatar-container');

    if (this.callType === 'voice') {
      this.isVideoOff = true;
      this.localVideo.style.display = 'none';
      this.remoteVideo.style.display = 'none';
      this.voiceAvatar.style.display = 'flex';
    }

    // Listen for incoming signals from ChatMessenger
    window.addEventListener('webrtc-signal', this.handleSignalBound);

    this.isCaller = !this.hasAttribute('incoming');
    if (this.isCaller) {
      this.restoreControls();
      try {
        await this.initMedia();
        this.updateStatus("Ringing...");
        this.setupPeerConnection();
        this.initiateCall();
      } catch (e) {
        // Init media handles error
      }
    } else {
      this.updateStatus("Incoming Call...");
      this.showIncomingUI();
    }
  }

  async initMedia() {
    try {
      const constraints = { audio: true, video: this.callType === 'video' };
      this.localStream = await navigator.mediaDevices.getUserMedia(constraints);
      if (this.callType === 'video') {
        this.localVideo.srcObject = this.localStream;
      }
    } catch (e) {
      this.updateStatus("Mic/Camera Error");
      console.error("Media error:", e);
      setTimeout(() => this.endCall(), 2000);
      throw e;
    }
  }

  showIncomingUI() {
    const controls = this.shadowRoot.querySelector('.controls');
    controls.innerHTML = `
      <button id="accept-btn" class="btn" style="background: #10b981; color: white;">
        <svg viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
      </button>
      <button id="reject-btn" class="btn btn-end">
        <svg viewBox="0 0 24 24"><path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="22" x2="2" y1="2" y2="22"/></svg>
      </button>
    `;
    this.shadowRoot.querySelector('#accept-btn').addEventListener('click', () => this.acceptCall());
    this.shadowRoot.querySelector('#reject-btn').addEventListener('click', () => this.rejectCall());
  }

  restoreControls() {
    const controls = this.shadowRoot.querySelector('.controls');
    controls.innerHTML = `
      <button id="mute-btn" class="btn btn-action">
        <svg viewBox="0 0 24 24"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
      </button>
      <button id="video-btn" class="btn btn-action">
        <svg viewBox="0 0 24 24"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>
      </button>
      <button id="end-btn" class="btn btn-end">
        <svg viewBox="0 0 24 24"><path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="22" x2="2" y1="2" y2="22"/></svg>
      </button>
    `;
    this.shadowRoot.querySelector('#mute-btn').addEventListener('click', () => this.toggleMute());
    this.shadowRoot.querySelector('#video-btn').addEventListener('click', () => this.toggleVideo());
    this.shadowRoot.querySelector('#end-btn').addEventListener('click', () => this.endCall());
    
    if (this.callType === 'voice') {
      const videoBtn = this.shadowRoot.querySelector('#video-btn');
      if (videoBtn) videoBtn.style.display = 'none';
    }
  }

  async acceptCall() {
    this.restoreControls();
    this.updateStatus("Connecting...");
    try {
      await this.initMedia();
      if (this.pendingOffer) {
        await this.handleOffer(this.pendingOffer);
      }
    } catch (e) {}
  }

  rejectCall() {
    this.sendSignal({
      type: 'call_end',
      sender_id: this.myid,
      target_id: this.targetid
    });
    this.endCall();
  }

  sendSignal(payload) {
    window.dispatchEvent(new CustomEvent('webrtc-send', { detail: payload }));
  }

  async handleSignal(event) {
    const payload = event.detail;
    if (payload.target_id === this.myid && payload.sender_id === this.targetid) {
      if (payload.type === 'call_offer') {
        if (!this.isCaller) {
          this.pendingOffer = payload.data;
        } else {
          // If caller receives an offer? Shouldn't happen unless double-call.
        }
      } else if (payload.type === 'call_answer') {
        await this.handleAnswer(payload.data);
        this.startCallTimer();
      } else if (payload.type === 'ice_candidate') {
        this.handleCandidate(payload.data);
      } else if (payload.type === 'call_end') {
        this.updateStatus("Ended");
        this.stopCallTimer();
        setTimeout(() => this.endCall(), 1000);
      }
    }
  }

  updateStatus(text) {
    if (this.statusEl) this.statusEl.textContent = text;
  }

  startCallTimer() {
    this.updateStatus("E2EE Encrypted");
    this.shadowRoot.querySelector('.pulse').style.background = '#10b981';
    this.callStartTime = Date.now();
    this.timeEl.style.display = 'block';
    
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      const diff = Math.floor((Date.now() - this.callStartTime) / 1000);
      const mins = String(Math.floor(diff / 60)).padStart(2, '0');
      const secs = String(diff % 60).padStart(2, '0');
      this.timeEl.textContent = `${mins}:${secs}`;
    }, 1000);
  }

  stopCallTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  setupPeerConnection() {
    this.peerConnection = new RTCPeerConnection(this.rtcConfig);
    
    this.localStream.getTracks().forEach(track => {
      this.peerConnection.addTrack(track, this.localStream);
    });

    this.peerConnection.ontrack = (event) => {
      if (event.track.kind === 'video' && this.remoteVideo && event.streams && event.streams[0]) {
        this.remoteVideo.srcObject = event.streams[0];
      }
      if (!this.timerInterval) {
        this.startCallTimer();
      }
    };

    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        this.sendSignal({
          type: 'ice_candidate',
          sender_id: this.myid,
          target_id: this.targetid,
          data: event.candidate
        });
      }
    };
  }

  async initiateCall() {
    const offer = await this.peerConnection.createOffer();
    await this.peerConnection.setLocalDescription(offer);
    this.sendSignal({
      type: 'call_offer',
      sender_id: this.myid,
      target_id: this.targetid,
      call_type: this.callType,
      data: offer
    });
  }

  async handleOffer(offer) {
    if (!this.peerConnection) this.setupPeerConnection();
    await this.peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await this.peerConnection.createAnswer();
    await this.peerConnection.setLocalDescription(answer);
    this.sendSignal({
      type: 'call_answer',
      sender_id: this.myid,
      target_id: this.targetid,
      data: answer
    });
    this.startCallTimer();
  }

  async handleAnswer(answer) {
    await this.peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
  }

  handleCandidate(candidate) {
    this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    this.localStream.getAudioTracks().forEach(t => t.enabled = !this.isMuted);
    const btn = this.shadowRoot.querySelector('#mute-btn');
    btn.innerHTML = this.isMuted ? 
      '<svg viewBox="0 0 24 24"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/><line x1="2" x2="22" y1="2" y2="22"/></svg>' : 
      '<svg viewBox="0 0 24 24"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>';
    btn.className = this.isMuted ? 'btn btn-off' : 'btn btn-action';
  }

  toggleVideo() {
    if (this.callType === 'voice') return;
    this.isVideoOff = !this.isVideoOff;
    this.localStream.getVideoTracks().forEach(t => t.enabled = !this.isVideoOff);
    const btn = this.shadowRoot.querySelector('#video-btn');
    btn.innerHTML = this.isVideoOff ? 
      '<svg viewBox="0 0 24 24"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/><line x1="2" x2="22" y1="2" y2="22"/></svg>' : 
      '<svg viewBox="0 0 24 24"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>';
    btn.className = this.isVideoOff ? 'btn btn-off' : 'btn btn-action';
    
    if (this.isVideoOff) {
      this.localVideo.style.display = 'none';
    } else {
      this.localVideo.style.display = 'block';
    }
  }

  endCall() {
    this.stopCallTimer();
    this.sendSignal({
        type: 'call_end',
        sender_id: this.myid,
        target_id: this.targetid
    });
    if (this.localStream) this.localStream.getTracks().forEach(t => t.stop());
    if (this.peerConnection) this.peerConnection.close();
    
    window.removeEventListener('webrtc-signal', this.handleSignalBound);
    this.dispatchEvent(new CustomEvent('end-call', { bubbles: true, composed: true }));
  }

  disconnectedCallback() {
    this.endCall();
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        .call-overlay {
          position: absolute;
          top: 0; left: 0; width: 100%; height: 100%;
          background: rgba(232, 235, 242, 0.4); 
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          z-index: 99999;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: space-between;
          padding: 40px 0;
          color: #1F2937;
          font-family: 'Inter', sans-serif;
          animation: fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          overflow: hidden;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        /* FULL FRAME VIDEO BACKGROUND */
        .remote-video {
          position: absolute;
          top: 0; left: 0; width: 100%; height: 100%;
          object-fit: cover;
          z-index: -2;
          background: #000;
        }

        /* Voice Call Avatar */
        .voice-avatar-container {
          position: absolute;
          top: 0; left: 0; width: 100%; height: 100%;
          display: none;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          z-index: -1;
          background: radial-gradient(circle at center, rgba(79, 70, 229, 0.15) 0%, transparent 70%);
        }

        .avatar-glow {
          width: 140px; height: 140px;
          border-radius: 50%;
          background: linear-gradient(135deg, #818cf8, #4f46e5);
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 0 50px rgba(79, 70, 229, 0.4);
          animation: breath 3s ease-in-out infinite alternate;
          color: white;
        }
        .avatar-glow svg { width: 60px; height: 60px; stroke-width: 1.5; }

        @keyframes breath {
          0% { transform: scale(0.95); box-shadow: 0 0 30px rgba(79, 70, 229, 0.3); }
          100% { transform: scale(1.05); box-shadow: 0 0 70px rgba(79, 70, 229, 0.6); }
        }

        /* HEADER STATUS */
        .header {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          z-index: 10;
          gap: 8px;
        }

        .status-badge {
          background: rgba(0, 0, 0, 0.3);
          backdrop-filter: blur(15px);
          padding: 8px 18px;
          border-radius: 50px;
          font-size: 13px;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 8px;
          color: white;
          border: 1px solid rgba(255,255,255,0.1);
          box-shadow: 0 4px 20px rgba(0,0,0,0.1);
        }

        .time-text {
          font-size: 32px;
          font-weight: 300;
          color: white;
          text-shadow: 0 2px 10px rgba(0,0,0,0.3);
          font-variant-numeric: tabular-nums;
          display: none;
        }

        .pulse {
          width: 8px; height: 8px;
          background: #FBBF24; /* Yellow ringing */
          border-radius: 50%;
          box-shadow: 0 0 10px currentColor;
          animation: pulse 1.5s infinite;
        }

        @keyframes pulse {
          0% { transform: scale(0.8); opacity: 1; }
          100% { transform: scale(2); opacity: 0; }
        }

        /* LOCAL PIP */
        .local-video {
          position: absolute;
          top: 30px;
          right: 20px;
          width: 110px;
          height: 160px;
          border-radius: 20px;
          object-fit: cover;
          box-shadow: 0 15px 35px rgba(0,0,0,0.3);
          border: 2px solid rgba(255,255,255,0.3);
          z-index: 10;
          transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .local-video:hover {
          transform: scale(1.05);
        }

        /* CONTROLS - HIGH GLASSMORPHISM */
        .controls {
          display: flex;
          gap: 20px;
          padding: 20px 35px;
          background: rgba(20, 20, 20, 0.3);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 999px;
          box-shadow: 0 20px 40px rgba(0,0,0,0.2);
          backdrop-filter: blur(25px);
          -webkit-backdrop-filter: blur(25px);
          z-index: 10;
        }

        .btn {
          width: 56px; height: 56px;
          border-radius: 50%;
          border: none;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 22px;
          transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
          outline: none;
        }

        .btn-action {
          background: rgba(255,255,255,0.15);
          color: white;
          border: 1px solid rgba(255,255,255,0.1);
        }

        .btn-action:hover {
          background: rgba(255,255,255,0.25);
          transform: translateY(-5px);
        }

        .btn-end {
          background: #EF4444;
          color: white;
          box-shadow: 0 0 20px rgba(239, 68, 68, 0.4);
        }

        .btn-end:hover {
          background: #DC2626;
          transform: translateY(-5px);
          box-shadow: 0 0 30px rgba(239, 68, 68, 0.6);
        }

        .btn-off {
          background: rgba(255,255,255,0.9);
          color: #1F2937;
        }

        svg {
          width: 24px;
          height: 24px;
          fill: none;
          stroke: currentColor;
          stroke-width: 2;
          stroke-linecap: round;
          stroke-linejoin: round;
        }
      </style>
      
      <div class="call-overlay">
        
        <div class="header">
          <div class="time-text">00:00</div>
          <div class="status-badge">
            <div class="pulse"></div>
            <span class="status-text">Connecting...</span>
          </div>
        </div>

        <video class="remote-video" autoplay playsinline></video>
        <video class="local-video" autoplay playsinline muted></video>

        <div class="voice-avatar-container">
          <div class="avatar-glow">
            <svg viewBox="0 0 24 24"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          </div>
        </div>

        <div class="controls">
          <!-- Populated by showIncomingUI() or restoreControls() -->
        </div>
      </div>
    `;
  }
}

if (!customElements.get('webrtc-video-call')) {
  customElements.define('webrtc-video-call', WebRTCVideoCall);
}
