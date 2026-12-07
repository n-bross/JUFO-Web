import logoSvg from "@/assets/images/Jugendforum_Logo.svg";

interface LogoProps {
  className?: string;
  size?: number;
}

/** Hover effects are pure CSS (group-hover), so hovering does not re-render. */
export function Logo({ className = "", size = 40 }: LogoProps) {
  return (
    <div
      className={`group relative flex items-center justify-center transition-transform duration-300 hover:scale-110 ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Background glow */}
      <div className="absolute inset-0 rounded-full bg-brand-yellow blur-sm opacity-0 transition-opacity duration-300 group-hover:opacity-60" />

      <img
        src={logoSvg}
        alt="Jugendforum Grafing Logo"
        className="relative z-10 w-full h-full object-contain transition-[filter] duration-300 group-hover:drop-shadow-[0_0_8px_rgba(255,195,0,0.8)]"
      />
    </div>
  );
}
