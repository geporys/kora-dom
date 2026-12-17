import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from './icons';
import { fitFor, usePictures } from './photoFit';

// Frame proportions, as in index.css: the stage, and a thumbnail inside its border.
const STAGE = 3 / 2;
const THUMB = 4 / 3;

const Gallery = ({ images, title, startIndex = 0 }) => {
  const [index, setIndex] = useState(startIndex);
  const [pictures, measure] = usePictures();
  const touchX = useRef(null);
  const thumbs = useRef(null);
  const count = images.length;
  const src = images[index];
  const fit = fitFor(pictures[src], STAGE);

  useEffect(() => setIndex(startIndex), [images, startIndex]);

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
        style={fit && fit.background ? { backgroundColor: fit.background } : undefined}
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
        {/* Shown once measured, so a picture never jumps from one fit to another. */}
        <img
          key={src}
          crossOrigin="anonymous"
          src={src}
          alt={`${title} — фото ${index + 1}`}
          className={fit ? 'is-ready' : undefined}
          style={fit ? { objectFit: fit.fit } : undefined}
          onLoad={(e) => measure(src, e.currentTarget)}
        />
        {count > 1 && (
          <>
            <button
              type="button"
              className="gallery__nav gallery__nav--prev"
              aria-label="Предыдущее фото"
              onClick={() => go(-1)}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="gallery__nav gallery__nav--next"
              aria-label="Следующее фото"
              onClick={() => go(1)}
            >
              <ChevronRight size={18} />
            </button>
            <span className="badge gallery__count" aria-hidden="true">
              {index + 1} / {count}
            </span>
          </>
        )}
      </div>
      {count > 1 && (
        <div className="gallery__thumbs" ref={thumbs}>
          {images.map((image, i) => {
            const thumbFit = fitFor(pictures[image], THUMB);
            return (
              <button
                key={image}
                type="button"
                aria-label={`Фото ${i + 1}`}
                aria-current={i === index}
                onClick={() => setIndex(i)}
              >
                <img
                  crossOrigin="anonymous"
                  src={image}
                  alt=""
                  loading="lazy"
                  style={
                    thumbFit && thumbFit.background
                      ? { objectFit: thumbFit.fit, backgroundColor: thumbFit.background }
                      : undefined
                  }
                  onLoad={(e) => measure(image, e.currentTarget)}
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Gallery;
