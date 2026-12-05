import { motion } from "framer-motion";

export function BrandMark({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M24 7c-5.8 7.3-11.8 11.7-11.8 20a11.8 11.8 0 0 0 23.6 0C35.8 18.7 29.8 14.3 24 7Z" fill="#8EC5F4" />
      <path d="M24 17.4c-4.9-4.5-12.5-1.6-12.5 4.5 0 7 12.5 14.3 12.5 14.3s12.5-7.3 12.5-14.3c0-6.1-7.6-9-12.5-4.5Z" fill="#7B5CD6" stroke="white" strokeWidth="2" />
      <circle cx="24" cy="12.2" r="5.6" fill="#3B2063" />
      <path d="M17.2 12.4c1.8-3 4-4.1 6.8-4.1 2.7 0 5 1.1 6.8 4.1" stroke="#3B2063" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

export function Mekta({
  mood = "idle",
  size = "large",
}: {
  mood?: "idle" | "thinking" | "replying";
  size?: "small" | "large";
}) {
  const dimension = size === "large" ? 178 : 60;
  const float = mood === "thinking" ? -8 : mood === "replying" ? -3 : 5;
  return (
    <motion.svg
      width={dimension}
      height={dimension}
      viewBox="0 0 180 180"
      role="img"
      aria-label="Mekta, your friendly support companion"
      animate={{ y: [0, float, 0], rotate: mood === "thinking" ? [-1, 1, -1] : [0, 0.8, 0] }}
      transition={{ duration: mood === "thinking" ? 0.9 : 3.2, repeat: Infinity, ease: "easeInOut" }}
    >
      <defs>
        <radialGradient id="fur" cx="35%" cy="24%" r="80%">
          <stop offset="0" stopColor="#C5AEFF" />
          <stop offset=".58" stopColor="#8765D9" />
          <stop offset="1" stopColor="#52368E" />
        </radialGradient>
        <radialGradient id="eye" cx="32%" cy="28%" r="80%">
          <stop offset="0" stopColor="white" />
          <stop offset="1" stopColor="#E4DDF6" />
        </radialGradient>
        <filter id="shadow" x="-30%" y="-30%" width="160%" height="180%">
          <feDropShadow dx="0" dy="10" stdDeviation="9" floodColor="#55378C" floodOpacity=".22" />
        </filter>
      </defs>
      <ellipse cx="90" cy="159" rx="50" ry="9" fill="#6C51AA" opacity=".12" />
      <g filter="url(#shadow)">
        <path d="M36 97c-5-25 5-57 28-68 4-16 12-15 17-8 9-7 16-6 19 3 12-7 19-2 17 7 20 7 33 32 28 57 13 12 13 25 3 31 1 17-8 24-19 20-10 14-20 11-27 4-11 8-20 7-27-1-12 9-22 4-25-5-12 6-22-3-18-17-12-5-12-16 1-23Z" fill="url(#fur)" />
        {Array.from({ length: 14 }, (_, i) => {
          const x = 43 + ((i * 37) % 95);
          const y = 52 + ((i * 23) % 76);
          return <path key={i} d={`M${x} ${y}q-7 -11 -3 -17q8 8 8 17`} fill="#A88AEF" opacity=".52" />;
        })}
        <ellipse cx="72" cy="87" rx="22" ry="27" fill="url(#eye)" />
        <ellipse cx="108" cy="87" rx="22" ry="27" fill="url(#eye)" />
        <ellipse cx="77" cy="88" rx="9" ry="13" fill="#251A42" />
        <ellipse cx="103" cy="88" rx="9" ry="13" fill="#251A42" />
        <circle cx="80" cy="82" r="4" fill="white" />
        <circle cx="106" cy="82" r="4" fill="white" />
        <path d="M83 120q7 8 14 0" stroke="#3B2063" strokeWidth="3" strokeLinecap="round" />
        <circle cx="54" cy="111" r="7" fill="#F2A9D2" opacity=".55" />
        <circle cx="126" cy="111" r="7" fill="#F2A9D2" opacity=".55" />
      </g>
    </motion.svg>
  );
}
