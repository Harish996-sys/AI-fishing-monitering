"""Create minimal placeholder PNG icons for the extension."""
import base64
from pathlib import Path

# Smallest valid 1x1 transparent PNG (Chrome will scale it)
MINI_PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVQYV2NgYAAAAAMAAWgmWQ0AAAAASUVORK5CYII="

def main():
    icons_dir = Path(__file__).parent / "icons"
    icons_dir.mkdir(exist_ok=True)
    data = base64.b64decode(MINI_PNG)
    (icons_dir / "icon16.png").write_bytes(data)
    (icons_dir / "icon48.png").write_bytes(data)
    print("Icons created in", icons_dir)

if __name__ == "__main__":
    main()
