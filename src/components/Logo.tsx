type LogoProps = {
  showText?: boolean;
  size?: "sm" | "md";
  className?: string;
};

export function Logo({
  showText = true,
  size = "md",
  className = "",
}: LogoProps) {
  const iconSize = size === "sm" ? "h-5 w-5" : "h-7 w-7";
  const textSize = size === "sm" ? "text-xs" : "text-sm";

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`.trim()}>
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`${iconSize} shrink-0`}
      >
        <rect
          x="1.5"
          y="1.5"
          width="29"
          height="29"
          rx="8"
          fill="#09090b"
          stroke="#6366f1"
          strokeOpacity="0.45"
          strokeWidth="1.25"
        />
        <rect
          x="8"
          y="9.5"
          width="10"
          height="2.75"
          rx="1.375"
          fill="#818cf8"
        />
        <rect
          x="8"
          y="14.625"
          width="16"
          height="2.75"
          rx="1.375"
          fill="#f4f4f5"
        />
        <rect
          x="8"
          y="19.75"
          width="12.5"
          height="2.75"
          rx="1.375"
          fill="#e4e4e7"
        />
      </svg>

      {showText && (
        <span className={`${textSize} font-semibold tracking-tight text-white`}>
          RoleBrief
        </span>
      )}
    </span>
  );
}
