import json

from foodapp.app.create import create_app
from foodapp.core.settings import Settings

if __name__ == "__main__":
    import sys

    args = sys.argv
    if len(args) != 2:
        path = "openapi.json"
    else:
        path = args[1]

    app = create_app(Settings(OPENAPI_MODE=True))
    with open(path, "w") as f:
        json.dump(app.openapi(), f, indent=2)
