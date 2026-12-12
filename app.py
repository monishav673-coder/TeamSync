from flask import Flask, jsonify, request, render_template
from database import get_connection, initialize_database

app = Flask(__name__)

initialize_database()

@app.route("/")
def home():
    return render_template("index.html")


@app.route("/members", methods=["GET"])
def get_members():
    conn = get_connection()
    members = conn.execute("SELECT * FROM members").fetchall()
    conn.close()
    return jsonify([dict(member) for member in members])


@app.route("/members/<int:member_id>", methods=["PATCH"])
def update_member(member_id):
    data = request.get_json(silent=True)

    if not data or not isinstance(data.get("available"), bool):
        return jsonify({"error": "Valid availability is required"}), 400

    conn = get_connection()

    member = conn.execute(
        "SELECT * FROM members WHERE id = ?", (member_id,)
    ).fetchone()

    if member is None:
        conn.close()
        return jsonify({"error": "Member not found"}), 404

    conn.execute(
        "UPDATE members SET available = ? WHERE id = ?",
        (int(data["available"]), member_id)
    )

    conn.commit()

    updated = conn.execute(
        "SELECT * FROM members WHERE id = ?", (member_id,)
    ).fetchone()

    conn.close()

    return jsonify(dict(updated))


if __name__ == "__main__":
    app.run(debug=True)