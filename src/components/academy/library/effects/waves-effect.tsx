'use client';

/**
 * Animated Waves Effect
 * Creates smooth, flowing wave patterns at the bottom of the hero
 */
export function WavesEffect() {
    return (
        <div className="absolute bottom-0 left-0 right-0 overflow-hidden pointer-events-none">
            {/* Wave 1 - Slowest, back */}
            <svg
                className="absolute bottom-0 w-full h-32 opacity-30"
                viewBox="0 0 1440 120"
                preserveAspectRatio="none"
            >
                <path
                    d="M0,60 C360,120 720,0 1080,60 C1260,90 1350,30 1440,60 L1440,120 L0,120 Z"
                    fill="white"
                    className="animate-wave-slow"
                />
            </svg>

            {/* Wave 2 - Medium */}
            <svg
                className="absolute bottom-0 w-full h-24 opacity-20"
                viewBox="0 0 1440 120"
                preserveAspectRatio="none"
            >
                <path
                    d="M0,80 C240,40 480,100 720,60 C960,20 1200,80 1440,40 L1440,120 L0,120 Z"
                    fill="white"
                    className="animate-wave-medium"
                />
            </svg>

            {/* Wave 3 - Fastest, front */}
            <svg
                className="absolute bottom-0 w-full h-20 opacity-10"
                viewBox="0 0 1440 120"
                preserveAspectRatio="none"
            >
                <path
                    d="M0,40 C180,80 360,20 540,60 C720,100 900,40 1080,80 C1260,120 1350,60 1440,80 L1440,120 L0,120 Z"
                    fill="white"
                    className="animate-wave-fast"
                />
            </svg>

            {/* CSS Animations */}
            <style jsx>{`
                @keyframes wave-slow {
                    0%, 100% { transform: translateX(0); }
                    50% { transform: translateX(-25px); }
                }
                @keyframes wave-medium {
                    0%, 100% { transform: translateX(0); }
                    50% { transform: translateX(25px); }
                }
                @keyframes wave-fast {
                    0%, 100% { transform: translateX(0); }
                    50% { transform: translateX(-15px); }
                }
                .animate-wave-slow {
                    animation: wave-slow 8s ease-in-out infinite;
                }
                .animate-wave-medium {
                    animation: wave-medium 6s ease-in-out infinite;
                }
                .animate-wave-fast {
                    animation: wave-fast 4s ease-in-out infinite;
                }
            `}</style>
        </div>
    );
}
