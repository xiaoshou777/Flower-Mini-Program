export default function WaveBackground() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {/* Dreamy pastel gradient base */}
      <div className="absolute inset-0 bg-gradient-to-b from-bellflower-100/40 via-bellflower-50/25 to-blue-100/20" />

      {/* Layer 1 — deep water, slowest */}
      <div className="absolute bottom-0 left-0 w-[200%] h-full animate-wave-slow">
        <svg
          viewBox="0 0 2880 200"
          preserveAspectRatio="none"
          className="absolute bottom-0 w-full h-[50%]"
        >
          <path
            d="M0,130 C160,65 320,195 480,130 C640,65 800,195 960,130 C1120,65 1280,195 1440,130 C1600,65 1760,195 1920,130 C2080,65 2240,195 2400,130 C2560,65 2720,195 2880,130 L2880,200 L0,200 Z"
            fill="rgba(146, 153, 224, 0.14)"
          />
        </svg>
      </div>

      {/* Layer 2 — mid water, medium speed */}
      <div className="absolute bottom-0 left-0 w-[200%] h-full animate-wave-mid">
        <svg
          viewBox="0 0 2880 200"
          preserveAspectRatio="none"
          className="absolute bottom-0 w-full h-[55%]"
        >
          <path
            d="M0,100 C160,45 320,155 480,100 C640,45 800,155 960,100 C1120,45 1280,155 1440,100 C1600,45 1760,155 1920,100 C2080,45 2240,155 2400,100 C2560,45 2720,155 2880,100 L2880,200 L0,200 Z"
            fill="rgba(176, 181, 240, 0.12)"
          />
        </svg>
      </div>

      {/* Layer 3 — surface, fastest */}
      <div className="absolute bottom-0 left-0 w-[200%] h-full animate-wave-fast">
        <svg
          viewBox="0 0 2880 200"
          preserveAspectRatio="none"
          className="absolute bottom-0 w-full h-[45%]"
        >
          <path
            d="M0,70 C160,30 320,110 480,70 C640,30 800,110 960,70 C1120,30 1280,110 1440,70 C1600,30 1760,110 1920,70 C2080,30 2240,110 2400,70 C2560,30 2720,110 2880,70 L2880,200 L0,200 Z"
            fill="rgba(205, 209, 247, 0.11)"
          />
        </svg>
      </div>
    </div>
  )
}
