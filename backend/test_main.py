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


def test_mobile_request_endpoints_hide_customer_and_craftsman_data():
    created = client.post("/api/requests", json={
        "name": "عميل خصوصية",
        "phone": "01222222222",
        "governorate": "الجيزة",
        "area": "المهندسين",
        "address": "عنوان خاص",
        "profession": "كهربائي",
        "description": "صيانة لوحة كهرباء",
    })
    assert created.status_code == 200
    request_id = created.json()["id"]

    craftsmen = client.get("/api/craftsmen").json()
    approved = next((item for item in craftsmen if item["approved"]), None)
    assert approved
    assert client.post(
        f"/api/requests/{request_id}/assign",
        json={"craftsman_id": approved["id"]},
    ).status_code == 200

    customer_requests = client.get("/api/customers/01222222222/requests").json()
    assert customer_requests
    assert "customer_phone" not in customer_requests[0]
    assert "address" not in customer_requests[0]

    craftsman_requests = client.get(f"/api/craftsmen/{approved['id']}/requests").json()
    assert craftsman_requests
    assert "customer_phone" not in craftsman_requests[0]
    assert "address" not in craftsman_requests[0]
