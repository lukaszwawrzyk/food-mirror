import base64
import binascii
from io import BytesIO
from typing import Any

from foodapp.features.users.domain import Avatar
from foodapp.features.users.exceptions import AvatarTooLargeError, InvalidAvatarTypeError, InvalidImageError
from PIL import Image, ImageOps, UnidentifiedImageError


class AvatarProcessor:
    MAX_BYTES = 10 * 1024 * 1024
    MAX_DIMENSION = 1024
    ALLOWED_MIME_TYPES = {
        "image/jpeg": "JPEG",
        "image/png": "PNG",
        "image/webp": "WEBP",
    }

    def process(self, avatar: Avatar) -> Avatar:
        mime = avatar.mime_type.lower()
        if mime not in self.ALLOWED_MIME_TYPES:
            raise InvalidAvatarTypeError()

        binary = self._decode_base64(avatar.data_base64)
        if len(binary) > self.MAX_BYTES:
            raise AvatarTooLargeError()

        image = self._load_image(binary)
        image = ImageOps.contain(image, (self.MAX_DIMENSION, self.MAX_DIMENSION))

        buffer = BytesIO()
        image_format = self.ALLOWED_MIME_TYPES[mime]
        save_kwargs: dict[str, Any] = {"format": image_format}
        if image_format == "JPEG":
            save_kwargs["quality"] = 90
            if image.mode in {"RGBA", "LA"}:
                background = Image.new("RGB", image.size, (255, 255, 255))
                background.paste(image, mask=image.split()[-1])
                image = background
            else:
                image = image.convert("RGB")
        image.save(buffer, **save_kwargs)
        processed_bytes = buffer.getvalue()
        encoded = base64.b64encode(processed_bytes).decode("utf-8")

        processed_image = Image.open(BytesIO(processed_bytes))
        processed_image.load()
        processed_width, processed_height = processed_image.size

        return Avatar(
            data_base64=encoded,
            mime_type=mime,
            width=processed_width,
            height=processed_height,
        )

    def _decode_base64(self, value: str) -> bytes:
        try:
            return base64.b64decode(value, validate=True)
        except (ValueError, binascii.Error) as exc:  # type: ignore[attr-defined]
            raise InvalidImageError() from exc

    def _load_image(self, binary: bytes) -> Image.Image:
        try:
            image = Image.open(BytesIO(binary))
            image.load()
            return image
        except UnidentifiedImageError as exc:
            raise InvalidImageError() from exc


__all__ = ["AvatarProcessor"]
