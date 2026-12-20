"""
DynamoDB client, resource, and environment configuration.

Uses environment variables for table names, AWS region, and optional
DynamoDB Local endpoint_url. Never hardcodes credentials.
"""

import os
from dataclasses import dataclass
from typing import Optional

import boto3
from botocore.config import Config


DEFAULT_REGION = "ap-south-1"
DEFAULT_USERS_TABLE = "WT_Users_dev"
DEFAULT_TRIPS_TABLE = "WT_Trips_dev"
DEFAULT_DESTINATIONS_TABLE = "WT_Destinations_dev"


@dataclass(frozen=True)
class TableNames:
    users: str
    trips: str
    destinations: str


def get_aws_region() -> str:
    return os.getenv("AWS_REGION", os.getenv("AWS_DEFAULT_REGION", DEFAULT_REGION))


def get_dynamodb_endpoint_url() -> Optional[str]:
    url = os.getenv("DYNAMODB_ENDPOINT_URL", "").strip()
    return url or None


def get_data_origin() -> str:
    origin = os.getenv("WT_DATA_ORIGIN", "SAMPLE").strip().upper()
    if origin not in ("SAMPLE", "PRODUCTION"):
        return "SAMPLE"
    return origin


def get_table_names() -> TableNames:
    return TableNames(
        users=os.getenv("WT_USERS_TABLE", DEFAULT_USERS_TABLE),
        trips=os.getenv("WT_TRIPS_TABLE", DEFAULT_TRIPS_TABLE),
        destinations=os.getenv("WT_DESTINATIONS_TABLE", DEFAULT_DESTINATIONS_TABLE),
    )


def _boto_config() -> Config:
    return Config(
        region_name=get_aws_region(),
        retries={"max_attempts": 5, "mode": "standard"},
    )


def get_dynamodb_resource():
    kwargs = {"config": _boto_config()}
    endpoint_url = get_dynamodb_endpoint_url()
    if endpoint_url:
        kwargs["endpoint_url"] = endpoint_url
    return boto3.resource("dynamodb", **kwargs)


def get_dynamodb_client():
    kwargs = {"config": _boto_config()}
    endpoint_url = get_dynamodb_endpoint_url()
    if endpoint_url:
        kwargs["endpoint_url"] = endpoint_url
    return boto3.client("dynamodb", **kwargs)
