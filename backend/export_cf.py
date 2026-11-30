import json
from datasets import load_dataset

QUOTAS = {"easy": 34, "medium": 33, "hard": 33}
counts = {"easy": 0, "medium": 0, "hard": 0}

def map_difficulty(rating):
    if rating <= 1100:
        return "easy"
    if rating <= 1500:
        return "medium"
    return "hard"

ds = load_dataset("open-r1/codeforces", "verifiable", split="train", streaming=True)
problems = []

for row in ds:
    rating = row.get("rating")
    if (
        row.get("input_mode") != "stdio"
        or row.get("generated_checker")
        or row.get("interaction_format")
        or not row.get("official_tests_complete")
        or not row.get("examples")
        or not row.get("official_tests")
        or len(row["official_tests"]) < 3
        or not rating
        or not row.get("title")
        or not row.get("description")
    ):
        continue

    diff = map_difficulty(int(rating))
    if counts[diff] >= QUOTAS[diff]:
        continue

    problems.append({
        "id": row.get("id"),
        "title": row["title"],
        "rating": int(rating),
        "difficulty": diff,
        "tags": row.get("tags", []),
        "time_limit": row.get("time_limit", 2),
        "memory_limit": row.get("memory_limit", 256),
        "description": row["description"],
        "input_format": row.get("input_format", ""),
        "output_format": row.get("output_format", ""),
        "note": row.get("note", ""),
        "examples": row["examples"],
        "official_tests": row["official_tests"][:15],
    })

    counts[diff] += 1
    print(f"Collected {len(problems)}/100 ({counts})")

    if len(problems) >= 100:
        break

with open("codeforces.json", "w", encoding="utf-8") as f:
    json.dump(problems, f, indent=2)

print("Saved 100 problems to codeforces.json")