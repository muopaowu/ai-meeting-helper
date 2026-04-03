export async function generateSummary(
  transcripts: string[],
  baseUrl: string,
  apiKey: string,
  model: string = 'gpt-4o'
): Promise<string> {
  try {
    return await window.api.generateSummary({
      transcripts,
      baseUrl,
      apiKey,
      model
    })
  } catch (err) {
    console.error('LLM Summary failed:', err)
    return `生成摘要发生错误: ${(err as Error).message}`
  }
}