from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError, OperationalError
from sqlalchemy.orm import Session

from app.database import engine, get_session
from app.main import app
from app.models import (
    Category,
    Chapter,
    Order,
    Payment,
    Product,
    ProductFile,
    WebhookEvent,
)


@pytest.fixture()
def db():
    with engine.connect() as conn:
        tx = conn.begin()
        with Session(conn, join_transaction_mode="create_savepoint") as session:
            app.dependency_overrides[get_session] = lambda: session
            try:
                yield session
            finally:
                app.dependency_overrides.clear()
                tx.rollback()


@pytest.fixture()
def client(db):
    with TestClient(app) as c:
        yield c


@pytest.fixture()
def book(db):
    slug = "test-" + uuid4().hex
    category = Category(slug=slug, title="Lifestyle")
    db.add(category)
    db.flush()
    item = Product(
        category_id=category.id,
        title="Sample",
        slug=slug,
        subtitle="Test",
        description="Test",
        price_minor=19900,
        language="English",
    )
    db.add(item)
    db.flush()
    return item


def test_operations(client):
    assert client.get("/health").json() == {"status": "ok"}
    assert client.get("/ready").json() == {"status": "ready"}
    assert "/api/v1/products" in client.get("/openapi.json").json()["paths"]


def test_database_unavailable(client):
    def unavailable():
        raise OperationalError("private", {}, Exception("private"))

    app.dependency_overrides[get_session] = unavailable
    response = client.get("/ready")
    assert response.status_code == 503 and "private" not in response.text
    assert client.get("/health").status_code == 200


def test_catalog(db, client, book):
    root = "/api/v1/products"
    url = root + "/" + book.slug
    assert client.get(url).status_code == 404
    assert client.get(root, params={"category": book.slug}).json() == []
    book.status = "published"
    db.add(
        ProductFile(
            product_id=book.id, kind="paid_pdf", object_key="private/" + book.slug
        )
    )
    for position in (2, 1):
        db.add(
            Chapter(
                product_id=book.id,
                position=position,
                title="Test",
                description="Test",
                outcome="Test",
            )
        )
    db.flush()
    result = client.get(root, params={"category": book.slug, "q": "sam"})
    assert [r["slug"] for r in result.json()] == [book.slug]
    detail = client.get(url)
    assert detail.json()["price_minor"] == 19900
    assert [c["position"] for c in detail.json()["chapters"]] == [1, 2]
    assert "private/" not in detail.text and "object_key" not in detail.text
    book.status = "archived"
    db.flush()
    assert client.get(url).status_code == 404


@pytest.mark.parametrize("query", ["limit=0", "limit=101", "offset=-1", "category=BAD"])
def test_validation(client, query):
    response = client.get("/api/v1/products?" + query)
    assert response.status_code == 422
    assert response.json()["request_id"] == response.headers["x-request-id"]


def test_price_constraint(db, book):
    book.price_minor = -1
    with pytest.raises(IntegrityError):
        db.flush()


def test_duplicate_capture(db, book):
    order = Order(
        product_id=book.id,
        email="reader@example.org",
        full_name="Test",
        amount_minor=19900,
    )
    db.add(order)
    db.flush()
    for _ in range(2):
        db.add(
            Payment(
                order_id=order.id,
                gateway_payment_id=uuid4().hex,
                amount_minor=19900,
                status="captured",
            )
        )
    with pytest.raises(IntegrityError):
        db.flush()


def test_duplicate_event(db):
    event = uuid4().hex
    db.add_all([WebhookEvent(event_id=event, event_type="test") for _ in range(2)])
    with pytest.raises(IntegrityError):
        db.flush()
