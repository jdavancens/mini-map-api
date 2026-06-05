import json
import os
import subprocess
import uuid
from pathlib import Path

import boto3
import psycopg
import typer
from botocore.client import Config
from botocore.exceptions import ClientError

app = typer.Typer(help="mini-map-api CLI")


def get_db_url() -> str:
    url = os.environ.get("DATABASE_URL")
    if not url:
        raise typer.Exit("DATABASE_URL is required")
    return url


def get_s3_client():
    endpoint = os.environ.get("S3_ENDPOINT", "http://minio:9000")
    return boto3.client(
        "s3",
        endpoint_url=endpoint,
        aws_access_key_id=os.environ.get("S3_ACCESS_KEY", "minioadmin"),
        aws_secret_access_key=os.environ.get("S3_SECRET_KEY", "minioadmin"),
        region_name=os.environ.get("S3_REGION", "us-east-1"),
        config=Config(signature_version="s3v4"),
    )


def source_key(tileset_id: str, version: int) -> str:
    return f"sources/{tileset_id}/v{version}/source.ldgeojson"


def recipe_key(tileset_id: str, version: int) -> str:
    return f"recipes/{tileset_id}/v{version}/recipe.json"


def next_version(conn: psycopg.Connection, tileset_id: str) -> int:
    row = conn.execute(
        "SELECT COALESCE(MAX(version), 0) + 1 FROM publish_jobs WHERE tileset_id = %s",
        (tileset_id,),
    ).fetchone()
    return row[0] if row else 1


def ensure_tileset(conn: psycopg.Connection, tileset_id: str, owner: str = "dev") -> None:
    conn.execute(
        """
        INSERT INTO tilesets (id, owner, current_version)
        VALUES (%s, %s, 0)
        ON CONFLICT (id) DO NOTHING
        """,
        (tileset_id, owner),
    )


def enqueue_script_path() -> Path:
    configured = os.environ.get("ENQUEUE_SCRIPT")
    if configured:
        return Path(configured)
    return Path(__file__).resolve().parent.parent / "scripts" / "enqueue.mjs"


def enqueue_job(job_id: str, payload: dict) -> None:
    script = enqueue_script_path()
    env = {**os.environ, "REDIS_URL": os.environ.get("REDIS_URL", "redis://redis:6379")}
    result = subprocess.run(
        ["node", str(script), json.dumps(payload)],
        env=env,
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        typer.echo(result.stderr, err=True)
        raise typer.Exit(f"Failed to enqueue job: {result.stderr}")


@app.command()
def upload(
    file: Path = typer.Argument(..., help="LD-GeoJSON source file"),
    tileset: str = typer.Option(..., "--tileset", help="Tileset ID e.g. demo.parks"),
    version: int | None = typer.Option(None, help="Version (auto if omitted)"),
) -> None:
    """Upload a source file to MinIO."""
    if not file.is_file():
        raise typer.Exit(f"File not found: {file}")

    bucket = os.environ.get("S3_BUCKET", "mini-map-api")
    s3 = get_s3_client()

    with psycopg.connect(get_db_url()) as conn:
        ensure_tileset(conn, tileset)
        ver = version or next_version(conn, tileset)
        conn.commit()

    key = source_key(tileset, ver)
    s3.upload_file(str(file), bucket, key)
    typer.echo(f"Uploaded {file} -> s3://{bucket}/{key}")


@app.command()
def publish(
    tileset: str = typer.Option(..., "--tileset", help="Tileset ID"),
    recipe: Path = typer.Option(..., "--recipe", help="Recipe JSON file"),
    version: int | None = typer.Option(None, help="Version (auto if omitted)"),
) -> None:
    """Enqueue a publish job."""
    if not recipe.is_file():
        raise typer.Exit(f"Recipe not found: {recipe}")

    bucket = os.environ.get("S3_BUCKET", "mini-map-api")
    s3 = get_s3_client()

    with psycopg.connect(get_db_url()) as conn:
        ensure_tileset(conn, tileset)
        ver = version or next_version(conn, tileset)
        src_key = source_key(tileset, ver)
        rcp_key = recipe_key(tileset, ver)

        try:
            s3.head_object(Bucket=bucket, Key=src_key)
        except ClientError:
            raise typer.Exit(f"Source not found: s3://{bucket}/{src_key}. Run upload first.")

        s3.upload_file(str(recipe), bucket, rcp_key)

        job_id = str(uuid.uuid4())
        conn.execute(
            """
            INSERT INTO publish_jobs (id, tileset_id, version, source_s3_key, recipe_s3_key, status)
            VALUES (%s, %s, %s, %s, %s, 'queued')
            """,
            (job_id, tileset, ver, src_key, rcp_key),
        )
        conn.commit()

    enqueue_job(
        job_id,
        {
            "jobId": job_id,
            "tilesetId": tileset,
            "version": ver,
            "sourceS3Key": src_key,
            "recipeS3Key": rcp_key,
        },
    )
    typer.echo(f"Publish job enqueued: {job_id}")


@app.command()
def status(job_id: str = typer.Argument(..., help="Publish job UUID")) -> None:
    """Check publish job status."""
    with psycopg.connect(get_db_url()) as conn:
        row = conn.execute(
            """
            SELECT id, tileset_id, version, status, error, created_at, updated_at
            FROM publish_jobs WHERE id = %s
            """,
            (job_id,),
        ).fetchone()

    if not row:
        raise typer.Exit(f"Job not found: {job_id}")

    typer.echo(f"Job ID:    {row[0]}")
    typer.echo(f"Tileset:   {row[1]}")
    typer.echo(f"Version:   {row[2]}")
    typer.echo(f"Status:    {row[3]}")
    if row[4]:
        typer.echo(f"Error:     {row[4]}")
    typer.echo(f"Created:   {row[5]}")
    typer.echo(f"Updated:   {row[6]}")


if __name__ == "__main__":
    app()
