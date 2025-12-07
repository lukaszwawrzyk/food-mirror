# gazelle:include_dep //food/backend/tests:conftest

import pytest
from foodapp.core.errors.error_response import ErrorResponse
from foodapp.core.errors.http_status import HttpStatus
from foodapp.features.users.dtos import (
    AuthResultResponse,
    AvatarUpdateRequest,
    ChangePasswordRequest,
    LoginRequest,
    RefreshRequest,
    RegisterRequest,
    UpdateProfileRequest,
    UserProfile,
    UserSessionResponse,
)
from framework.api_client import ApiClient


@pytest.mark.asyncio
async def test_user_lifecycle(unauth_rest: ApiClient):
    email = "user@example.com"
    initial_password = "Str0ngPass!123"
    updated_password = "N3wPass!456"

    # Test unauthorized access to protected endpoint
    unauthorized_response = await unauth_rest.get("/me")
    unauthorized_response.assert_status_code(HttpStatus.UNAUTHORIZED)
    assert unauthorized_response.entity(ErrorResponse).error.message_key == "users.error.access.unauthorized"

    # Register user
    register_request = RegisterRequest(email=email, password=initial_password, display_name="Test User")
    register_response = await unauth_rest.post("/auth/register", register_request)
    register_response.assert_status_code(HttpStatus.CREATED)
    register_result = register_response.entity(AuthResultResponse)
    assert register_result.user.email == email
    assert register_result.user.display_name == "Test User"

    # Test duplicate email registration
    duplicate_register_response = await unauth_rest.post("/auth/register", register_request)
    duplicate_register_response.assert_status_code(HttpStatus.CONFLICT)
    assert duplicate_register_response.entity(ErrorResponse).error.message_key == "users.error.email_exists"

    access_headers = {"Authorization": f"Bearer {register_result.tokens.access_token}"}

    # Test invalid refresh token
    invalid_refresh_response = await unauth_rest.post(
        "/auth/refresh",
        RefreshRequest(refresh_token="invalid_token_12345"),
    )
    invalid_refresh_response.assert_status_code(HttpStatus.UNAUTHORIZED)
    assert invalid_refresh_response.entity(ErrorResponse).error.message_key == "users.error.refresh.invalid"

    profile_response = await unauth_rest.get("/me", headers=access_headers)
    profile_response.assert_status_code(HttpStatus.OK)
    profile = profile_response.entity(UserProfile)
    assert profile.email == email
    assert profile.display_name == "Test User"

    # Test invalid avatar update
    invalid_avatar_request = UpdateProfileRequest(
        display_name="Updated User",
        avatar=AvatarUpdateRequest(data_base64="invalid_base64_not_an_image!!!", mime_type="image/png"),
    )
    invalid_avatar_response = await unauth_rest.patch("/me", invalid_avatar_request, headers=access_headers)
    invalid_avatar_response.assert_status_code(HttpStatus.BAD_REQUEST)
    assert invalid_avatar_response.entity(ErrorResponse).error.message_key == "users.error.avatar.invalid_image"

    update_request = UpdateProfileRequest(display_name="Updated User")
    update_response = await unauth_rest.patch("/me", update_request, headers=access_headers)
    update_response.assert_status_code(HttpStatus.OK)
    updated_profile = update_response.entity(UserProfile)
    assert updated_profile.display_name == "Updated User"

    change_password_request = ChangePasswordRequest(
        current_password=initial_password,
        new_password=updated_password,
    )
    change_password_response = await unauth_rest.post(
        "/auth/change-password", change_password_request, headers=access_headers
    )
    change_password_response.assert_status_code(HttpStatus.NO_CONTENT)

    invalid_login_response = await unauth_rest.post(
        "/auth/login",
        LoginRequest(email=email, password=initial_password),
    )
    invalid_login_response.assert_status_code(HttpStatus.BAD_REQUEST)
    assert invalid_login_response.entity(ErrorResponse).error.message_key == "users.error.credentials.invalid"

    # Test login with non-existent email
    nonexistent_login_response = await unauth_rest.post(
        "/auth/login",
        LoginRequest(email="nonexistent@example.com", password="SomePass123!"),
    )
    nonexistent_login_response.assert_status_code(HttpStatus.BAD_REQUEST)
    assert nonexistent_login_response.entity(ErrorResponse).error.message_key == "users.error.credentials.invalid"

    login_response = await unauth_rest.post(
        "/auth/login",
        LoginRequest(email=email, password=updated_password, user_agent="pytest"),
    )
    login_response.assert_status_code(HttpStatus.OK)
    login_result = login_response.entity(AuthResultResponse)

    refresh_response = await unauth_rest.post(
        "/auth/refresh",
        RefreshRequest(refresh_token=login_result.tokens.refresh_token),
    )
    refresh_response.assert_status_code(HttpStatus.OK)
    refresh_result = refresh_response.entity(AuthResultResponse)

    refreshed_headers = {"Authorization": f"Bearer {refresh_result.tokens.access_token}"}

    logout_response = await unauth_rest.post("/auth/logout", headers=refreshed_headers)
    logout_response.assert_status_code(HttpStatus.NO_CONTENT)

    refresh_after_logout = await unauth_rest.post(
        "/auth/refresh",
        RefreshRequest(refresh_token=refresh_result.tokens.refresh_token),
    )
    refresh_after_logout.assert_status_code(HttpStatus.UNAUTHORIZED)
    assert refresh_after_logout.entity(ErrorResponse).error.message_key == "users.error.session.revoked"

    relogin_response = await unauth_rest.post(
        "/auth/login",
        LoginRequest(email=email, password=updated_password),
    )
    relogin_response.assert_status_code(HttpStatus.OK)
    relogin_result = relogin_response.entity(AuthResultResponse)

    soft_delete_headers = {"Authorization": f"Bearer {relogin_result.tokens.access_token}"}
    soft_delete_response = await unauth_rest.post("/me/delete", headers=soft_delete_headers)
    soft_delete_response.assert_status_code(HttpStatus.NO_CONTENT)

    login_after_delete = await unauth_rest.post(
        "/auth/login",
        LoginRequest(email=email, password=updated_password),
    )
    login_after_delete.assert_status_code(HttpStatus.FORBIDDEN)
    assert login_after_delete.entity(ErrorResponse).error.message_key == "users.error.account.deleted"


