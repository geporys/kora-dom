import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from './icons';

const Gallery = ({ images, title, badge }) => {
  const [index, setIndex] = useState(0);
  const touchX = useRef(null);
  const thumbs = useRef(null);
  const count = images.length;

  useEffect(() => setIndex(0), [images]);

  useEffect(() => {
    const active = thumbs.current && thumbs.current.children[index];
    if (active && active.scrollIntoView) {
      active.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, [index]);

  const go = (step) => setIndex((i) => (i + step + count) % count);

  const onKeyDown = (e) => {
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'ArrowRight') go(1);
  };

  return (
    <div className="gallery">
      <div
        className="gallery__stage"
        tabIndex={0}
        role="group"
        aria-roledescription="галерея"
        aria-label={`Фото ${index + 1} из ${count}`}
        onKeyDown={onKeyDown}
        onTouchStart={(e) => {
          touchX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        }}
      >
        <img key={images[index]} src={images[index]} alt={`${title} — фото ${index + 1}`} />
        {badge && <span className="badge badge--on-photo">{badge}</span>}
        {count > 1 && (
          <>
            <button
              type="button"
              className="gallery__nav gallery__nav--prev"
              aria-label="Предыдущее фото"
              onClick={() => go(-1)}
            >
              <ChevronLeft />
            </button>
            <button
              type="button"
              className="gallery__nav gallery__nav--next"
              aria-label="Следующее фото"
              onClick={() => go(1)}
            >
              <ChevronRight />
            </button>
            <span className="badge gallery__count">
              {index + 1} / {count}
            </span>
          </>
        )}
      </div>
      {count > 1 && (
        <div className="gallery__thumbs" ref={thumbs}>
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              aria-label={`Фото ${i + 1}`}
              aria-current={i === index}
              onClick={() => setIndex(i)}
            >
              <img src={src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default Gallery;
