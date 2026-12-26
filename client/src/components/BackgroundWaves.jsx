export default function BackgroundWaves() {
  return (
    <div className="bg-waves" aria-hidden="true">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <path d="M720 0c90 70 210 95 340 75s240-35 380 25V0Z" fill="#FFD38B" opacity="0.28" />
        <path d="M1440 0h-380c50 110 170 175 290 185 40 4 70 20 90 45Z" fill="#F2A67B" opacity="0.22" />
        <path d="M0 470c140-30 240 40 290 140s130 190 260 290H0Z" fill="#F2A67B" opacity="0.2" />
        <path d="M0 640c90 10 150 70 180 150 12 35 30 75 60 110H0Z" fill="#FFD38B" opacity="0.3" />
        <path d="M1440 540c-170 45-280 150-320 260-14 38-36 72-74 100h394Z" fill="#80426E" opacity="0.13" />
        <path d="M560 900c140-70 300-100 470-70s280 10 410-70v140Z" fill="#80426E" opacity="0.08" />
      </svg>
    </div>
  );
}
