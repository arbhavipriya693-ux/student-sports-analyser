from flask import Flask, request, jsonify
from flask_cors import CORS
from config import SUPABASE_URL, SUPABASE_KEY

# Initialize Flask App
app = Flask(__name__)
CORS(app)  # Enable Cross-Origin Resource Sharing for all origins

# Initialize Supabase client
supabase = None
is_supabase_configured = (
    SUPABASE_URL 
    and SUPABASE_URL != "paste-your-url-here" 
    and SUPABASE_KEY 
    and SUPABASE_KEY != "paste-your-anon-key-here"
)

if is_supabase_configured:
    try:
        from supabase import create_client, Client
        supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
        print("✓ Connected to Supabase successfully!")
    except Exception as e:
        print(f"⚠ Warning: Could not connect to Supabase: {e}")
else:
    print("ℹ Supabase credentials are placeholder values. Configure config.py with your Supabase URL and Key.")


def get_db_client():
    if not supabase:
        return None
    return supabase


# -------------------------------------------------------------
# 1. POST /api/student/register
# Real STUDENTS columns: id, college_id, student_name, email, password, course
# -------------------------------------------------------------
@app.route("/api/student/register", methods=["POST"])
def student_register():
    db = get_db_client()
    if not db:
        return jsonify({"success": False, "error": "Database client is not configured. Please set SUPABASE_URL and SUPABASE_KEY in config.py"}), 500

    data = request.get_json() or {}
    
    # Map name -> student_name
    student_name = data.get("student_name") or data.get("name")
    email = data.get("email")
    password = data.get("password")
    
    # Map department/year -> course
    course = data.get("course")
    if not course:
        dept = str(data.get("department", "")).strip()
        yr = str(data.get("year", "")).strip()
        if dept and yr:
            course = f"{dept} - {yr}"
        elif dept:
            course = dept
        elif yr:
            course = yr
        else:
            course = ""

    # college_id is required; default to 1 if sent from frontend registration form omitting it
    college_id = data.get("college_id")
    if college_id is None or college_id == "":
        if "department" in data or "year" in data or "name" in data:
            college_id = 1

    if not student_name or not email or not password or college_id is None:
        return jsonify({
            "success": False, 
            "error": "name, email, password, and college_id are required"
        }), 400

    try:
        college_id = int(college_id)
    except (ValueError, TypeError):
        return jsonify({"success": False, "error": "college_id must be a valid integer"}), 400

    try:
        # Check if email is already registered in students
        existing = db.table("students").select("id").eq("email", email).execute()
        if existing.data and len(existing.data) > 0:
            return jsonify({"success": False, "error": "Email is already registered"}), 409

        # Insert only the valid database columns
        new_student = {
            "college_id": college_id,
            "student_name": student_name,
            "email": email,
            "password": password,
            "course": course
        }
        res = db.table("students").insert(new_student).execute()
        student = res.data[0] if res.data else new_student
        
        # Never expose password in response
        safe_student = {k: v for k, v in student.items() if k != "password"}
        if "name" not in safe_student:
            safe_student["name"] = safe_student.get("student_name")

        return jsonify({
            "success": True,
            "message": "Student registered successfully",
            "student": safe_student
        }), 201
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


# -------------------------------------------------------------
# 2. POST /api/student/login
# Query STUDENTS table using email and password
# -------------------------------------------------------------
@app.route("/api/student/login", methods=["POST"])
def student_login():
    db = get_db_client()
    if not db:
        return jsonify({"success": False, "error": "Database client is not configured"}), 500

    data = request.get_json() or {}
    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return jsonify({"success": False, "error": "Email and password are required"}), 400

    try:
        res = db.table("students").select("*").eq("email", email).eq("password", password).execute()
        if res.data and len(res.data) > 0:
            student = res.data[0]
            # Exclude password from response
            safe_student = {k: v for k, v in student.items() if k != "password"}
            if "name" not in safe_student and "student_name" in safe_student:
                safe_student["name"] = safe_student["student_name"]
            return jsonify({
                "success": True,
                "message": "Student login successful",
                "student": safe_student
            }), 200
        else:
            return jsonify({"success": False, "error": "Invalid student email or password"}), 401
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


