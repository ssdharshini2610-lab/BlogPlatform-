
import os
import sqlite3
from pathlib import Path

from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_jwt_extended import (
    JWTManager,
    create_access_token,
    jwt_required,
    get_jwt_identity
)
from werkzeug.security import generate_password_hash, check_password_hash


# --------------------------------------------------
# APP CONFIGURATION
# --------------------------------------------------

app = Flask(__name__)

app.config["JWT_SECRET_KEY"] = os.environ.get(
    "JWT_SECRET_KEY",
    "local-development-secret-change-before-deployment"
)

app.config["JWT_ACCESS_TOKEN_EXPIRES"] = False


# CORS CONFIGURATION
allowed_origins = os.environ.get(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173"
).split(",")

CORS(
    app,
    resources={
        r"/api/*": {
            "origins": [
                origin.strip()
                for origin in allowed_origins
                if origin.strip()
            ]
        }
    }
)

jwt = JWTManager(app)


# --------------------------------------------------
# DATABASE CONFIGURATION
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent

DATABASE = Path(
    os.environ.get(
        "DATABASE_PATH",
        str(BASE_DIR / "blog.db")
    )
)

DATABASE.parent.mkdir(parents=True, exist_ok=True)


CATEGORIES = [
    "Technology",
    "Lifestyle",
    "Education",
    "Travel",
    "Personal",
    "Business",
    "General"
]


def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


# --------------------------------------------------
# DATABASE INITIALIZATION
# --------------------------------------------------

