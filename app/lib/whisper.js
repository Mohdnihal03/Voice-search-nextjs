import { pipeline } from '@xenova/transformers';

class WhisperSingleton {
  static task = 'automatic-speech-recognition';
  static model = 'Xenova/whisper-tiny.en'; // ~39MB, faster, less memory
  static instance = null;

  static async getInstance(progress_callback = null) {
    if (this.instance === null) {
      console.log('Loading Whisper model...');
      this.instance = await pipeline(this.task, this.model, { 
        progress_callback 
      });
      console.log('Whisper model loaded successfully');
    }
    return this.instance;
  }
}

export default WhisperSingleton;