@pytest.mark.asyncio
async def test_user_sessions_management(unauth_rest: ApiClient):
    email = "sessions@example.com"
    password = "Str0ngPass!123"

    register_request = RegisterRequest(email=email, password=password, display_name="Sessions User")
    register_response = await unauth_rest.post("/auth/register", register_request)
    register_response.assert_status_code(HttpStatus.CREATED)
    register_result = register_response.entity(AuthResultResponse)

    session1_headers = {"Authorization": f"Bearer {register_result.tokens.access_token}"}
    session1_id = register_result.user_session.id

    login1_response = await unauth_rest.post(
        "/auth/login",
        LoginRequest(email=email, password=password, user_agent="device-1"),
    )
    login1_response.assert_status_code(HttpStatus.OK)
    login1_result = login1_response.entity(AuthResultResponse)
    session2_headers = {"Authorization": f"Bearer {login1_result.tokens.access_token}"}
    session2_id = login1_result.user_session.id

    login2_response = await unauth_rest.post(
        "/auth/login",
        LoginRequest(email=email, password=password, user_agent="device-2"),
    )
    login2_response.assert_status_code(HttpStatus.OK)
    login2_result = login2_response.entity(AuthResultResponse)
    session3_id = login2_result.user_session.id

    sessions_response = await unauth_rest.get("/me/sessions", headers=session1_headers)
    sessions_response.assert_status_code(HttpStatus.OK)
    sessions = sessions_response.entity_list(UserSessionResponse)
    assert len(sessions) == 3
    session_ids = {s.id for s in sessions}
    assert session1_id in session_ids
    assert session2_id in session_ids
    assert session3_id in session_ids

    delete_response = await unauth_rest.delete(f"/me/sessions/{session2_id}", headers=session1_headers)
    delete_response.assert_status_code(HttpStatus.NO_CONTENT)

    sessions_after_delete = await unauth_rest.get("/me/sessions", headers=session1_headers)
    sessions_after_delete.assert_status_code(HttpStatus.OK)
    remaining_sessions = sessions_after_delete.entity_list(UserSessionResponse)
    assert len(remaining_sessions) == 2
    remaining_ids = {s.id for s in remaining_sessions}
    assert session1_id in remaining_ids
    assert session2_id not in remaining_ids
    assert session3_id in remaining_ids

    profile_with_deleted_session = await unauth_rest.get("/me", headers=session2_headers)
    profile_with_deleted_session.assert_status_code(HttpStatus.UNAUTHORIZED)

    delete_own_session = await unauth_rest.delete(f"/me/sessions/{session1_id}", headers=session1_headers)
    delete_own_session.assert_status_code(HttpStatus.NO_CONTENT)

    sessions_after_self_delete = await unauth_rest.get("/me/sessions", headers=session1_headers)
    sessions_after_self_delete.assert_status_code(HttpStatus.UNAUTHORIZED)
