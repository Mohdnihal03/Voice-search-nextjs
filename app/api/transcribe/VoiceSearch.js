// "use client";

// import { useState, useRef } from 'react';

// export default function VoiceSearch() {
//   const [isRecording, setIsRecording] = useState(false);
//   const [transcript, setTranscript] = useState('');
//   const [isLoading, setIsLoading] = useState(false);
//   const mediaRecorderRef = useRef(null);
//   const audioChunksRef = useRef([]);

//   const handleStartRecording = async () => {
//     setTranscript('');
//     setIsLoading(false);
//     setIsRecording(true);

//     try {
//       const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
//       mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: 'audio/webm' });
//       audioChunksRef.current = [];

//       mediaRecorderRef.current.ondataavailable = (event) => {
//         if (event.data.size > 0) {
//           audioChunksRef.current.push(event.data);
//         }
//       };

//       mediaRecorderRef.current.onstop = async () => {
//         setIsLoading(true);
//         const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
//         const audioFile = new File([audioBlob], "recording.webm", { type: "audio/webm" });

//         const formData = new FormData();
//         formData.append('audio', audioFile);

//         try {
//           const response = await fetch('/api/transcribe', {
//             method: 'POST',
//             body: formData,
//           });

//           if (!response.ok) {
//             const errorData = await response.json();
//             throw new Error(errorData.details || 'Transcription failed');
//           }

//           const result = await response.json();
//           setTranscript(result.text);
//         } catch (error) {
//           console.error('Error transcribing audio:', error);
//           setTranscript(`Error: ${error.message}`);
//         } finally {
//           setIsLoading(false);
//           // Stop all tracks on the stream to turn off the mic light
//           stream.getTracks().forEach(track => track.stop());
//         }
//       };

//       mediaRecorderRef.current.start();
//     } catch (error) {
//       console.error('Error accessing microphone:', error);
//       setTranscript('Error: Could not access microphone. Please grant permission.');
//       setIsRecording(false);
//     }
//   };

//   const handleStopRecording = () => {
//     if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
//       mediaRecorderRef.current.stop();
//     }
//     setIsRecording(false);
//   };

//   const buttonText = isRecording ? 'Stop Recording' : 'Start Recording';
//   const handleClick = isRecording ? handleStopRecording : handleStartRecording;

//   return (
//     <div className="container mx-auto max-w-2xl text-center p-4">
//       <h1 className="text-4xl font-bold text-gray-800 mb-4">Voice Search</h1>
//       <p className="text-gray-600 mb-8">
//         Click the button and start speaking. We'll transcribe your voice to text in real-time.
//       </p>

//       <div className="bg-white p-6 rounded-lg shadow-md">
//         <button
//           onClick={handleClick}
//           disabled={isLoading}
//           className={`px-6 py-3 text-white font-semibold rounded-lg transition-colors duration-300 ${
//             isRecording
//               ? 'bg-red-500 hover:bg-red-600'
//               : 'bg-blue-500 hover:bg-blue-600'
//           } disabled:bg-gray-400 disabled:cursor-not-allowed`}
//         >
//           {isLoading ? 'Processing...' : buttonText}
//         </button>

//         <div className="mt-6 p-4 border rounded-md bg-gray-50 min-h-[100px] text-left">
//           <p className="text-gray-700 whitespace-pre-wrap">
//             {transcript || 'Your transcribed text will appear here...'}
//           </p>
//         </div>
//       </div>
//     </div>
//   );
// }