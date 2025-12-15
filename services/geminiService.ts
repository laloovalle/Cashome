import { GoogleGenAI, Type } from "@google/genai";
import { ParsedExpenseData, PaymentMethod } from "../types";

const SYSTEM_INSTRUCTION = `
You are an intelligent home expense assistant. 
Your goal is to extract structured expense data from a Spanish audio recording.
Return a JSON object.

Rules:
1. 'amount': The number representing the cost.
2. 'categoryName': Infer the best matching category name from general household categories (e.g., Supermercado, Farmacia, Comida, Transporte, Servicios). If unsure, use "Otros".
3. 'paymentMethod': Must be one of: "Efectivo", "Débito", "Crédito", "Transferencia". Infer from context (e.g., "pagué con la tarjeta" -> Crédito unless specified debit). Default to "Efectivo" if not mentioned.
4. 'description': A short summary of what was bought.
5. 'transcription': The exact text transcription of the audio.
`;

export const analyzeAudioExpense = async (audioBase64: string, mimeType: string): Promise<ParsedExpenseData> => {
  if (!process.env.API_KEY) {
    console.error("API_KEY is missing");
    throw new Error("API Key missing");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: audioBase64
            }
          },
          {
            text: "Extract the expense details from this audio."
          }
        ]
      },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            amount: { type: Type.NUMBER },
            categoryName: { type: Type.STRING },
            paymentMethod: { 
              type: Type.STRING, 
              enum: [
                "Efectivo",
                "Débito",
                "Crédito",
                "Transferencia"
              ] 
            },
            description: { type: Type.STRING },
            transcription: { type: Type.STRING }
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");
    
    const data = JSON.parse(text) as ParsedExpenseData;
    
    // Map the string back to the Enum to be safe
    let method = PaymentMethod.CASH;
    if (data.paymentMethod === "Débito") method = PaymentMethod.DEBIT;
    if (data.paymentMethod === "Crédito") method = PaymentMethod.CREDIT;
    if (data.paymentMethod === "Transferencia") method = PaymentMethod.TRANSFER;

    return {
      ...data,
      paymentMethod: method
    };

  } catch (error) {
    console.error("Error analyzing audio:", error);
    throw error;
  }
};

export const suggestCategoryIcon = async (categoryName: string): Promise<string> => {
  if (!process.env.API_KEY) return '🏷️';

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Suggest a single emoji representing the household expense category: "${categoryName}". Return ONLY the emoji character, nothing else.`,
    });
    
    const text = response.text?.trim();
    // Simple validation to ensure we got an emoji-ish response
    return text && text.length < 5 ? text : '🏷️';
  } catch (error) {
    console.error("Icon generation error:", error);
    return '🏷️';
  }
};
