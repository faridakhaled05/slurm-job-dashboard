
import random
import subprocess
import time
import os

users = ["user1", "user2", "user3", "user4"]
partitions = ["short", "long"]

short_jobs = [
    "python3 -c \"import numpy as np; a=np.random.rand(2000,2000); b=np.random.rand(2000,2000); np.dot(a,b)\" && sleep 120",
    "tar -czf /tmp/test_short.tar.gz /usr/bin && sleep 180",
    "for i in {1..50}; do convert -resize 256x256 /usr/share/icons/*/*.png /tmp/resized_$i.png; done && sleep 150"
]


long_jobs = [
    "python3 -c \"import numpy as np; a=np.random.rand(8000,8000); b=np.random.rand(8000,8000); np.dot(a,b)\"",
    "python3 -c \"import numpy as np; data=np.random.rand(10**8); np.sort(data)\"",
    "python3 - <<'EOF'\nimport numpy as np\nfrom sklearn.linear_model import LogisticRegression\nX = np.random.rand(200000, 50)\ny = np.random.randint(0, 2, 200000)\nmodel = LogisticRegression(max_iter=500)\nmodel.fit(X, y)\nEOF",
    "stress-ng --cpu 2 --timeout 45m"
]
def generate_submit(job_id):
    user = random.choice(users)
    job_name = f"{user}_job{job_id}"
    partition = random.choice(partitions)

    # Decide runtime limit based on partition
    if partition == "short":
        hours = 0
        minutes = random.randint(2, 30)
        command = random.choice(short_jobs)
    else:
        hours = random.randint(0, 2)
        minutes = random.randint(1, 59)
        total_minutes = hours * 60 + minutes
        if total_minutes > 120:
            hours, minutes = divmod(120, 60)
        command = random.choice(long_jobs)

    time_limit = f"0-{hours}:{minutes:02d}:00"
    cpus = random.randint(1, 2)
    memory = random.randint(128, 1800)

    total_limit = hours * 3600 + minutes * 60  # seconds

    # 80% jobs within time, 20% exceed
    if random.random() < 0.8:
        runtime = random.randint(30, total_limit)  # ensure >=30s
        status = "COMPLETED"
    else:
        runtime = random.randint(total_limit + 1, int(total_limit * 1.5))
        status = "TIMEOUT"

    # Add artificial delay before real work starts (to simulate queue wait)
    script_content = f"""#!/bin/bash
#SBATCH --job-name={job_name}
#SBATCH --partition={partition}
#SBATCH --time={time_limit}
#SBATCH --cpus-per-task={cpus}
#SBATCH --mem={memory}

#SBATCH --chdir=/tmp

# Simulate at least 30s pending/running delay
sleep 30

{command}

echo "Job finished with status: {status}"
"""

    script_path = f"/tmp/{job_name}.sh"
    with open(script_path, "w") as f:
        f.write(script_content)

    subprocess.run(["sudo", "-u", user, "sbatch", "--parsable", script_path])

# Example: submit 5 jobs with random delays
job_counter = 0
for _ in range(10):
    job_counter += 1
    generate_submit(job_counter)
    wait_time = random.randint(5, 10)
    print(f"Submitted job {job_counter}, waiting {wait_time}s...")
    time.sleep(wait_time)
