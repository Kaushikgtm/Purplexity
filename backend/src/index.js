"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __asyncValues = (this && this.__asyncValues) || function (o) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var m = o[Symbol.asyncIterator], i;
    return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function () { return this; }, i);
    function verb(n) { i[n] = o[n] && function (v) { return new Promise(function (resolve, reject) { v = o[n](v), settle(resolve, reject, v.done, v.value); }); }; }
    function settle(resolve, reject, d, v) { Promise.resolve(v).then(function(v) { resolve({ value: v, done: d }); }, reject); }
};
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
Object.defineProperty(exports, "__esModule", { value: true });
// dotenv loads secret keys (like API keys) from a .env file into process.env.
// IMPORTANT: this must run FIRST, before any other import that reads process.env
// at module load (e.g. ./middleware creates a Supabase client at import time).
var dotenv_1 = require("dotenv");
dotenv_1.default.config();
// Tavily is a search engine API that lets us search the web programmatically
var core_1 = require("@tavily/core");
// Express is a web framework for Node.js, used to build the backend server
var express_1 = require("express");
// Importing our custom prompt templates from another file
var promt_1 = require("./promt");
// streamText lets us stream the AI's response chunk-by-chunk (instead of waiting for the full reply)
var ai_1 = require("ai");
// Groq is the LLM provider we use to run the AI model that generates the answer
var groq_1 = require("@ai-sdk/groq");
var middleware_1 = require("./middleware");
var db_1 = require("./db");
var cors_1 = require("cors");
// Create the Express app instance — this represents our backend server
var app = (0, express_1.default)();
// Tell Express to automatically parse incoming JSON request bodies
app.use(express_1.default.json());
// Allow the frontend (different origin/port) to call this API, and let it
// READ the X-Conversation-Id response header we send back on /askpurplexity.
app.use((0, cors_1.default)({ exposedHeaders: ["X-Conversation-Id"] }));
// Set up the Tavily client using our API key from the .env file
var client = (0, core_1.tavily)({ apiKey: process.env.TAVILY_API_KEY });
// Set up the Groq client which gives us access to LLMs like Llama
var groq = (0, groq_1.createGroq)({
    apiKey: process.env.GROQ_API_KEY
});
// Turn a free-text query into a URL-friendly slug like "best-rust-books-1730412345678"
function makeSlug(query) {
    var base = query.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
    return "".concat(base || "chat", "-").concat(Date.now());
}
// ============================================================================
// GET /conversations
// List every conversation the logged-in user owns, newest first.
// (Conversation ids are ULIDs which sort chronologically, so id-desc = newest.)
// ============================================================================
app.get("/conversations", middleware_1.middleware, function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var conversations;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0: return [4 /*yield*/, db_1.prisma.conversation.findMany({
                    where: { userId: req.userId },
                    orderBy: { id: "desc" },
                })];
            case 1:
                conversations = _a.sent();
                res.json(conversations);
                return [2 /*return*/];
        }
    });
}); });
// ============================================================================
// GET /conversations/:conversations
// Fetch ONE conversation along with all its messages.
// Returns 404 if the conversation doesn't exist OR belongs to another user
// (we don't distinguish, so an attacker can't probe for valid ids).
// ============================================================================
app.get("/conversations/:conversations", middleware_1.middleware, function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var conversationId, conversation;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                conversationId = String(req.params.conversations);
                return [4 /*yield*/, db_1.prisma.conversation.findFirst({
                        where: { id: conversationId, userId: req.userId },
                        include: {
                            messages: { orderBy: { createdAt: "asc" } },
                        },
                    })];
            case 1:
                conversation = _a.sent();
                if (!conversation) {
                    return [2 /*return*/, res.status(404).json({ message: "Conversation not found" })];
                }
                res.json(conversation);
                return [2 /*return*/];
        }
    });
}); });
// ============================================================================
// POST /askpurplexity/follow_up
// Continue an existing conversation with a new question.
// Body: { conversationId, query }
//   step-1 get the existing chat from the db
//   step-2 forward the full history (+ web search for new query) to the LLM
//   step-3 stream the response to the user AND save the new messages
// ============================================================================
app.post("/askpurplexity/follow_up", middleware_1.middleware, function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var _a, conversationId, query, conversation, websearchResponse, websearchResult, history, newUserContent, result, fullAnswer, _b, _c, _d, textPart, e_1_1;
    var _e, e_1, _f, _g;
    return __generator(this, function (_h) {
        switch (_h.label) {
            case 0:
                _a = req.body, conversationId = _a.conversationId, query = _a.query;
                if (!conversationId || !query) {
                    return [2 /*return*/, res.status(400).json({ message: "Missing conversationId or query" })];
                }
                return [4 /*yield*/, db_1.prisma.conversation.findFirst({
                        where: { id: conversationId, userId: req.userId },
                        include: {
                            messages: { orderBy: { createdAt: "asc" } },
                        },
                    })];
            case 1:
                conversation = _h.sent();
                if (!conversation) {
                    return [2 /*return*/, res.status(404).json({ message: "Conversation not found" })];
                }
                return [4 /*yield*/, client.search(query, { searchDepth: "advanced" })];
            case 2:
                websearchResponse = _h.sent();
                websearchResult = websearchResponse.results;
                // Persist the user's new question BEFORE streaming so it isn't lost if streaming fails
                return [4 /*yield*/, db_1.prisma.message.create({
                        data: {
                            content: query,
                            role: "User",
                            conversationId: conversation.id,
                        },
                    })];
            case 3:
                // Persist the user's new question BEFORE streaming so it isn't lost if streaming fails
                _h.sent();
                history = conversation.messages.map(function (m) { return ({
                    role: m.role === "User" ? "user" : "assistant",
                    content: m.content,
                }); });
                newUserContent = promt_1.PROMPT_TEMPLATE
                    .replace("{{WEB_SEARCH_RESULTS}}", JSON.stringify(websearchResult))
                    .replace("{{USER_QUERY}}", query);
                result = (0, ai_1.streamText)({
                    model: groq("llama-3.3-70b-versatile"),
                    system: promt_1.SYSTEM_PROMPT,
                    messages: __spreadArray(__spreadArray([], history, true), [{ role: "user", content: newUserContent }], false),
                });
                // Streaming headers — must be set BEFORE the first res.write()
                res.setHeader("Content-Type", "text/plain; charset=utf-8");
                res.setHeader("Transfer-Encoding", "chunked");
                res.setHeader("Cache-Control", "no-cache");
                res.setHeader("Connection", "keep-alive");
                res.setHeader("X-Conversation-Id", conversation.id);
                fullAnswer = "";
                _h.label = 4;
            case 4:
                _h.trys.push([4, 9, 10, 15]);
                _b = true, _c = __asyncValues(result.textStream);
                _h.label = 5;
            case 5: return [4 /*yield*/, _c.next()];
            case 6:
                if (!(_d = _h.sent(), _e = _d.done, !_e)) return [3 /*break*/, 8];
                _g = _d.value;
                _b = false;
                textPart = _g;
                fullAnswer += textPart;
                res.write(textPart);
                _h.label = 7;
            case 7:
                _b = true;
                return [3 /*break*/, 5];
            case 8: return [3 /*break*/, 15];
            case 9:
                e_1_1 = _h.sent();
                e_1 = { error: e_1_1 };
                return [3 /*break*/, 15];
            case 10:
                _h.trys.push([10, , 13, 14]);
                if (!(!_b && !_e && (_f = _c.return))) return [3 /*break*/, 12];
                return [4 /*yield*/, _f.call(_c)];
            case 11:
                _h.sent();
                _h.label = 12;
            case 12: return [3 /*break*/, 14];
            case 13:
                if (e_1) throw e_1.error;
                return [7 /*endfinally*/];
            case 14: return [7 /*endfinally*/];
            case 15: 
            // Save the assistant's response so the next follow-up has full context
            return [4 /*yield*/, db_1.prisma.message.create({
                    data: {
                        content: fullAnswer,
                        role: "Assistant",
                        conversationId: conversation.id,
                    },
                })];
            case 16:
                // Save the assistant's response so the next follow-up has full context
                _h.sent();
                // Send sources after the streamed answer (same format as /askpurplexity)
                res.write("_____SOURCE____\n");
                res.write(JSON.stringify(websearchResult));
                res.end();
                return [2 /*return*/];
        }
    });
}); });
// ============================================================================
// POST /askpurplexity
// Start a brand-new conversation. The frontend sends { query: "..." }.
// We create the Conversation, save the user's question, stream the LLM answer
// to the client, and save the answer once streaming finishes.
//
// The new conversation's id is returned via the `X-Conversation-Id` response
// header so the frontend can use it for follow-ups.
// ============================================================================
app.post("/askpurplexity", middleware_1.middleware, function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var query, websearchResponse, websearchResult, conversation, promt, result, fullAnswer, _a, _b, _c, textPart, e_2_1;
    var _d, e_2, _e, _f;
    return __generator(this, function (_g) {
        switch (_g.label) {
            case 0:
                query = req.body.query;
                if (!query) {
                    return [2 /*return*/, res.status(400).json({ message: "Missing query" })];
                }
                return [4 /*yield*/, client.search(query, {
                        searchDepth: "advanced"
                    })];
            case 1:
                websearchResponse = _g.sent();
                websearchResult = websearchResponse.results;
                return [4 /*yield*/, db_1.prisma.conversation.create({
                        data: {
                            title: query.slice(0, 80),
                            slug: makeSlug(query),
                            userId: req.userId,
                        },
                    })];
            case 2:
                conversation = _g.sent();
                //step-4 save the user's question as the first message in this conversation
                return [4 /*yield*/, db_1.prisma.message.create({
                        data: {
                            content: query,
                            role: "User",
                            conversationId: conversation.id,
                        },
                    })];
            case 3:
                //step-4 save the user's question as the first message in this conversation
                _g.sent();
                promt = promt_1.PROMPT_TEMPLATE
                    .replace("{{WEB_SEARCH_RESULTS}}", JSON.stringify(websearchResult))
                    .replace("{{USER_QUERY}}", query);
                result = (0, ai_1.streamText)({
                    model: groq("llama-3.3-70b-versatile"),
                    prompt: promt,
                    system: promt_1.SYSTEM_PROMPT
                });
                // Streaming headers — must come BEFORE the first res.write()
                // X-Conversation-Id lets the frontend know which conversation to follow up on
                res.setHeader("Content-Type", "text/plain; charset=utf-8");
                res.setHeader("Transfer-Encoding", "chunked");
                res.setHeader("Cache-Control", "no-cache");
                res.setHeader("Connection", "keep-alive");
                res.setHeader("X-Conversation-Id", conversation.id);
                fullAnswer = "";
                _g.label = 4;
            case 4:
                _g.trys.push([4, 9, 10, 15]);
                _a = true, _b = __asyncValues(result.textStream);
                _g.label = 5;
            case 5: return [4 /*yield*/, _b.next()];
            case 6:
                if (!(_c = _g.sent(), _d = _c.done, !_d)) return [3 /*break*/, 8];
                _f = _c.value;
                _a = false;
                textPart = _f;
                fullAnswer += textPart;
                res.write(textPart);
                _g.label = 7;
            case 7:
                _a = true;
                return [3 /*break*/, 5];
            case 8: return [3 /*break*/, 15];
            case 9:
                e_2_1 = _g.sent();
                e_2 = { error: e_2_1 };
                return [3 /*break*/, 15];
            case 10:
                _g.trys.push([10, , 13, 14]);
                if (!(!_a && !_d && (_e = _b.return))) return [3 /*break*/, 12];
                return [4 /*yield*/, _e.call(_b)];
            case 11:
                _g.sent();
                _g.label = 12;
            case 12: return [3 /*break*/, 14];
            case 13:
                if (e_2) throw e_2.error;
                return [7 /*endfinally*/];
            case 14: return [7 /*endfinally*/];
            case 15: 
            //step-8 save the LLM's answer so follow-ups have it in their history
            return [4 /*yield*/, db_1.prisma.message.create({
                    data: {
                        content: fullAnswer,
                        role: "Assistant",
                        conversationId: conversation.id,
                    },
                })];
            case 16:
                //step-8 save the LLM's answer so follow-ups have it in their history
                _g.sent();
                // Separator so the frontend can tell where the answer ends and sources begin
                res.write("_____SOURCE____\n");
                //step-9 send back the sources
                res.write(JSON.stringify(websearchResult));
                //step-10 close the HTTP response
                res.end();
                return [2 /*return*/];
        }
    });
}); });
// Start the server and listen for incoming requests on port 3005
// You can now hit this server at http://localhost:3005
app.listen(3005);
