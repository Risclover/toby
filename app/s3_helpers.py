import os
import uuid
import mimetypes
import boto3
import io
import re
import requests
from botocore.exceptions import BotoCoreError, ClientError

# ---- Config ----
BUCKET_NAME = os.environ.get("S3_BUCKET")
S3_KEY = os.environ.get("S3_KEY")
S3_SECRET = os.environ.get("S3_SECRET")
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB
GOOGLE_PHOTO_SIZE = re.compile(r"=s\d+(-c)?$")

# Public URL base (virtual-hosted–style)
S3_LOCATION = f"https://{BUCKET_NAME}.s3.amazonaws.com/"

ALLOWED_EXTENSIONS = {"pdf", "png", "jpg", "jpeg", "gif"}

# ---- Client ----
_s3_client_kwargs = {
    "aws_access_key_id": S3_KEY,
    "aws_secret_access_key": S3_SECRET,
}

s3 = boto3.client("s3", **_s3_client_kwargs)


# ---- Helpers ----
def allowed_file(filename: str) -> bool:
    """Return True if filename has an allowed extension."""
    return bool(filename) and "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def get_unique_filename(filename: str) -> str:
    """Return a UUID-based filename preserving the original extension."""
    ext = filename.rsplit(".", 1)[1].lower() if "." in filename else ""
    unique = uuid.uuid4().hex
    return f"{unique}.{ext}" if ext else unique


def _safe_content_type(filename: str, provided: str | None) -> str | None:
    """
    Choose a safe ContentType:
    - Prefer provided if truthy.
    - Fallback to mimetypes.guess_type(filename)[0].
    - If both fail, return None (omit ContentType entirely).
    """
    return provided or mimetypes.guess_type(filename)[0]


def upload_file_to_s3(file, acl: str = "public-read") -> dict:
    """
    Upload a FileStorage-like object to S3.
    Returns {"url": "..."} on success or {"errors": "..."} on failure.
    """
    if not BUCKET_NAME:
        return {"errors": "S3_BUCKET is not configured"}
    if not getattr(file, "filename", None):
        return {"errors": "No filename provided"}

    file.seek(0, 2)
    size = file.tell()
    file.seek(0)
    if size > MAX_FILE_SIZE:
        return {"errors": f"File exceeds the {MAX_FILE_SIZE // (1024 * 1024)}MB size limit"}

    # Build ExtraArgs safely
    extra_args = {"ACL": acl}
    ctype = _safe_content_type(file.filename, getattr(file, "content_type", None))
    if ctype:
        extra_args["ContentType"] = ctype  # only include when it's a real string

    try:
        s3.upload_fileobj(
            Fileobj=file,
            Bucket=BUCKET_NAME,
            Key=file.filename,  # ensure you've already set a unique name before calling this
            ExtraArgs=extra_args,
        )
    except (BotoCoreError, ClientError, Exception) as e:
        return {"errors": str(e)}

    return {"url": f"{S3_LOCATION}{file.filename}"}

def import_remote_image_to_s3(url: str, timeout: int = 5) -> str | None:
    """Copy an image from a URL into the bucket and return its S3 URL.

    Returns None on any failure (network, not an image, too big, S3 error),
    so callers can keep the original URL as a fallback.
    """
    try:
        response = requests.get(url, timeout=timeout, stream=True)
        response.raise_for_status()
        content_type = response.headers.get("Content-Type", "").split(";")[0]
        if not content_type.startswith("image/"):
            return None
        data = response.raw.read(MAX_FILE_SIZE + 1, decode_content=True)
        if len(data) > MAX_FILE_SIZE:
            return None
    except requests.RequestException:
        return None

    ext = mimetypes.guess_extension(content_type) or ".jpg"
    key = f"{uuid.uuid4().hex}{ext}"
    try:
        s3.upload_fileobj(
            io.BytesIO(data), BUCKET_NAME, key,
            ExtraArgs={"ACL": "public-read", "ContentType": content_type},
        )
    except (BotoCoreError, ClientError):
        return None
    return f"{S3_LOCATION}{key}"


def larger_google_photo(url: str, size: int = 256) -> str:
    """Google photo URLs end in "=s96-c" (96px). Ask for a sharper copy."""
    return GOOGLE_PHOTO_SIZE.sub(f"=s{size}-c", url)