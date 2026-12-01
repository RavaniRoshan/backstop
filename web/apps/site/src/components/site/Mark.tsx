export function Mark({
  size = 22,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
    >
      <path
        d="M4 29.3a16 16 0 1 1 28 0h-5.7a11.1 11.1 0 1 0-16.6 0H4Z"
        fill="currentColor"
      />
      <path
        d="m17.5 7.5 3.8 13.4a3.6 3.6 0 1 1-6.8-.1l3-13.3Z"
        fill="currentColor"
        transform="rotate(35 18 19)"
      />
    </svg>
  );
}
