from foodapp.app.create import create_app
from foodapp.core.settings import create_default_settings

app = create_app(create_default_settings())
