import React, { useState, useEffect, useRef } from 'react'

interface AudioRecorderProps {
  onStart: () => void;
  onStop: () => void;
}

export default function AudioRecorder({ onStart, onStop }: AudioRecorderProps) {
  const [recording, setRecording] = useState(false)
  const [sources, setSources] = useState<any[]>([])
  const [selectedSource, setSelectedSource] = useState<string>('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  
  const streamRef = useRef<MediaStream | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const animationFrameRef = useRef<number>()
  const recordingRef = useRef(false)

  useEffect(() => {
    // Get available sources
    window.api.getDesktopSources().then((srcs) => {
      setSources(srcs)
      if (srcs.length > 0) {
        // Try to find the "Entire Screen" source
        const screenSource = srcs.find(s => s.name === 'Entire Screen' || s.name === 'Screen 1')
        setSelectedSource(screenSource ? screenSource.id : srcs[0].id)
      }
    })
  }, [])

  const startRecording = async () => {
    if (!selectedSource) return

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          mandatory: {
            chromeMediaSource: 'desktop'
          }
        } as any,
        video: {
          mandatory: {
            chromeMediaSource: 'desktop',
            chromeMediaSourceId: selectedSource
          }
        } as any
      })

      // We only want the audio track, but desktop audio capture in Electron 
      // often requires requesting video with chromeMediaSource as well.
      // We'll extract just the audio if it exists.
      const audioTracks = stream.getAudioTracks()
      if (audioTracks.length === 0) {
        alert('无法获取系统音频。在macOS上可能需要第三方虚拟声卡，在Windows上通常可以直接获取。')
        stream.getTracks().forEach(track => track.stop())
        return
      }

      // Create a new stream with only audio
      const audioStream = new MediaStream(audioTracks)

      // Stop video tracks to save resources
      stream.getVideoTracks().forEach(track => track.stop())
      streamRef.current = stream

      // Setup audio visualization and processing
      audioContextRef.current = new AudioContext({ sampleRate: 16000 })
      analyserRef.current = audioContextRef.current.createAnalyser()
      analyserRef.current.fftSize = 256
      const source = audioContextRef.current.createMediaStreamSource(audioStream)
      source.connect(analyserRef.current)
      
      drawWaveform()

      // Setup PCM recording via ScriptProcessor
      const processor = audioContextRef.current.createScriptProcessor(4096, 1, 1)
      processorRef.current = processor
      recordingRef.current = true

      processor.onaudioprocess = (e) => {
        if (!recordingRef.current) return
        const inputData = e.inputBuffer.getChannelData(0)
        const pcm16 = new Int16Array(inputData.length)
        for (let i = 0; i < inputData.length; i++) {
          const s = Math.max(-1, Math.min(1, inputData[i]))
          pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF
        }
        window.api.sendAudioChunk(pcm16.buffer)
      }

      source.connect(processor)
      const gainNode = audioContextRef.current.createGain()
      gainNode.gain.value = 0 // Mute to avoid feedback loop
      processor.connect(gainNode)
      gainNode.connect(audioContextRef.current.destination)

      setRecording(true)

      // Notify parent that recording started
      onStart()

    } catch (err) {
      console.error('Failed to capture audio:', err)
      alert('捕获音频失败: ' + (err as Error).message)
    }
  }

  const stopRecording = () => {
    recordingRef.current = false
    
    if (processorRef.current) {
      processorRef.current.disconnect()
      processorRef.current = null
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
    
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
    }
    
    if (audioContextRef.current) {
      audioContextRef.current.close()
    }

    setRecording(false)
    onStop()
    
    // Clear canvas
    const canvas = canvasRef.current
    if (canvas) {
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
      }
    }
  }

  const drawWaveform = () => {
    if (!canvasRef.current || !analyserRef.current) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const bufferLength = analyserRef.current.frequencyBinCount
    const dataArray = new Uint8Array(bufferLength)

    const draw = () => {
      animationFrameRef.current = requestAnimationFrame(draw)

      analyserRef.current!.getByteTimeDomainData(dataArray)

      ctx.fillStyle = 'rgb(243, 244, 246)' // Tailwind gray-100
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      ctx.lineWidth = 2
      ctx.strokeStyle = 'rgb(59, 130, 246)' // Tailwind blue-500
      ctx.beginPath()

      const sliceWidth = canvas.width * 1.0 / bufferLength
      let x = 0

      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0
        const y = v * canvas.height / 2

        if (i === 0) {
          ctx.moveTo(x, y)
        } else {
          ctx.lineTo(x, y)
        }

        x += sliceWidth
      }

      ctx.lineTo(canvas.width, canvas.height / 2)
      ctx.stroke()
    }

    draw()
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <label className="block text-sm font-medium text-slate-500 mb-2">选择录制区域</label>
        <select 
          className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all cursor-pointer"
          value={selectedSource}
          onChange={e => setSelectedSource(e.target.value)}
          disabled={recording}
        >
          {sources.map(s => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>
      
      <div className="mt-2">
        {!recording ? (
          <button 
            className="w-full bg-blue-600 text-white py-3.5 rounded-xl hover:bg-blue-700 transition-all shadow-md shadow-blue-500/20 font-medium tracking-wide flex items-center justify-center gap-2"
            onClick={startRecording}
          >
            <div className="w-2.5 h-2.5 rounded-full bg-red-400 animate-pulse"></div>
            开始录制
          </button>
        ) : (
          <button 
            className="w-full bg-slate-800 text-white py-3.5 rounded-xl hover:bg-slate-900 transition-all shadow-md shadow-slate-800/20 font-medium tracking-wide flex items-center justify-center gap-2"
            onClick={stopRecording}
          >
            <div className="w-2.5 h-2.5 rounded-sm bg-red-500"></div>
            停止录制
          </button>
        )}
      </div>
      
      <div className="mt-4">
        <label className="block text-sm font-medium text-slate-500 mb-2 flex justify-between">
          <span>音频波形</span>
          {recording && <span className="text-emerald-500 text-xs animate-pulse">正在接收声音...</span>}
        </label>
        <div className="w-full bg-slate-50 rounded-xl border border-slate-200 overflow-hidden h-32 shadow-inner">
          <canvas 
            ref={canvasRef} 
            width={800} 
            height={128} 
            className="w-full h-full opacity-80"
          />
        </div>
      </div>
    </div>
  )
}