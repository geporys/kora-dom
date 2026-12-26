import React, { useRef } from 'react';
import ReactDOM from 'react-dom';
import useDialog from './useDialog';
import { Close } from './icons';
import { nb } from './typo';

// The open card of a house or a lumber product: picture, title, scrolling text, bottom bar.
const ProductDialog = ({ title, badge, media, bar, overlay, shown, onClose, children }) => {
  const panelRef = useRef(null);
  const onKeyDown = useDialog(panelRef, onClose);

  return ReactDOM.createPortal(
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
          {badge && <span className="badge badge--soft">{badge}</span>}
          <button
            type="button"
            className="modal__close"
            aria-label="Закрыть"
            onClick={onClose}
            data-autofocus
          >
            <Close />
          </button>
        </div>
        <div className="modal__gallery">{media}</div>
        <div className="modal__body">{children}</div>
        <div className="modal__bar">{bar}</div>
      </div>
      {overlay}
    </div>,
    document.body
  );
};

// Radio cards with a legend: wall material, corner joint, board size…
export const OptionGroup = ({ name, legend, options, value, onChange, onInfo }) => (
  <fieldset className="options-group">
    <legend className="modal__h">{legend}</legend>
    <div className="options">
      {options.map((option) => {
        const checked = value === option.value;
        const id = `opt-${name}-${option.value || 'base'}`;
        return (
          <div key={id} className={`opt${checked ? ' opt--checked' : ''}`}>
            <label htmlFor={id}>
              <input
                id={id}
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
              />
              <span className="opt__radio" aria-hidden="true" />
              {nb(option.label)}
              {option.img && <img className="opt__img" src={option.img} alt="" />}
            </label>
            {option.info && (
              <button
                type="button"
                className="link-btn opt__more"
                onClick={() => onInfo(option.info)}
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

export default ProductDialog;
