import os, re, secrets, sqlite3
from contextlib import contextmanager
from flask import Flask, request, jsonify, redirect, send_from_directory, session
from werkzeug.security import generate_password_hash, check_password_hash

BASE = os.path.dirname(os.path.abspath(__file__))
PUBLIC_DIR = os.path.join(BASE, "public")
DB_URL = os.environ.get("DATABASE_URL") or os.environ.get("POSTGRES_URL")
ON_VERCEL = bool(os.environ.get("VERCEL"))
DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

if ON_VERCEL and not (DB_URL and os.environ.get("SECRET_KEY")):
    raise RuntimeError("Vercel mein DATABASE_URL aur SECRET_KEY set karein")

@contextmanager
def db():
    """Online: Postgres. Apne computer par: SQLite file."""
    if DB_URL:
        import psycopg
        conn, mark = psycopg.connect(DB_URL, prepare_threshold=None), "%s"
    else:
        conn, mark = sqlite3.connect(os.path.join(BASE, "office.db"), timeout=15), "?"
    cur = conn.cursor()

    def run(sql, args=(), many=False):
        (cur.executemany if many else cur.execute)(sql.replace("?", mark), args)
        return cur

    try:
        yield run
        conn.commit()
    finally:
        conn.close()

with db() as q:
    q("CREATE TABLE IF NOT EXISTS admin(id INTEGER PRIMARY KEY, name TEXT, hash TEXT)")
    q("CREATE TABLE IF NOT EXISTS entry(date TEXT, client TEXT, forms DOUBLE PRECISION, collected DOUBLE PRECISION, PRIMARY KEY(date, client))")
    if not q("SELECT 1 FROM admin").fetchone():
        first = os.environ.get("ADMIN_PASSWORD") or (None if ON_VERCEL else "Anas007")
        if not first:
            raise RuntimeError("Vercel mein ADMIN_PASSWORD set karein")
        q("INSERT INTO admin VALUES(1, 'Anas', ?) ON CONFLICT(id) DO NOTHING", (generate_password_hash(first),))

app = Flask(__name__, static_folder=None)
app.secret_key = os.environ.get("SECRET_KEY") or secrets.token_hex(32)
app.config.update(SESSION_COOKIE_SAMESITE="Lax", SESSION_COOKIE_SECURE=ON_VERCEL,
                  PERMANENT_SESSION_LIFETIME=60 * 60 * 24 * 30)

def user():
    with db() as q:
        return q("SELECT name, hash FROM admin WHERE id=1").fetchone()

def body():
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}

@app.before_request
def guard():
    if request.path.startswith("/api/") and request.path != "/api/login":
        # a password change signs out every other browser
        if session.get("h") != user()[1]:
            return jsonify(ok=False, message="Login required"), 401

@app.after_request
def no_cache(resp):
    resp.headers["Cache-Control"] = "no-store"
    return resp

@app.get("/")
def home():
    return redirect("/index.html")

# Vercel public/ ko khud serve karta hai; ye route apne computer ke liye hai
@app.get("/<name>")
def files(name):
    return send_from_directory(PUBLIC_DIR, name)

@app.post("/api/login")
def login():
    name, hashed = user()
    d = body()
    if str(d.get("username", "")).lower() != name.lower() or not check_password_hash(hashed, str(d.get("password", ""))):
        return jsonify(ok=False, message="Invalid username or password."), 401
    session.permanent = True
    session["h"] = hashed
    return jsonify(ok=True, user=name)

@app.post("/api/logout")
def logout():
    session.clear()
    return jsonify(ok=True)

@app.post("/api/password")
def password():
    d = body()
    new = str(d.get("newPassword", ""))
    if not check_password_hash(user()[1], str(d.get("currentPassword", ""))):
        return jsonify(ok=False, message="Current password galat hai."), 400
    if len(new) < 8:
        return jsonify(ok=False, message="Naya password kam az kam 8 characters ka rakhein."), 400
    hashed = generate_password_hash(new)
    with db() as q:
        q("UPDATE admin SET hash=? WHERE id=1", (hashed,))
    session["h"] = hashed
    return jsonify(ok=True, message="Password successfully update ho gaya!")

@app.get("/api/records")
def get_records():
    out = {}
    num = lambda v: int(v) if v == int(v) else v
    with db() as q:
        for date, client, forms, col in q("SELECT date, client, forms, collected FROM entry").fetchall():
            out.setdefault(date, {})[client] = {"forms": num(forms), "collected": num(col)}
    return jsonify(ok=True, records=out)

@app.post("/api/records")
def save_records():
    rows = []
    try:
        for date, day in body()["changes"].items():
            if DATE.match(date):
                for client, r in day.items():
                    rows.append((date, client[:80], max(0.0, float(r.get("forms") or 0)), max(0.0, float(r.get("collected") or 0))))
    except (KeyError, AttributeError, TypeError, ValueError):
        return jsonify(ok=False, message="Invalid data"), 400
    if rows:
        with db() as q:
            q("INSERT INTO entry VALUES(?,?,?,?) ON CONFLICT(date, client) "
              "DO UPDATE SET forms=excluded.forms, collected=excluded.collected", rows, many=True)
    return jsonify(ok=True)

@app.delete("/api/records/<date>")
def delete_date(date):
    with db() as q:
        q("DELETE FROM entry WHERE date=?", (date,))
    return jsonify(ok=True)

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5050)
