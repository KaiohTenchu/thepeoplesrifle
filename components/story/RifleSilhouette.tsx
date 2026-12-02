/** Static line drawing used as the first-paint poster and the no-WebGL fallback. */
export default function RifleSilhouette({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 960 360" role="img" aria-label="Side profile line drawing of an AR-15 style rifle">
      <g fill="#16191b" stroke="#8a9399" strokeWidth="2" strokeLinejoin="round">
        {/* stock */}
        <path d="M40 150 L250 160 L250 222 L60 240 L40 236 Z" fill="#2a261f" stroke="#b89a6a" />
        {/* buffer tube */}
        <rect x="240" y="168" width="110" height="26" rx="4" />
        {/* lower receiver */}
        <path d="M340 175 L560 175 L560 215 L520 225 L380 225 L340 205 Z" />
        {/* pistol grip */}
        <path d="M392 222 L430 222 L414 318 L372 312 Z" fill="#2a261f" stroke="#b89a6a" />
        {/* trigger guard */}
        <path d="M432 224 L432 246 L500 246 L500 226" fill="none" />
        {/* magazine */}
        <path d="M500 222 L556 222 L566 330 L512 336 Z" fill="#2a261f" stroke="#b89a6a" />
        {/* upper receiver */}
        <rect x="350" y="132" width="220" height="44" rx="3" />
        {/* optics rail */}
        <rect x="356" y="116" width="208" height="16" />
        <path d="M356 116 v16 M376 116 v16 M396 116 v16 M416 116 v16 M436 116 v16 M456 116 v16 M476 116 v16 M496 116 v16 M516 116 v16 M536 116 v16" />
        {/* charging handle */}
        <rect x="336" y="122" width="22" height="10" />
        {/* handguard */}
        <rect x="570" y="126" width="190" height="58" rx="6" />
        {/* gas block */}
        <rect x="770" y="138" width="22" height="34" />
        {/* barrel */}
        <rect x="760" y="148" width="130" height="14" />
        {/* muzzle device */}
        <rect x="890" y="143" width="44" height="24" rx="2" />
      </g>
      <line x1="30" y1="345" x2="940" y2="345" stroke="#8a9399" strokeOpacity="0.35" strokeWidth="1" />
    </svg>
  );
}
