import { GoogleGenerativeAI } from "@google/generative-ai";
import { geminiGenerateQuestions } from "./geminiService";

// Initialize Gemini AI
const apiKey = import.meta.env.VITE_GEMINI_API_KEY || "AIzaSyACZ5MTjb9AuWGEnc_GIuCFN0PaS_E8aLg";
console.log("Using Gemini API Key:", apiKey ? `${apiKey.substring(0, 10)}...` : "No API key found");

const genAI = new GoogleGenerativeAI(apiKey);

// Set the Gemini model to use
const GEMINI_MODEL = "gemini-2.5-flash";

// Function to test API connectivity
export const testGeminiConnection = async () => {
  try {
    console.log(`Testing Gemini API connection with model: ${GEMINI_MODEL}...`);
    
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: "Hello, this is a test."
            }]
          }]
        })
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    console.log(`Gemini API test successful with ${GEMINI_MODEL}:`, data);
    return GEMINI_MODEL;
  } catch (error) {
    console.error(`Gemini API test failed with ${GEMINI_MODEL}:`, error);
    return null;
  }
};

// Mock AI service - replace with actual OpenAI/Grok API calls
export interface AIQuestion {
  question: string;
  difficulty: "Easy" | "Medium" | "Hard";
}

export interface AIScore {
  score: number;
  feedback: string;
}

// Mock questions for demonstration
const mockQuestions = {
  Easy: [
    "What is the difference between let, const, and var in JavaScript?",
    "Explain what JSX is and how it relates to React.",
    "What is the purpose of the useState hook in React?",
    "How do you create a simple Express.js server?",
  ],
  Medium: [
    "Explain the concept of closures in JavaScript with an example.",
    "What are React hooks and why were they introduced?",
    "How does middleware work in Express.js?",
    "What is the difference between SQL and NoSQL databases?",
  ],
  Hard: [
    "Explain the event loop in Node.js and how it handles asynchronous operations.",
    "Describe the React reconciliation process and how virtual DOM works.",
    "How would you implement authentication and authorization in a full-stack application?",
    "Explain database indexing and how it affects query performance.",
  ],
};

export const generateInterviewQuestions = async (): Promise<AIQuestion[]> => {
  // Preferred: ask backend Gemini to generate questions
  const difficulties: Array<"Easy" | "Medium" | "Hard"> = ["Easy", "Easy", "Medium", "Medium", "Hard", "Hard"];
  try {
    const ai = await geminiGenerateQuestions(difficulties);
    if (ai && ai.length) {
      // Trust server to provide proper shape
      return ai as AIQuestion[];
    }
  } catch (e) {
    console.warn("Gemini question generation failed, falling back to mock:", e);
  }

  // Fallback: mock questions
  const questions: AIQuestion[] = [];
  difficulties.forEach((difficulty) => {
    const questionPool = mockQuestions[difficulty];
    const randomIndex = Math.floor(Math.random() * questionPool.length);
    questions.push({ question: questionPool[randomIndex], difficulty });
  });
  return questions;
};

export const scoreAnswer = async (question: string, answer: string, difficulty: string): Promise<AIScore> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500));

  // Mock scoring logic
  let baseScore = 5;
  
  if (answer.trim().length > 50) baseScore += 2;
  if (answer.trim().length > 100) baseScore += 1;
  if (answer.toLowerCase().includes("react") && question.toLowerCase().includes("react")) baseScore += 1;
  if (answer.toLowerCase().includes("javascript") && question.toLowerCase().includes("javascript")) baseScore += 1;

  const score = Math.min(10, baseScore + Math.floor(Math.random() * 3));
  
  const feedbacks = [
    "Good understanding of the concept.",
    "Could be more detailed in the explanation.",
    "Excellent answer with practical examples.",
    "Shows solid knowledge of the topic.",
    "Consider including more specific examples.",
  ];

  return {
    score,
    feedback: feedbacks[Math.floor(Math.random() * feedbacks.length)],
  };
};

