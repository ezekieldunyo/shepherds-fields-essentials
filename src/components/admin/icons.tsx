type IconProps = { className?: string };

const icon = (paths: React.ReactNode) =>
  function Icon({ className }: IconProps) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        className={className}
      >
        {paths}
      </svg>
    );
  };

export const HomeIcon = icon(<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z" />);
export const OrdersIcon = icon(
  <path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" />,
);
export const ProductsIcon = icon(<path d="M3 12V4h8l10 10-8 8zM7.5 8.5h.01" />);
export const MoreIcon = icon(<path d="M4 6h16M4 12h16M4 18h16" />);
