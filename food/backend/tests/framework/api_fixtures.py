import pytest
import pytest_asyncio
from asgi_lifespan import LifespanManager
from foodapp.app.create import create_app
from foodapp.core.db import get_engine
from foodapp.core.settings import Settings
from foodapp.features.users.dtos import AuthResultResponse, RegisterRequest
from framework.api_client import ApiClient
from httpx import ASGITransport, AsyncClient
from sqlmodel import SQLModel
from testcontainers.postgres import PostgresContainer


@pytest.fixture(scope="session")
def postgres_container():
    with PostgresContainer("postgres:18-alpine") as postgres:
        yield postgres


@pytest_asyncio.fixture
async def unauth_rest(postgres_container):
    """Unauthenticated API client for testing auth flows."""
    db_url = postgres_container.get_connection_url()
    db_url = db_url.replace("+psycopg2", "+asyncpg")
    settings = Settings(DATABASE_URL=db_url, ENV="test")
    app = create_app(settings)
    async with LifespanManager(app), AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        client = ApiClient(ac)
        client.app = app  # Attach app to the client
        yield client

    engine = get_engine(settings.DATABASE_URL)
    async with engine.begin() as conn:
        for table in reversed(SQLModel.metadata.sorted_tables):
            await conn.execute(table.delete())


@pytest_asyncio.fixture
async def rest(unauth_rest: ApiClient):
    """Authenticated API client with a pre-registered test user."""
    register_request = RegisterRequest(
        email="test@example.com",
        password="TestPass123!",
        display_name="Test User",
    )
    register_response = await unauth_rest.post("/auth/register", register_request)
    register_response.assert_status_code(201)
    auth_result = register_response.entity(AuthResultResponse)

    auth_headers = {"Authorization": f"Bearer {auth_result.tokens.access_token}"}
    client = ApiClient(unauth_rest._client, default_headers=auth_headers)
    client.app = unauth_rest.app
    return client
