import os
from typing import List
from pydantic import BaseModel
from fastapi import APIRouter

try:
    from openai import OpenAI
    HAS_OPENAI = True
except ImportError:
    HAS_OPENAI = False

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    institution_id: str
    messages: List[ChatMessage]

class ChatResponse(BaseModel):
    response: str

router = APIRouter()

SYSTEM_PROMPT = """Vous êtes l'Assistant IA du réseau UCAR.
Aidez les directeurs d'établissement à analyser leurs données (Académique, Finance, RH).
Soyez concis, professionnel, et utilisez le format Markdown."""

def get_static_response(msg: str) -> str:
    msg = msg.lower()
    
    if "budget" in msg or "finance" in msg:
        return """**Analyse de l'Exécution Budgétaire**

D'après nos données récentes, le taux d'exécution budgétaire montre les tendances suivantes:
- **Salaires & Rémunérations:** 85% consommé
- **Maintenance & Équipement:** 42% consommé
- **Recherche & Développement:** 68% consommé

> [!TIP]
> Nous recommandons d'accélérer les décaissements sur les rubriques "Maintenance"."""

    elif "absent" in msg or "rh" in msg:
        return """**Alerte RH: Taux d'absentéisme**

Le taux d'absentéisme ce mois-ci s'élève à **12.4%** (moyenne réseau: 9.1%).
* Impact principal: Département Informatique & Génie Logiciel
* Cause probable: Congés maladie groupés

L'algorithme de prévision suggère de mobiliser des enseignants vacataires."""

    elif "réussite" in msg or "académique" in msg or "étudiant" in msg:
        return """**Performances Académiques**

Le taux de réussite global est estimé à **78%** pour le semestre actuel.
- **Points forts:** Génie Biologique (85%)
- **Points de vigilance:** Classes préparatoires 1ère année (62%)"""

    elif "recherche" in msg or "projet" in msg:
        return """**Projets de Recherche**

Nous comptons actuellement **14 projets de recherche actifs** sur le réseau.
- **Financement total:** 3.2M TND
- **Domaines prioritaires:** IA, Énergies Renouvelables, Biotechnologie"""

    return "Je suis l'Assistant IA UCAR. Que souhaitez-vous explorer ?"

@router.post('/chat', response_model=ChatResponse)
def chat(request: ChatRequest):
    if not request.messages:
        return ChatResponse(response="Bonjour! Comment puis-je vous aider ?")

    last_msg = request.messages[-1].content if request.messages[-1].content else ""
    api_key = os.getenv("OPENAI_API_KEY")
    
    if HAS_OPENAI and api_key:
        try:
            client = OpenAI(api_key=api_key)
            
            oai_messages = [{"role": "system", "content": SYSTEM_PROMPT}]
            for msg in request.messages:
                role = "assistant" if msg.role == "ai" else "user"
                oai_messages.append({"role": role, "content": msg.content})
                
            completion = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=oai_messages,
                temperature=0.7,
                max_tokens=500
            )
            
            return ChatResponse(response=completion.choices[0].message.content)
            
        except Exception as e:
            print(f"API Error: {e}")
            pass
            
    # Fallback to static data if API fails or key is missing
    return ChatResponse(response=get_static_response(last_msg))
