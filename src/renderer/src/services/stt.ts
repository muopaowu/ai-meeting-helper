export async function transcribeAudio(
  blob: Blob,
  baseUrl: string,
  apiKey: string,
  model: string = 'whisper-1'
): Promise<string> {
  try {
    const buffer = await blob.arrayBuffer()
    const text = await window.api.transcribeAudio({
      buffer,
      baseUrl,
      apiKey,
      model
    })
    return text.trim()
  } catch (err) {
    console.error('Transcription failed:', err)
    return '' // fail silently for slices, or handle gracefully
  }
}