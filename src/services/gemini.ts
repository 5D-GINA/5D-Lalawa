import { GoogleGenAI, Type } from "@google/genai";
import { MoodType } from "../types";

// Initialize Gemini AI helper
function getAI() {
  // In AI Studio Build, the key is injected into process.env.GEMINI_API_KEY
  // We check multiple potential locations for the API key
  const apiKey = 
    (typeof process !== 'undefined' && process.env ? process.env.GEMINI_API_KEY : '') ||
    (window as any).GEMINI_API_KEY || 
    (window as any).API_KEY || 
    (typeof process !== 'undefined' && process.env ? process.env.API_KEY : '') ||
    '';
  
  if (!apiKey) {
    console.warn("Gemini API key not found. Please ensure it is set in the environment.");
  }
  
  return new GoogleGenAI({ apiKey });
}

export async function generateAffirmation(mood: string, transcript?: string) {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `使用者現在的心情是「${mood}」。${transcript ? `他們分享的內容是：「${transcript}」。` : ""}
      請提供：
      1. 一個溫暖、療癒的正念肯定句（Mindfulness Affirmation）。
      2. 一句給使用者的心靈建議小語。
      3. 挑選 2-4 個視覺元素來代表此心情。
         - **重要指令**：如果使用者的分享內容（transcript）中提到了任何動物（例如：鸚鵡、貓、狗等）或具體物件，請「務必」將其包含在視覺元素清單中。
         - 如果內容中沒有提到特定物件，請從以下清單中「隨機且多樣化」地挑選，**絕對禁止** 每次都挑選相同的元素（如蓮花）：宇宙、星河、星空、山川、河流、小花、大樹、森林、水晶、極光、蓮花、飛鳥、海洋、晨曦、星塵、神聖幾何、天使羽翼、光之球、曼陀羅、生命之樹、脈輪光芒、鳳凰、雲海、螢火蟲、禪石、滿月、太陽光暈、生命之花、生命之泉、水晶礦石、地水火風元素、靈貓、智慧之鷹、和平鴿、彩虹、金剛鈴、轉經輪。
         - **多樣性要求**：請確保每次生成的組合都是獨特且富有創意的，不要過度依賴單一元素。
         - **禁止指令**：視覺元素必須是具體的物體或意象，禁止包含「文字」、「字體」或任何語言符號。
      
      請以繁體中文回答，語氣要溫柔且富有詩意。`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            affirmation: { type: Type.STRING },
            advice: { type: Type.STRING, description: "給使用者的一句心靈建議小語" },
            visual_elements: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "挑選的視覺元素列表，包含從對話中提取的具體動物或物件"
            }
          },
          required: ["affirmation", "advice", "visual_elements"]
        }
      }
    });

    let text = response.text || "";
    text = text.replace(/```json\n?|```/g, "").trim();
    return JSON.parse(text);
  } catch (error) {
    console.error("Affirmation generation failed:", error);
    throw error;
  }
}

export async function generateHealingImage(mood: MoodType, visualElements: string[] = []) {
  try {
    const ai = getAI();
    const elementsStr = visualElements.join(", ");
    const isPositive = ["開心", "平靜", "感激", "興奮", "自信"].includes(mood);
    const lightingStyle = isPositive 
      ? "extremely bright, luminous, radiant, and filled with divine golden or white light. The atmosphere should be airy and uplifting."
      : "moody and deep, with a balance of shadows and soft ethereal glows. It can have darker parts but should still feel healing and safe.";

    const prompt = `A healing, ethereal, and artistic spiritual painting representing the mood of "${mood}". 
    Main subjects to include: ${elementsStr}. 
    
    CRITICAL STYLE GUIDELINES:
    - STYLE: This MUST be an artistic, abstract, or surreal spiritual painting. 
    - COMPOSITION: Create a unique and imaginative composition. Avoid generic layouts. If multiple elements are listed, weave them together into a harmonious cosmic scene.
    - LIGHTING & ATMOSPHERE: The scene is ${lightingStyle} Use glowing particles, soft highlights, and a sense of cosmic energy.
    - NO REALISM: Absolutely NO realistic photos, NO real-life photography, NO 3D renders that look like real life.
    - ARTISTIC MEDIUM: Use styles like soft watercolor, ethereal oil painting, dreamy digital art with soft brushstrokes, or cosmic abstract art.
    - SUBJECT FOCUS: If an animal (like a parrot, cat, or dog) is listed, it should be the central focus, depicted with a gentle, divine aura, appearing wise and peaceful.
    - COLORS: A harmonious palette strictly based on the mood "${mood}". 
    - NO TEXT: DO NOT include any text, letters, or characters (especially Chinese characters).
    
    High quality, highly detailed, artistic masterpiece, 8k resolution.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: { parts: [{ text: prompt }] },
      config: {
        imageConfig: {
          aspectRatio: "3:4",
        }
      }
    });

    if (response.candidates && response.candidates[0] && response.candidates[0].content) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    
    return null;
  } catch (error) {
    console.error("Image generation failed:", error);
    throw error;
  }
}
