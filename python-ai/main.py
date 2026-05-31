from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import chat
# If you want to use the employability service, you can import it here
# from employability import employability_service

app = FastAPI(title="UCAR Python AI Service")

# Allow Next.js frontend to communicate with this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify the exact domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get('/')
def read_root(): 
    return {'status': 'Service IA UCAR en ligne'}

# Mount the chat router
app.include_router(chat.router)
