import os
import sys
import uuid
import tempfile
from flask import (Flask, render_template, request, jsonify,
                   redirect, url_for, abort, session, send_from_directory)
from supabase import create_client, Client
from dotenv import load_dotenv
from werkzeug.utils import secure_filename

load_dotenv()

app = Flask(__name__,
            static_folder=os.path.join(os.path.dirname(__file__), "static"),
            static_url_path="/static")
app.secret_key = os.environ.get("SECRET_KEY", "super-secret-key-subhan734")

# ─── Config ────────────────────────────────────────────────────────────────────
SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY", "")

ADMIN_PASSWORD = "subhan734"

# Use /tmp/uploads on Vercel (read-only fs elsewhere); static/uploads locally
ON_VERCEL = os.environ.get("VERCEL") == "1"
if ON_VERCEL:
    UPLOAD_FOLDER = os.path.join(tempfile.gettempdir(), "uploads")
else:
    UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), "static", "uploads")

os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Allowed file extensions for download files
ALLOWED_EXTENSIONS = {
    "exe", "zip", "rar", "7z", "tar", "gz",
    "pdf", "apk", "msi", "dmg", "deb", "pkg", "jar"
}

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER
app.config["MAX_CONTENT_LENGTH"] = 200 * 1024 * 1024   # 200 MB limit


def allowed_file(filename: str) -> bool:
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


# ─── Fallback dummy data ───────────────────────────────────────────────────────
DUMMY_PROJECTS = [
    {
        "id": 1,
        "title": "AI Assistant",
        "description": "Smart AI assistant for tasks.",
        "tech": "Python, JavaScript",
        "github": "https://github.com",
        "live": "https://placeholder.com",
        "download": "",
        "icon": "fa-microchip"
    }
]

# ─── Supabase helper ───────────────────────────────────────────────────────────
def get_supabase() -> Client:
    if (SUPABASE_URL and SUPABASE_URL.startswith("http")
            and SUPABASE_KEY and SUPABASE_KEY != "your-supabase-anon-key"):
        try:
            return create_client(SUPABASE_URL, SUPABASE_KEY)
        except Exception as e:
            print("Failed to initialize Supabase:", e)
            return None
    return None


def fetch_projects():
    """Fetch projects from Supabase or fall back to dummy data."""
    supabase = get_supabase()
    if supabase:
        try:
            response = supabase.table('projects').select('*').execute()
            projects = response.data
            # Ensure every row has a 'download' key so templates never crash
            # (handles tables that don't have the column yet)
            for p in projects:
                p.setdefault('download', '')
            return projects
        except Exception as e:
            print("Supabase error:", e)
    return DUMMY_PROJECTS


def is_admin():
    """Check if the current session is authenticated as admin."""
    return session.get("admin_authenticated") is True


# ─── Public routes ─────────────────────────────────────────────────────────────
@app.route('/')
def index():
    projects = fetch_projects()
    return render_template('index.html', projects=projects)


# ─── File download route ───────────────────────────────────────────────────────
@app.route('/download/<path:filename>')
def download_file(filename):
    """
    Serve an uploaded file directly for download.
    URL: /download/<saved_filename>
    """
    # Security: only serve files inside the uploads folder
    safe_name = secure_filename(filename)
    file_path = os.path.join(UPLOAD_FOLDER, safe_name)
    if not os.path.isfile(file_path):
        abort(404)
    return send_from_directory(
        UPLOAD_FOLDER,
        safe_name,
        as_attachment=True   # forces browser to download, not open
    )


# ─── Admin access gate ─────────────────────────────────────────────────────────
@app.route('/admin')
def admin_gate():
    """Direct access to /admin is blocked (403)."""
    abort(403)


@app.route('/admin/access/pass(<password>)')
def admin_access(password):
    """Secret URL that unlocks the admin panel for this session."""
    if password == ADMIN_PASSWORD:
        session["admin_authenticated"] = True
        return redirect(url_for('admin_panel'))
    abort(404)


@app.route('/admin/panel', methods=['GET'])
def admin_panel():
    if not is_admin():
        abort(403)
    projects = fetch_projects()
    return render_template('admin.html', projects=projects)


