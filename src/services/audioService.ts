// Web Audio procedural ambient sound generator

export type SoundType = 'rain' | 'waves' | 'fireplace' | 'whitenoise' | 'lofi-ambient'

class AmbientAudioEngine {
  private ctx: AudioContext | null = null
  private gainNode: GainNode | null = null
  private analyserNode: AnalyserNode | null = null
  private activeNodes: (AudioNode | AudioScheduledSourceNode)[] = []
  private isPlaying = false
  private currentType: SoundType = 'rain'
  private volume = 0.5

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new AudioCtx()
      this.gainNode = this.ctx.createGain()
      this.gainNode.gain.setValueAtTime(this.volume, this.ctx.currentTime)

      this.analyserNode = this.ctx.createAnalyser()
      this.analyserNode.fftSize = 64
      this.gainNode.connect(this.analyserNode)
      this.analyserNode.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume()
    }
  }

  public getAnalyser(): AnalyserNode | null {
    return this.analyserNode
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol))
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05)
    }
  }

  public getVolume(): number {
    return this.volume
  }

  public getIsPlaying(): boolean {
    return this.isPlaying
  }

  public getCurrentType(): SoundType {
    return this.currentType
  }

  private stopCurrentNodes() {
    this.activeNodes.forEach(node => {
      try {
        if ('stop' in node) {
          (node as AudioScheduledSourceNode).stop()
        }
        node.disconnect()
      } catch {
        // ignore disconnect errors
      }
    })
    this.activeNodes = []
  }

  private createNoiseBuffer(): AudioBuffer {
    if (!this.ctx) throw new Error('AudioContext not ready')
    const bufferSize = 5 * this.ctx.sampleRate
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate)
    const output = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1
    }
    return buffer
  }

  public play(type: SoundType = this.currentType) {
    this.initContext()
    if (!this.ctx || !this.gainNode) return

    this.stopCurrentNodes()
    this.currentType = type
    this.isPlaying = true

    const noiseBuffer = this.createNoiseBuffer()

    if (type === 'whitenoise') {
      const noiseSource = this.ctx.createBufferSource()
      noiseSource.buffer = noiseBuffer
      noiseSource.loop = true

      const filter = this.ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(1200, this.ctx.currentTime)

      noiseSource.connect(filter)
      filter.connect(this.gainNode)
      noiseSource.start()
      this.activeNodes.push(noiseSource, filter)
    } else if (type === 'rain') {
      // Pink noise + lowpass filter simulating soothing rainfall
      const noiseSource = this.ctx.createBufferSource()
      noiseSource.buffer = noiseBuffer
      noiseSource.loop = true

      const lowpass = this.ctx.createBiquadFilter()
      lowpass.type = 'lowpass'
      lowpass.frequency.setValueAtTime(800, this.ctx.currentTime)

      const highpass = this.ctx.createBiquadFilter()
      highpass.type = 'highpass'
      highpass.frequency.setValueAtTime(150, this.ctx.currentTime)

      noiseSource.connect(lowpass)
      lowpass.connect(highpass)
      highpass.connect(this.gainNode)
      noiseSource.start()
      this.activeNodes.push(noiseSource, lowpass, highpass)
    } else if (type === 'waves') {
      // Modulated noise simulating rhythmic ocean tides
      const noiseSource = this.ctx.createBufferSource()
      noiseSource.buffer = noiseBuffer
      noiseSource.loop = true

      const filter = this.ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(400, this.ctx.currentTime)
      filter.Q.setValueAtTime(1.5, this.ctx.currentTime)

      const waveGain = this.ctx.createGain()
      waveGain.gain.setValueAtTime(0.3, this.ctx.currentTime)

      // LFO for slow tidal swell
      const lfo = this.ctx.createOscillator()
      lfo.frequency.setValueAtTime(0.12, this.ctx.currentTime) // ~8 seconds period
      const lfoGain = this.ctx.createGain()
      lfoGain.gain.setValueAtTime(0.35, this.ctx.currentTime)

      lfo.connect(lfoGain)
      lfoGain.connect(waveGain.gain)

      noiseSource.connect(filter)
      filter.connect(waveGain)
      waveGain.connect(this.gainNode)

      lfo.start()
      noiseSource.start()
      this.activeNodes.push(noiseSource, filter, waveGain, lfo, lfoGain)
    } else if (type === 'fireplace') {
      // Deep rumble + subtle highpass crackle
      const rumbleSource = this.ctx.createBufferSource()
      rumbleSource.buffer = noiseBuffer
      rumbleSource.loop = true

      const rumbleFilter = this.ctx.createBiquadFilter()
      rumbleFilter.type = 'lowpass'
      rumbleFilter.frequency.setValueAtTime(250, this.ctx.currentTime)

      rumbleSource.connect(rumbleFilter)
      rumbleFilter.connect(this.gainNode)
      rumbleSource.start()
      this.activeNodes.push(rumbleSource, rumbleFilter)
    } else if (type === 'lofi-ambient') {
      // Warm vinyl hum + gentle harmonic chord drone
      const droneOsc1 = this.ctx.createOscillator()
      droneOsc1.type = 'sine'
      droneOsc1.frequency.setValueAtTime(146.83, this.ctx.currentTime) // D3

      const droneOsc2 = this.ctx.createOscillator()
      droneOsc2.type = 'triangle'
      droneOsc2.frequency.setValueAtTime(220.0, this.ctx.currentTime) // A3

      const droneGain = this.ctx.createGain()
      droneGain.gain.setValueAtTime(0.15, this.ctx.currentTime)

      const filter = this.ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(500, this.ctx.currentTime)

      droneOsc1.connect(droneGain)
      droneOsc2.connect(droneGain)
      droneGain.connect(filter)
      filter.connect(this.gainNode)

      droneOsc1.start()
      droneOsc2.start()
      this.activeNodes.push(droneOsc1, droneOsc2, droneGain, filter)
    }
  }

  public stop() {
    this.stopCurrentNodes()
    this.isPlaying = false
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {})
    }
  }

  public togglePlay(type?: SoundType): boolean {
    if (this.isPlaying) {
      this.stop()
      return false
    } else {
      this.play(type || this.currentType)
      return true
    }
  }
}

export const audioEngine = new AmbientAudioEngine()
