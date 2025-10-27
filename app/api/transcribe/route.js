import { NextResponse } from 'next/server';
import WhisperSingleton from '@/app/lib/whisper';
import ffmpeg from 'fluent-ffmpeg';
import { PassThrough, Readable } from 'stream';
import path from 'path';
import { fileURLToPath } from 'url';
import { performance } from 'perf_hooks';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Resolve ffmpeg-static path correctly
let ffmpegPath = path.join(process.cwd(), 'node_modules', 'ffmpeg-static', 'ffmpeg.exe');

export async function POST(request) {
  try {
    // Get the audio file from form data
    const formData = await request.formData();
    const audioFile = formData.get('audio');
    
    if (!audioFile) {
      return NextResponse.json(
        { error: 'No audio file provided' },
        { status: 400 }
      );
    }

    // Convert File to Buffer
    const arrayBuffer = await audioFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Set the path to the ffmpeg static binary
    console.log('Setting ffmpeg path to:', ffmpegPath);
    ffmpeg.setFfmpegPath(ffmpegPath);

    // Convert the audio buffer to a 16-kHz, 16-bit signed-integer, mono-channel PCM stream.
    const audioData = await new Promise((resolve, reject) => {
      try {
        const chunks = []; 
        const passthrough = new PassThrough(); 
        
        // Create a readable stream from the buffer
        const readableStream = new Readable();
        readableStream.push(buffer);
        readableStream.push(null);

        ffmpeg(readableStream)
          .fromFormat('webm')
          .toFormat('s16le')
          .audioChannels(1)
          .audioFrequency(16000)
          .on('error', (err) => {
              console.error('ffmpeg error:', err);
              reject(new Error('Failed to convert audio: ' + err.message));
          })
          .pipe(passthrough, { end: true });
          
        passthrough.on('data', (chunk) => chunks.push(chunk));
        passthrough.on('end', () => resolve(Buffer.concat(chunks)));
        passthrough.on('error', (err) => {
          console.error('passthrough error:', err);
          reject(err);
        });
      } catch (err) {
        console.error('Setup error:', err);
        reject(err);
      }

    });


    
    // Get transcriber instance
    const transcriber = await WhisperSingleton.getInstance();
    
    // Measure performance
    const startTime = performance.now();
    
    // Transcribe audio
    // Convert PCM buffer to Float32Array (assuming 16-bit PCM at 16kHz)
    const sampleCount = Math.floor(audioData.byteLength / 2);
    const pcmData = new Int16Array(audioData.buffer, audioData.byteOffset, sampleCount);
    const floatData = Float32Array.from(pcmData, (sample) => sample / 32768.0);
    
    console.log('Audio data prepared - length:', floatData.length, 'samples (~' + (floatData.length / 16000).toFixed(2) + 's)');
    
    // Call transcriber with the audio data
    const output = await transcriber(floatData, { 
      sampling_rate: 16000 // Audio is already converted to 16kHz mono by ffmpeg
    });
    
    // Trigger garbage collection if available
    if (global.gc) {
      global.gc();
    }
    
    const endTime = performance.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);
    
    console.log(`Transcription completed in ${duration} seconds`);
    
    return NextResponse.json({
      success: true,
      text: output.text,
      duration: duration,
      chunks: output.chunks || [] // Word-level timestamps if available
    });
    
  } catch (error) {
    console.error('Transcription error:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Transcription failed', 
        details: error.message 
      },
      { status: 500 }
    );
  }
}

// Optional: Handle GET requests for health checks
export async function GET() {
  return NextResponse.json({ 
    status: 'ok', 
    message: 'Whisper transcription API is running' 
  });
}
