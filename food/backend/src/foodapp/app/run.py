import sys

import uvicorn

if __name__ == "__main__":
    sys.argv.insert(1, "foodapp.app.app:app")
    sys.exit(uvicorn.main())
