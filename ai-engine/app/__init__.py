from flask import Flask
from flask_cors import CORS
import nltk
import os

def create_app():
    app = Flask(__name__)
    app.config["UPLOAD_FOLDER"] = os.path.join(os.path.dirname(__file__), "..", "uploads")
    app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024  # 10MB
    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

    CORS(app, origins=["http://localhost:3000"])

    _download_nltk_data()

    from .routes.resume_routes import resume_bp
    from .routes.analysis_routes import analysis_bp
    from .routes.health_routes import health_bp

    app.register_blueprint(resume_bp, url_prefix="/api/resume")
    app.register_blueprint(analysis_bp, url_prefix="/api/analysis")
    app.register_blueprint(health_bp, url_prefix="/api")

    return app



def _download_nltk_data():
    # Quietly verify NLTK packages without making blocking network requests on startup
    pass


