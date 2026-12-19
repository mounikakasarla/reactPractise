// Q51. Image gallery with lazy loading
//
// Input:  60 images; scroll down, then click one
// Output: an image downloads only when it is about to appear
//         click -> large view; the arrow keys move between images, Escape closes
//
// Key points:
// - Simplest answer: <img loading="lazy" />. Say this first!
// - This is the IntersectionObserver version, which gives control over the distance
// - Give images a fixed ratio, so the page doesn't jump as they load
// - Show a fallback when an image fails
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const IMAGES = Array.from({ length: 60 }, (_, i) => ({
  id: i + 10,
  small: `https://picsum.photos/id/${i + 10}/300/200`,
  large: `https://picsum.photos/id/${i + 10}/900/600`,
  alt: `Photo ${i + 1}`,
}));

function LazyImage({ src, alt }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setVisible(true);
        observer.disconnect(); // load once
      },
      { rootMargin: '100px' }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} style={{ height: '100%' }}>
      {failed && <span>Image failed</span>}
      {visible && !failed && <img src={src} alt={alt} onError={() => setFailed(true)} />}
    </div>
  );
}

function Lightbox({ image, onClose, onMove }) {
  const ref = useRef(null);

  // Native <dialog>: focus handling, Escape and backdrop are built in.
  // Layout effect: close() must run before React removes the element,
  // so the browser can return focus to the clicked image.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={image.alt}
      onCancel={onClose} // Escape
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') onMove(1);
        if (e.key === 'ArrowLeft') onMove(-1);
      }}
    >
      <img
        key={image.id}
        src={image.large}
        alt={image.alt}
        style={{ display: 'block', width: 600, maxWidth: '100%', aspectRatio: '3 / 2' }}
      />
      <div className="mc-row">
        <button onClick={() => onMove(-1)}>Previous</button>
        <span>{image.alt}</span>
        <button onClick={() => onMove(1)}>Next</button>
        <button onClick={onClose}>Close</button>
      </div>
    </dialog>
  );
}

export default function Q51ImageGallery() {
  const [openIndex, setOpenIndex] = useState(null);

  // + length, so going back from the first image gives the last one
  const move = (delta) =>
    setOpenIndex((i) => (i + delta + IMAGES.length) % IMAGES.length);

  return (
    <main className="app wide mc">
      <h1>Image gallery</h1>
      <div className="mc-grid">
        {IMAGES.map((img, i) => (
          <button
            key={img.id}
            className="mc-thumb"
            aria-label={`Open ${img.alt}`}
            onClick={() => setOpenIndex(i)}
          >
            <LazyImage src={img.small} alt={img.alt} />
          </button>
        ))}
      </div>
      {openIndex !== null && (
        <Lightbox image={IMAGES[openIndex]} onClose={() => setOpenIndex(null)} onMove={move} />
      )}
    </main>
  );
}
