import { useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useDialog } from '../lib/dialog';
import { nb } from '../lib/typo';
import type { Info, InfoKey } from '../content/data';
import { Close } from './icons';

type ProductDialogProps = {
  title: string;
  badge?: string;
  actions?: ReactNode;
  media: ReactNode;
  bar: ReactNode;
  overlay?: ReactNode;
  shown: boolean;
  onClose: () => void;
  children: ReactNode;
};

// The open card of a house or a lumber product: picture, title, scrolling text, bottom bar.
export const ProductDialog = ({
  title,
  badge,
  actions,
  media,
  bar,
  overlay,
  shown,
  onClose,
  children,
}: ProductDialogProps) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const onKeyDown = useDialog(panelRef, onClose);
  return createPortal(
    <div
      className={`modal${shown ? ' is-shown' : ''}`}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panelRef}
        className="modal__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-title"
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        <div className="modal__head">
          <h2 id="product-title" className="modal__title">
            {title}
          </h2>
          {badge && <span className="badge badge--tint">{badge}</span>}
          <span className="modal__space" />
          {actions}
          <button type="button" className="icon-btn" aria-label="Закрыть" onClick={onClose}>
            <Close size={24} />
          </button>
        </div>
        <div className="modal__media">{media}</div>
        <div className="modal__body">{children}</div>
        <div className="modal__bar">{bar}</div>
      </div>
      {overlay}
    </div>,
    document.body
  );
};

export type Choice = { value: string; label: string; img?: string; info?: InfoKey };

// Radio cards with a legend: wall material, corner joint, board size…
export const OptionGroup = ({
  name,
  legend,
  options,
  value,
  onChange,
  onInfo,
  list = false,
}: {
  name: string;
  legend: string;
  options: Choice[];
  value: string;
  onChange: (value: string) => void;
  onInfo?: (key: InfoKey) => void;
  // One under another: for labels that need the width.
  list?: boolean;
}) => (
  <fieldset className="options">
    <legend className="modal__h">{legend}</legend>
    <div className={`options__grid${list ? ' options__grid--list' : ''}`}>
      {options.map((option) => {
        const checked = value === option.value;
        const id = `opt-${name}-${option.value || 'base'}`;
        return (
          <div key={id} className={`opt${checked ? ' is-checked' : ''}`}>
            <label htmlFor={id}>
              <input
                id={id}
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
              />
              <span className="opt__dot" aria-hidden="true" />
              <span className="opt__label">{nb(option.label)}</span>
              {option.img && <img src={option.img} alt="" />}
            </label>
            {option.info && (
              <button
                type="button"
                className="link opt__more"
                onClick={() => option.info && onInfo?.(option.info)}
              >
                Подробнее
              </button>
            )}
          </div>
        );
      })}
    </div>
  </fieldset>
);

// The «Подробнее» explanation (corner joint, drying, insulation…).
export const InfoDialog = ({
  info,
  shown,
  onClose,
}: {
  info: Info;
  shown: boolean;
  onClose: () => void;
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const onKeyDown = useDialog(panelRef, onClose);
  return createPortal(
    <div
      className={`info${shown ? ' is-shown' : ''}`}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panelRef}
        className="info__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="info-title"
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        <div className="info__head">
          <h2 id="info-title" className="info__title">
            {nb(info.title)}
          </h2>
          <button type="button" className="icon-btn" aria-label="Закрыть" onClick={onClose}>
            <Close size={24} />
          </button>
        </div>
        {info.img && <img className="info__img" src={info.img} alt="" />}
        <p className="info__text">{nb(info.text)}</p>
      </div>
    </div>,
    document.body
  );
};
