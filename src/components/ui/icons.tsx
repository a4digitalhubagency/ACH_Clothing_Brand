// Stroke icons drawn on one 20px grid so they share weight and optical size.
type P = { className?: string };

const svg = (d: React.ReactNode) =>
  function Icon({ className = "size-5" }: P) {
    return (
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" className={className}>
        {d}
      </svg>
    );
  };

export const BagIcon = svg(<><path d="M4 7h12l-1 10H5L4 7Z" /><path d="M7.5 7V5.5a2.5 2.5 0 0 1 5 0V7" /></>);
export const SearchIcon = svg(<><circle cx="9" cy="9" r="5.5" /><path d="m13 13 4 4" /></>);
export const UserIcon = svg(<><circle cx="10" cy="7" r="3.2" /><path d="M3.8 17c.9-3 3.3-4.6 6.2-4.6s5.3 1.6 6.2 4.6" /></>);
export const CloseIcon = svg(<path d="m5 5 10 10M15 5 5 15" />);
export const PlusIcon = svg(<path d="M10 4v12M4 10h12" />);
export const MinusIcon = svg(<path d="M4 10h12" />);
export const MenuIcon = svg(<path d="M3 7h14M3 13h14" />);
export const ZoomIcon = svg(<><circle cx="9" cy="9" r="5.5" /><path d="m13 13 4 4M9 6.5v5M6.5 9h5" /></>);
export const CheckIcon = svg(<path d="m4.5 10.5 3.5 3.5 7.5-8" />);
export const ChevronDown = svg(<path d="m5 8 5 5 5-5" />);
export const TruckIcon = svg(<><path d="M2.5 5.5h9v8h-9zM11.5 8.5h3.2l2.8 2.7v2.3h-6" /><circle cx="6" cy="14.5" r="1.4" /><circle cx="14.5" cy="14.5" r="1.4" /></>);
export const LockIcon = svg(<><rect x="4.5" y="9" width="11" height="8" /><path d="M7 9V6.5a3 3 0 0 1 6 0V9" /></>);
