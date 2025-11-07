
import { useState, useEffect } from 'react';

export const useTypingEffect = (text: string, speed: number = 50, start: boolean = true) => {
  const [displayedText, setDisplayedText] = useState('');

  useEffect(() => {
    if (!start || !text) {
      setDisplayedText('');
      return;
    }

    setDisplayedText(''); // Reset on text change or restart
    let i = 0;
    const intervalId = setInterval(() => {
      setDisplayedText((prev) => prev + text.charAt(i));
      i++;
      if (i > text.length -1) {
        clearInterval(intervalId);
      }
    }, speed);

    return () => clearInterval(intervalId);
  }, [text, speed, start]);

  return displayedText;
};
