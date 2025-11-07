import { GoogleGenAI, Modality } from "@google/genai";
import { VideoScript, AudioAssets, YouTubeAssets } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SCRIPT_GENERATION_MODEL = 'gemini-2.5-flash';
const TTS_MODEL = 'gemini-2.5-flash-preview-tts';
const ASSETS_GENERATION_MODEL = 'gemini-2.5-flash';
const THUMBNAIL_GENERATION_MODEL = 'gemini-2.5-flash-image';

// --- Voice Configuration ---
const NARRATOR_VOICE = 'Puck'; // MALE voice for intros, answers, explanations, homework, results, outro.
const QUESTIONER_VOICE = 'Kore'; // FEMALE voice for questions and options.

export async function generateVideoScript(
    topic: string,
    part: number,
    previousQuestions: string[]
): Promise<VideoScript> {
  const difficulty = part <= 2 ? 'Easy' : part <= 5 ? 'Medium' : part <= 8 ? 'Hard' : 'Expert';

  const prompt = `
You are an expert scriptwriter for the educational YouTube channel 'Pro'.
Your task is to create a complete script for a quiz video.
The topic is: "${topic}".
This is Part ${part} of the series. The difficulty should be: ${difficulty}.

**CRITICAL INSTRUCTIONS:**
- The audience is international and speaks English.
- The tone must be engaging, educational, and encouraging.
- The script must be original, sound human-like, and have perfect grammar.
- **GRAMMAR AND SPELLING:** Pay extreme attention to grammar. The first word of every sentence must be capitalized and spelled correctly. Common mistakes like 'Tis' instead of 'This' or 'te' instead of 'The' are unacceptable and must be avoided. All text must be grammatically perfect.
- **NO POLITICS:** Avoid all political, religious, or divisive content.
- The video must contain exactly 10 quiz questions, each with 4 options.
- **NO REPEATS:** Do not repeat any of these previous questions: ${JSON.stringify(previousQuestions)}
- **ON-SCREEN vs. SPOKEN:** The on-screen text (like "question", "explanation") MUST be grammatically perfect and formal. The spoken intros ("questionIntro", "answerIntro", etc.) should be natural, conversational, and grammatically correct. They are for the voice-over and will NOT appear on screen.
- **HIGHLIGHTING:** To highlight important keywords/phrases for specific colors, you MUST use this format: **r{red text}**, **g{green text}**, **b{blue text}**, **y{yellow text}**. Do NOT use simple markdown like **word**.
- **BLANK SPACES:** If a question contains a blank space for the user to fill in, you MUST represent it in the on-screen "question" text as a series of underscores, like this: "______". Do not use "[blank]". The audio will be handled separately to say the word "blank".
- **EXPLANATIONS & EXAMPLES:** The "explanation" must thoroughly break down the concept and be at least 3 sentences long. The "example" must be a separate, clear, detailed example demonstrating the concept, and you must explain each part of it.
- **JSON OUTPUT ONLY:** You MUST return the output as a single, valid JSON object. Do not include any text, notes, or markdown formatting like \`\`\`json before or after the JSON object.

The JSON object must follow this exact structure:
{
  "topic": "${topic}",
  "part": ${part},
  "intro": "string (A welcoming intro for Part ${part} of the '${topic}' quiz. Mention it's Part ${part}.)",
  "outro": "string (A friendly outro. Remind viewers that a new part is released every day at 6:00 PM. Encourage them to subscribe and click the 'All' notification bell to not miss the next part. Ask them to check the channel for previous parts.)",
  "questions": [
    {
      "question": "string (The formal question text for the screen)",
      "options": ["string", "string", "string", "string"],
      "correctAnswerIndex": "integer (0-3)",
      "time": "integer (can be 15, 20, or 30)",
      "explanation": "string (Detailed explanation with multi-color highlights. Must be human-like and at least 3 sentences.)",
      "example": "string (A clear, detailed example that demonstrates the concept from the explanation. Explain each part of the example. Use color highlighting.)",
      "questionIntro": "string (Spoken transition, e.g., 'Alright, question number one is...')",
      "answerIntro": "string (Spoken transition, e.g., 'Time's up! The correct answer is...')",
      "explanationIntro": "string (Spoken transition, e.g., 'And here's why that's correct...')",
      "exampleIntro": "string (Spoken transition, e.g., 'To make it clearer, let's look at an example...')"
    }
  ],
  "resultsFeedback": {
    "score_10": "string (Enthusiastic feedback for a perfect score. E.g., 'A perfect 10 out of 10! That's incredible! You're a true Pro! Let us know in the comments, and share this video to challenge your friends!')",
    "score_9": "string (Excellent feedback. E.g., 'Fantastic work, 9 out of 10! You've really mastered this topic. Tell us which question you found easiest in the comments!')",
    "score_8": "string (Great feedback. E.g., 'Well done, 8 out of 10 is a great score! Share the toughest question in the comments below!')",
    "score_7": "string (Good feedback. E.g., 'Solid effort! 7 out of 10 is a strong performance. Keep it up!')",
    "score_6": "string (Encouraging feedback. E.g., 'Not bad at all! 6 out of 10 means you're learning. The next part is a great chance to improve!')",
    "score_5": "string (Positive and motivating. E.g., 'You got 5 right! That's a great start. Every Pro starts somewhere. Get ready for the next challenge!')",
    "score_4_and_below": "string (Very encouraging feedback for a low score. E.g., 'Great effort! The most important thing is learning. Let us know which question stumped you, and get ready for the next part to improve!')"
  },
  "homework": "string (A challenging, open-ended homework question related to the topic for this part.)"
}
`;
  
  try {
    const response = await ai.models.generateContent({
      model: SCRIPT_GENERATION_MODEL,
      contents: prompt,
    });

    let jsonString = response.text.trim();
    if (jsonString.startsWith('```json')) {
      jsonString = jsonString.slice(7, -3).trim();
    } else if (jsonString.startsWith('```')) {
      jsonString = jsonString.slice(3, -3).trim();
    }

    const scriptJson = JSON.parse(jsonString);
    return scriptJson as VideoScript;
  } catch (error) {
    console.error("Error generating video script:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to generate the video script from Gemini API. The API call failed or returned invalid data. Original error: ${errorMessage}`);
  }
}

async function generateSingleAudio(text: string, promptEnhancer: string, voiceName: string): Promise<string> {
    if (!text || text.trim() === "") {
        return "UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";
    }
    const fullPrompt = `${promptEnhancer}: ${text}`;
    let attempts = 0;
    const maxRetries = 3;

    while (attempts < maxRetries) {
        try {
            const response = await ai.models.generateContent({
                model: TTS_MODEL,
                contents: [{ parts: [{ text: fullPrompt }] }],
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: {
                        voiceConfig: {
                            prebuiltVoiceConfig: { voiceName },
                        },
                    },
                },
            });
            const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
            if (!base64Audio) {
                throw new Error("No audio data received from TTS API.");
            }
            return base64Audio;
        } catch (error) {
            attempts++;
            console.error(`Error generating audio for text: "${text}". Attempt ${attempts}/${maxRetries}.`, error);
            if (attempts >= maxRetries) {
                return "UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";
            }
            await new Promise(res => setTimeout(res, 500 * attempts));
        }
    }
    return "UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";
}

