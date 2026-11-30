from fastapi import FastAPI, Depends, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import select, desc
import httpx

from .config import settings
from .database import Base, engine, get_db
from .models import Task, Expense, Note, Goal
from .schemas import *
from .auth import current_user


# Initialize database tables
Base.metadata.create_all(bind=engine)


# Initialize FastAPI
app = FastAPI(
    title="LifeOS AI API",
    version="1.0.0",
    description="Personal life management API"
)


# CORS configuration
origins = [
    settings.frontend_origin,
    "http://localhost:5173",
    "http://127.0.0.1:5173"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(set(origins)),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# Root endpoint
@app.get("/")
def root():
    return {
        "name": "LifeOS AI API",
        "status": "running",
        "docs": "/docs"
    }


# Health check
@app.get("/health")
def health():
    return {"status": "ok"}


# ==============================
# TASK MANAGEMENT
# ==============================

@app.get("/api/tasks", response_model=list[TaskOut])
def list_tasks(
    user: str = Depends(current_user),
    db: Session = Depends(get_db)
):
    return db.scalars(
        select(Task)
        .where(Task.user_id == user)
        .order_by(desc(Task.id))
    ).all()


@app.post("/api/tasks", response_model=TaskOut)
def create_task(
    data: TaskCreate,
    user: str = Depends(current_user),
    db: Session = Depends(get_db)
):
    item = Task(user_id=user, **data.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@app.patch("/api/tasks/{item_id}", response_model=TaskOut)
def update_task(
    item_id: int,
    data: TaskPatch,
    user: str = Depends(current_user),
    db: Session = Depends(get_db)
):
    item = db.scalar(
        select(Task).where(
            Task.id == item_id,
            Task.user_id == user
        )
    )

    if not item:
        raise HTTPException(404, "Task not found.")

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(item, key, value)

    db.commit()
    db.refresh(item)
    return item


@app.delete("/api/tasks/{item_id}", status_code=204)
def delete_task(
    item_id: int,
    user: str = Depends(current_user),
    db: Session = Depends(get_db)
):
    item = db.scalar(
        select(Task).where(
            Task.id == item_id,
            Task.user_id == user
        )
    )

    if not item:
        raise HTTPException(404, "Task not found.")

    db.delete(item)
    db.commit()
    return Response(status_code=204)


# ==============================
# EXPENSE MANAGEMENT
# ==============================

@app.get("/api/expenses", response_model=list[ExpenseOut])
def list_expenses(
    user: str = Depends(current_user),
    db: Session = Depends(get_db)
):
    return db.scalars(
        select(Expense)
        .where(Expense.user_id == user)
        .order_by(desc(Expense.happened_on), desc(Expense.id))
    ).all()


@app.post("/api/expenses", response_model=ExpenseOut)
def create_expense(
    data: ExpenseCreate,
    user: str = Depends(current_user),
    db: Session = Depends(get_db)
):
    if data.kind not in ("income", "expense"):
        raise HTTPException(
            422,
            "Transaction type must be income or expense."
        )

    item = Expense(user_id=user, **data.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@app.delete("/api/expenses/{item_id}", status_code=204)
def delete_expense(
    item_id: int,
    user: str = Depends(current_user),
    db: Session = Depends(get_db)
):
    item = db.scalar(
        select(Expense).where(
            Expense.id == item_id,
            Expense.user_id == user
        )
    )

    if not item:
        raise HTTPException(404, "Transaction not found.")

    db.delete(item)
    db.commit()
    return Response(status_code=204)


# ==============================
# NOTES MANAGEMENT
# ==============================

@app.get("/api/notes", response_model=list[NoteOut])
def list_notes(
    user: str = Depends(current_user),
    db: Session = Depends(get_db)
):
    return db.scalars(
        select(Note)
        .where(Note.user_id == user)
        .order_by(desc(Note.id))
    ).all()


@app.post("/api/notes", response_model=NoteOut)
def create_note(
    data: NoteCreate,
    user: str = Depends(current_user),
    db: Session = Depends(get_db)
):
    item = Note(user_id=user, **data.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@app.delete("/api/notes/{item_id}", status_code=204)
def delete_note(
    item_id: int,
    user: str = Depends(current_user),
    db: Session = Depends(get_db)
):
    item = db.scalar(
        select(Note).where(
            Note.id == item_id,
            Note.user_id == user
        )
    )

    if not item:
        raise HTTPException(404, "Note not found.")

    db.delete(item)
    db.commit()
    return Response(status_code=204)


# ==============================
# GOALS MANAGEMENT
# ==============================

@app.get("/api/goals", response_model=list[GoalOut])
def list_goals(
    user: str = Depends(current_user),
    db: Session = Depends(get_db)
):
    return db.scalars(
        select(Goal)
        .where(Goal.user_id == user)
        .order_by(desc(Goal.id))
    ).all()


@app.post("/api/goals", response_model=GoalOut)
def create_goal(
    data: GoalCreate,
    user: str = Depends(current_user),
    db: Session = Depends(get_db)
):
    if data.current > data.target:
        raise HTTPException(
            422,
            "Completed amount cannot exceed target."
        )

    item = Goal(user_id=user, **data.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@app.delete("/api/goals/{item_id}", status_code=204)
def delete_goal(
    item_id: int,
    user: str = Depends(current_user),
    db: Session = Depends(get_db)
):
    item = db.scalar(
        select(Goal).where(
            Goal.id == item_id,
            Goal.user_id == user
        )
    )

    if not item:
        raise HTTPException(404, "Goal not found.")

    db.delete(item)
    db.commit()
    return Response(status_code=204)


# ==============================
# LIFEOS AI ASSISTANT
# ==============================

@app.post("/api/ai/chat", response_model=ChatOutput)
async def ai_chat(
    data: ChatInput,
    user: str = Depends(current_user)
):
    if not settings.llm_api_key:
        raise HTTPException(
            503,
            "AI is not configured. Add LLM_API_KEY to backend/.env."
        )

    endpoint = (
        settings.llm_base_url.rstrip("/")
        + "/chat/completions"
    )

    payload = {
        "model": settings.llm_model,
        "messages": [
            {
                "role": "system",
                "content": (
                    "You are LifeOS, a practical, warm personal "
                    "productivity assistant. Give clear, safe, "
                    "actionable help. Do not claim access to personal "
                    "records unless they are included in the conversation."
                )
            },
            {
                "role": "user",
                "content": data.message
            }
        ],
        "temperature": 0.6
    }

    try:
        async with httpx.AsyncClient(timeout=45) as client:

            response = await client.post(
                endpoint,
                json=payload,
                headers={
                    "Authorization": f"Bearer {settings.llm_api_key}"
                }
            )

            response.raise_for_status()

            response_data = response.json()

            result = response_data["choices"][0]["message"]["content"]

            if not result:
                raise ValueError("AI provider returned an empty response.")

            return {"reply": result}

    except httpx.HTTPStatusError as exc:

        print(
            "AI PROVIDER ERROR:",
            exc.response.status_code,
            exc.response.text[:1000]
        )

        raise HTTPException(
            502,
            f"AI provider returned an error ({exc.response.status_code}). "
            "Check the backend terminal for details."
        )

    except (httpx.HTTPError, KeyError, IndexError, ValueError, TypeError) as exc:

        print("AI REQUEST ERROR:", str(exc))

        raise HTTPException(
            502,
            "Could not get a response from the AI provider. "
            "Check the backend terminal for details."
        )