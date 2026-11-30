from datetime import date
from pydantic import BaseModel, Field, ConfigDict

class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=180)
    description: str = ""
    priority: str = "medium"
    due_date: date | None = None
class TaskPatch(BaseModel):
    completed: bool | None = None
    title: str | None = None
    priority: str | None = None
class TaskOut(TaskCreate):
    id: int
    completed: bool
    model_config = ConfigDict(from_attributes=True)

class ExpenseCreate(BaseModel):
    title: str = Field(min_length=1, max_length=180)
    amount: float = Field(gt=0)
    kind: str = "expense"
    category: str = "General"
    happened_on: date
class ExpenseOut(ExpenseCreate):
    id: int
    model_config = ConfigDict(from_attributes=True)

class NoteCreate(BaseModel):
    title: str = Field(min_length=1, max_length=180)
    content: str = ""
class NoteOut(NoteCreate):
    id: int
    created_at: object
    model_config = ConfigDict(from_attributes=True)

class GoalCreate(BaseModel):
    title: str = Field(min_length=1, max_length=180)
    target: int = Field(gt=0)
    current: int = Field(ge=0)
    due_date: date | None = None
class GoalOut(GoalCreate):
    id: int
    model_config = ConfigDict(from_attributes=True)

class ChatInput(BaseModel):
    message: str = Field(min_length=1, max_length=5000)
class ChatOutput(BaseModel):
    reply: str
