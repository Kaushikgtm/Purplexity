// dotenv loads secret keys (like API keys) from a .env file into process.env.
// IMPORTANT: this must run FIRST, before any other import that reads process.env
// at module load (e.g. ./middleware creates a Supabase client at import time).
import dotenv from "dotenv";
dotenv.config();

// Tavily is a search engine API that lets us search the web programmatically
import { tavily } from "@tavily/core";
// Express is a web framework for Node.js, used to build the backend server
import express from "express"
// Importing our custom prompt templates from another file
import { PROMPT_TEMPLATE, SYSTEM_PROMPT } from "./promt";
// streamText lets us stream the AI's response chunk-by-chunk (instead of waiting for the full reply)
import { streamText } from "ai";
// Groq is the LLM provider we use to run the AI model that generates the answer
import { createGroq } from "@ai-sdk/groq";
import { middleware } from "./middleware";
import { prisma } from "./db";
import cors from "cors";


// Create the Express app instance — this represents our backend server
const app = express();
// Tell Express to automatically parse incoming JSON request bodies
app.use(express.json());
// Allow the frontend (different origin/port) to call this API, and let it
// READ the X-Conversation-Id response header we send back on /askpurplexity.
app.use(cors({ exposedHeaders: ["X-Conversation-Id"] }));
// Set up the Tavily client using our API key from the .env file
const client = tavily({apiKey: process.env.TAVILY_API_KEY});

// Set up the Groq client which gives us access to LLMs like Llama
const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY
});

// Turn a free-text query into a URL-friendly slug like "best-rust-books-1730412345678"
function makeSlug(query: string) {
  const base = query.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  return `${base || "chat"}-${Date.now()}`;
}


// ============================================================================
// GET /conversations
// List every conversation the logged-in user owns, newest first.
// (Conversation ids are ULIDs which sort chronologically, so id-desc = newest.)
// ============================================================================
app.get("/conversations", middleware, async(req, res) => {
      const conversations = await prisma.conversation.findMany({
            where: { userId: req.userId },
            orderBy: { id: "desc" },
      });
      res.json(conversations);
})


// ============================================================================
// GET /conversations/:conversations
// Fetch ONE conversation along with all its messages.
// Returns 404 if the conversation doesn't exist OR belongs to another user
// (we don't distinguish, so an attacker can't probe for valid ids).
// ============================================================================
app.get("/conversations/:conversations", middleware, async(req, res) => {
      const conversationId = String(req.params.conversations);

      const conversation = await prisma.conversation.findFirst({
            where: { id: conversationId, userId: req.userId },
            include: {
                  messages: { orderBy: { createdAt: "asc" } },
            },
      });

      if (!conversation) {
            return res.status(404).json({ message: "Conversation not found" });
      }

      res.json(conversation);
})


