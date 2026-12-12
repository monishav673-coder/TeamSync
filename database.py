import sqlite3

DATABASE = "team.db"


def get_connection():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


def initialize_database():
    conn = get_connection()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS members (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            role TEXT NOT NULL,
            available BOOLEAN NOT NULL DEFAULT 0
        )
    """)

    count = conn.execute(
        "SELECT COUNT(*) FROM members"
    ).fetchone()[0]

    if count == 0:
        members = [
            ("Nanani", "Frontend Developer", 1),
            ("Deepika", "UI/UX Designer", 1),
            ("Pranithaashree", "Backend Developer", 1),
            ("Nithyashree Gunasekaran", "Project Coordinator", 1),
            ("Nilan", "Database Engineer", 1),
            ("Milan", "Software Developer", 1),
            ("Vicky", "Creative Developer", 1),
            ("Priya", "Quality Analyst", 1)
        ]

        conn.executemany("""
            INSERT INTO members (name, role, available)
            VALUES (?, ?, ?)
        """, members)

    conn.commit()
    conn.close()