import traceback
import sys

services = [
    "ats_service",
    "jd_parser_service",
    "parser_service",
    "pii_service",
    "recommendation_service",
    "semantic_service",
    "skill_database",
    "skill_service"
]

for s in services:
    print(f"Testing import app.services.{s}...")
    try:
        mod = __import__(f"app.services.{s}", fromlist=["*"])
        print(f"SUCCESS: app.services.{s}")
    except Exception as e:
        print(f"FAILED: app.services.{s}")
        traceback.print_exc()

print("\nTesting routes...")
routes = ["resume_routes", "analysis_routes", "health_routes"]
for r in routes:
    print(f"Testing import app.routes.{r}...")
    try:
        mod = __import__(f"app.routes.{r}", fromlist=["*"])
        print(f"SUCCESS: app.routes.{r}")
    except Exception as e:
        print(f"FAILED: app.routes.{r}")
        traceback.print_exc()

print("\nTesting create_app...")
try:
    from app import create_app
    app = create_app()
    print("SUCCESS: create_app()")
except Exception as e:
    print("FAILED: create_app()")
    traceback.print_exc()
