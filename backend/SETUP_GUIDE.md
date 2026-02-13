
# PrepX27 Backend Setup Guide

This backend powers the local AI, RAG, and Voice capabilities for PrepX27. It runs on your computer, so no API keys or external subscriptions are required.

## 1. Prerequisites (Python)

Ensure you have **Python 3.10+** installed. You can check by running `python --version` in your terminal.
If not installed, download it from [python.org](https://www.python.org/).

## 2. Set Up Virtual Environment

Open your terminal in the `backend` folder:
```bash
cd backend
python -m venv venv
```

Activate the environment:
- **Windows (PowerShell)**: `.\venv\Scripts\Activate`
- **Linux/Mac**: `source venv/bin/activate`

## 3. Install Dependencies

You need to install the libraries listed in `requirements.txt`.
*Note: Installing `llama-cpp-python` might require C++ Build Tools on Windows. If the standard install fails, try installing a pre-built wheel or using `ollama` as an alternative.*

```bash
pip install -r requirements.txt
```

## 4. Download the Model (The Brain)

This is the most critical step. You need a **GGUF** model file to be the "brain" of the AI.
We recommend **Mistral 7B Instruct v0.3** (fast, smart, coding-capable).

1.  **Go to HuggingFace**: [TheBloke/Mistral-7B-Instruct-v0.3-GGUF](https://huggingface.co/maziyarpanahi/Mistral-7B-Instruct-v0.3-GGUF) (or search for `Mistral-7B-Instruct-v0.3.Q4_K_M.gguf`).
2.  **Download File**: Look for the file named `Mistral-7B-Instruct-v0.3.Q4_K_M.gguf` (~4.37 GB). This offers the best balance of speed and intelligence.
3.  **Place It**: Move the downloaded `.gguf` file into the `backend/models/` folder.

Your structure should look like this:
```
backend/
  models/
    Mistral-7B-Instruct-v0.3.Q4_K_M.gguf
  app.py
  requirements.txt
```

## 5. Running the Backend

Once the model is in place:

```bash
uvicorn app:app --reload --port 8000
```
This starts the local API server at `http://localhost:8000`.

## Features Enabled

- **Local AI**: Chat with the Mistral model completely offline.
- **RAG (Retrieval Augmented Generation)**: The backend can read local documents (PDFs, Code) to answer specific questions.
- **Internet Search**: Uses DuckDuckGo to fetch real-time info (e.g., "React 19 release date").
- **Voice**: Whisper (STT) and TTS integration (coming soon in `v2`).

## Troubleshooting

- **`llama-cpp-python` Installation Error**: If you see errors about "Microsoft Visual C++ 14.0 or greater is required", you need to install [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/).
  - Alternatively, you can install the pre-built wheel for windows:
    `pip install https://github.com/abetlen/llama-cpp-python/releases/download/v0.2.82/llama_cpp_python-0.2.82-cp310-cp310-win_amd64.whl` (Adjust for your python version).

- **Slow Performance**: GGUF models run on CPU. If you have an NVIDIA GPU, you can enable CUDA support for `llama-cpp-python` for 10x speedups.
