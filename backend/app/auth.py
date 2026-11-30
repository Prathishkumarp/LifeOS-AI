import httpx
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from .config import settings

bearer = HTTPBearer(auto_error=False)

async def current_user(credentials: HTTPAuthorizationCredentials = Depends(bearer)) -> str:
    if not credentials:
        raise HTTPException(status_code=401, detail="Sign in to continue.")
    if not settings.supabase_url:
        raise HTTPException(status_code=503, detail="Backend SUPABASE_URL is not configured.")
    token = credentials.credentials
    try:
        async with httpx.AsyncClient(timeout=8) as client:
            response = await client.get(
                f"{settings.supabase_url.rstrip('/')}/auth/v1/user",
                headers={"Authorization": f"Bearer {token}", "apikey": settings.supabase_anon_key},
            )
        if response.status_code != 200:
            raise HTTPException(status_code=401, detail="Your session is invalid or expired. Please sign in again.")
        user_id = response.json().get("id")
        if not user_id:
            raise HTTPException(status_code=401, detail="Could not verify account.")
        return user_id
    except httpx.HTTPError:
        raise HTTPException(status_code=503, detail="Authentication service is temporarily unavailable.")
