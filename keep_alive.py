import subprocess
import time
import sys

def start_backend():
    print("Starting backend...")
    return subprocess.Popen(
        ["python", "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000"],
        cwd="c:/Users/Harish/Desktop/h1/backend"
    )

def start_frontend():
    print("Starting frontend...")
    return subprocess.Popen(
        ["npm.cmd", "run", "dev", "--", "--port", "5173"],
        cwd="c:/Users/Harish/Desktop/h1/phishing-monitor"
    )

if __name__ == "__main__":
    be = start_backend()
    fe = start_frontend()
    
    try:
        while True:
            if be.poll() is not None:
                print("Backend exited, restarting...")
                be = start_backend()
            if fe.poll() is not None:
                print("Frontend exited, restarting...")
                fe = start_frontend()
            time.sleep(5)
    except KeyboardInterrupt:
        be.terminate()
        fe.terminate()
