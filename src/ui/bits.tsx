import { useEffect, useId, useState, type ImgHTMLAttributes, type ReactNode } from 'react';
import { CONTACT_PHONE, CONTACT_PHONE_LINK } from '../content/contacts';

export type Option<T extends string | number> = { value: T; label: string };

type SegmentedProps<T extends string | number> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  // Name of the control: shown above it, or only read out.
  label: string;
  quiet?: boolean;
};

export const Segmented = <T extends string | number>({
  options,
  value,
  onChange,
  label,
  quiet,
}: SegmentedProps<T>) => {
  const id = useId();
  const index = options.findIndex((option) => option.value === value);
  return (
    <div className="pick">
      <span className={quiet ? 'sr-only' : 'pick__label'} id={id}>
        {label}
      </span>
      <div
        className="segmented"
        role="group"
        aria-labelledby={id}
        style={{ '--n': options.length, '--i': index } as React.CSSProperties}
      >
        <span className="segmented__thumb" aria-hidden="true" />
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
};

// A small copy of a picture, or the original when there is no copy.
export const Photo = ({
  src,
  original,
  ...rest
}: { src: string; original: string } & ImgHTMLAttributes<HTMLImageElement>) => {
  const [url, setUrl] = useState(src);
  useEffect(() => setUrl(src), [src]);
  return <img {...rest} src={url} onError={() => url !== original && setUrl(original)} />;
};

export const PhoneLink = ({
  className,
  children,
}: {
  className?: string;
  children?: ReactNode;
}) => (
  <a className={className} href={CONTACT_PHONE_LINK}>
    {children || CONTACT_PHONE.replace(/ /g, '\u00a0')}
  </a>
);
