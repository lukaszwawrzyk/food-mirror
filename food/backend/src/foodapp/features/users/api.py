from typing import Annotated

from fastapi import APIRouter, Depends, Response, status
from foodapp.features.users.dependencies import (
    UserServiceDep,
    get_current_user,
    get_current_user_context,
)
from foodapp.features.users.domain import AuthenticatedUserContext, User, UserSessionId
from foodapp.features.users.dtos import (
    ApiTokenCreateResponse,
    ApiTokenInfo,
    AuthResultResponse,
    ChangePasswordRequest,
    LoginRequest,
    RefreshRequest,
    RegisterRequest,
    UpdateProfileRequest,
    UserProfile,
    UserSessionResponse,
    UserView,
)
from foodapp.features.users.exceptions import UnauthorizedError

router = APIRouter()


def _require_session_context(context: AuthenticatedUserContext) -> tuple[UserSessionId, UserSessionId]:
    if context.token_kind != "session" or context.payload is None or context.user_session is None:
        raise UnauthorizedError()
    return context.payload.user_session_id, context.user_session.id


@router.get("/users", response_model=list[UserView], tags=["users"])
async def list_users(
    context: Annotated[AuthenticatedUserContext, Depends(get_current_user_context)],  # noqa: ARG001
    service: UserServiceDep,
) -> list[UserView]:
    users = await service.list_all_users()
    return [UserView.from_domain(user) for user in users]


@router.post("/auth/register", response_model=AuthResultResponse, status_code=status.HTTP_201_CREATED, tags=["auth"])
async def register(request: RegisterRequest, service: UserServiceDep) -> AuthResultResponse:
    result = await service.register(request.to_command())
    return AuthResultResponse.from_domain(result)


@router.post("/auth/login", response_model=AuthResultResponse, tags=["auth"])
async def login(request: LoginRequest, service: UserServiceDep) -> AuthResultResponse:
    result = await service.login(request.to_command())
    return AuthResultResponse.from_domain(result)


@router.post("/auth/refresh", response_model=AuthResultResponse, tags=["auth"])
async def refresh(request: RefreshRequest, service: UserServiceDep) -> AuthResultResponse:
    result = await service.refresh(request.to_command())
    return AuthResultResponse.from_domain(result)


@router.post("/auth/logout", status_code=status.HTTP_204_NO_CONTENT, tags=["auth"])
async def logout(
    context: Annotated[AuthenticatedUserContext, Depends(get_current_user_context)], service: UserServiceDep
) -> Response:
    session_id, _ = _require_session_context(context)
    await service.logout(session_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/auth/logout-all", status_code=status.HTTP_204_NO_CONTENT, tags=["auth"])
async def logout_all(
    context: Annotated[AuthenticatedUserContext, Depends(get_current_user_context)],
    service: UserServiceDep,
) -> Response:
    session_id, _ = _require_session_context(context)
    await service.logout_all(context.user.id, exclude_user_session_id=session_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/auth/change-password", status_code=status.HTTP_204_NO_CONTENT, tags=["auth"])
async def change_password(
    context: Annotated[AuthenticatedUserContext, Depends(get_current_user_context)],
    request: ChangePasswordRequest,
    service: UserServiceDep,
) -> Response:
    _, current_session_id = _require_session_context(context)
    await service.change_password(
        request.to_command(
            user=context.user,
            current_session_id=current_session_id,
        )
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/me", response_model=UserProfile, tags=["users"])
async def read_profile(current_user: Annotated[User, Depends(get_current_user)]) -> UserProfile:
    return UserProfile.from_domain(current_user)


@router.patch("/me", response_model=UserProfile, tags=["users"])
async def update_profile(
    context: Annotated[AuthenticatedUserContext, Depends(get_current_user_context)],
    request: UpdateProfileRequest,
    service: UserServiceDep,
) -> UserProfile:
    user_profile = await service.update_profile(
        context.user,
        request.to_command(),
    )
    return UserProfile.from_domain(user_profile)


@router.post("/me/delete", status_code=status.HTTP_204_NO_CONTENT, tags=["users"])
async def soft_delete_account(
    context: Annotated[AuthenticatedUserContext, Depends(get_current_user_context)],
    service: UserServiceDep,
) -> Response:
    _require_session_context(context)
    await service.soft_delete(context.user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/me/sessions", response_model=list[UserSessionResponse], tags=["users"])
async def get_user_sessions(
    context: Annotated[AuthenticatedUserContext, Depends(get_current_user_context)],
    service: UserServiceDep,
) -> list[UserSessionResponse]:
    _require_session_context(context)
    sessions = await service.get_user_sessions(context.user.id)
    return [UserSessionResponse.from_domain(session) for session in sessions]


@router.delete("/me/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT, tags=["users"])
async def delete_user_session(
    session_id: UserSessionId,
    context: Annotated[AuthenticatedUserContext, Depends(get_current_user_context)],
    service: UserServiceDep,
) -> Response:
    _, current_session_id = _require_session_context(context)
    await service.delete_user_session(
        context.user.id,
        session_id,
        current_session_id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/me/api-token", response_model=ApiTokenInfo, tags=["users"])
async def get_api_token(
    context: Annotated[AuthenticatedUserContext, Depends(get_current_user_context)],
    service: UserServiceDep,
) -> ApiTokenInfo:
    token = await service.get_api_token(context.user.id)
    return ApiTokenInfo.from_domain(token)


@router.post(
    "/me/api-token", response_model=ApiTokenCreateResponse, status_code=status.HTTP_201_CREATED, tags=["users"]
)
async def create_api_token(
    context: Annotated[AuthenticatedUserContext, Depends(get_current_user_context)],
    service: UserServiceDep,
) -> ApiTokenCreateResponse:
    _require_session_context(context)
    token_value, token = await service.issue_api_token(context.user)
    return ApiTokenCreateResponse.from_domain(token_value, token)


@router.delete("/me/api-token", status_code=status.HTTP_204_NO_CONTENT, tags=["users"])
async def revoke_api_token(
    context: Annotated[AuthenticatedUserContext, Depends(get_current_user_context)],
    service: UserServiceDep,
) -> Response:
    _require_session_context(context)
    await service.revoke_api_token(context.user.id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


__all__ = ["router"]
