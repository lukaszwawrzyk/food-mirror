import base64
import binascii
from io import BytesIO

from foodapp.features.recipe_templates.domain import RawImageInput, RecipeTemplateImage
from foodapp.features.recipe_templates.exceptions import (
    InvalidRecipeTemplateImageError,
    InvalidRecipeTemplateImageTypeError,
    RecipeTemplateImageTooLargeError,
)
from PIL import Image, ImageOps, UnidentifiedImageError


class RecipeTemplateImageProcessor:
    MAX_BYTES = 10 * 1024 * 1024  # 10 MB
    THUMBNAIL_MAX_DIMENSION = 256
    FULL_MAX_DIMENSION = 1500
    JPEG_QUALITY = 85
    ALLOWED_MIME_TYPES = {
        "image/jpeg": "JPEG",
        "image/png": "PNG",
        "image/webp": "WEBP",
    }

    def process(self, image_input: RawImageInput) -> RecipeTemplateImage:
        """Process raw image input and create thumbnail + full size versions."""
        mime = image_input.mime_type.lower()
        if mime not in self.ALLOWED_MIME_TYPES:
            raise InvalidRecipeTemplateImageTypeError()

        binary = self._decode_base64(image_input.data_base64)
        if len(binary) > self.MAX_BYTES:
            raise RecipeTemplateImageTooLargeError()

        original_image = self._load_image(binary)

        # Process thumbnail (max 256px on larger dimension)
        thumbnail_image = ImageOps.contain(original_image, (self.THUMBNAIL_MAX_DIMENSION, self.THUMBNAIL_MAX_DIMENSION))
        thumbnail_bytes = self._convert_to_jpeg(thumbnail_image)
        thumbnail_base64 = base64.b64encode(thumbnail_bytes).decode("utf-8")

        # Process full size (max 1500px on larger dimension)
        full_image = ImageOps.contain(original_image, (self.FULL_MAX_DIMENSION, self.FULL_MAX_DIMENSION))
        full_bytes = self._convert_to_jpeg(full_image)
        full_base64 = base64.b64encode(full_bytes).decode("utf-8")

        return RecipeTemplateImage(
            thumbnail_base64=thumbnail_base64,
            thumbnail_mime_type="image/jpeg",
            full_base64=full_base64,
            full_mime_type="image/jpeg",
        )

    def _convert_to_jpeg(self, image: Image.Image) -> bytes:
        """Convert image to JPEG format with quality setting."""
        buffer = BytesIO()

        # Convert RGBA/LA to RGB with white background
        if image.mode in {"RGBA", "LA"}:
            background = Image.new("RGB", image.size, (255, 255, 255))
            background.paste(image, mask=image.split()[-1] if image.mode == "RGBA" else None)
            image = background
        elif image.mode != "RGB":
            image = image.convert("RGB")

        image.save(buffer, format="JPEG", quality=self.JPEG_QUALITY)
        return buffer.getvalue()

    def _decode_base64(self, value: str) -> bytes:
        try:
            return base64.b64decode(value, validate=True)
        except (ValueError, binascii.Error) as exc:  # type: ignore[attr-defined]
            raise InvalidRecipeTemplateImageError() from exc

    def _load_image(self, binary: bytes) -> Image.Image:
        try:
            image = Image.open(BytesIO(binary))
            image.load()
            return image
        except UnidentifiedImageError as exc:
            raise InvalidRecipeTemplateImageError() from exc


__all__ = ["RecipeTemplateImageProcessor"]
