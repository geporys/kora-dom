import React, { useRef } from 'react';
import ReactDOM from 'react-dom';
import useDialog from './useDialog';
import { Close } from './icons';
import { nb } from './typo';

// The «Подробнее» explanation (corner joint, drying, insulation…).
const InfoDialog = ({ info, shown, onClose }) => {
  const panelRef = useRef(null);
  const onKeyDown = useDialog(panelRef, onClose);

  return ReactDOM.createPortal(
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
        <button type="button" className="modal__close" aria-label="Закрыть" onClick={onClose}>
          <Close />
        </button>
        <h2 id="info-title" className="info__title">
          {nb(info.title)}
        </h2>
        {info.img && <img className="info__img" src={info.img} alt="" />}
        <p className="info__text">{nb(info.text)}</p>
      </div>
    </div>,
    document.body
  );
};

export default InfoDialog;