export async function generateAllAudio(script: VideoScript, updateStatus: (status: string) => void): Promise<AudioAssets> {
    const basePrompt = "Your narration must be flawless. Read the following text for a YouTube video. Your voice must be clear, smooth, and engaging, like a professional narrator. Read at a steady, natural pace. Do not stutter, skip words, or sound robotic. Pronounce every word correctly. Read every word exactly as written. Your tone should be";
    const audioPrompts = {
        intro: `${basePrompt} energetic and welcoming.`,
        outro: `${basePrompt} friendly and encouraging.`,
        questionIntro: `${basePrompt} clear and anticipatory, introducing a question.`,
        questionAndOptions: `${basePrompt} neutral and clear.`,
        answerIntro: `${basePrompt} definitive and clear, revealing an answer.`,
        explanation: `${basePrompt} insightful and educational, like a teacher.`,
        results: `${basePrompt} excited for high scores and encouraging for others.`,
        homework: `${basePrompt} curious and thought-provoking.`
    };

    updateStatus('Preparing audio generation tasks...');
    
    const tasks: { id: string; text: string; prompt: string; voice: string; }[] = [];

    // NARRATOR (Male)
    tasks.push({ id: 'intro', text: script.intro, prompt: audioPrompts.intro, voice: NARRATOR_VOICE });
    tasks.push({ id: 'outro', text: script.outro, prompt: audioPrompts.outro, voice: NARRATOR_VOICE });
    tasks.push({ id: 'homework', text: script.homework, prompt: audioPrompts.homework, voice: NARRATOR_VOICE });
    tasks.push({ id: 'results_score_10', text: script.resultsFeedback.score_10, prompt: audioPrompts.results, voice: NARRATOR_VOICE });
    tasks.push({ id: 'results_score_9', text: script.resultsFeedback.score_9, prompt: audioPrompts.results, voice: NARRATOR_VOICE });
    tasks.push({ id: 'results_score_8', text: script.resultsFeedback.score_8, prompt: audioPrompts.results, voice: NARRATOR_VOICE });
    tasks.push({ id: 'results_score_7', text: script.resultsFeedback.score_7, prompt: audioPrompts.results, voice: NARRATOR_VOICE });
    tasks.push({ id: 'results_score_6', text: script.resultsFeedback.score_6, prompt: audioPrompts.results, voice: NARRATOR_VOICE });
    tasks.push({ id: 'results_score_5', text: script.resultsFeedback.score_5, prompt: audioPrompts.results, voice: NARRATOR_VOICE });
    tasks.push({ id: 'results_score_4_and_below', text: script.resultsFeedback.score_4_and_below, prompt: audioPrompts.results, voice: NARRATOR_VOICE });

    script.questions.forEach((q, i) => {
        // QUESTIONER (Female)
        tasks.push({ id: `q_intro_${i}`, text: q.questionIntro, prompt: audioPrompts.questionIntro, voice: QUESTIONER_VOICE });
        const questionForAudio = q.question.replace(/_{2,}/g, 'blank');
        tasks.push({ id: `q_question_${i}`, text: questionForAudio, prompt: audioPrompts.questionAndOptions, voice: QUESTIONER_VOICE });
        q.options.forEach((opt, o_i) => {
            const optionLabel = String.fromCharCode(65 + o_i);
            const fullOptionText = `${optionLabel}. ${opt}`;
            tasks.push({ id: `q_option_${i}_${o_i}`, text: fullOptionText, prompt: audioPrompts.questionAndOptions, voice: QUESTIONER_VOICE });
        });

        // NARRATOR (Male)
        tasks.push({ id: `q_ans_intro_${i}`, text: q.answerIntro, prompt: audioPrompts.answerIntro, voice: NARRATOR_VOICE });
        tasks.push({ id: `q_exp_intro_${i}`, text: q.explanationIntro, prompt: audioPrompts.explanation, voice: NARRATOR_VOICE });
        tasks.push({ id: `q_explanation_${i}`, text: q.explanation, prompt: audioPrompts.explanation, voice: NARRATOR_VOICE });
        tasks.push({ id: `q_ex_intro_${i}`, text: q.exampleIntro, prompt: audioPrompts.explanation, voice: NARRATOR_VOICE });
        tasks.push({ id: `q_example_${i}`, text: q.example, prompt: audioPrompts.explanation, voice: NARRATOR_VOICE });
    });

    const totalTasks = tasks.length;
    updateStatus(`Starting audio generation for ${totalTasks} clips. This might take a moment...`);
    
    const results: { id: string; audio: string; }[] = [];
    const CONCURRENCY_LIMIT = 20; // Process up to 20 audio clips at once for maximum speed.
    let completedTasks = 0;
    
    const taskQueue = [...tasks];

    const worker = async () => {
        while (taskQueue.length > 0) {
            const task = taskQueue.shift();
            if (task) {
                const audio = await generateSingleAudio(task.text, task.prompt, task.voice);
                results.push({ id: task.id, audio });
                completedTasks++;
                const percentage = Math.round((completedTasks / totalTasks) * 100);
                updateStatus(`Generating audio... ${completedTasks}/${totalTasks} clips done (${percentage}%)`);
            }
        }
    };

    const workers = Array.from({ length: CONCURRENCY_LIMIT }, worker);
    await Promise.all(workers);

    updateStatus('Assembling audio assets...');
    
    const audioAssets: any = {
        options: Array(script.questions.length).fill(null).map(() => []),
        questionIntros: Array(script.questions.length),
        questions: Array(script.questions.length),
        answerIntros: Array(script.questions.length),
        explanationIntros: Array(script.questions.length),
        explanations: Array(script.questions.length),
        exampleIntros: Array(script.questions.length),
        examples: Array(script.questions.length),
        resultsFeedback: {},
    };

    results.forEach(result => {
        const { id, audio } = result;
        const idParts = id.split('_');
        
        if (id.startsWith('q_option_')) {
            const qIndex = parseInt(idParts[2]);
            const oIndex = parseInt(idParts[3]);
            audioAssets.options[qIndex][oIndex] = audio;
        } else if (id.startsWith('q_intro_')) {
            audioAssets.questionIntros[parseInt(idParts[2])] = audio;
        } else if (id.startsWith('q_question_')) {
            audioAssets.questions[parseInt(idParts[2])] = audio;
        } else if (id.startsWith('q_ans_intro_')) {
            audioAssets.answerIntros[parseInt(idParts[3])] = audio;
        } else if (id.startsWith('q_exp_intro_')) {
            audioAssets.explanationIntros[parseInt(idParts[3])] = audio;
        } else if (id.startsWith('q_explanation_')) {
            audioAssets.explanations[parseInt(idParts[2])] = audio;
        } else if (id.startsWith('q_ex_intro_')) {
            audioAssets.exampleIntros[parseInt(idParts[3])] = audio;
        } else if (id.startsWith('q_example_')) {
            audioAssets.examples[parseInt(idParts[2])] = audio;
        } else if (id.startsWith('results_')) {
            const key = id.substring('results_'.length);
            audioAssets.resultsFeedback[key] = audio;
        } else {
            audioAssets[id] = audio;
        }
    });

    return audioAssets as AudioAssets;
}


