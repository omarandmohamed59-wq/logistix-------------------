import { GoogleGenAI } from "@google/genai";
import { Shipment, ShipmentStatus } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getBusinessInsights = async (shipments: Shipment[], role: 'ADMIN' | 'CLIENT') => {
  try {
    const model = 'gemini-2.5-flash';
    
    // Prepare a lightweight summary of data to send to Gemini
    const dataSummary = shipments.map(s => ({
      status: s.status,
      cost: s.cost,
      date: s.dateCreated,
      content: s.content
    }));

    const prompt = `
      أنت مساعد ذكي لنظام إدارة شحن لوجستي.
      دور المستخدم الحالي: ${role === 'ADMIN' ? 'مدير النظام' : 'عميل'}.
      
      البيانات الحالية للشحنات (JSON):
      ${JSON.stringify(dataSummary)}

      المطلوب:
      قم بتحليل هذه البيانات وقدم ملخصاً تنفيذياً قصيراً جداً باللغة العربية (3 نقاط فقط).
      ركز على الأداء، المشاكل المحتملة (مثل كثرة المرتجعات)، أو نصائح لتحسين العمل.
      لا تذكر تفاصيل تقنية، تحدث بلغة البزنس.
    `;

    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
    });

    return response.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "عذراً، لا يمكن توليد التحليل الذكي حالياً. يرجى التأكد من مفتاح API.";
  }
};