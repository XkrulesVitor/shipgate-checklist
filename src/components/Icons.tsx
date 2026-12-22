import type { SVGProps } from 'react';

export interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

const iconBase = (size: number, props: SVGProps<SVGSVGElement>): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.85,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': props['aria-label'] ? undefined : true,
  ...props,
});

export function ShipGateLogo({ size = 22, ...props }: IconProps) {
  return (
    <svg {...iconBase(size, props)} strokeWidth={2.2}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
      <path d="M8.5 12.5l2.5 2.5 5-5.5" />
    </svg>
  );
}

export function PlusIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...iconBase(size, props)}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

export function CheckIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...iconBase(size, props)} strokeWidth={2.3}>
      <path d="M5 12.5l4.5 4.5 9.5-10" />
    </svg>
  );
}

export function CopyIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...iconBase(size, props)}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" />
    </svg>
  );
}

export function DownloadIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...iconBase(size, props)}>
      <path d="M12 4v11" />
      <path d="M7.5 10.5L12 15l4.5-4.5" />
      <path d="M4 19.5h16" />
    </svg>
  );
}

export function UploadIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...iconBase(size, props)}>
      <path d="M12 15V4" />
      <path d="M7.5 8.5L12 4l4.5 4.5" />
      <path d="M4 19.5h16" />
    </svg>
  );
}

export function FileTextIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...iconBase(size, props)}>
      <path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5L14 3.5z" />
      <path d="M14 3.5v5h5" />
      <path d="M9 13h6" />
      <path d="M9 16.5h4" />
    </svg>
  );
}

export function ArrowUpIcon({ size = 14, ...props }: IconProps) {
  return (
    <svg {...iconBase(size, props)}>
      <path d="M12 18V6" />
      <path d="M7 11l5-5 5 5" />
    </svg>
  );
}

export function ArrowDownIcon({ size = 14, ...props }: IconProps) {
  return (
    <svg {...iconBase(size, props)}>
      <path d="M12 6v12" />
      <path d="M7 13l5 5 5-5" />
    </svg>
  );
}

export function EditIcon({ size = 14, ...props }: IconProps) {
  return (
    <svg {...iconBase(size, props)}>
      <path d="M16.5 4.5l3 3L8 19H5v-3L16.5 4.5z" />
    </svg>
  );
}

export function TrashIcon({ size = 14, ...props }: IconProps) {
  return (
    <svg {...iconBase(size, props)}>
      <path d="M4.5 7h15" />
      <path d="M9.5 3.5h5" />
      <path d="M7 7l.8 12.2a1.5 1.5 0 0 0 1.5 1.3h5.4a1.5 1.5 0 0 0 1.5-1.3L17 7" />
    </svg>
  );
}

export function SunIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...iconBase(size, props)}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2" />
      <path d="M12 19.5v2" />
      <path d="M2.5 12h2" />
      <path d="M19.5 12h2" />
      <path d="M5.2 5.2l1.4 1.4" />
      <path d="M17.4 17.4l1.4 1.4" />
      <path d="M18.8 5.2l-1.4 1.4" />
      <path d="M6.6 17.4l-1.4 1.4" />
    </svg>
  );
}

export function MoonIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...iconBase(size, props)}>
      <path d="M19.5 14.2A7.7 7.7 0 0 1 9.8 4.5a7.7 7.7 0 1 0 9.7 9.7z" />
    </svg>
  );
}

export function SearchIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...iconBase(size, props)}>
      <circle cx="10.75" cy="10.75" r="6.5" />
      <path d="M15.8 15.8L20 20" />
    </svg>
  );
}

export function ShieldAlertIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...iconBase(size, props)}>
      <path d="M12 3l7 3v5c0 4.6-3 8.1-7 9.7-4-1.6-7-5.1-7-9.7V6l7-3z" />
      <path d="M12 8.5v4" />
      <path d="M12 15.5h.01" />
    </svg>
  );
}

export function DuplicateIcon({ size = 14, ...props }: IconProps) {
  return (
    <svg {...iconBase(size, props)}>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M5.5 15.5h-1A1.5 1.5 0 0 1 3 14V5.5A1.5 1.5 0 0 1 4.5 4H13a1.5 1.5 0 0 1 1.5 1.5v1" />
    </svg>
  );
}

export function CloseIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...iconBase(size, props)}>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </svg>
  );
}

export function RotateCcwIcon({ size = 14, ...props }: IconProps) {
  return (
    <svg {...iconBase(size, props)}>
      <path d="M4 12a8 8 0 1 0 2.3-5.6L4 8.7" />
      <path d="M4 4.2v4.5h4.5" />
    </svg>
  );
}
