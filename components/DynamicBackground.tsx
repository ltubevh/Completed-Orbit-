import React, { useState, useEffect } from 'react';

// Curated list of background images with a futuristic, abstract tech theme
const images = [
  'https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?q=80&w=2071&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=2070&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1550745165-9bc0b252726a?q=80&w=2070&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1444703686981-a3abbc4d42e2?q=80&w=2070&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1516339901601-2e1b62dc0c45?q=80&w=1974&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1535378620166-273708d44e4c?q=80&w=2070&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1603366615917-e213e594897f?q=80&w=1974&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1506765333190-a163a3acc838?q=80&w=2070&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1620421680784-de48e7ab9d0a?q=80&w=1974&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1576161787924-01bb08dad4a4?q=80&w=2070&auto=format&fit=crop',
];

const PRELOAD_DELAY = 2000; 
const IMAGE_CHANGE_INTERVAL = 20000; // Change image every 20 seconds

export const DynamicBackground: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);

  // Preload images to avoid flickering on first load
  useEffect(() => {
    const preloadTimer = setTimeout(() => {
        images.forEach((src) => {
            const img = new Image();
            img.src = src;
        });
    }, PRELOAD_DELAY);
    return () => clearTimeout(preloadTimer);
  }, []);

  // Set up the interval to cycle through images
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % images.length);
    }, IMAGE_CHANGE_INTERVAL);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full -z-10 bg-black">
      {images.map((src, index) => (
        <div
          key={src}
          className="absolute inset-0 w-full h-full bg-cover bg-center transition-opacity duration-[1500ms] ease-in-out"
          style={{
            backgroundImage: `url(${src})`,
            opacity: index === currentIndex ? 1 : 0,
          }}
        />
      ))}
      <div className="absolute inset-0 w-full h-full bg-black/75" />
    </div>
  );
};