// ============================================================================
// POST /askpurplexity/follow_up
// Continue an existing conversation with a new question.
// Body: { conversationId, query }
//   step-1 get the existing chat from the db
//   step-2 forward the full history (+ web search for new query) to the LLM
//   step-3 stream the response to the user AND save the new messages
// ============================================================================
app.post("/askpurplexity/follow_up", middleware, async(req, res) => {
      const { conversationId, query } = req.body;

      if (!conversationId || !query) {
            return res.status(400).json({ message: "Missing conversationId or query" });
      }

      // Verify the conversation exists AND belongs to the current user.
      // Load all prior messages so we can pass the full history to the LLM.
      const conversation = await prisma.conversation.findFirst({
            where: { id: conversationId, userId: req.userId },
            include: {
                  messages: { orderBy: { createdAt: "asc" } },
            },
      });

      if (!conversation) {
            return res.status(404).json({ message: "Conversation not found" });
      }

      // Fresh web search for the new follow-up query
      const websearchResponse = await client.search(query, { searchDepth: "advanced" });
      const websearchResult = websearchResponse.results;

      // Persist the user's new question BEFORE streaming so it isn't lost if streaming fails
      await prisma.message.create({
            data: {
                  content: query,
                  role: "User",
                  conversationId: conversation.id,
            },
      });

      // Build the messages array the LLM sees:
      //   - all prior messages from this conversation (mapped to AI SDK roles)
      //   - the new user query, decorated with the new web search results
      const history = conversation.messages.map(m => ({
            role: m.role === "User" ? "user" as const : "assistant" as const,
            content: m.content,
      }));

      const newUserContent = PROMPT_TEMPLATE
            .replace("{{WEB_SEARCH_RESULTS}}", JSON.stringify(websearchResult))
            .replace("{{USER_QUERY}}", query);

      const result = streamText({
            model: groq("llama-3.3-70b-versatile"),
            system: SYSTEM_PROMPT,
            messages: [...history, { role: "user", content: newUserContent }],
      });

      // Streaming headers — must be set BEFORE the first res.write()
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.setHeader("Transfer-Encoding", "chunked");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Conversation-Id", conversation.id);

      // Collect the full answer as we stream so we can save it to the DB at the end
      let fullAnswer = "";
      for await (const textPart of result.textStream) {
            fullAnswer += textPart;
            res.write(textPart);
      }

      // Save the assistant's response so the next follow-up has full context
      await prisma.message.create({
            data: {
                  content: fullAnswer,
                  role: "Assistant",
                  conversationId: conversation.id,
            },
      });

      // Send sources after the streamed answer (same format as /askpurplexity)
      res.write("_____SOURCE____\n");
      res.write(JSON.stringify(websearchResult));
      res.end();
})


// ============================================================================
// POST /askpurplexity
// Start a brand-new conversation. The frontend sends { query: "..." }.
// We create the Conversation, save the user's question, stream the LLM answer
// to the client, and save the answer once streaming finishes.
//
// The new conversation's id is returned via the `X-Conversation-Id` response
// header so the frontend can use it for follow-ups.
// ============================================================================
app.post("/askpurplexity", middleware, async(req, res) => {
      //step-1 fetch query from users
      const query = req.body.query;

      if (!query) {
            return res.status(400).json({ message: "Missing query" });
      }

      //step-2 web search via Tavily ("advanced" = more thorough, slower)
      const websearchResponse = await client.search(query, {
            searchDepth: "advanced"
      })
      const websearchResult = websearchResponse.results;

      //step-3 create the Conversation row in the database
      const conversation = await prisma.conversation.create({
            data: {
                  title: query.slice(0, 80),
                  slug: makeSlug(query),
                  userId: req.userId!,
            },
      });

      //step-4 save the user's question as the first message in this conversation
      await prisma.message.create({
            data: {
                  content: query,
                  role: "User",
                  conversationId: conversation.id,
            },
      });

      //step-5 build the prompt — inject both web results AND the user's query
      const promt = PROMPT_TEMPLATE
            .replace("{{WEB_SEARCH_RESULTS}}", JSON.stringify(websearchResult))
            .replace("{{USER_QUERY}}", query);

      //step-6 ask the LLM and get a streaming response back
      const result = streamText({
            model: groq("llama-3.3-70b-versatile"),
            prompt: promt,
            system: SYSTEM_PROMPT
      });

      // Streaming headers — must come BEFORE the first res.write()
      // X-Conversation-Id lets the frontend know which conversation to follow up on
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.setHeader("Transfer-Encoding", "chunked");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Conversation-Id", conversation.id);

      //step-7 stream each chunk of the LLM answer to the client AND collect
      // the full text so we can store it in the DB after streaming finishes
      let fullAnswer = "";
      for await (const textPart of result.textStream) {
            fullAnswer += textPart;
            res.write(textPart);
      }

      //step-8 save the LLM's answer so follow-ups have it in their history
      await prisma.message.create({
            data: {
                  content: fullAnswer,
                  role: "Assistant",
                  conversationId: conversation.id,
            },
      });

      // Separator so the frontend can tell where the answer ends and sources begin
      res.write("_____SOURCE____\n");
      //step-9 send back the sources
      res.write(JSON.stringify(websearchResult));

      //step-10 close the HTTP response
      res.end();
})

// Start the server and listen for incoming requests on port 3005
// You can now hit this server at http://localhost:3005
app.listen(3005);