export async function generateYouTubeAssets(script: VideoScript): Promise<Omit<YouTubeAssets, 'thumbnail'>> {
    const prompt = `
    You are an expert YouTube content strategist for the educational channel 'Pro'.
    Your task is to generate compelling metadata for a quiz video.
    The topic is: "${script.topic}".
    This is Part ${script.part} of the series.

    **INSTRUCTIONS:**
    - Generate 3 unique, click-worthy, and SEO-friendly titles.
    - Generate 2 detailed and engaging video descriptions. Include calls to action (subscribe, like, comment, and check out other parts of the series).
    - Generate a list of at least 15 relevant SEO tags (keywords).
    - You MUST return the output as a single, valid JSON object. Do not include any text, notes, or markdown formatting like \`\`\`json before or after the JSON object.

    The JSON object must follow this exact structure:
    {
      "titles": ["string", "string", "string"],
      "descriptions": ["string", "string"],
      "tags": ["string", "string", "string", "string", "string", "string", "string", "string", "string", "string", "string", "string", "string", "string", "string"]
    }
    `;

    try {
        const response = await ai.models.generateContent({
            model: ASSETS_GENERATION_MODEL,
            contents: prompt,
        });

        let jsonString = response.text.trim();
        if (jsonString.startsWith('```json')) {
            jsonString = jsonString.slice(7, -3).trim();
        } else if (jsonString.startsWith('```')) {
            jsonString = jsonString.slice(3, -3).trim();
        }

        const assetsJson = JSON.parse(jsonString);
        return assetsJson;
    } catch (error) {
        console.error("Error generating YouTube assets:", error);
        throw new Error(`Failed to generate YouTube assets from Gemini API.`);
    }
}


