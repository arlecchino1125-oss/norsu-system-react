import React from 'react';

interface CareLiquidGlassBackdropProps {
    variant?: 'portal' | 'login';
}

/**
 * Provides both:
 * 1. An inline SVG optical displacement lens (`#care-liquid-refraction`) used by
 *    `backdrop-filter` to bend background light behind CARE Staff glass chrome
 *    without ever blurring foreground text or input fields.
 * 2. A layered sapphire/cyan/pearl caustic light canvas behind CARE Staff surfaces
 *    so translucent liquid-glass cards have rich light to refract.
 */
export const CareLiquidGlassBackdrop: React.FC<CareLiquidGlassBackdropProps> = ({
    variant = 'portal',
}) => {
    return (
        <>
            <svg
                aria-hidden="true"
                focusable="false"
                className="pointer-events-none fixed h-0 w-0 opacity-0"
            >
                <defs>
                    <filter
                        id="care-liquid-refraction"
                        x="-10%"
                        y="-10%"
                        width="120%"
                        height="120%"
                        colorInterpolationFilters="sRGB"
                    >
                        <feTurbulence
                            type="fractalNoise"
                            baseFrequency="0.011 0.015"
                            numOctaves={2}
                            seed={9}
                            result="rawLensNoise"
                        />
                        <feGaussianBlur
                            in="rawLensNoise"
                            stdDeviation="4"
                            result="smoothLensMap"
                        />
                        <feDisplacementMap
                            in="SourceGraphic"
                            in2="smoothLensMap"
                            scale={7}
                            xChannelSelector="R"
                            yChannelSelector="G"
                        />
                    </filter>
                </defs>
            </svg>

            <div
                aria-hidden="true"
                className="care-liquid-ambient pointer-events-none absolute inset-0 overflow-hidden select-none z-0"
            >
                {/* Base glacier-pearl wash */}
                <div className="absolute inset-0 bg-[linear-gradient(135deg,#e6f0fd_0%,#f1f7fe_42%,#e2edfb_76%,#edf5ff_100%)]" />

                {/* Luminous sapphire & cyan refraction orbs */}
                <div
                    className={`care-liquid-orb care-liquid-orb-1 absolute -top-28 -right-20 rounded-full blur-[90px] ${
                        variant === 'login'
                            ? 'h-[32rem] w-[32rem] bg-sky-400/35'
                            : 'h-[28rem] w-[28rem] bg-sky-400/30'
                    }`}
                />
                <div
                    className={`care-liquid-orb care-liquid-orb-2 absolute top-[28%] -left-24 rounded-full blur-[100px] ${
                        variant === 'login'
                            ? 'h-[30rem] w-[30rem] bg-blue-500/25'
                            : 'h-[26rem] w-[26rem] bg-blue-500/22'
                    }`}
                />
                <div className="care-liquid-orb care-liquid-orb-3 absolute -bottom-28 right-[18%] h-[26rem] w-[34rem] rounded-full bg-cyan-300/28 blur-[95px]" />
                <div className="absolute top-[12%] left-[38%] h-[18rem] w-[28rem] -rotate-12 rounded-full bg-indigo-400/14 blur-[85px]" />

                {/* Diagonal specular caustic light ribbons */}
                <div
                    className="absolute inset-0 opacity-80"
                    style={{
                        backgroundImage:
                            'linear-gradient(124deg, rgba(255,255,255,0) 18%, rgba(255,255,255,0.72) 44%, rgba(186,230,253,0.32) 50%, rgba(255,255,255,0) 72%)',
                    }}
                />
            </div>
        </>
    );
};

export default CareLiquidGlassBackdrop;
