from datetime import datetime
from typing import Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_URL = "sqlite:///./sanayeyi_misr.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autoflush=False)
Base = declarative_base()


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    name = Column(String(120), nullable=False)
    phone = Column(String(20), unique=True, nullable=False)
    role = Column(String(20), nullable=False)
    status = Column(String(20), default="active")
    created_at = Column(DateTime, default=datetime.utcnow)


class Craftsman(Base):
    __tablename__ = "craftsmen"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    profession = Column(String(80), nullable=False)
    governorate = Column(String(80), nullable=False)
    area = Column(String(80), nullable=False)
    address = Column(String(240), nullable=False)
    experience = Column(Integer, default=0)
    approved = Column(Integer, default=0)


class Customer(Base):
    __tablename__ = "customers"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    governorate = Column(String(80), nullable=False)
    area = Column(String(80), nullable=False)
    address = Column(String(240), nullable=False)


class ServiceRequest(Base):
    __tablename__ = "service_requests"
    id = Column(Integer, primary_key=True)
    request_number = Column(String(20), unique=True, nullable=False)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False)
    profession = Column(String(80), nullable=False)
    description = Column(Text, nullable=False)
    governorate = Column(String(80), nullable=False)
    area = Column(String(80), nullable=False)
    address = Column(String(240), nullable=False)
    status = Column(String(30), default="جديد")
    assigned_craftsman_id = Column(Integer, ForeignKey("craftsmen.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class Appointment(Base):
    __tablename__ = "appointments"
    id = Column(Integer, primary_key=True)
    request_id = Column(Integer, ForeignKey("service_requests.id"), nullable=False)
    craftsman_id = Column(Integer, ForeignKey("craftsmen.id"), nullable=False)
    scheduled_at = Column(String(30), nullable=False)
    status = Column(String(30), default="بانتظار التأكيد")
    customer_confirmed = Column(Integer, default=0)
    craftsman_confirmed = Column(Integer, default=0)
    notes = Column(Text, default="")


class Communication(Base):
    __tablename__ = "communications"
    id = Column(Integer, primary_key=True)
    request_id = Column(Integer, ForeignKey("service_requests.id"), nullable=False)
    channel = Column(String(30), nullable=False)
    result = Column(String(240), nullable=False)
    recorded_at = Column(DateTime, default=datetime.utcnow)


Base.metadata.create_all(engine)


class CustomerRequest(BaseModel):
    name: str = Field(min_length=2)
    phone: str = Field(min_length=8)
    governorate: str
    area: str
    address: str
    profession: str
    description: str


class CraftsmanCreate(BaseModel):
    name: str
    phone: str
    profession: str
    governorate: str
    area: str
    address: str
    experience: int = Field(ge=0)


class AssignRequest(BaseModel):
    craftsman_id: int


class StatusRequest(BaseModel):
    status: str


class AppointmentCreate(BaseModel):
    craftsman_id: int
    scheduled_at: str
    notes: Optional[str] = ""


class CommunicationCreate(BaseModel):
    channel: str
    result: str


app = FastAPI(title="صنايعي مصر API", version="1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def db():
    return SessionLocal()


def serialize_request(session, request):
    customer = session.get(Customer, request.customer_id)
    customer_user = session.get(User, customer.user_id) if customer else None
    craftsman = session.get(Craftsman, request.assigned_craftsman_id) if request.assigned_craftsman_id else None
    craftsman_user = session.get(User, craftsman.user_id) if craftsman else None
    return {
        "id": request.id,
        "request_number": request.request_number,
        "craftsman_id": request.assigned_craftsman_id,
        "customer_name": customer_user.name if customer_user else "",
        "customer_phone": customer_user.phone if customer_user else "",
        "craftsman_name": craftsman_user.name if craftsman_user else None,
        "profession": request.profession,
        "description": request.description,
        "governorate": request.governorate,
        "area": request.area,
        "address": request.address,
        "status": request.status,
        "created_at": request.created_at.isoformat() if request.created_at else None,
    }


@app.on_event("startup")
def seed():
    session = db()
    if session.query(User).count() == 0:
        admin = User(name="مدير النظام", phone="01000000000", role="admin")
        session.add(admin)
        session.flush()
        professions = [("سباك", "القاهرة", "مدينة نصر"), ("كهربائي", "الجيزة", "الدقي"), ("نجار", "الإسكندرية", "سموحة")]
        for index, (profession, governorate, area) in enumerate(professions, 1):
            user = User(name=f"صنايعي تجريبي {index}", phone=f"01000000{index:03d}", role="craftsman")
            session.add(user)
            session.flush()
            session.add(Craftsman(user_id=user.id, profession=profession, governorate=governorate, area=area, address="عنوان تجريبي", experience=index * 3, approved=1))
        session.commit()
    session.close()


@app.get("/api/dashboard")
def dashboard():
    session = db()
    result = {
        "craftsmen": session.query(Craftsman).count(),
        "customers": session.query(Customer).count(),
        "appointments": session.query(Appointment).count(),
        "new_requests": session.query(ServiceRequest).filter(ServiceRequest.status == "جديد").count(),
        "requests_by_status": [],
    }
    statuses = ["جديد", "قيد التواصل", "تم التواصل", "مؤكد للمعاينة", "تمت المعاينة", "قيد التنفيذ", "مكتمل", "ملغي"]
    result["requests_by_status"] = [
        {"status": status, "count": session.query(ServiceRequest).filter(ServiceRequest.status == status).count()}
        for status in statuses
    ]
    session.close()
    return result


@app.get("/api/craftsmen")
def list_craftsmen(search: str = "", profession: str = "", governorate: str = ""):
    session = db()
    items = session.query(Craftsman).all()
    output = []
    for item in items:
        user = session.get(User, item.user_id)
        if search and search not in user.name and search not in user.phone:
            continue
        if profession and item.profession != profession:
            continue
        if governorate and item.governorate != governorate:
            continue
        output.append({
            "id": item.id,
            "name": user.name,
            "phone": user.phone,
            "profession": item.profession,
            "governorate": item.governorate,
            "area": item.area,
            "experience": item.experience,
            "approved": bool(item.approved),
        })
    session.close()
    return output


@app.post("/api/craftsmen")
def create_craftsman(payload: CraftsmanCreate):
    session = db()
    if session.query(User).filter(User.phone == payload.phone).first():
        session.close()
        raise HTTPException(400, "رقم الهاتف مسجل مسبقًا")
    user = User(name=payload.name, phone=payload.phone, role="craftsman")
    session.add(user)
    session.flush()
    craftsman = Craftsman(user_id=user.id, profession=payload.profession, governorate=payload.governorate,
                          area=payload.area, address=payload.address, experience=payload.experience, approved=0)
    session.add(craftsman)
    session.commit()
    result = {"id": craftsman.id}
    session.close()
    return result


@app.patch("/api/craftsmen/{craftsman_id}/approval")
def update_craftsman_approval(craftsman_id: int, approved: bool = Query(...)):
    session = db()
    item = session.get(Craftsman, craftsman_id)
    if not item:
        session.close()
        raise HTTPException(404, "الصنايعي غير موجود")
    item.approved = 1 if approved else 0
    session.commit()
    session.close()
    return {"approved": approved}


@app.get("/api/requests")
def list_requests(status: str = ""):
    session = db()
    query = session.query(ServiceRequest)
    if status:
        query = query.filter(ServiceRequest.status == status)
    items = [serialize_request(session, item) for item in query.order_by(ServiceRequest.created_at.desc()).all()]
    session.close()
    return items


@app.post("/api/requests")
def create_request(payload: CustomerRequest):
    session = db()
    user = session.query(User).filter(User.phone == payload.phone).first()
    if not user:
        user = User(name=payload.name, phone=payload.phone, role="customer")
        session.add(user)
        session.flush()
    customer = session.query(Customer).filter(Customer.user_id == user.id).first()
    if not customer:
        customer = Customer(user_id=user.id, governorate=payload.governorate, area=payload.area, address=payload.address)
        session.add(customer)
        session.flush()
    count = session.query(ServiceRequest).count() + 1
    request = ServiceRequest(
        request_number=f"SM-{count:05d}",
        customer_id=customer.id,
        profession=payload.profession,
        description=payload.description,
        governorate=payload.governorate,
        area=payload.area,
        address=payload.address,
    )
    session.add(request)
    session.commit()
    session.refresh(request)
    result = serialize_request(session, request)
    session.close()
    return result


@app.patch("/api/requests/{request_id}/status")
def update_request_status(request_id: int, payload: StatusRequest):
    allowed = {"جديد", "قيد التواصل", "تم التواصل", "مؤكد للمعاينة", "تمت المعاينة", "قيد التنفيذ", "مكتمل", "ملغي"}
    if payload.status not in allowed:
        raise HTTPException(400, "حالة الطلب غير صحيحة")
    session = db()
    request = session.get(ServiceRequest, request_id)
    if not request:
        session.close()
        raise HTTPException(404, "الطلب غير موجود")
    request.status = payload.status
    session.commit()
    session.close()
    return {"status": payload.status}


@app.post("/api/requests/{request_id}/assign")
def assign_request(request_id: int, payload: AssignRequest):
    session = db()
    request = session.get(ServiceRequest, request_id)
    craftsman = session.get(Craftsman, payload.craftsman_id)
    if not request or not craftsman:
        session.close()
        raise HTTPException(404, "الطلب أو الصنايعي غير موجود")
    if not craftsman.approved:
        session.close()
        raise HTTPException(400, "لا يمكن تعيين صنايعي غير معتمد")
    request.assigned_craftsman_id = craftsman.id
    request.status = "قيد التواصل"
    craftsman_id = craftsman.id
    session.commit()
    session.close()
    return {"assigned": True, "craftsman_id": craftsman_id}


@app.post("/api/requests/{request_id}/appointments")
def create_appointment(request_id: int, payload: AppointmentCreate):
    session = db()
    request = session.get(ServiceRequest, request_id)
    craftsman = session.get(Craftsman, payload.craftsman_id)
    if not request or not craftsman:
        session.close()
        raise HTTPException(404, "الطلب أو الصنايعي غير موجود")
    if request.assigned_craftsman_id != craftsman.id:
        session.close()
        raise HTTPException(400, "الصنايعي غير معين لهذا الطلب")
    appointment = Appointment(request_id=request_id, craftsman_id=craftsman.id,
                              scheduled_at=payload.scheduled_at, notes=payload.notes)
    session.add(appointment)
    request.status = "مؤكد للمعاينة"
    session.commit()
    session.refresh(appointment)
    result = {"id": appointment.id, "scheduled_at": appointment.scheduled_at, "status": appointment.status}
    session.close()
    return result


@app.post("/api/requests/{request_id}/communications")
def create_communication(request_id: int, payload: CommunicationCreate):
    session = db()
    if not session.get(ServiceRequest, request_id):
        session.close()
        raise HTTPException(404, "الطلب غير موجود")
    communication = Communication(request_id=request_id, channel=payload.channel, result=payload.result)
    session.add(communication)
    request = session.get(ServiceRequest, request_id)
    request.status = "تم التواصل"
    session.commit()
    session.refresh(communication)
    result = {"id": communication.id, "channel": communication.channel, "result": communication.result}
    session.close()
    return result


@app.get("/api/customers/{phone}/requests")
def customer_requests(phone: str):
    session = db()
    user = session.query(User).filter(User.phone == phone).first()
    if not user:
        session.close()
        return []
    customer = session.query(Customer).filter(Customer.user_id == user.id).first()
    if not customer:
        session.close()
        return []
    items = session.query(ServiceRequest).filter(ServiceRequest.customer_id == customer.id).order_by(
        ServiceRequest.created_at.desc()
    ).all()
    output = [serialize_request(session, item) for item in items]
    for item in output:
        item.pop("customer_phone", None)
        item.pop("address", None)
        item.pop("customer_name", None)
        item.pop("craftsman_name", None)
    session.close()
    return output


@app.get("/api/craftsmen/{craftsman_id}/requests")
def craftsman_requests(craftsman_id: int):
    session = db()
    craftsman = session.get(Craftsman, craftsman_id)
    if not craftsman or not craftsman.approved:
        session.close()
        raise HTTPException(403, "الصنايعي غير معتمد")
    items = session.query(ServiceRequest).filter(
        ServiceRequest.assigned_craftsman_id == craftsman_id
    ).order_by(ServiceRequest.created_at.desc()).all()
    output = []
    for item in items:
        data = serialize_request(session, item)
        data.pop("customer_phone", None)
        data.pop("address", None)
        data.pop("craftsman_name", None)
        output.append(data)
    session.close()
    return output
