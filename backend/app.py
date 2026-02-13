
print("--- APP.PY STARTING ---")
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import uvicorn
import os
import sqlite3
import datetime
import json
import re
import logging

try:
    from agent_engine import AgentEngine, AgentState
except ImportError:
    import sys
    sys.path.append(os.path.dirname(os.path.abspath(__file__)))
    from agent_engine import AgentEngine, AgentState

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="PrepX27 Backend", description="Local AI Backend for Interview & Language Prep", version="2.0.0")

# Add CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Configuration ---
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "models", "Llama-3.2-1B-Instruct-Q4_K_M.gguf")
DB_PATH = os.path.join(BASE_DIR, "database", "chat_history.db")

# --- Database Setup ---
def init_db():
    if not os.path.exists(os.path.dirname(DB_PATH)):
        os.makedirs(os.path.dirname(DB_PATH))
        
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS sessions (
            id TEXT PRIMARY KEY,
            created_at DATETIME,
            mode TEXT,
            target_role_or_language TEXT,
            level TEXT,
            rating TEXT,
            current_topic_index INTEGER DEFAULT 0,
            current_phase TEXT DEFAULT 'theory',
            attempt_count INTEGER DEFAULT 0,
            selected_topics TEXT DEFAULT '[]'
        )
    ''')
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS messages (
            id TEXT PRIMARY KEY,
            session_id TEXT,
            sender TEXT,
            content TEXT,
            timestamp DATETIME,
            FOREIGN KEY(session_id) REFERENCES sessions(id)
        )
    ''')
    conn.commit()
    conn.close()

@app.on_event("startup")
def on_startup():
    init_db()

# --- Helpers ---
def get_session(session_id: str):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM sessions WHERE id = ?', (session_id,))
    session = cursor.fetchone()
    conn.close()
    return dict(session) if session else None

def update_session_state(session_id: str, updates: Dict[str, Any]):
    # Maps external update keys to DB columns
    column_map = {
        'phase': 'current_phase',
        'attempt': 'attempt_count',
        'topic_index': 'current_topic_index'
    }
    
    fields = []
    values = []
    
    # Also handle implied updates not strictly in column_map if needed, 
    # but primarily we map 'updates' dict from engine.
    
    for k, v in updates.items():
        if k in column_map:
            fields.append(f"{column_map[k]} = ?")
            values.append(v)
            
    if fields:
        values.append(session_id)
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        sql = f"UPDATE sessions SET {', '.join(fields)} WHERE id = ?"
        cursor.execute(sql, tuple(values))
        conn.commit()
        conn.close()
        logger.info(f"DB updated for session {session_id}: {fields} -> {values}")

