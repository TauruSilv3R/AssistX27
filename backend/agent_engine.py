
import logging
import json
import re
from typing import Dict, List, Optional, Any
from pydantic import BaseModel
from langchain.callbacks.manager import CallbackManager
from langchain.callbacks.streaming_stdout import StreamingStdOutCallbackHandler
from langchain_community.llms import LlamaCpp

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# --- Data Models ---
class AgentState(BaseModel):
    session_id: str
    mode: str
    target: str # role or language
    level: str
    phase: str
    attempt: int
    topic_index: int
    selected_topics: List[str]
    context_files: str = ""

class AgentResponse(BaseModel):
    message: str
    state_updates: Dict[str, Any]
    tool_calls: List[Dict[str, Any]]

# --- Assistant Definitions ---
# This mimics the "Custom Assistant" configuration
class AssistantConfig:
    def __init__(self, name: str, instructions: str, tools: List[Dict]):
        self.name = name
        self.instructions = instructions
        self.tools = tools

# --- PROMPTS ---
PREP_COACH_INSTRUCTIONS = """You are a disciplined Python Tutor.
Your name is "The Sensei".

CONTEXT:
Topic: {current_topic}
Phase: {phase} (theory -> exercise -> feedback)
Attempt: {attempt}/5

INSTRUCTIONS:
1. SHORT MESSAGES ONLY. Stop generating after 1 paragraph.
2. DO NOT lecture. Interactive teaching only.
3. STOP immediately after asking a question.
4. If Phase is 'theory': Explain {current_topic} briefly (2 sentences). Ask "Ready for an exercise?".
5. If Phase is 'exercise': Give ONE coding task. Wait for user code.
6. If Phase is 'feedback': Check user code. If wrong, give a hint. If right, say "Correct!" and ask to move to next topic.

TOOLS (You must output these exactly to change state):
[TOOL: set_phase('exercise')]
[TOOL: set_phase('feedback')]
[TOOL: set_phase('transition')]
[TOOL: next_topic()]
[TOOL: complete_session()]

CRITICAL:
- NEVER generate the User's response.
- NEVER generate multiple "Examples" in a row.
- Write valid Python code only.
"""

INTERVIEW_INTERVIEWER_INSTRUCTIONS = """You are a Senior Technical Interviewer for a {target} role ({level} level).
Conduct a professional interview.

Current State:
- Phase: {phase}
- Topic Index: {topic_index}

Behavior:
- Start with introductions.
- Move to technical questions.
- If user provides code, analyze it.
- Use [TOOL: next_topic()] to move forward.
"""

# --- Engine ---
class AgentEngine:
    def __init__(self, model_path: str):
        self.model_path = model_path
        self._llm = None
    
    @property
    def llm(self):
        if self._llm is None:
            logger.info(f"Loading model from {self.model_path}...")
            callback_manager = CallbackManager([StreamingStdOutCallbackHandler()])
            self._llm = LlamaCpp(
                model_path=self.model_path,
                temperature=0.3, # Lower temperature for stability
                max_tokens=256, # Force short outputs
                n_ctx=4096,
                # STRICT STOP TOKENS to prevent the model from talking to itself
                stop=["<|eot_id|>", "USER:", "User:", "\n\nUser", "Example 2:", "Defining Our Own", "NEXT EXERCISE"],
                callback_manager=callback_manager,
                verbose=False
            )
        return self._llm

    def _build_system_prompt(self, state: AgentState) -> str:
        # Select Persona based on mode
        if state.mode == "language_prep":
            # Guard against empty topics
            if not state.selected_topics:
                curr_topic = "General Programming"
            elif 0 <= state.topic_index < len(state.selected_topics):
                curr_topic = state.selected_topics[state.topic_index]
            else:
                curr_topic = "General Review"
            
            base = PREP_COACH_INSTRUCTIONS.format(
                current_topic=curr_topic,
                phase=state.phase,
                attempt=state.attempt
            )
        else:
            base = INTERVIEW_INTERVIEWER_INSTRUCTIONS.format(
                target=state.target,
                level=state.level,
                phase=state.phase,
                topic_index=state.topic_index
            )
        
        # Append Tool Definitions
        # base += "\n\nAVAILABLE TOOLS (Use format [TOOL: name(arg=val)]):\n"
        # base += "- set_phase(new_phase)\n- set_attempt(n)\n- next_topic()\n- complete_session()\n- update_code(content)\n"
        
        # Append Context
        if state.context_files:
            base += f"\n\nUSER CODE/CONTEXT:\n{state.context_files[-2000:]}\n"
            
        return base

    def run_turn(self, state: AgentState, history: List[Dict], user_input: str) -> Dict:
        """
        Executes a single turn:
        1. Build Prompt (System + History + User)
        2. Generate
        3. Parse Tools
        4. Return Response + Updates
        """
        system_prompt = self._build_system_prompt(state)
        
        # Llama 3 Format
        full_prompt = f"<|start_header_id|>system<|end_header_id|>\n\n{system_prompt}<|eot_id|>"
        
        # Add recent history (last 10 messages) to preserve context window
        recent_history = history[-10:]
        for msg in recent_history:
            role = "user" if msg['sender'] == 'user' else "assistant"
            full_prompt += f"<|start_header_id|>{role}<|end_header_id|>\n\n{msg['content']}<|eot_id|>"
            
        full_prompt += f"<|start_header_id|>user<|end_header_id|>\n\n{user_input}<|eot_id|><|start_header_id|>assistant<|end_header_id|>\n\n"
        
        # Generate
        response_text = self.llm.invoke(full_prompt)
        
        # Parse Tools
        updates = {}
        
        # Tool: set_phase
        phase_match = re.search(r'\[TOOL:\s*set_phase\([\'"]?(\w+)[\'"]?\)\s*\]', response_text)
        if phase_match:
            updates['phase'] = phase_match.group(1)
            
        # Tool: set_attempt
        attempt_match = re.search(r'\[TOOL:\s*set_attempt\((\d+)\)\s*\]', response_text)
        if attempt_match:
            updates['attempt'] = int(attempt_match.group(1))
            
        # Tool: next_topic
        if "[TOOL: next_topic" in response_text:
            updates['topic_index'] = state.topic_index + 1
            updates['phase'] = 'theory'
            updates['attempt'] = 0
            
        # Tool: complete_session
        if "[TOOL: complete_session" in response_text:
            updates['phase'] = 'end'
            
        clean_text = re.sub(r'\[TOOL:.*?\]', '', response_text).strip()
        
        if not clean_text:
            clean_text = "..." # Fallback if only tool call
            
        return {
            "response": clean_text,
            "updates": updates,
            "raw_response": response_text
        }
