from threading import Lock

from fastapi import HTTPException
from open_webui.retrieval.vector.main import VectorDBBase

_vector_client: VectorDBBase | None = None
_vector_client_lock = Lock()


def get_vector_db_client() -> VectorDBBase:
    """Initialize the pgvector client on the first vector operation."""
    global _vector_client
    if _vector_client is not None:
        return _vector_client

    with _vector_client_lock:
        if _vector_client is None:
            from open_webui.retrieval.vector.dbs.pgvector import PgvectorClient

            try:
                _vector_client = PgvectorClient()
            except Exception as exc:
                raise HTTPException(503, 'Unable to initialize pgvector storage.') from exc

    return _vector_client
