import boto3
from botocore.exceptions import BotoCoreError, ClientError

from .base import StorageError, validate_object_key


class R2StorageProvider:
    def __init__(
        self,
        *,
        endpoint_url: str,
        access_key_id: str,
        secret_access_key: str,
        bucket_name: str,
    ) -> None:
        self.bucket_name = bucket_name
        self.client = boto3.client(
            "s3",
            endpoint_url=endpoint_url,
            aws_access_key_id=access_key_id,
            aws_secret_access_key=secret_access_key,
            region_name="auto",
        )

    def put_bytes(self, object_key: str, data: bytes, content_type: str) -> None:
        key = validate_object_key(object_key)
        try:
            self.client.put_object(
                Bucket=self.bucket_name,
                Key=key,
                Body=data,
                ContentType=content_type,
            )
        except (BotoCoreError, ClientError) as exc:
            raise StorageError("Failed to upload object to Cloudflare R2") from exc

    def get_bytes(self, object_key: str) -> bytes:
        key = validate_object_key(object_key)
        try:
            response = self.client.get_object(Bucket=self.bucket_name, Key=key)
            return response["Body"].read()
        except ClientError as exc:
            code = exc.response.get("Error", {}).get("Code", "")
            if code in ("NoSuchKey", "404"):
                raise FileNotFoundError(key) from exc
            raise StorageError("Failed to read object from Cloudflare R2") from exc
        except BotoCoreError as exc:
            raise StorageError("Failed to read object from Cloudflare R2") from exc

    def delete_object(self, object_key: str) -> None:
        key = validate_object_key(object_key)
        try:
            self.client.delete_object(Bucket=self.bucket_name, Key=key)
        except (BotoCoreError, ClientError) as exc:
            raise StorageError("Failed to delete object from Cloudflare R2") from exc

    def exists(self, object_key: str) -> bool:
        key = validate_object_key(object_key)
        try:
            self.client.head_object(Bucket=self.bucket_name, Key=key)
            return True
        except ClientError:
            return False
