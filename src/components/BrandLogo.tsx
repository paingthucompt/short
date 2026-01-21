import { Link2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  className?: string;
}

const sizeClasses = {
  sm: {
    container: "w-8 h-8",
    icon: "h-4 w-4",
    text: "text-base",
    tagline: "text-[10px]",
  },
  md: {
    container: "w-10 h-10",
    icon: "h-5 w-5",
    text: "text-lg",
    tagline: "text-xs",
  },
  lg: {
    container: "w-12 h-12",
    icon: "h-6 w-6",
    text: "text-xl",
    tagline: "text-sm",
  },
};

export const BrandLogo = ({ size = "md", showText = true, className }: BrandLogoProps) => {
  const sizes = sizeClasses[size];

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div
        className={cn(
          sizes.container,
          "rounded-xl bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center shadow-lg relative overflow-hidden"
        )}
      >
        {/* Stylized P with link integration */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={sizes.icon}
          aria-hidden="true"
        >
          {/* Letter P */}
          <path
            d="M7 4h6a5 5 0 0 1 0 10H7V4z"
            stroke="white"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <path
            d="M7 4v16"
            stroke="white"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Small chain link accent */}
          <circle
            cx="18"
            cy="18"
            r="3"
            stroke="white"
            strokeWidth="1.5"
            fill="none"
            opacity="0.7"
          />
          <path
            d="M15.5 15.5L13 13"
            stroke="white"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.7"
          />
        </svg>
      </div>
      {showText && (
        <div className="flex flex-col">
          <span className={cn(sizes.text, "font-bold text-foreground leading-tight")}>
            PaingThu Links
          </span>
          <span className={cn(sizes.tagline, "text-muted-foreground leading-tight")}>
            Fast & Secure URL Shortener
          </span>
        </div>
      )}
    </div>
  );
};

export const BrandLogoIcon = ({ size = "md", className }: { size?: "sm" | "md" | "lg"; className?: string }) => {
  const sizes = sizeClasses[size];

  return (
    <div
      className={cn(
        sizes.container,
        "rounded-xl bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center shadow-lg",
        className
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={sizes.icon}
        aria-hidden="true"
      >
        <path
          d="M7 4h6a5 5 0 0 1 0 10H7V4z"
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d="M7 4v16"
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle
          cx="18"
          cy="18"
          r="3"
          stroke="white"
          strokeWidth="1.5"
          fill="none"
          opacity="0.7"
        />
        <path
          d="M15.5 15.5L13 13"
          stroke="white"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.7"
        />
      </svg>
    </div>
  );
};
