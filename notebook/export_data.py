import csv
import getpass
import psycopg

connection_string = getpass.getpass("Enter database connection string: ")

with psycopg.connect(connection_string) as conn:
    with conn.cursor() as cur:
        cur.execute("""
            SELECT *
            FROM collector_samples
            ORDER BY created_at
        """)

        columns = [column.name for column in cur.description]

        with open("gesture_data.csv", "w", newline="", encoding="utf-8-sig") as file:
            writer = csv.writer(file)
            writer.writerow(columns)

            while rows := cur.fetchmany(1000):
                writer.writerows(rows)

print("CSV exported successfully!")