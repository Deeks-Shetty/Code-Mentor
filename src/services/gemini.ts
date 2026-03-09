import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function explainCode(code: string, language: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Explain the following ${language} code for a beginner. Break it down step by step and use simple analogies if possible.
    
    Code:
    \`\`\`${language}
    ${code}
    \`\`\``,
  });
  return response.text;
}

export async function detectBugs(code: string, language: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Analyze the following ${language} code for bugs, logic errors, or potential improvements. If there are errors, explain them clearly and provide the corrected code.
    
    Code:
    \`\`\`${language}
    ${code}
    \`\`\``,
  });
  return response.text;
}

export async function chatWithTutor(message: string, context?: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `You are CodeMentor, a friendly and patient AI coding tutor for beginners. 
    ${context ? `The user is currently working on this code: \n\`\`\`\n${context}\n\`\`\`` : ""}
    
    User question: ${message}`,
    config: {
      systemInstruction: "You are a helpful, encouraging coding tutor. Keep explanations simple and clear for beginners.",
    }
  });
  return response.text;
}
