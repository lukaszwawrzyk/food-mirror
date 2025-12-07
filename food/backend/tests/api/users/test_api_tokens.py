# gazelle:include_dep //food/backend/tests:conftest

import pytest
from foodapp.core.errors.http_status import HttpStatus
from foodapp.features.users.dtos import ApiTokenCreateResponse, ApiTokenInfo, AuthResultResponse, RegisterRequest
from framework.api_client import ApiClient


@pytest.mark.asyncio
async def test_api_token_lifecycle(unauth_rest: ApiClient):
    email = "api-token@example.com"
    password = "Str0ngPass!123"

    register_response = await unauth_rest.post(
        "/auth/register", RegisterRequest(email=email, password=password, display_name="Api Token User")
    )
    register_response.assert_status_code(HttpStatus.CREATED)
    register_result = register_response.entity(AuthResultResponse)
    session_headers = {"Authorization": f"Bearer {register_result.tokens.access_token}"}

    # Initially no token
    empty_info_response = await unauth_rest.get("/me/api-token", headers=session_headers)
    empty_info_response.assert_status_code(HttpStatus.OK)
    empty_info = empty_info_response.entity(ApiTokenInfo)
    assert empty_info.is_enabled is False

    # Create token
    create_response = await unauth_rest.post("/me/api-token", headers=session_headers)
    create_response.assert_status_code(HttpStatus.CREATED)
    created_token = create_response.entity(ApiTokenCreateResponse)
    assert created_token.info.is_enabled is True
    assert created_token.info.token_prefix.startswith("pat_")

    pat_headers = {"Authorization": f"Bearer {created_token.token}"}

    # Use PAT to access protected endpoint
    profile_with_pat = await unauth_rest.get("/me", headers=pat_headers)
    profile_with_pat.assert_status_code(HttpStatus.OK)

    # Regenerate -> old token invalid
    regenerate_response = await unauth_rest.post("/me/api-token", headers=session_headers)
    regenerate_response.assert_status_code(HttpStatus.CREATED)
    regenerated = regenerate_response.entity(ApiTokenCreateResponse)
    new_pat_headers = {"Authorization": f"Bearer {regenerated.token}"}

    old_token_response = await unauth_rest.get("/me", headers=pat_headers)
    old_token_response.assert_status_code(HttpStatus.UNAUTHORIZED)

    new_token_response = await unauth_rest.get("/me", headers=new_pat_headers)
    new_token_response.assert_status_code(HttpStatus.OK)

    # Revoke token -> should no longer work
    revoke_response = await unauth_rest.delete("/me/api-token", headers=session_headers)
    revoke_response.assert_status_code(HttpStatus.NO_CONTENT)

    revoked_call = await unauth_rest.get("/me", headers=new_pat_headers)
    revoked_call.assert_status_code(HttpStatus.UNAUTHORIZED)
