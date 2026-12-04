export default function BrandLogo({ size = 36 }) {
  return (
    <img
      src="/softgenz-logo.png"
      alt="SoftGenz"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="shrink-0 rounded-xl object-contain bg-white/95 p-0.5"
    />
  );
}