export async function generateThumbnail(script: VideoScript): Promise<string> {
    const prompt = `
    Create a professional, high-contrast, and click-worthy YouTube thumbnail.
    **CRITICAL REQUIREMENT: The final image's aspect ratio MUST be exactly 16:9 (widescreen). This is a mandatory requirement for YouTube.**
    
    **Theme & Background:**
    - The background MUST be a clean, modern, and professional **white color**.
    - The overall style should be bright, engaging, and easy to read.

    **Required Elements (must be included and clearly visible):**
    1.  **"PRO" Logo:** A large, circular "PRO" logo. It must be a primary focal point. Style it with a vibrant multi-color glow (using green, yellow, red, blue) and subtle digital glitch effects to make it pop against the white background.
    2.  **Topic Text:** The main video topic, "${script.topic}", in a large, bold, attention-grabbing font. Use a dark or colorful font that has high contrast with the white background.
    3.  **Part Number:** The part number, "PART ${script.part}", styled prominently. It could be inside a colored geometric shape (like a circle or banner) or have a strong, dark outline to stand out.
    4.  **Schedule Text:** Include the text "New Part Daily at 6:00 PM". This should be placed in a corner or a sleek banner, clearly readable but less prominent than the topic and part number.
    5.  **Content-Aware Imagery:** The thumbnail MUST visually represent the video's topic: "${script.topic}". For example, if the topic is 'Ferrari', include a dynamic image of a red Ferrari sports car. If it's 'Ancient Egypt', include pyramids or pharaohs. The imagery should be exciting and directly related to the subject, integrated professionally into the composition.

    **Composition Rules:**
    - The layout must be balanced and professional.
    - All text elements must be extremely easy to read, even on small mobile phone screens.
    - The composition must be dynamic and designed to maximize viewer clicks. Do not make it look cluttered.
    `;

    try {
        const response = await ai.models.generateContent({
            model: THUMBNAIL_GENERATION_MODEL,
            contents: {
                parts: [{ text: prompt }],
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });
        
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                return part.inlineData.data; // The base64 string
            }
        }
        throw new Error("No image data received from thumbnail generation API.");
    } catch (error) {
        console.error("Error generating thumbnail:", error);
        throw new Error("Failed to generate thumbnail from Gemini API.");
    }
}