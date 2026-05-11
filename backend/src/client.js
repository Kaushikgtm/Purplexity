"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createClient = void 0;
var supabase_js_1 = require("@supabase/supabase-js");
function createClient() {
    return (0, supabase_js_1.createClient)(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_API_SECRET);
}
exports.createClient = createClient;