# -------------------------------------------------------------
# 3. POST /api/college/login
# Query COLLEGES table using email and password (college_name column)
# -------------------------------------------------------------
@app.route("/api/college/login", methods=["POST"])
def college_login():
    db = get_db_client()
    if not db:
        return jsonify({"success": False, "error": "Database client is not configured"}), 500

    data = request.get_json() or {}
    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return jsonify({"success": False, "error": "Email and password are required"}), 400

    try:
        res = db.table("colleges").select("*").eq("email", email).eq("password", password).execute()
        if res.data and len(res.data) > 0:
            college = res.data[0]
            # Exclude password from response; uses college_name
            safe_college = {k: v for k, v in college.items() if k != "password"}
            if "name" not in safe_college and "college_name" in safe_college:
                safe_college["name"] = safe_college["college_name"]
            return jsonify({
                "success": True,
                "message": "College login successful",
                "college": safe_college
            }), 200
        else:
            return jsonify({"success": False, "error": "Invalid college credentials"}), 401
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


# -------------------------------------------------------------
# 4. POST /api/admin/login
# Fixed admin login (no database ADMIN table needed)
# -------------------------------------------------------------
@app.route("/api/admin/login", methods=["POST"])
def admin_login():
    data = request.get_json() or {}
    email = data.get("email")
    password = data.get("password")

    if email == "admin@gmail.com" and password == "admin123":
        return jsonify({
            "success": True,
            "message": "Admin login successful",
            "admin": {
                "id": 1,
                "email": "admin@gmail.com",
                "role": "Administrator",
                "name": "Sports Admin"
            }
        }), 200
    else:
        return jsonify({"success": False, "error": "Invalid admin credentials"}), 401


# -------------------------------------------------------------
# 5. POST /api/sports/add
# Real SPORTS columns: id, student_id (BIGINT), sport_name, skill_level, achievements
# -------------------------------------------------------------
@app.route("/api/sports/add", methods=["POST"])
def add_sport():
    db = get_db_client()
    if not db:
        return jsonify({"success": False, "error": "Database client is not configured"}), 500

    data = request.get_json() or {}
    raw_student_id = data.get("student_id")
    sport_name = data.get("sport_name")
    skill_level = data.get("skill_level")
    achievements = data.get("achievements", "")

    if raw_student_id is None or not sport_name or not skill_level:
        return jsonify({
            "success": False, 
            "error": "student_id, sport_name, and skill_level are required"
        }), 400

    try:
        student_id = int(raw_student_id)
    except (ValueError, TypeError):
        return jsonify({"success": False, "error": "student_id must be a valid integer"}), 400

    # Insert only valid database columns
    sport_entry = {
        "student_id": student_id,
        "sport_name": sport_name,
        "skill_level": skill_level,
        "achievements": achievements
    }

    try:
        res = db.table("sports").insert(sport_entry).execute()
        entry = res.data[0] if res.data else sport_entry
        return jsonify({
            "success": True,
            "message": "Sport profile added successfully",
            "sport": entry
        }), 201
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