def save_message(session_id, sender, content):
    import uuid
    msg_id = str(uuid.uuid4())
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO messages (id, session_id, sender, content, timestamp)
        VALUES (?, ?, ?, ?, ?)
    ''', (msg_id, session_id, sender, content, datetime.datetime.now()))
    conn.commit()
    conn.close()

def save_or_update_session(session_id, mode, role, level, topics=None):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    topics_json = json.dumps(topics) if topics else '[]'
    
    cursor.execute('SELECT id FROM sessions WHERE id = ?', (session_id,))
    exists = cursor.fetchone()
    
    if not exists:
         cursor.execute('''
            INSERT INTO sessions (id, created_at, mode, target_role_or_language, level, selected_topics, current_topic_index, current_phase, attempt_count)
            VALUES (?, ?, ?, ?, ?, ?, 0, 'theory', 0)
        ''', (session_id, datetime.datetime.now(), mode, role, level, topics_json))
    else:
        # Preserve state (phase, attempt), just update meta
        cursor.execute('''
            UPDATE sessions SET 
            mode=?, target_role_or_language=?, level=?, selected_topics=?
            WHERE id=?
        ''', (mode, role, level, topics_json, session_id))
        
    conn.commit()
    conn.close()

# --- Engine Instance ---
# Initialize the engine once
engine = AgentEngine(MODEL_PATH)

# --- Models ---
class ChatRequest(BaseModel):
    session_id: str
    message: str
    mode: str = "interview"
    level: str = "mid"
    target_role_or_language: str = "frontend"
    context: str = "" 
    selected_topics: Optional[List[str]] = []
    # Legacy fields (Frontend might still send them, but we ignore for logic unless init)
    current_topic_index: Optional[int] = 0
    phase: Optional[str] = "theory"
    attempt: Optional[int] = 0

# --- Response Generator ---
async def generate_chat_response(req: ChatRequest):
    # This generator yields chunks of text
    
    # 1. Gather Context
    session_data = get_session(req.session_id)
    if not session_data:
        yield "Error: Session not found."
        return

    # Use DB state as source of truth
    # If sessions is missing topics (old sessions), handle gracefully
    try:
        current_topics = json.loads(session_data['selected_topics'])
    except:
        current_topics = []

    state = AgentState(
        session_id=req.session_id,
        mode=session_data['mode'],
        target=session_data['target_role_or_language'],
        level=session_data['level'],
        phase=session_data['current_phase'] or 'theory',
        attempt=session_data['attempt_count'] or 0,
        topic_index=session_data['current_topic_index'] or 0,
        selected_topics=current_topics,
        context_files=req.context
    )
    
    # 2. Get History
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute('SELECT sender, content FROM messages WHERE session_id = ? ORDER BY timestamp ASC', (req.session_id,))
    all_msgs = [dict(row) for row in cursor.fetchall()]
    conn.close()

    # The user message was already saved in the main handler before calling this generator? 
    # Yes, see chat_endpoint below.

    # 3. Construct Prompt via Engine
    system_prompt = engine._build_system_prompt(state)
    
    full_prompt = f"<|start_header_id|>system<|end_header_id|>\n\n{system_prompt}<|eot_id|>"
    
    # Add recent history (last 8-10 messages to fit ctx)
    recent_msgs = all_msgs[-10:]
    for msg in recent_msgs:
        role = "user" if msg['sender'] == 'user' else "assistant"
        full_prompt += f"<|start_header_id|>{role}<|end_header_id|>\n\n{msg['content']}<|eot_id|>"
    
    # Add prompt ending
    full_prompt += "<|start_header_id|>assistant<|end_header_id|>\n\n"

    # 4. Stream & Accumulate
    full_text = ""
    llm = engine.llm
    
    try:
        for chunk in llm.stream(full_prompt):
            full_text += chunk
            yield chunk
            
        # 5. Post-Process: Parse Tools from Full Text
        # We look for [TOOL: name(args)]
        updates = {}
        
        # Parse output for tools
        
        # set_phase
        m_phase = re.search(r'\[TOOL:\s*set_phase\([\'"]?(\w+)[\'"]?\)\s*\]', full_text)
        if m_phase:
            updates['phase'] = m_phase.group(1)
            
        # set_attempt
        m_attempt = re.search(r'\[TOOL:\s*set_attempt\((\d+)\)\s*\]', full_text)
        if m_attempt:
            updates['attempt'] = int(m_attempt.group(1))

        # next_topic (implied logic)
        if "next_topic" in full_text:
             updates['topic_index'] = state.topic_index + 1
             updates['phase'] = 'theory'
             updates['attempt'] = 0
             
        # complete_session
        if "complete_session" in full_text:
            updates['phase'] = 'end'
            
        # 6. Apply Updates to DB
        if updates:
            update_session_state(req.session_id, updates)
            # Append hidden JSON for Frontend State Sync
            json_update = json.dumps(updates)
            yield f"\n\n[STATE_UPDATE_JSON]{json_update}[/STATE_UPDATE_JSON]"
            
        # 7. Save AI Response
        save_message(req.session_id, "ai", full_text)
        
    except Exception as e:
        logger.error(f"Generation Error: {e}")
        yield f"[SYSTEM ERROR] {str(e)}"


# --- Endpoints ---

@app.post("/chat")
async def chat_endpoint(req: ChatRequest):
    # 1. Ensure Session
    save_or_update_session(req.session_id, req.mode, req.target_role_or_language, req.level, req.selected_topics)
    # 2. Save User Message
    save_message(req.session_id, "user", req.message)
    # 3. Stream Response
    return StreamingResponse(generate_chat_response(req), media_type="text/plain")

@app.get("/sessions")
async def get_sessions():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM sessions ORDER BY created_at DESC')
    sessions = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return {"sessions": sessions}

@app.get("/sessions/{session_id}")
async def get_session_details_endpoint(session_id: str):
    return get_session(session_id) or HTTPException(404, "Not Found")

@app.delete("/sessions/{session_id}")
async def delete_session(session_id: str):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('DELETE FROM messages WHERE session_id = ?', (session_id,))
    cursor.execute('DELETE FROM sessions WHERE id = ?', (session_id,))
    conn.commit()
    conn.close()
    return {"message": "Session deleted"}

if __name__ == "__main__":
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
