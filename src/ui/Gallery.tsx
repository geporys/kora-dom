import { useEffect, useRef, useState } from 'react';
import { fitFor, usePictures } from '../lib/photoFit';
import { modelPicture, smallCopy } from '../lib/homes';
import { Photo } from './bits';
import { ChevronLeft, ChevronRight } from './icons';
import { ModelView, loadModels } from './ModelView';

// Proportions of the frame, as in styles.css.
const STAGE = 3 / 2;

type GalleryProps = {
  images: string[];
  title: string;
  // Name of the 3D model, for a house that has one.
  model?: string;
  // The model is shown instead of the photos.
  inModel?: boolean;
  onModel?: (on: boolean) => void;
};

export const Gallery = ({ images, title, model, inModel = false, onModel }: GalleryProps) => {
  const [index, setIndex] = useState(0);
  const [pictures, measure] = usePictures();
  // The model is loaded when it is first asked for and stays until the card is closed.
  const [met, setMet] = useState(inModel);
  const touchX = useRef<number | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const count = images.length;
  const src = images[index];
  const fit = fitFor(pictures[src], STAGE);

  useEffect(() => {
    if (inModel) setMet(true);
  }, [inModel]);
  useEffect(() => {
    // Only the strip moves, never the card around it.
    const list = strip.current;
    const thumb = list?.children[index];
    if (!list || !thumb) return;
    const [all, one] = [list.getBoundingClientRect(), thumb.getBoundingClientRect()];
    const before = one.left - all.left - 12;
    const after = one.right - all.right + 12;
    const by = before < 0 ? before : Math.max(0, after);
    if (by) list.scrollBy({ left: by, behavior: 'smooth' });
  }, [index]);

  const go = (step: number) => setIndex((i) => (i + step + count) % count);
  const show = (i: number) => {
    setIndex(i);
    if (inModel) onModel?.(false);
  };
  const photos = inModel
    ? {}
    : {
        tabIndex: 0,
        role: 'group',
        'aria-roledescription': 'галерея',
        'aria-label': `Фото ${index + 1} из ${count}`,
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.key === 'ArrowLeft') go(-1);
          if (e.key === 'ArrowRight') go(1);
        },
        onTouchStart: (e: React.TouchEvent) => {
          touchX.current = e.touches[0].clientX;
        },
        onTouchEnd: (e: React.TouchEvent) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        },
      };

  return (
    <div className="gallery">
      <div
        className="gallery__stage"
        style={fit?.background ? { backgroundColor: fit.background } : undefined}
        {...photos}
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
        {count > 1 && !inModel && (
          <>
            <button
              type="button"
              className="tool gallery__nav gallery__nav--prev"
              aria-label="Предыдущее фото"
              onClick={() => go(-1)}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="tool gallery__nav gallery__nav--next"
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
        {model && met && <ModelView slug={model} title={title} active={inModel} />}
      </div>
      {(count > 1 || model) && (
        <div className="gallery__strip">
          {model && (
            <button
              type="button"
              className="gallery__model"
              aria-label="3D-модель"
              aria-current={inModel}
              onPointerEnter={() => loadModels()}
              onClick={() => onModel?.(true)}
            >
              <img src={modelPicture(model, 'thumb')} alt="" />
              <span className="badge">3D</span>
            </button>
          )}
          <div className="gallery__thumbs" ref={strip}>
            {images.map((image, i) => (
              <button
                key={image}
                type="button"
                aria-label={`Фото ${i + 1}`}
                aria-current={!inModel && i === index}
                onClick={() => show(i)}
              >
                <Photo src={smallCopy(image, 'thumb')} original={image} alt="" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