# -------------------------------------------------------------
# 6. GET /api/students
# Fetch from STUDENTS and SPORTS, match using integer student_id
# -------------------------------------------------------------
@app.route("/api/students", methods=["GET"])
def get_students():
    db = get_db_client()
    if not db:
        return jsonify({"success": False, "error": "Database client is not configured"}), 500

    try:
        students_res = db.table("students").select("*").execute()
        students = students_res.data or []

        sports_res = db.table("sports").select("*").execute()
        all_sports = sports_res.data or []

        # Group sports by student_id integer key
        sports_map = {}
        for sp in all_sports:
            sid = sp.get("student_id")
            if sid is not None:
                try:
                    s_key = int(sid)
                    if s_key not in sports_map:
                        sports_map[s_key] = []
                    sports_map[s_key].append(sp)
                except (ValueError, TypeError):
                    pass

        results = []
        for st in students:
            # Never return passwords
            safe_student = {k: v for k, v in st.items() if k != "password"}

            # Map student_name to name for frontend compatibility
            s_name = st.get("student_name", "")
            safe_student["student_name"] = s_name
            safe_student["name"] = s_name

            # Map course to department for frontend compatibility
            safe_student["course"] = st.get("course", "")
            safe_student["department"] = st.get("course", "")

            st_id = st.get("id")
            try:
                st_key = int(st_id) if st_id is not None else None
            except (ValueError, TypeError):
                st_key = None

            safe_student["sports"] = sports_map.get(st_key, [])
            results.append(safe_student)

        return jsonify({
            "success": True,
            "count": len(results),
            "students": results
        }), 200
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


# -------------------------------------------------------------
# 7. POST /api/teams/create
# Real TEAMS columns: id, college_id (BIGINT), student_id (BIGINT), sport_name, team_status, practice_time
# -------------------------------------------------------------
@app.route("/api/teams/create", methods=["POST"])
def create_team():
    db = get_db_client()
    if not db:
        return jsonify({"success": False, "error": "Database client is not configured"}), 500

    data = request.get_json() or {}
    raw_student_id = data.get("student_id")
    raw_college_id = data.get("college_id", 1)
    sport_name = data.get("sport_name")
    practice_time = data.get("practice_time")
    team_status = data.get("team_status", "Selected")

    if raw_student_id is None or not sport_name or not practice_time:
        return jsonify({
            "success": False,
            "error": "student_id, sport_name, and practice_time are required"
        }), 400

    try:
        student_id = int(raw_student_id)
    except (ValueError, TypeError):
        return jsonify({"success": False, "error": "student_id must be an integer"}), 400

    try:
        college_id = int(raw_college_id)
    except (ValueError, TypeError):
        return jsonify({"success": False, "error": "college_id must be an integer"}), 400

    # Insert only valid database columns
    team_entry = {
        "college_id": college_id,
        "student_id": student_id,
        "sport_name": sport_name,
        "team_status": team_status,
        "practice_time": practice_time
    }

    try:
        res = db.table("teams").insert(team_entry).execute()
        entry = res.data[0] if res.data else team_entry
        return jsonify({
            "success": True,
            "message": "Player selected and team roster updated successfully",
            "team": entry
        }), 201
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


# -------------------------------------------------------------
# 8. GET /api/student/myteam?student_id=
# Query TEAMS table by student_id integer
# -------------------------------------------------------------
@app.route("/api/student/myteam", methods=["GET"])
def get_my_team():
    db = get_db_client()
    if not db:
        return jsonify({"success": False, "error": "Database client is not configured"}), 500

    raw_student_id = request.args.get("student_id")
    if not raw_student_id:
        return jsonify({"success": False, "error": "student_id query parameter is required"}), 400

    try:
        student_id = int(raw_student_id)
    except (ValueError, TypeError):
        return jsonify({"success": False, "error": "student_id must be an integer"}), 400

    try:
        res = db.table("teams").select("*").eq("student_id", student_id).execute()
        return jsonify({
            "success": True,
            "student_id": student_id,
            "teams": res.data or []
        }), 200
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


# Health check / API status endpoint
@app.route("/", methods=["GET"])
def index():
    return jsonify({
        "status": "online",
        "service": "Student Sport Analyser System API",
        "supabase_configured": is_supabase_configured,
        "endpoints": [
            "POST /api/student/register",
            "POST /api/student/login",
            "POST /api/college/login",
            "POST /api/admin/login",
            "POST /api/sports/add",
            "GET /api/students",
            "POST /api/teams/create",
            "GET /api/student/myteam?student_id="
        ]
    })


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
