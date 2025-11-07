export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswerIndex: number;
  time: 15 | 20 | 30;
  explanation: string;
  example: string;
  questionIntro: string; // "First question is..."
  answerIntro: string; // "The correct answer is..."
  explanationIntro: string; // "This is because..."
  exampleIntro: string; // "For example..."
}

export interface ResultsFeedback {
  score_10: string;
  score_9: string;
  score_8: string;
  score_7: string;
  score_6: string;
  score_5: string;
  score_4_and_below: string;
}

export interface VideoScript {
  topic: string;
  part: number;
  intro: string;
  outro: string;
  questions: QuizQuestion[];
  resultsFeedback: ResultsFeedback;
  homework: string;
}

export interface AudioAssets {
  intro: string; // base64
  questions: string[]; // base64
  options: string[][]; // base64
  questionIntros: string[]; // base64
  answerIntros: string[]; // base64
  explanations: string[]; // base64
  examples: string[]; // base64
  explanationIntros: string[]; // base64
  exampleIntros: string[]; // base64
  resultsFeedback: {
    score_10: string;
    score_9: string;
    score_8: string;
    score_7: string;
    score_6: string;
    score_5: string;
    score_4_and_below: string;
  };
  homework: string;
  outro: string;
}

export interface YouTubeAssets {
  titles: string[];
  descriptions: string[];
  tags: string[];
  thumbnail: string; // base64 encoded image
}

export enum AppState {
  IDLE,
  HISTORY,
  GENERATING,
  PLAYING,
  ERROR
}

export enum PlayState {
  INTRO,
  QUESTION_INTRO,
  QUESTION_AUDIO,
  QUESTION_DISPLAY,
  ANSWER_REVEAL,
  EXPLANATION,
  EXAMPLE,
  RESULTS,
  HOMEWORK,
  OUTRO,
  PART_TRANSITION,
}

export interface HistoryItem {
    script: VideoScript;
}