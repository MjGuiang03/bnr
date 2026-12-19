/** The BNR badge, cropped round. Size is in px; the file is 256px so it stays sharp on retina. */
export default function Logo({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo.png"
      alt=""
      width={size}
      height={size}
      className={`shrink-0 rounded-full ${className}`}
      style={{ width: size, height: size, minWidth: 0 }}
    />
  );
}