def init_db():

    conn = get_db()

    conn.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS posts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            content TEXT NOT NULL,
            user_id INTEGER NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id)
                REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            content TEXT NOT NULL,
            post_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (post_id)
                REFERENCES posts(id) ON DELETE CASCADE,
            FOREIGN KEY (user_id)
                REFERENCES users(id) ON DELETE CASCADE
        );
    """)

    # Migrate existing database
    columns = [
        row["name"]
        for row in conn.execute(
            "PRAGMA table_info(posts)"
        ).fetchall()
    ]

    if "category" not in columns:
        conn.execute("""
            ALTER TABLE posts
            ADD COLUMN category TEXT NOT NULL DEFAULT 'General'
        """)

    conn.commit()
    conn.close()


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.route("/api/health", methods=["GET"])
def health():

    return jsonify({
        "status": "success",
        "message": "Blog Platform Backend is running!"
    }), 200


# --------------------------------------------------
# USER REGISTRATION
# --------------------------------------------------

@app.route("/api/register", methods=["POST"])
def register():

    data = request.get_json(silent=True) or {}

    username = (data.get("username") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not username or not email or not password:
        return jsonify({
            "message": "All fields are required"
        }), 400

    if len(password) < 6:
        return jsonify({
            "message": "Password must contain at least 6 characters"
        }), 400

    conn = get_db()

    try:

        hashed_password = generate_password_hash(password)

        cursor = conn.execute(
            """
            INSERT INTO users (username, email, password)
            VALUES (?, ?, ?)
            """,
            (username, email, hashed_password)
        )

        conn.commit()

        return jsonify({
            "message": "Registration successful",
            "user_id": cursor.lastrowid
        }), 201

    except sqlite3.IntegrityError:

        return jsonify({
            "message": "Email already registered"
        }), 409

    finally:
        conn.close()


# --------------------------------------------------
# USER LOGIN
# --------------------------------------------------

@app.route("/api/login", methods=["POST"])
def login():

    data = request.get_json(silent=True) or {}

    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({
            "message": "Email and password are required"
        }), 400

    conn = get_db()

    user = conn.execute(
        "SELECT * FROM users WHERE email = ?",
        (email,)
    ).fetchone()

    conn.close()

    if not user or not check_password_hash(
        user["password"], password
    ):
        return jsonify({
            "message": "Invalid email or password"
        }), 401

    token = create_access_token(
        identity=str(user["id"])
    )

    return jsonify({
        "message": "Login successful",
        "access_token": token,
        "user": {
            "id": user["id"],
            "username": user["username"],
            "email": user["email"]
        }
    }), 200


# --------------------------------------------------
# GET ALL BLOG POSTS
# --------------------------------------------------

@app.route("/api/posts", methods=["GET"])
def get_posts():

    conn = get_db()

    posts = conn.execute("""
        SELECT
            posts.id,
            posts.title,
            posts.content,
            posts.category,
            posts.user_id,
            users.username,
            posts.created_at,
            posts.updated_at,
            (
                SELECT COUNT(*)
                FROM comments
                WHERE comments.post_id = posts.id
            ) AS comment_count
        FROM posts
        JOIN users ON posts.user_id = users.id
        ORDER BY posts.created_at DESC
    """).fetchall()

    conn.close()

    return jsonify([
        dict(post) for post in posts
    ]), 200


# --------------------------------------------------
# CREATE BLOG POST
# --------------------------------------------------

@app.route("/api/posts", methods=["POST"])
@jwt_required()
def create_post():

    data = request.get_json(silent=True) or {}

    title = (data.get("title") or "").strip()
    content = (data.get("content") or "").strip()
    category = (data.get("category") or "General").strip()

    user_id = int(get_jwt_identity())

    if not title or not content:
        return jsonify({
            "message": "Title and content are required"
        }), 400

    if category not in CATEGORIES:
        return jsonify({
            "message": "Invalid category"
        }), 400

    conn = get_db()

    cursor = conn.execute(
        """
        INSERT INTO posts (title, content, category, user_id)
        VALUES (?, ?, ?, ?)
        """,
        (title, content, category, user_id)
    )

    conn.commit()

    post_id = cursor.lastrowid

    conn.close()

    return jsonify({
        "message": "Post created successfully",
        "post_id": post_id,
        "category": category
    }), 201


# --------------------------------------------------
# EDIT BLOG POST
# --------------------------------------------------

@app.route("/api/posts/<int:post_id>", methods=["PUT"])
@jwt_required()
def update_post(post_id):

    data = request.get_json(silent=True) or {}

    title = (data.get("title") or "").strip()
    content = (data.get("content") or "").strip()

    user_id = int(get_jwt_identity())

    if not title or not content:
        return jsonify({
            "message": "Title and content are required"
        }), 400

    conn = get_db()

    post = conn.execute(
        "SELECT * FROM posts WHERE id = ?",
        (post_id,)
    ).fetchone()

    if not post:
        conn.close()

        return jsonify({
            "message": "Post not found"
        }), 404

    if post["user_id"] != user_id:
        conn.close()

        return jsonify({
            "message": "You cannot edit this post"
        }), 403

    category = (
        data.get("category") or post["category"] or "General"
    ).strip()

    if category not in CATEGORIES:
        conn.close()

        return jsonify({
            "message": "Invalid category"
        }), 400

    conn.execute("""
        UPDATE posts
        SET title = ?,
            content = ?,
            category = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
    """, (title, content, category, post_id))

    conn.commit()
    conn.close()

    return jsonify({
        "message": "Post updated successfully"
    }), 200


# --------------------------------------------------
# DELETE BLOG POST
# --------------------------------------------------

@app.route("/api/posts/<int:post_id>", methods=["DELETE"])
@jwt_required()
def delete_post(post_id):

    user_id = int(get_jwt_identity())

    conn = get_db()

    post = conn.execute(
        "SELECT * FROM posts WHERE id = ?",
        (post_id,)
    ).fetchone()

    if not post:
        conn.close()

        return jsonify({
            "message": "Post not found"
        }), 404

    if post["user_id"] != user_id:
        conn.close()

        return jsonify({
            "message": "You cannot delete this post"
        }), 403

    conn.execute(
        "DELETE FROM posts WHERE id = ?",
        (post_id,)
    )

    conn.commit()
    conn.close()

    return jsonify({
        "message": "Post deleted successfully"
    }), 200


# --------------------------------------------------
# GET COMMENTS FOR A POST
# --------------------------------------------------

@app.route("/api/posts/<int:post_id>/comments", methods=["GET"])
def get_comments(post_id):

    conn = get_db()

    post = conn.execute(
        "SELECT id FROM posts WHERE id = ?",
        (post_id,)
    ).fetchone()

    if not post:
        conn.close()

        return jsonify({
            "message": "Post not found"
        }), 404

    comments = conn.execute("""
        SELECT
            comments.id,
            comments.content,
            comments.user_id,
            users.username,
            comments.created_at
        FROM comments
        JOIN users ON comments.user_id = users.id
        WHERE comments.post_id = ?
        ORDER BY comments.created_at ASC
    """, (post_id,)).fetchall()

    conn.close()

    return jsonify([
        dict(comment) for comment in comments
    ]), 200


# --------------------------------------------------
# ADD COMMENT
# --------------------------------------------------

@app.route("/api/posts/<int:post_id>/comments", methods=["POST"])
@jwt_required()
def add_comment(post_id):

    data = request.get_json(silent=True) or {}

    content = (data.get("content") or "").strip()
    user_id = int(get_jwt_identity())

    if not content:
        return jsonify({
            "message": "Comment cannot be empty"
        }), 400

    conn = get_db()

    post = conn.execute(
        "SELECT id FROM posts WHERE id = ?",
        (post_id,)
    ).fetchone()

    if not post:
        conn.close()

        return jsonify({
            "message": "Post not found"
        }), 404

    cursor = conn.execute(
        """
        INSERT INTO comments (content, post_id, user_id)
        VALUES (?, ?, ?)
        """,
        (content, post_id, user_id)
    )

    conn.commit()

    comment_id = cursor.lastrowid

    conn.close()

    return jsonify({
        "message": "Comment added successfully",
        "comment_id": comment_id
    }), 201


# --------------------------------------------------
# INITIALIZE DATABASE
# --------------------------------------------------

init_db()


# --------------------------------------------------
# START LOCAL DEVELOPMENT SERVER
# --------------------------------------------------

if __name__ == "__main__":

    print("Blog Platform Backend is running!")

    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 5000)),
        debug=False
    )
