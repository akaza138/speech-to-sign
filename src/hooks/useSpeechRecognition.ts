export interface SpeechResult {
  transcript: string;
  isFinal: boolean;
}

import { useState, useEffect, useCallback, useRef } from 'react';

export const useSpeechRecognition = () => {
  const [isListening, setIsListening] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const isListeningRef = useRef(false);
  const isStartingRef = useRef(false);
  const recognitionRef = useRef<any>(null);
  const SpeechRecognitionClassRef = useRef<any>(null);

  const attachHandlers = useCallback((recognition: any) => {
    recognition.onstart = () => {
      isListeningRef.current = true;
      isStartingRef.current = false;
      setIsListening(true);
      setIsTransitioning(false);
    };

    recognition.onresult = (event: any) => {
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          setTranscript(prev => prev + event.results[i][0].transcript);
        }
      }
    };

    recognition.onerror = (event: any) => {
      if (event.error === 'no-speech') return;

      console.error('Speech recognition error:', event.error);

      let message: string = event.error;
      if (event.error === 'network') {
        message =
          'Network error: The speech service could not be reached. ' +
          'If you are using Brave, disable Shields for this page, or try Chrome/Edge.';
      } else if (event.error === 'not-allowed') {
        message = 'Microphone access denied. Please allow microphone permissions.';
      }

      setError(message);
      isListeningRef.current = false;
      isStartingRef.current = false;
      setIsListening(false);
      setIsTransitioning(false);

      // Recreate the instance so the next Start attempt works cleanly
      if (SpeechRecognitionClassRef.current) {
        const fresh = new SpeechRecognitionClassRef.current();
        fresh.continuous = true;
        fresh.interimResults = true;
        attachHandlers(fresh);
        recognitionRef.current = fresh;
      }
    };

    recognition.onend = () => {
      isListeningRef.current = false;
      isStartingRef.current = false;
      setIsListening(false);
      setIsTransitioning(false);

      // Recreate so we can start again without errors
      if (SpeechRecognitionClassRef.current) {
        const fresh = new SpeechRecognitionClassRef.current();
        fresh.continuous = true;
        fresh.interimResults = true;
        attachHandlers(fresh);
        recognitionRef.current = fresh;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setError('Speech Recognition API not supported in this browser.');
      return;
    }

    SpeechRecognitionClassRef.current = SR;

    const instance = new SR();
    instance.continuous = true;
    instance.interimResults = true;
    attachHandlers(instance);
    recognitionRef.current = instance;
  }, [attachHandlers]);

  const startListening = useCallback(() => {
    if (recognitionRef.current && !isListeningRef.current && !isStartingRef.current) {
      setError(null);
      setIsTransitioning(true);
      isStartingRef.current = true;
      try {
        recognitionRef.current.start();
      } catch (err: any) {
        console.error('Speech recognition start failed:', err);
        isStartingRef.current = false;
        if (err.name === 'InvalidStateError') {
          // Already running — treat as listening
          isListeningRef.current = true;
          setIsListening(true);
          setIsTransitioning(false);
        } else {
          setError(err.message || 'Failed to start speech recognition.');
          setIsTransitioning(false);
        }
      }
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current && (isListeningRef.current || isStartingRef.current)) {
      setIsTransitioning(true);
      try {
        recognitionRef.current.stop();
      } catch (err) {
        console.error('Speech recognition stop failed:', err);
      }
      isListeningRef.current = false;
      isStartingRef.current = false;
      setIsListening(false);
    }
  }, []);

  return { isListening, isTransitioning, transcript, error, startListening, stopListening, setTranscript };
};
