export default function BrandLogo({ size = 36 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
    >
      <rect width="64" height="64" rx="16" fill="#121216" />
      <rect x="1.5" y="1.5" width="61" height="61" rx="14.5" stroke="#F59E0B" strokeOpacity="0.4" strokeWidth="2" />
      <path
        d="M18 18H36L46 28V46C46 47.1046 45.1046 48 44 48H20C18.8954 48 18 47.1046 18 46V18Z"
        fill="#18181B"
        stroke="#F59E0B"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M36 18V28H46" stroke="#F59E0B" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M24 34H40M24 40H34" stroke="#FAFAFA" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
