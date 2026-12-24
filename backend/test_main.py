from fastapi.testclient import TestClient
from main import app, seed

seed()

client = TestClient(app)


def test_dashboard_is_available():
    response = client.get("/api/dashboard")
    assert response.status_code == 200
    assert "craftsmen" in response.json()


def test_create_and_assign_request():
    created = client.post("/api/requests", json={
        "name": "عميل الاختبار",
        "phone": "01111111111",
        "governorate": "القاهرة",
        "area": "مصر الجديدة",
        "address": "شارع الاختبار",
        "profession": "سباك",
        "description": "تسريب مياه",
    })
    assert created.status_code == 200
    request_id = created.json()["id"]
    craftsmen = client.get("/api/craftsmen").json()
    approved = next((item for item in craftsmen if item["approved"]), None)
    assert approved
    assigned = client.post(f"/api/requests/{request_id}/assign", json={"craftsman_id": approved["id"]})
    assert assigned.status_code == 200