export const generateFinalSummary = async (questions: any[], candidateName: string): Promise<{ score: number; summary: string }> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1000));

  const totalScore = questions.reduce((sum, q) => sum + (q.score || 0), 0);
  const averageScore = Math.round((totalScore / questions.length) * 10);

  const summaries = [
    `${candidateName} demonstrated solid technical knowledge across different difficulty levels. Strong problem-solving approach with room for improvement in code optimization.`,
    `${candidateName} showed excellent understanding of React and Node.js concepts. Communication skills are clear and concise. Recommended for next interview round.`,
    `${candidateName} has good foundational knowledge but could benefit from more hands-on experience with complex scenarios. Shows potential for growth.`,
    `${candidateName} displayed strong technical expertise and practical experience. Excellent candidate with comprehensive understanding of full-stack development.`,
  ];

  return {
    score: averageScore,
    summary: summaries[Math.floor(Math.random() * summaries.length)],
  };
};

// Enhanced resume parsing with Gemini AI using correct REST API
export const parseResumeWithAI = async (resumeText: string): Promise<{ name: string; email: string; phone: string }> => {
  try {
    console.log(`Starting AI processing with Gemini using model: ${GEMINI_MODEL}...`);
    
    const prompt = `
    Please extract the following information from this resume text and return it in JSON format:
    
    {
      "name": "Full name of the candidate",
      "email": "Email address",
      "phone": "Phone number"
    }
    
    Rules:
    - Extract the full name as it appears in the resume
    - Extract the email address exactly as written
    - Extract the phone number in a clean format (digits only, no spaces or special characters)
    - If any information is not found, return an empty string for that field
    - Return only the JSON object, no additional text
    
    Resume text:
    ${resumeText}
    `;

    console.log("Sending prompt to Gemini AI...");
    
    // Use correct REST API with Authorization header and v1beta
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: prompt
            }]
          }]
        })
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";

    console.log("Gemini AI response:", text);

    // Try to parse the JSON response
    try {
      const parsed = JSON.parse(text);
      console.log("Successfully parsed AI response:", parsed);
      return {
        name: parsed.name || "",
        email: parsed.email || "",
        phone: parsed.phone || "",
      };
    } catch (parseError) {
      console.error("Error parsing AI response:", parseError);
      console.log("Falling back to regex extraction...");
      // Fallback to regex extraction if JSON parsing fails
      return extractInfoWithRegex(resumeText);
    }

  } catch (error) {
    console.error("Error calling Gemini AI:", error);
    console.log("Falling back to regex extraction...");
    // Fallback to regex extraction if AI call fails
    return extractInfoWithRegex(resumeText);
  }
};

// Fallback regex extraction method
const extractInfoWithRegex = (resumeText: string): { name: string; email: string; phone: string } => {
  console.log("Using regex fallback for extraction...");
  
  // Improved name extraction - look for common patterns
  const namePatterns = [
    /^([A-Z][a-z]+ [A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/m, // First line with proper case
    /(?:Name|NAME):\s*([A-Z][a-z]+ [A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/i,
    /([A-Z][a-z]+\s+[A-Z][a-z]+)/ // General pattern
  ];
  
  let name = "";
  for (const pattern of namePatterns) {
    const match = resumeText.match(pattern);
    if (match) {
      name = match[1].trim();
      break;
    }
  }
  
  // Email extraction - more comprehensive
  const emailMatch = resumeText.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
  const email = emailMatch ? emailMatch[1] : "";
  
  // Phone extraction - improved patterns
  const phonePatterns = [
    /(?:\+?91[\s\-]?)?[6-9]\d{9}/, // Indian mobile numbers
    /(?:\+?1[\s\-]?)?\(?[0-9]{3}\)?[\s\-]?[0-9]{3}[\s\-]?[0-9]{4}/, // US numbers
    /(?:\+?[\d\s\-\(\)]{10,})/ // General international
  ];
  
  let phone = "";
  for (const pattern of phonePatterns) {
    const match = resumeText.match(pattern);
    if (match) {
      phone = match[0].replace(/[\s\-\(\)]/g, ""); // Clean up formatting
      break;
    }
  }

  const result = {
    name: name,
    email: email,
    phone: phone,
  };
  
  console.log("Regex extraction result:", result);
  return result;
};