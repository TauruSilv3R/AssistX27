
# PrepX27 - AI Technical Interview Coach

**PrepX27** is a comprehensive, privacy-focused, local AI platform for mastering technical interviews and programming languages. It combines a modern React frontend with a powerful local Python backend running quantized LLMs (like Mistral or Llama 3).

## Features

- **Dual Modes**:
  - **Mock Interview**: Realistic role-based simulations (Frontend, Backend, DevOps, etc.) with an AI hiring manager.
  - **Language Prep**: Deep-dive tutoring for specific languages (Python, Rust, Go, C++) with syntax/idiom checks.
- **Local AI Brain**: Runs entirely offline using local LLMs (GGUF format) via a Python backend. No API keys required for core features.
- **Agent Engine Experience (NEW)**:
  - **Interactive Coach ("Sensei")**: A disciplined, stateful AI that guides you through Theory -> Exercise -> Feedback loops.
  - **Auto-Sync**: Your progress (Phase, Attempt, Topic) is saved instantly. Refreshing the page brings you right back.
  - **Tool Use**: The AI can issue commands (Next Topic, Complete Session) to control the application flow.
- **Real-Time Code Review**: Integrated Monaco Editor where the AI reviews your code for performance, style, and correctness.
- **Privacy First**: All chat history and code remain on your machine.

## Architecture

- **Frontend**: React 19 + TypeScript + Vite + Zustand (State).
- **Backend**: Python FastAPI + LangChain + **Ageng Engine** (Stateful) + SQLite.
- **AI Model**: **Llama-3.2-1B-Instruct** (GGUF). Optimized for speed and low memory usage on consumer hardware.

## Getting Started

### 1. Prerequisites
- **Node.js** (v18+)
- **Python** (v3.10+)
- **C++ Build Tools** (for local LLM compilation, e.g., Visual Studio Build Tools on Windows)

### 2. Backend Setup (The Brain)

The backend powers the AI, database, and search tools.

1.  **Navigate to backend**:
    ```bash
    cd backend
    ```
2.  **Create Virtual Environment**:
    ```bash
    python -m venv venv
    # Windows:
    .\venv\Scripts\Activate
    # Mac/Linux:
    source venv/bin/activate
    ```
3.  **Install Dependencies**:
    ```bash
    pip install -r requirements.txt
    ```
4.  **Download the Model**:
    - **Recommended Model**: `Llama-3.2-1B-Instruct-Q4_K_M.gguf`
    - **Download Link**: [HuggingFace - Unsloth/Llama-3.2-1B-Instruct-GGUF](https://huggingface.co/unsloth/Llama-3.2-1B-Instruct-GGUF/resolve/main/Llama-3.2-1B-Instruct-Q4_K_M.gguf?download=true)
    - Place it in `backend/models/`.
    - *Note: You can change the model path in `backend/app.py` if you use a different model.*
5.  **Run the Server**:
    ```bash
    uvicorn app:app --reload --port 8000
    ```
    The backend is now running at `http://localhost:8000`.

### 3. Frontend Setup (The Interface)

1.  **Navigate to root** (open a new terminal):
    ```bash
    cd .. 
    # or just stay in root if not in backend
    ```
2.  **Install Dependencies**:
    ```bash
    npm install
    ```
3.  **Start Dev Server**:
    ```bash
    npm run dev
    ```
4.  **Open Browser**:
    Go to `http://localhost:5173`.

### 4. Connect Frontend to Backend
1.  In the PrepX27 workspace, click the **Settings (Gear Icon)**.
2.  Select **Provider**: `Local Backend (Mistral/Llama)`.
3.  (Optional) Enter `http://localhost:8000` if prompted for URL (default is usually hardcoded).
4.  Start chatting!

## Troubleshooting

- **"Failed to connect to backend"**: Ensure `uvicorn` is running and port 8000 is open.
- **"Model not found"**: Check that the `.gguf` file is exactly where `backend/app.py` expects it (`backend/models/Llama-3.2-1B-Instruct-Q4_K_M.gguf`).
- **Build Errors (Python)**: If `llama-cpp-python` fails to install, ensure you have C++ build tools installed.

## Future Roadmap
- [ ] Voice Mode using OpenAI Whisper (Local)
- [ ] Session Recording & Scorecards
- [ ] Custom File RAG (Upload Resume/Job Description)
