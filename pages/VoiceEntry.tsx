import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, Square, Loader2, X, Info } from 'lucide-react';
import { analyzeAudioExpense } from '../services/geminiService';
import { blobToBase64 } from '../utils/audioUtils';

export const VoiceEntry: React.FC = () => {
  const navigate = useNavigate();
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error(err);
      setError('No se pudo acceder al micrófono. Verifica los permisos.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsProcessing(true);

      mediaRecorderRef.current.onstop = async () => {
        // Stop all tracks to release mic
        mediaRecorderRef.current?.stream.getTracks().forEach(track => track.stop());

        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        try {
          const base64 = await blobToBase64(blob);
          const data = await analyzeAudioExpense(base64, blob.type);
          
          // CRITICAL FIX: Use replace: true so the user doesn't come back to Voice when hitting back from Manual
          navigate('/manual', { 
            state: { prefill: data },
            replace: true 
          });

        } catch (err) {
          console.error(err);
          setError('No pude entender el audio. Por favor intenta de nuevo.');
          setIsProcessing(false);
        }
      };
    }
  };

  const handleCancel = () => {
    // Ensure mic is off
    if (mediaRecorderRef.current && isRecording) {
        mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
    // Go directly to home
    navigate('/');
  };

  return (
    <div className="relative flex h-screen w-full flex-col bg-[#f8f6f6] text-[#181111] overflow-hidden">
      
      {/* Top Bar: Close Button */}
      <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center z-50">
         <button 
           onClick={handleCancel}
           className="p-3 bg-white rounded-full shadow-sm text-slate-400 hover:text-slate-800 transition-colors"
         >
           <X size={24} />
         </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col items-center justify-center relative z-10 px-6">
        
        {/* Status Text & Examples */}
        <div className={`text-center space-y-4 transition-all duration-500 mb-12 ${isRecording ? 'opacity-50 scale-90 blur-[1px]' : 'opacity-100 scale-100'}`}>
           <h2 className="text-3xl font-black tracking-tight text-[#181111]">
              {isProcessing ? 'Procesando...' : 'Nuevo Gasto'}
           </h2>
           
           {!isProcessing && (
             <div className="space-y-2">
                <p className="text-lg text-slate-500 font-medium">
                  Toca el micrófono y di tu gasto
                </p>
                <div className="bg-white/60 p-4 rounded-2xl border border-slate-100 inline-block max-w-xs mx-auto">
                   <div className="flex items-center justify-center gap-2 text-slate-400 mb-1">
                      <Info size={14} /> <span className="text-xs uppercase font-bold tracking-wider">Ejemplo</span>
                   </div>
                   <p className="text-slate-700 italic text-sm">
                     "Compré carne en el super por 15 mil pesos con tarjeta de débito"
                   </p>
                </div>
             </div>
           )}
        </div>

        {/* Visualizer (Only visible when recording) */}
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full flex justify-center pointer-events-none transition-opacity duration-300 ${isRecording ? 'opacity-100' : 'opacity-0'}`}>
             <div className="flex items-center gap-1.5 h-32">
                <div className="w-2 rounded-full bg-[#ea2a33]/20 h-6 animate-pulse"></div>
                <div className="w-2 rounded-full bg-[#ea2a33]/40 h-12 animate-pulse delay-75"></div>
                <div className="w-2 rounded-full bg-[#ea2a33] h-20 shadow-[0_0_20px_rgba(234,42,51,0.6)] animate-pulse delay-100"></div>
                <div className="w-2 rounded-full bg-[#ea2a33]/40 h-12 animate-pulse delay-75"></div>
                <div className="w-2 rounded-full bg-[#ea2a33]/20 h-6 animate-pulse"></div>
             </div>
        </div>

        {/* Main Interaction Button */}
        <div className="relative z-20">
            {/* Ripples when recording */}
            {isRecording && (
                <>
                    <div className="absolute inset-0 rounded-full bg-[#ea2a33]/10 animate-ping opacity-75 duration-[2s]"></div>
                    <div className="absolute inset-[-20px] rounded-full border border-[#ea2a33]/20 animate-pulse duration-[1.5s]"></div>
                </>
            )}

            <button 
                onClick={isRecording ? stopRecording : startRecording}
                disabled={isProcessing}
                className={`relative flex items-center justify-center w-32 h-32 rounded-full text-white shadow-[0_10px_40px_-10px_rgba(234,42,51,0.4)] transition-all duration-300 transform 
                ${isRecording ? 'bg-[#ea2a33] scale-110' : 'bg-[#ea2a33] hover:scale-105 active:scale-95'}
                ${isProcessing ? 'bg-slate-300 cursor-not-allowed shadow-none' : ''}
                `}
            >
                {isProcessing ? (
                    <Loader2 size={48} className="animate-spin text-white" />
                ) : isRecording ? (
                    <Square size={40} fill="currentColor" className="text-white animate-pulse" />
                ) : (
                    <Mic size={56} strokeWidth={1.5} className="ml-0.5" />
                )}
            </button>
        </div>

        {/* Bottom Helper Text */}
        <div className="mt-12 h-10">
            {isRecording ? (
                <p className="text-[#ea2a33] font-bold tracking-wider animate-pulse uppercase text-sm">
                    Escuchando...
                </p>
            ) : isProcessing ? (
                <p className="text-slate-400 font-medium text-sm">
                    Analizando audio con IA...
                </p>
            ) : (
                <p className="text-slate-400 font-medium text-sm">
                    Toca para comenzar
                </p>
            )}
        </div>
      </div>

      {/* Error Toast */}
      {error && (
        <div className="absolute bottom-10 left-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-4">
            <div className="bg-red-50 text-red-600 px-4 py-4 rounded-2xl shadow-lg border border-red-100 flex items-center gap-3">
                <div className="p-2 bg-red-100 rounded-full shrink-0">
                    <X size={16} strokeWidth={3} />
                </div>
                <div className="flex-1 text-sm font-semibold leading-tight">
                    {error}
                </div>
                <button onClick={() => setError(null)} className="text-red-400 font-bold text-xs">OK</button>
            </div>
        </div>
      )}
    </div>
  );
};