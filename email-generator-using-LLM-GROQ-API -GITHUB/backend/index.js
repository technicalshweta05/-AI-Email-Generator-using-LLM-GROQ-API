
// ==========================================
// 1. IMPORT REQUIRED PACKAGES
// ==========================================

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import Groq from "groq-sdk";


// ==========================================
// 2. LOAD ENVIRONMENT VARIABLES
// ==========================================

dotenv.config();

const PORT = process.env.PORT || 8000;
const MONGO_URI = process.env.MONGO_URI;
const GROQ_API_KEY = process.env.GROQ_API_KEY;

if (!MONGO_URI) {
  console.error("MONGO_URI is missing in .env file");
  process.exit(1);
}

if (!GROQ_API_KEY) {
  console.error("GROQ_API_KEY is missing in .env file");
  process.exit(1);
}


// ==========================================
// 3. INITIALIZE EXPRESS APP
// ==========================================

const app = express();


// ==========================================
// 4. MIDDLEWARE
// ==========================================

// Allow requests from React frontend
app.use(
  cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "DELETE"],
    allowedHeaders: ["Content-Type"],
  })
);

// Parse JSON request data
app.use(express.json());


// ==========================================
// 5. GROQ AI CONFIGURATION
// ==========================================

const groq = new Groq({
  apiKey: GROQ_API_KEY,
});

// Current supported Groq model
const MODEL = "openai/gpt-oss-120b";
console.log("=================================");
console.log("ACTIVE BACKEND: UPDATED INDEX.JS");
console.log("GROQ MODEL:", MODEL);
console.log("=================================");


// ==========================================
// 6. MONGODB CONNECTION
// ==========================================

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("MongoDB connected successfully!");
  })
  .catch((error) => {
    console.error("MongoDB connection error:", error.message);
    process.exit(1);
  });


// ==========================================
// 7. EMAIL HISTORY SCHEMA
// ==========================================

const emailHistorySchema = new mongoose.Schema({
  prompt: {
    type: String,
    required: true,
  },

  email: {
    type: String,
    required: true,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Create model with collection name emailhistories
const EmailHistory = mongoose.model(
  "EmailHistory",
  emailHistorySchema,
  "emailhistories"
);


// ==========================================
// 8. HOME ROUTE
// ==========================================

app.get("/", (req, res) => {
  res.status(200).send("Backend is running on port 8000");
});


// ==========================================
// 9. GENERATE EMAIL API
// ==========================================

app.post("/api/generate-email", async (req, res) => {
  try {

    // Get prompt from frontend
    const { prompt } = req.body;

    // Validate prompt
    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({
        error: "Prompt is required",
      });
    }

    const userPrompt = prompt.trim();

    console.log("Received prompt:", userPrompt);


    // System instructions for Groq AI
    const systemPrompt = `
      You are a professional email writing assistant.

      Write a clear, polite and professional email
      based on the user's prompt.

      Return ONLY the email.

      Follow this structure:

      Subject: A suitable email subject

      Greeting: Dear [Recipient],

      Body: Write the email content in clear,
      professional and natural language.

      Closing: Best regards,
      [Your Name]

      Do not add any extra explanation.
      Do not include markdown code blocks.
    `;


    // Generate email using Groq AI
    const completion = await groq.chat.completions.create({

      model: MODEL,

      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: userPrompt,
        },
      ],

      max_completion_tokens: 1024,

    });


    // Extract generated email
    const generatedEmail =
      completion.choices?.[0]?.message?.content?.trim();

    if (!generatedEmail) {
      throw new Error("AI could not generate an email. Please try again.");
    }

    console.log("Email generated successfully!");


    // Save email in MongoDB
    const newEmail = new EmailHistory({
      prompt: userPrompt,
      email: generatedEmail,
    });

    await newEmail.save();

    console.log("Email saved in MongoDB successfully!");


    // Return generated email to frontend
    return res.status(200).json({
      success: true,
      email: generatedEmail,
    });


  } catch (error) {

    console.error("Email generation error:", error);

    return res.status(500).json({
      error: error.message || "Failed to generate email",
    });

  }
});


// ==========================================
// 10. GET EMAIL HISTORY API
// ==========================================

app.get("/api/history", async (req, res) => {
  try {

    // Fetch latest 20 generated emails
    const history = await EmailHistory.find()
      .sort({ createdAt: -1 })
      .limit(20);

    return res.status(200).json({
      success: true,
      count: history.length,
      history: history,
    });


  } catch (error) {

    console.error("History fetch error:", error.message);

    return res.status(500).json({
      error: "Failed to fetch email history",
    });

  }
});


// ==========================================
// 11. DELETE EMAIL HISTORY API
// ==========================================

app.delete("/api/history/:id", async (req, res) => {
  try {

    const { id } = req.params;

    // Validate MongoDB ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: "Invalid email history ID",
      });
    }

    // Find and delete email
    const deletedEmail = await EmailHistory.findByIdAndDelete(id);

    if (!deletedEmail) {
      return res.status(404).json({
        error: "Email history not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Email history deleted successfully",
    });


  } catch (error) {

    console.error("Delete history error:", error.message);

    return res.status(500).json({
      error: "Failed to delete email history",
    });

  }
});


// ==========================================
// 12. START SERVER
// ==========================================

async function startServer() {
  try {

    // Wait until MongoDB connects
    await mongoose.connection.asPromise();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

  } catch (error) {

    console.error("Server startup failed:", error.message);
    process.exit(1);

  }
}

startServer();
