import { useCallback, useEffect, useRef, useState } from 'react';
import { InterfaceLang } from '../types';

export function getSpeechLocale(lang: InterfaceLang): string {
  if (lang === 'zh') return 'zh-HK';
  if (lang === 'en') return 'en-US';
  return 'es-ES';
}

export function useWalkieMic(
  lang: InterfaceLang,
  onAutoSend: (transcript: string) => void
) {
  const [isRecording, setIsRecording] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);
  const transcriptRef = useRef('');
  const targetLangRef = useRef(lang);
  targetLangRef.current = lang;
  const onSendRef = useRef(onAutoSend);
  onSendRef.current = onAutoSend;

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }
    };
  }, []);

  const startHold = useCallback(() => {
    setMicError(null);
    transcriptRef.current = '';
    setLiveTranscript('');

    const w = window as any;
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicError('Reconocimiento de voz no soportado en este navegador.');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = getSpeechLocale(targetLangRef.current);
      rec.interimResults = true;
      rec.continuous = true;
      rec.maxAlternatives = 1;

      rec.onresult = (evt: any) => {
        let combined = '';
        for (let i = 0; i < evt.results.length; i++) {
          combined += evt.results[i][0]?.transcript || '';
        }
        transcriptRef.current = combined.trim();
        setLiveTranscript(transcriptRef.current);
      };

      rec.onerror = (evt: any) => {
        if (evt?.error === 'not-allowed' || evt?.error === 'service-not-allowed') {
          setMicError('Permiso de micrófono denegado.');
        } else if (evt?.error !== 'aborted' && evt?.error !== 'no-speech') {
          setMicError('No se pudo capturar audio.');
        }
        setIsRecording(false);
      };

      rec.onend = () => {
        setIsRecording(false);
        const finalMsg = transcriptRef.current.trim();
        transcriptRef.current = '';
        setLiveTranscript('');
        if (finalMsg) {
          onSendRef.current(finalMsg);
        }
      };

      recognitionRef.current = rec;
      rec.start();
      setIsRecording(true);
    } catch {
      setMicError('No se pudo iniciar el micrófono walkie-talkie.');
      setIsRecording(false);
    }
  }, []);

  const stopHold = useCallback(() => {
    if (!recognitionRef.current) return;
    try {
      recognitionRef.current.stop();
    } catch {
      setIsRecording(false);
    }
  }, []);

  return {
    isRecording,
    liveTranscript,
    micError,
    startHold,
    stopHold,
  };
}
