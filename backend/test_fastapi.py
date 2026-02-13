
from fastapi import FastAPI
app = FastAPI()
@app.get("/")
def home(): return {"ok": True}
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, port=8001)
