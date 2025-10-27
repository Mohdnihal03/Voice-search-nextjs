"use client";

import { useState, useRef } from 'react';

export default function VoiceSearch() {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [duration, setDuration] = useState(null);
  
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const startRecording = async () => {
    try {
      setError('');
      setTranscript('');
      
      // Request microphone permission
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          channelCount: 1,           // Mono audio
          sampleRate: 16000,         // 16kHz for Whisper
          echoCancellation: true,
          noiseSuppression: true,
        } 
      });
      
      // Create MediaRecorder
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });
      
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];
      
      // Collect audio chunks
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };
      
      // Process when recording stops
      mediaRecorder.onstop = async () => {
        setIsProcessing(true);
        
        // Create audio blob
        const audioBlob = new Blob(chunksRef.current, { 
          type: 'audio/webm' 
        });
        
        // Send to API
        const formData = new FormData();
        formData.append('audio', audioBlob, 'recording.webm');
        
        try {
          const response = await fetch('/api/transcribe', {
            method: 'POST',
            body: formData
          });
          
          const data = await response.json();
          
          if (data.success) {
            setTranscript(data.text);
            setDuration(data.duration);
            setError('');
          } else {
            setError(data.error || 'Transcription failed');
          }
        } catch (err) {
          setError('Network error: ' + err.message);
        } finally {
          setIsProcessing(false);
        }
        
        // Stop all audio tracks
        stream.getTracks().forEach(track => track.stop());
      };
      
      // Start recording
      mediaRecorder.start();
      setIsRecording(true);
      
    } catch (err) {
      setError('Microphone access denied: ' + err.message);
      console.error(err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg p-8">
        <h2 className="text-3xl font-bold mb-6 text-gray-800">
          🎤 Voice Search
        </h2>
        
        <div className="space-y-6">
          {/* Recording Button */}
          <div className="flex justify-center">
            <button
              onClick={isRecording ? stopRecording : startRecording}
              disabled={isProcessing}
              className={`
                px-8 py-4 rounded-full font-semibold text-white
                transition-all duration-300 transform hover:scale-105
                disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none
                ${isRecording 
                  ? 'bg-red-500 hover:bg-red-600 animate-pulse' 
                  : 'bg-blue-500 hover:bg-blue-600'
                }
              `}
            >
              {isProcessing ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle 
                      className="opacity-25" 
                      cx="12" cy="12" r="10" 
                      stroke="currentColor" 
                      strokeWidth="4" 
                      fill="none"
                    />
                    <path 
                      className="opacity-75" 
                      fill="currentColor" 
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Processing...
                </span>
              ) : isRecording ? (
                '⏹️ Stop Recording'
              ) : (
                '🎤 Start Voice Search'
              )}
            </button>
          </div>
          
          {/* Recording Indicator */}
          {isRecording && (
            <div className="text-center text-red-500 font-semibold animate-pulse">
              🔴 Recording in progress...
            </div>
          )}
          
          {/* Error Display */}
          {error && (
            <div className="p-4 bg-red-50 border-l-4 border-red-500 rounded">
              <p className="text-red-700">
                <strong>Error:</strong> {error}
              </p>
            </div>
          )}
          
          {/* Transcript Display */}
          {transcript && (
            <div className="p-6 bg-gradient-to-r from-green-50 to-blue-50 border-l-4 border-green-500 rounded-lg">
              <h3 className="font-bold text-lg mb-2 text-gray-800">
                Search Query:
              </h3>
              <p className="text-xl text-gray-700 leading-relaxed">
                {transcript}
              </p>
              {duration && (
                <p className="text-sm text-gray-500 mt-2">
                  Processed in {duration}s
                </p>
              )}
            </div>
          )}
          
          {/* Instructions */}
          <div className="text-center text-sm text-gray-500">
            <p>Click the button and speak your search query</p>
            <p className="mt-1">Audio is processed securely on the server</p>
          </div>
        </div>
      </div>
    </div>
  );
}
