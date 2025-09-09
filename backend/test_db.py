# backend/test_db.py
from database import engine, SessionLocal
from models import Job, Base

# Create tables
Base.metadata.create_all(engine)

# Test connection
db = SessionLocal()
print("Database connection successful!")
db.close()