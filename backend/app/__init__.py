import os
from datetime import timedelta
from flask import Flask
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from dotenv import load_dotenv

load_dotenv()

db = SQLAlchemy()
jwt = JWTManager()


def create_app():
    app = Flask(__name__)
    app.config.update(
        SECRET_KEY=os.getenv("SECRET_KEY", "dev-secret"),
        JWT_SECRET_KEY=os.getenv("JWT_SECRET_KEY", "dev-jwt-secret"),
        JWT_ACCESS_TOKEN_EXPIRES=timedelta(days=1),
        SQLALCHEMY_DATABASE_URI=os.getenv("DATABASE_URL", "sqlite:///skillbridge_dev.db"),
        SQLALCHEMY_TRACK_MODIFICATIONS=False,
        MAX_CONTENT_LENGTH=5 * 1024 * 1024,
        UPLOAD_FOLDER=os.path.join(app.root_path, "uploads"),
    )
    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
    CORS(
        app,
        resources={
            r"/api/*": {"origins": os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")}
        },
    )
    db.init_app(app)
    jwt.init_app(app)
    from app import models
    from app.routes import api

    app.register_blueprint(api, url_prefix="/api")
    with app.app_context():
        db.create_all()
    return app
