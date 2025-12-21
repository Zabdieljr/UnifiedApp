'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Mic, Square, Play, RotateCcw, Send, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

interface AudioRecorderProps {
    onRecordingComplete: (blob: Blob) => void;
    onCancel: () => void;
}

export function AudioRecorder({ onRecordingComplete, onCancel }: AudioRecorderProps) {
    const [isRecording, setIsRecording] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<BlobPart[]>([]);
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const animationFrameRef = useRef<number | null>(null);

    // Start recording
    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            chunksRef.current = [];

            // Setup audio visualization
            const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
            const analyser = audioContext.createAnalyser();
            const source = audioContext.createMediaStreamSource(stream);
            source.connect(analyser);
            analyser.fftSize = 256;
            analyserRef.current = analyser;

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunksRef.current.push(e.data);
            };

            mediaRecorder.onstop = () => {
                const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
                setAudioBlob(blob);
                stream.getTracks().forEach(track => track.stop());
                audioContext.close();
            };

            mediaRecorder.start();
            setIsRecording(true);
            drawWaveform();

            timerRef.current = setInterval(() => {
                setRecordingTime(prev => prev + 1);
            }, 1000);
        } catch (error) {
            console.error('Error starting recording:', error);
        }
    };

    // Stop recording
    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            if (timerRef.current) clearInterval(timerRef.current);
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        }
    };

    // Draw waveform
    const drawWaveform = () => {
        if (!analyserRef.current || !canvasRef.current) return;

        const bufferLength = analyserRef.current.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const draw = () => {
            animationFrameRef.current = requestAnimationFrame(draw);
            analyserRef.current!.getByteFrequencyData(dataArray);

            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const barWidth = (canvas.width / bufferLength) * 2.5;
            let barHeight;
            let x = 0;

            for (let i = 0; i < bufferLength; i++) {
                barHeight = (dataArray[i] / 255) * canvas.height;

                // Use Emerald color for active waveform
                ctx.fillStyle = `rgba(16, 185, 129, ${barHeight / canvas.height + 0.2})`;
                ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);

                x += barWidth + 1;
            }
        };

        draw();
    };

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const handleSend = () => {
        if (audioBlob) onRecordingComplete(audioBlob);
    };

    // Initial start
    useEffect(() => {
        startRecording();
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        };
    }, []);

    return (
        <div className="flex items-center gap-4 bg-background/80 backdrop-blur-md p-2 rounded-full border shadow-lg w-full max-w-sm mx-auto animate-in slide-in-from-bottom-4">
            {/* Delete/Cancel */}
            <Button
                variant="ghost"
                size="icon"
                onClick={onCancel}
                className="h-9 w-9 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 rounded-full"
            >
                <Trash2 className="h-4 w-4" />
            </Button>

            {/* Visualizer & Timer */}
            <div className="flex-1 px-2 relative h-8 flex items-center justify-center">
                {isRecording ? (
                    <canvas
                        ref={canvasRef}
                        width={120}
                        height={32}
                        className="w-full h-full opacity-80"
                    />
                ) : (
                    <div className="flex items-center gap-2 text-sm font-medium text-emerald-600">
                        <Play className="h-3 w-3 fill-current" />
                        Audio Ready
                    </div>
                )}

                <div className={cn(
                    "absolute right-0 top-1/2 -translate-y-1/2 text-xs font-mono bg-background/80 px-1 rounded",
                    isRecording ? "text-rose-500 animate-pulse" : "text-muted-foreground"
                )}>
                    {formatTime(recordingTime)}
                </div>
            </div>

            {/* Control Button */}
            {isRecording ? (
                <Button
                    size="icon"
                    onClick={stopRecording}
                    className="h-9 w-9 rounded-full bg-rose-500 hover:bg-rose-600 text-white shrink-0"
                >
                    <Square className="h-3 w-3 fill-current" />
                </Button>
            ) : (
                <Button
                    size="icon"
                    onClick={handleSend}
                    className="h-9 w-9 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white shrink-0"
                >
                    <Send className="h-4 w-4" />
                </Button>
            )}
        </div>
    );
}
