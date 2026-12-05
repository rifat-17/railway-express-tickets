import Image from "next/image"

import { cn } from "cn"

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)

  if (parts.length === 0) {
    return "?"
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

type UserAvatarProps = {
  name: string
  image?: string | null
  size?: number
  className?: string
}

export function UserAvatar({
  name,
  image,
  size = 36,
  className,
}: UserAvatarProps) {
  const sharedClassName = cn(
    "shrink-0 rounded-full border border-line bg-signal-soft object-cover text-signal",
    className
  )

  if (image) {
    return (
      <Image
        src={image}
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        unoptimized
        className={sharedClassName}
        style={{ width: size, height: size }}
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        sharedClassName,
        "inline-flex items-center justify-center font-display font-semibold tracking-[-0.02em] select-none"
      )}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(11, Math.round(size * 0.34)),
      }}
    >
      {getInitials(name)}
    </span>
  )
}
