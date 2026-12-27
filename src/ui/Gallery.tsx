import { useEffect, useRef, useState } from 'react';
import { fitFor, usePictures } from '../lib/photoFit';
import { smallCopy } from '../lib/homes';
import { Photo } from './bits';
import { ChevronLeft, ChevronRight } from './icons';

// Proportions of the frame, as in styles.css.
const STAGE = 3 / 2;

export const Gallery = ({ images, title }: { images: string[]; title: string }) => {
  const [index, setIndex] = useState(0);
  const [pictures, measure] = usePictures();
  const touchX = useRef<number | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const count = images.length;
  const src = images[index];
  const fit = fitFor(pictures[src], STAGE);

  useEffect(() => {
    strip.current?.children[index]?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
      behavior: 'smooth',
    });
  }, [index]);

  const go = (step: number) => setIndex((i) => (i + step + count) % count);

  return (
    <div className="gallery">
      <div
        className="gallery__stage"
        style={fit?.background ? { backgroundColor: fit.background } : undefined}
        tabIndex={0}
        role="group"
        aria-roledescription="галерея"
        aria-label={`Фото ${index + 1} из ${count}`}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') go(-1);
          if (e.key === 'ArrowRight') go(1);
        }}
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
        {/* The cover is already loaded: it stands in until the full picture is here. */}
        {index === 0 && (
          <Photo
            className="gallery__cover"
            src={smallCopy(images[0], 'cover')}
            original={images[0]}
            alt=""
          />
        )}
        {/* Shown once measured, so a picture never jumps from one fit to another. */}
        <img
          key={src}
          className={fit ? 'gallery__photo is-ready' : 'gallery__photo'}
          crossOrigin="anonymous"
          src={src}
          alt={`${title} — фото ${index + 1}`}
          style={
            fit
              ? {
                  objectFit: fit.fit,
                  backgroundColor: fit.background || undefined,
                  ...(fit.zoom && {
                    objectPosition: '50% 0',
                    transform: `scale(${fit.zoom})`,
                    transformOrigin: '50% 0',
                  }),
                }
              : undefined
          }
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
        <div className="gallery__strip" ref={strip}>
          {images.map((image, i) => (
            <button
              key={image}
              type="button"
              aria-label={`Фото ${i + 1}`}
              aria-current={i === index}
              onClick={() => setIndex(i)}
            >
              <Photo src={smallCopy(image, 'thumb')} original={image} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
