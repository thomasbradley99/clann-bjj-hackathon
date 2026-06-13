'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { unsafe_createClientWithApiKey } from '@anam-ai/js-sdk';
import { PERSONAS, getDefaultPersona } from '@/lib/personas';
import type { PersonaConfig } from '@/lib/anamService';

interface RoganAICoachProps {
  video: any;
  analysis: any;
}

type PersonaStatus = 'inactive' | 'loading' | 'ready' | 'error';

export default function RoganAICoach({ video, analysis }: RoganAICoachProps) {
  const [anamPersona, setAnamPersona] = useState<any>(null);
  const [personaStatus, setPersonaStatus] = useState<PersonaStatus>('inactive');
  const [selectedPersona, setSelectedPersona] = useState<PersonaConfig>(getDefaultPersona());
  const [isCoachActive, setIsCoachActive] = useState(false);
  const [showPersonaMenu, setShowPersonaMenu] = useState(false);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [position, setPosition] = useState<{ x: number; y: number }>({ x: 16, y: 16 });
  const [isDragging, setIsDragging] = useState(false);

  const anamPersonaRef = useRef<any>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragHandleRef = useRef<HTMLDivElement | null>(null);
  const dragOffsetRef = useRef<{ offsetX: number; offsetY: number } | null>(null);
  const sizeRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });
  const hasPositionInitialisedRef = useRef(false);

  const clampPosition = useCallback((x: number, y: number) => {
    if (typeof window === 'undefined') {
      return { x, y };
    }

    const { width, height } = sizeRef.current;
    const margin = 16;
    const maxX = Math.max(margin, window.innerWidth - width - margin);
    const maxY = Math.max(margin, window.innerHeight - height - margin);

    return {
      x: Math.min(Math.max(x, margin), maxX),
      y: Math.min(Math.max(y, margin), maxY),
    };
  }, []);

  const updateContainerSize = useCallback(() => {
    if (!containerRef.current || typeof window === 'undefined') return;

    const rect = containerRef.current.getBoundingClientRect();
    sizeRef.current = { width: rect.width, height: rect.height };
    setPosition((prev) => {
      const clamped = clampPosition(prev.x, prev.y);
      if (clamped.x === prev.x && clamped.y === prev.y) {
        return prev;
      }
      return clamped;
    });
  }, [clampPosition]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const initializePosition = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      sizeRef.current = { width: rect.width, height: rect.height };
      const margin = 16;
      setPosition({
        x: Math.max(margin, window.innerWidth - rect.width - margin),
        y: Math.max(margin, window.innerHeight - rect.height - margin),
      });
    };

    if (!hasPositionInitialisedRef.current) {
      hasPositionInitialisedRef.current = true;
      requestAnimationFrame(initializePosition);
    } else {
      updateContainerSize();
    }
  }, [isCoachActive, personaStatus, updateContainerSize]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () => {
      updateContainerSize();
    };
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [updateContainerSize]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const handleElement = dragHandleRef.current;
    if (!handleElement || !handleElement.contains(event.target as Node)) {
      return;
    }

    const rect = containerRef.current.getBoundingClientRect();
    dragOffsetRef.current = {
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
    };

    setIsDragging(true);
    containerRef.current.setPointerCapture(event.pointerId);
    document.body.style.userSelect = 'none';
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragOffsetRef.current) return;

    const nextPosition = clampPosition(
      event.clientX - dragOffsetRef.current.offsetX,
      event.clientY - dragOffsetRef.current.offsetY
    );

    setPosition(nextPosition);
  };

  const endDrag = useCallback((event?: PointerEvent | React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(false);
    dragOffsetRef.current = null;
    document.body.style.userSelect = '';

    if (event && 'currentTarget' in event && event.currentTarget && 'releasePointerCapture' in event.currentTarget) {
      try {
        (event.currentTarget as HTMLElement).releasePointerCapture((event as React.PointerEvent<HTMLDivElement>).pointerId);
      } catch {
        // ignore
      }
    }
  }, []);

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    endDrag(event);
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePointerUpWindow = () => {
      if (isDragging) {
        endDrag();
      }
    };
    window.addEventListener('pointerup', handlePointerUpWindow);
    return () => {
      window.removeEventListener('pointerup', handlePointerUpWindow);
    };
  }, [isDragging, endDrag]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (anamPersonaRef.current) {
        try {
          anamPersonaRef.current.stopStreaming().catch(console.error);
        } catch (error) {
          console.error('Error stopping persona:', error);
        }
      }
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => t.stop());
        micStreamRef.current = null;
      }
    };
  }, []);

  const activateCoach = async () => {
    try {
      setPersonaStatus('loading');
      setIsCoachActive(true);
      setIsMicMuted(false);

      const ANAM_API_KEY = process.env.NEXT_PUBLIC_ANAM_API_KEY || '';
      if (!ANAM_API_KEY) {
        throw new Error('Missing NEXT_PUBLIC_ANAM_API_KEY');
      }

      // Build persona config exactly like working hackathon version
      const personaConfig: any = {
        personaId: selectedPersona.personaId,
      };

      console.log('🚀 Creating Anam client with personaId:', selectedPersona.personaId);

      const anamClient = unsafe_createClientWithApiKey(ANAM_API_KEY, personaConfig);

      const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = micStream;
      const micLabel = micStream.getAudioTracks()[0]?.label ?? 'unknown';
      console.log('🎙️ Mic acquired:', micLabel);

      console.log('📹 Streaming to video element: rogan-ai-mount');
      await anamClient.streamToVideoElement('rogan-ai-mount', micStream);

      setAnamPersona(anamClient);
      anamPersonaRef.current = anamClient;
      setPersonaStatus('ready');
      
      console.log('✅ Rogan AI activated!');
    } catch (error) {
      console.error('❌ Failed to activate AI coach:', error);
      setPersonaStatus('error');
      setIsCoachActive(false);
    }
  };

  const deactivateCoach = async () => {
    if (anamPersonaRef.current) {
      try {
        await anamPersonaRef.current.stopStreaming();
      } catch (error) {
        console.error('Error stopping persona:', error);
      }
      anamPersonaRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    setAnamPersona(null);
    setPersonaStatus('inactive');
    setIsCoachActive(false);
    setIsMicMuted(false);
  };

  const switchPersona = async (newPersona: PersonaConfig) => {
    setSelectedPersona(newPersona);
    setShowPersonaMenu(false);
    
    if (isCoachActive) {
      await deactivateCoach();
      setTimeout(() => activateCoach(), 500);
    }
  };

  const toggleMic = () => {
    const stream = micStreamRef.current;
    if (!stream) return;
    const tracks = stream.getAudioTracks();
    if (tracks.length === 0) return;
    const nextEnabled = !tracks[0].enabled;
    tracks.forEach((t) => { t.enabled = nextEnabled; });
    setIsMicMuted(!nextEnabled);
  };

  const containerStyle = {
    left: `${position.x}px`,
    top: `${position.y}px`,
  } as const;

  return (
    <div
      ref={containerRef}
      className="fixed z-50 touch-none"
      style={containerStyle}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      {!isCoachActive ? (
        <button
          onClick={activateCoach}
          disabled={personaStatus === 'loading'}
          className="bg-[#FFD700] hover:bg-[#FFA500] text-black font-display font-bold px-6 py-3 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition-all disabled:opacity-50"
        >
          {personaStatus === 'loading' ? (
            <span className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
              Activating...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              🎙️ Talk to Joe Rogan
            </span>
          )}
        </button>
      ) : (
        <div className="bg-black border-2 border-[#FFD700] shadow-[4px_4px_0px_0px_rgba(255,215,0,0.5)]">
          <div
            ref={dragHandleRef}
            className="absolute left-2 top-2 z-10 bg-[#FFD700] text-black text-[10px] font-display px-2 py-0.5 rounded cursor-move select-none shadow-md"
          >
            ↕ Move
          </div>
          {/* Video Avatar - Anam streams here */}
          <div className="relative">
            <video
              id="rogan-ai-mount"
              autoPlay
              playsInline
              className="w-80 h-60 bg-black"
            />

            {/* Status indicator */}
            {personaStatus === 'loading' && (
              <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-75">
                <div className="text-[#FFD700] font-display">
                  <div className="w-8 h-8 border-2 border-[#FFD700] border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                  <div>Connecting...</div>
                </div>
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="bg-[#1a1a1a] border-t-2 border-[#FFD700] p-2 flex items-center justify-between gap-2 relative">
            <div className="text-[#FFD700] font-display text-sm font-bold">
              {selectedPersona.name}
            </div>

            <div className="flex items-center gap-2">
              {/* Mic mute toggle */}
              <button
                onClick={toggleMic}
                className={`w-8 h-8 flex items-center justify-center border border-[#FFD700] ${
                  isMicMuted ? 'bg-red-600' : 'bg-green-600'
                } hover:opacity-80 transition-opacity text-white`}
                title={isMicMuted ? 'Unmute mic - Joe can\'t hear you' : 'Mute mic'}
              >
                {isMicMuted ? '🔇' : '🎤'}
              </button>

              {/* Persona switcher */}
              <div className="relative">
                <button
                  onClick={() => setShowPersonaMenu(!showPersonaMenu)}
                  className="w-8 h-8 flex items-center justify-center border border-[#FFD700] bg-[#FFD700] hover:bg-[#FFA500] transition-colors"
                  title="Change persona"
                >
                  🎭
                </button>

                {showPersonaMenu && (
                  <div className="absolute bottom-full right-0 mb-2 bg-black border-2 border-[#FFD700] min-w-[200px]">
                    <div className="bg-[#FFD700] text-black font-display text-xs px-2 py-1 font-bold">
                      SWITCH PERSONA
                    </div>
                    {PERSONAS.map((persona) => (
                      <button
                        key={persona.id}
                        onClick={() => switchPersona(persona)}
                        className={`w-full px-3 py-2 text-left text-white hover:bg-[#FFD700] hover:text-black transition-colors border-b border-[#FFD700] last:border-b-0 ${
                          selectedPersona.id === persona.id ? 'bg-[#FFD700] text-black font-bold' : ''
                        }`}
                      >
                        <div className="font-display text-sm">{persona.name}</div>
                        <div className="text-xs opacity-75">{persona.description}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Close button */}
              <button
                onClick={deactivateCoach}
                className="w-8 h-8 flex items-center justify-center border border-[#FFD700] bg-red-600 hover:bg-red-700 transition-colors text-white"
                title="Close AI coach"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Info */}
          <div className="bg-[#1a1a1a] border-t border-[#FFD700] p-2 text-[#FFD700] font-display text-xs">
            💡 Speak naturally - {selectedPersona.name} is listening!
          </div>
        </div>
      )}
    </div>
  );
}