# ─── Admin API routes ──────────────────────────────────────────────────────────
@app.route('/api/project', methods=['POST'])
def add_project():
    if not is_admin():
        return jsonify({"error": "Unauthorized"}), 403

    supabase = get_supabase()
    if not supabase:
        return jsonify({
            "error": "Supabase not configured",
            "url_set": bool(SUPABASE_URL),
            "key_set": bool(SUPABASE_KEY),
            "hint": "Set SUPABASE_URL & SUPABASE_KEY in Vercel env vars, then redeploy."
        }), 500

    # ── Handle file upload ──────────────────────────────────────────────────
    download_value = ""
    uploaded_file = request.files.get("download_file")

    if uploaded_file and uploaded_file.filename:
        if not allowed_file(uploaded_file.filename):
            return jsonify({
                "error": f"File type not allowed. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}"
            }), 400

        # Build a unique filename to avoid collisions
        ext = uploaded_file.filename.rsplit(".", 1)[1].lower()
        unique_name = f"{uuid.uuid4().hex}.{ext}"
        save_path = os.path.join(UPLOAD_FOLDER, unique_name)
        uploaded_file.save(save_path)

        # Store the internal download URL (served by /download/<name>)
        download_value = url_for('download_file', filename=unique_name)
    else:
        # Fall back to optional external URL entered by admin
        download_value = request.form.get("download_url", "").strip()

    data = {
        "title":       request.form.get("title"),
        "description": request.form.get("description"),
        "tech":        request.form.get("tech"),
        "github":      request.form.get("github", ""),
        "live":        request.form.get("live", ""),
        "download":    download_value,
        "icon":        request.form.get("icon", "fa-globe")
    }

    try:
        # Primary attempt — requires the 'download' column to exist
        supabase.table('projects').insert(data).execute()
    except Exception as insert_err:
        err_msg = str(insert_err)
        if "download" in err_msg and "column" in err_msg.lower():
            # Column not yet added to Supabase — insert without it
            # FIX: Run this SQL in Supabase SQL Editor:
            #   ALTER TABLE projects ADD COLUMN IF NOT EXISTS download TEXT DEFAULT '';
            print("WARNING: 'download' column missing in Supabase. "
                  "Add it with: ALTER TABLE projects ADD COLUMN IF NOT EXISTS download TEXT DEFAULT '';")
            data_no_dl = {k: v for k, v in data.items() if k != "download"}
            supabase.table('projects').insert(data_no_dl).execute()
        else:
            raise   # re-raise unexpected errors

    return redirect(url_for('admin_panel'))


@app.route('/api/project/delete/<int:project_id>', methods=['POST'])
def delete_project(project_id):
    if not is_admin():
        return jsonify({"error": "Unauthorized"}), 403

    supabase = get_supabase()
    if not supabase:
        return jsonify({
            "error": "Supabase not configured",
            "url_set": bool(SUPABASE_URL),
            "key_set": bool(SUPABASE_KEY)
        }), 500

    # Optionally delete the uploaded file if it's a local one
    try:
        response = supabase.table('projects').select('download').eq('id', project_id).execute()
        if response.data:
            dl = response.data[0].get("download", "")
            # Local downloads start with /download/
            if dl and dl.startswith("/download/"):
                fname = dl.split("/download/", 1)[1]
                local_path = os.path.join(UPLOAD_FOLDER, secure_filename(fname))
                if os.path.isfile(local_path):
                    os.remove(local_path)
    except Exception as e:
        print("Warning: could not remove upload file:", e)

    supabase.table('projects').delete().eq('id', project_id).execute()
    return redirect(url_for('admin_panel'))


@app.route('/admin/logout')
def admin_logout():
    session.pop("admin_authenticated", None)
    return redirect(url_for('index'))


# ─── Debug route ─────────────────────────────────────────────────────────────
@app.route('/api/debug')
def debug():
    return jsonify({
        "supabase_url_set": bool(SUPABASE_URL),
        "supabase_key_set": bool(SUPABASE_KEY),
        "on_vercel": ON_VERCEL,
        "url_prefix": SUPABASE_URL[:20] + "..." if SUPABASE_URL else None
    })


# ─── Custom error pages ────────────────────────────────────────────────────────
@app.errorhandler(403)
def forbidden(e):
    return render_template('403.html'), 403


@app.errorhandler(404)
def not_found(e):
    return render_template('404.html'), 404


# ─── Vercel serverless handler ─────────────────────────────────────────────────
# Vercel's Python runtime imports 'app' as the WSGI callable.
# The Flask 'app' above is already that. Nothing else needed.


if __name__ == '__main__':
    app.run(debug=True, port=5000)
