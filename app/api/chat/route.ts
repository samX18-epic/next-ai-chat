import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function POST(req: Request) {
    try {
        const { message } = await req.json();

        if (!message) {
            return Response.json({ error: "Message is required" }, { status: 400 });
        }

        // Initialize the model
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        // Generate content
        const result = await model.generateContent(message);
        const text = await result.response.text();

        return Response.json({
            response: text,
        });
    } catch (error: unknown) {
        console.error("Error in chat API:", error);
        const errorMessage = error instanceof Error ? error.message : "Internal server error";
        return Response.json({ error: errorMessage }, { status: 500 });
    }
}