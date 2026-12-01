"""
FiftyOne Server sample endpoints.

| Copyright 2017-2026, Voxel51, Inc.
| `voxel51.com <https://voxel51.com/>`_
|
"""

import base64
import datetime
import logging
import re
from typing import Any, Dict, List, Optional, Union

from bson import json_util
from starlette.endpoints import HTTPEndpoint
from starlette.exceptions import HTTPException
from starlette.requests import Request

import fiftyone as fo
import fiftyone.core.frame as fof
from fiftyone.server import decorators, utils
from fiftyone.server.disk_sync import enqueue_sample_disk_sync
from fiftyone.server.exceptions import DbVersionMismatchError
from fiftyone.server.utils.datasets import (
    get_dataset,
    get_sample_from_dataset,
    sync_to_generated_dataset,
)
from fiftyone.server.utils.json.encoder import JSONResponse
from fiftyone.server.utils.json.jsonpatch import (
    apply as apply_jsonpatch,
    RootDeleteError,
)

logger = logging.getLogger(__name__)

def datetimes_match(
    dt1: datetime.datetime, dt2: datetime.datetime, tolerance_ms: int = 1
) -> bool:
    """Compare datetimes with tolerance for precision and timezone differences.

    When comparing datetimes from different sources (e.g., MongoDB vs parsed
    ISO string), precision and timezone awareness may differ. This function
    normalizes timezone awareness and compares with a small tolerance.

    Args:
        dt1: First datetime
        dt2: Second datetime
        tolerance_ms: Maximum allowed difference in milliseconds (default: 1)

    Returns:
        True if the datetimes match within the tolerance
    """
    if dt1.tzinfo is None and dt2.tzinfo is not None:
        dt1 = dt1.replace(tzinfo=datetime.timezone.utc)
    elif dt2.tzinfo is None and dt1.tzinfo is not None:
        dt2 = dt2.replace(tzinfo=datetime.timezone.utc)

    diff = abs((dt1 - dt2).total_seconds() * 1000)
    return diff <= tolerance_ms

def get_if_last_modified_at(
    request: Request,
) -> Union[datetime.datetime, None]:
    """Parses the If-Match header from the request, if present, and returns
    the last modified date.

    Args:
        request: The request

    Raises:
        HTTPException: If the If-Match header could not be parsed into a
          valid date

    Returns:
        The last modified date, or None if the header is not present
    """

    if_last_modified_at: Union[str, datetime.datetime, None] = None
    if request.headers.get("If-Match"):
        if_match, _ = utils.http.ETag.parse(request.headers["If-Match"])

        try:
            if_last_modified_at = datetime.datetime.fromisoformat(
                base64.b64decode(if_match.encode("utf-8")).decode("utf-8")
            )
        except Exception:
            ...

        try:
            if_last_modified_at = datetime.datetime.fromisoformat(if_match)
        except Exception:
            ...

        try:
            if_last_modified_at = datetime.datetime.fromtimestamp(
                float(if_match)
            )
        except Exception:
            ...

        if if_last_modified_at is None:
            raise HTTPException(
                status_code=400, detail="Invalid If-Match header"
            )
    return if_last_modified_at

def get_sample(
    dataset_id: str,
    sample_id: str,
    if_last_modified_at: Union[datetime.datetime, None],
) -> fo.Sample:
    """Retrieves a sample from a dataset.

    Args:
        dataset_id: The ID of the dataset
        sample_id: The ID of the sample
        if_last_modified_at: The if last modified date, if it exists

    Raises:
        HTTPException: If the dataset or sample is not found or the if last
          modified date is present and does not match the sample

    Returns:
        The sample
    """

    dataset = get_dataset(dataset_id)
    sample = get_sample_from_dataset(dataset, sample_id)

    if if_last_modified_at is not None:
        if not datetimes_match(sample.last_modified_at, if_last_modified_at):
            logger.debug(
                "If-Match condition failed for sample %s: %s != %s",
                sample.id,
                sample.last_modified_at,
                if_last_modified_at,
            )
            raise DbVersionMismatchError(
                sample, etag=generate_sample_etag(sample)
            )

    return sample

def generate_sample_etag(sample: fo.Sample) -> str:
    """Generates an ETag for a sample based on its last modified date.

    Args:
        sample: The sample
    Returns:
        The ETag
    """
    value = base64.b64encode(
        sample.last_modified_at.isoformat().encode("utf-8")
    ).decode("utf-8")

    return utils.http.ETag.create(value)

def get_embedded_field_type(
    schema: Dict[str, fo.Field], field: str
) -> Optional[type]:
    """
    Gets the type of the specified field, or None if the field is a scalar.

    Args:
        schema: Dataset schema
        field: Dot-delimited field

    Returns:
        Type of field
    """
    field_parts = field.split(".")
    if field_parts[0] not in schema:
        raise ValueError(f"No schema available for field '{field}")

    field_schema = schema[field_parts[0]]

    for part in field_parts[1:]:
        if isinstance(field_schema, fo.EmbeddedDocumentListField) and re.match(
            r"^\d+$", part
        ):
            raise ValueError(
                "Unsupported schema for field '{field}'; "
                "cannot determine types for lists of embedded documents"
            )

        elif isinstance(field_schema, fo.EmbeddedDocumentField):
            if not field_schema.has_field(part):
                raise ValueError(f"No schema available for field '{field}'")
            field_schema = field_schema.get_field(part)

        else:
            raise ValueError(f"Unsupported schema for field '{field}'")

    if isinstance(field_schema, fo.EmbeddedDocumentField):
        return field_schema.document_type_obj

    return None

def get_sample_element(sample: fo.Sample, field: str) -> Optional[Any]:
    """Get an element of a sample.

    This method is similar to `fo.Sample::get_field`, but is able to traverse
    arrays in addition to documents.

    For example, this method will resolve 'path.to.list.0.attribute'.

    Args:
        sample: The sample
        field: Dot-delimited field

    Returns:
        The element referenced by the field
    """
    field_parts = field.split(".")
    current_data = sample
    for part in field_parts:
        try:
            key = int(part)
        except Exception:
            key = part

        try:
            current_data = current_data[key]
        except Exception:
            return None

    return current_data

def ensure_sample_field(sample: fo.Sample, field: str):
    """Ensures that the specified field exists in the provided sample.

    If the field does not exist, it will be created with a field type inferred
    from the dataset schema.

    Args:
        sample: The sample
        field: Dot-delimited field
    Returns:
        None
    """
    if field.endswith(".-") or re.match(r".*\.\d+$", field):
        field = field[: field.rindex(".")]

    element = get_sample_element(sample, field)
    if element is not None:
        return

    logger.info("Missing sample field %s, attempting to initialize", field)

    field_parts = field.split(".")

    root = sample
    schema = sample.dataset.get_field_schema()
    base = 0

    current = sample
    for idx, part in enumerate(field_parts):
        if isinstance(current, fof.Frames):
            current = root = current[int(part)]
            schema = sample.dataset.get_frame_field_schema()
            base = idx + 1
            continue

        field_path = ".".join(field_parts[base : idx + 1])

        try:
            current_part = current[part]
        except (KeyError, TypeError, IndexError):
            current_part = None

        if current_part is None:
            try:
                field_type = get_embedded_field_type(schema, field_path)
            except Exception as e:
                logger.debug(
                    "Error getting field type for %s: %s", field_path, e
                )
                break

            if field_type is None:
                break
            else:
                logger.info(
                    "Initializing %s field at %s", field_type, field_path
                )
                root.set_field(field_path, field_type())

        current = current[part]

def _clamp_sample_label_geometry(sample: fo.Sample) -> None:
    try:
        field_names = list(sample.field_names)
    except Exception:
        return
    for fname in field_names:
        try:
            val = sample.get_field(fname)
        except Exception:
            continue
        if val is None:
            continue
        dets = getattr(val, "detections", None)
        if dets is not None:
            for det in dets:
                bb = getattr(det, "bounding_box", None)
                if bb and len(bb) == 4:
                    x1 = max(0.0, min(1.0, float(bb[0])))
                    y1 = max(0.0, min(1.0, float(bb[1])))
                    x2 = max(0.0, min(1.0, float(bb[0]) + float(bb[2])))
                    y2 = max(0.0, min(1.0, float(bb[1]) + float(bb[3])))
                    det.bounding_box = [min(x1, x2), min(y1, y2), abs(x2 - x1), abs(y2 - y1)]
            continue
        bb = getattr(val, "bounding_box", None)
        if bb and len(bb) == 4:
            x1 = max(0.0, min(1.0, float(bb[0])))
            y1 = max(0.0, min(1.0, float(bb[1])))
            x2 = max(0.0, min(1.0, float(bb[0]) + float(bb[2])))
            y2 = max(0.0, min(1.0, float(bb[1]) + float(bb[3])))
            val.bounding_box = [min(x1, x2), min(y1, y2), abs(x2 - x1), abs(y2 - y1)]
            continue
        polys = getattr(val, "polylines", None)
        if polys is not None:
            for poly in polys:
                pts_groups = getattr(poly, "points", None)
                if pts_groups:
                    poly.points = [
                        [[max(0.0, min(1.0, float(pt[0]))), max(0.0, min(1.0, float(pt[1])))] for pt in seg if len(pt) >= 2]
                        for seg in pts_groups
                    ]
            continue
        kps = getattr(val, "keypoints", None)
        if kps is not None:
            for kp in kps:
                pts = getattr(kp, "points", None)
                if pts:
                    kp.points = [
                        [max(0.0, min(1.0, float(pt[0]))), max(0.0, min(1.0, float(pt[1])))] if len(pt) >= 2 else pt
                        for pt in pts
                    ]

def save_sample(
    sample: fo.Sample, if_last_modified_at: Union[datetime.datetime, None]
) -> str:
    """Saves a sample to the database.

    Args:
        sample: The sample to save
        if_last_modified_at: The if last modified date, if it exists

    Returns:
        The ETag of the saved sample
    """
    _clamp_sample_label_geometry(sample)

    if if_last_modified_at is not None:
        d = sample.to_mongo_dict(include_id=True)
        d["last_modified_at"] = datetime.datetime.now(datetime.timezone.utc)

        update_result = sample.dataset._sample_collection.replace_one(
            {
                "_id": sample._id,
                "last_modified_at": {"$eq": if_last_modified_at},
            },
            d,
        )

        if update_result.matched_count == 0:
            logger.debug(
                "If-Match condition failed for sample %s: expected %s",
                sample.id,
                if_last_modified_at,
            )
            raise DbVersionMismatchError(
                sample, etag=generate_sample_etag(sample)
            )

        if sample.media_type == "video":
            sample.frames.save()
    else:
        sample.save()

    try:
        sample.reload(hard=True)
    except Exception as e:
        logger.debug(
            "Could not reload sample %s after save due to: %s", sample.id, e
        )

    enqueue_sample_disk_sync(sample.dataset.name, str(sample.id))

    return generate_sample_etag(sample)

def _handle_top_level_patch(
    target: fo.Sample, patch_list: List[dict]
) -> fo.Sample:
    """Applies a list of JSON patch operations to a `fo.Sample` object."""
    add_paths = set(
        op.get("path")[1:].replace("/", ".")
        for op in patch_list
        if op.get("path") is not None and op.get("op") == "add"
    )

    for field_path in add_paths:
        ensure_sample_field(target, field_path)

    return handle_json_patch(target, patch_list)

def handle_json_patch(target: Any, patch_list: List[dict]) -> Any:
    """Applies a list of JSON patch operations to a target object.

    Raises:
        RootDeleteError: If the patches represent a root delete operation.
            The caller must handle deletion at the parent level.
        HTTPException: If patches fail to parse or apply.
    """
    try:
        target, errors = apply_jsonpatch(
            target, patch_list, transform_fn=utils.json.deserialize
        )
    except RootDeleteError:
        raise
    except Exception as err:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to parse patches due to: {err}",
        ) from err

    if errors:
        logger.error("Errors applying JSON patches to sample: %s", target)
        for error in errors:
            logger.error(error)
        raise HTTPException(
            status_code=400,
            detail=json_util.dumps(errors),
        )
    return target

class Sample(HTTPEndpoint):
    """Sample endpoints."""

    @decorators.route
    async def patch(self, request: Request, data: dict) -> JSONResponse:
        """Applies a list of field updates to a sample.

        See: https://datatracker.ietf.org/doc/html/rfc6902

        Args:
            request: Starlette request with dataset_id and sample_id in path
              params
            data: A dict mapping field names to values.

        Returns:
            the final state of the sample as a dict
        """
        dataset_id = request.path_params["dataset_id"]
        sample_id = request.path_params["sample_id"]

        logger.info(
            "Received patch request for sample %s in dataset %s",
            sample_id,
            dataset_id,
        )

        if_last_modified_at = get_if_last_modified_at(request)
        if if_last_modified_at is None:
            logger.debug(
                "Invalid or missing If-Match header for sample %s in dataset %s",
                sample_id,
                dataset_id,
            )
            raise HTTPException(
                status_code=400, detail="Invalid If-Match header"
            )

        sample = get_sample(dataset_id, sample_id, if_last_modified_at)

        content_type = request.headers.get("Content-Type", "")
        ctype = content_type.split(";", 1)[0].strip().lower()
        if ctype == "application/json":
            self._handle_patch(sample, data)
        elif ctype == "application/json-patch+json":
            _handle_top_level_patch(sample, data)
        else:
            raise HTTPException(
                status_code=415, detail=f"Unsupported Content-Type '{ctype}'"
            )

        etag = save_sample(sample, if_last_modified_at)

        response_body = utils.json.serialize(sample)

        if sample.media_type == "video" and isinstance(response_body, dict):
            try:
                head_frame = sample.frames.first()
            except Exception:
                head_frame = None
            if head_frame is not None:
                response_body["frames"] = [
                    head_frame.to_dict(include_private=True)
                ]

        return utils.json.JSONResponse(response_body, headers={"ETag": etag})

    def _handle_patch(self, sample: fo.Sample, data: dict) -> fo.Sample:
        errors = {}
        for field_name, value in data.items():
            try:
                if value is None:
                    sample.clear_field(field_name)
                    continue

                sample[field_name] = utils.json.deserialize(value)
            except Exception as e:
                errors[field_name] = str(e)

        if errors:
            raise HTTPException(status_code=400, detail=errors)
        return sample

class SampleField(HTTPEndpoint):
    """Sample field endpoints."""

    @decorators.route
    async def patch(self, request: Request, data: List[dict]) -> JSONResponse:
        """Applies a list of field updates to a sample field in a list by id.

        This endpoint handles updates to individual labels within a list field
        (e.g., a specific detection in a detections field). When the annotation
        is part of a generated dataset (like patches views), changes are
        synchronized to both the source and generated datasets.

        See: https://datatracker.ietf.org/doc/html/rfc6902

        Args:
            request: Starlette request with dataset_id, sample_id, field_path,
                and field_id in path params. May include 'generated_dataset'
                query parameter for generated dataset syncing.
            data: JSON patch operations to apply

        Returns:
            The final state of the updated field as a dict
        """
        dataset_id = request.path_params["dataset_id"]
        sample_id = request.path_params["sample_id"]
        path = request.path_params["field_path"]
        field_id = request.path_params["field_id"]
        generated_dataset_name = request.query_params.get("generated_dataset")
        generated_sample_id = (
            request.query_params.get("generated_sample_id", field_id)
            if generated_dataset_name
            else None
        )

        logger.info(
            "Received patch request for field %s with ID %s on sample %s "
            "in dataset %s%s",
            path,
            field_id,
            sample_id,
            dataset_id,
            f" (generated_dataset={generated_dataset_name})"
            if generated_dataset_name
            else "",
        )

        if_last_modified_at = get_if_last_modified_at(request)
        if if_last_modified_at is None:
            logger.debug(
                "Invalid or missing If-Match header for sample %s in dataset %s",
                sample_id,
                dataset_id,
            )
            raise HTTPException(
                status_code=400, detail="Invalid If-Match header"
            )

        source_if_match = (
            None if generated_dataset_name else if_last_modified_at
        )

        logger.debug(
            "Loading source sample %s from dataset %s", sample_id, dataset_id
        )
        sample = get_sample(dataset_id, sample_id, source_if_match)

        try:
            logger.debug("Getting field '%s' from sample", path)
            field_list = sample.get_field(path)
        except Exception as err:
            logger.warning(
                "Field '%s' not found in sample '%s' from dataset '%s': %s",
                path,
                sample_id,
                dataset_id,
                err,
            )
            raise HTTPException(
                status_code=404,
                detail=f"Field '{path}' not found in sample '{sample_id}'",
            ) from err

        if not isinstance(field_list, list):
            logger.warning(
                "Field '%s' is not a list in sample '%s' (type: %s)",
                path,
                sample_id,
                type(field_list).__name__,
            )
            raise HTTPException(
                status_code=400, detail=f"Field '{path}' is not a list"
            )

        field = next((f for f in field_list if str(f.id) == field_id), None)
        if field is None:
            logger.debug(
                "Field with id %s not found in field %s", field_id, path
            )
            raise HTTPException(
                status_code=404,
                detail=f"Field with id '{field_id}' not found in field '{path}'",
            )

        logger.debug("Applying patches to field with id %s", field_id)
        try:
            handle_json_patch(field, data)
            is_delete = False
        except RootDeleteError:
            field_list.remove(field)
            is_delete = True

        etag = save_sample(sample, source_if_match)
        logger.debug("Saved changes to source sample %s", sample.id)

        if generated_dataset_name and generated_sample_id:
            try:
                generated_sample = sync_to_generated_dataset(
                    generated_dataset_name,
                    generated_sample_id,
                    path,
                    field_id,
                    data,
                    delete=is_delete,
                )
                logger.debug(
                    "Synced changes to generated dataset %s",
                    generated_dataset_name,
                )

                if generated_sample is not None:
                    return utils.json.JSONResponse(
                        utils.json.serialize(generated_sample),
                        headers={"ETag": etag},
                    )
            except Exception:
                logger.exception(
                    "Failed to sync to generated dataset `%s` associated with dataset `%s`",
                    generated_dataset_name,
                    dataset_id,
                )

        return utils.json.JSONResponse(
            utils.json.serialize(sample), headers={"ETag": etag}
        )

class CommitMask(HTTPEndpoint):
    """Commits an in-database mask back to its on-disk mask_path."""

    @decorators.route
    async def post(self, request: Request, data: dict) -> JSONResponse:
        """Write a Detection's in-database mask to its mask_path on disk.

        After a successful write the in-database mask is cleared and mask_path
        is preserved, matching the original storage strategy.

        Args:
            request: Starlette request with dataset_id and sample_id in path
            data: ``{"field": "ground_truth", "detection_id": "abc123"}``

        Returns:
            ``{"committed": true, "mask_path": "..."}`` on success
        """
        dataset_id = request.path_params["dataset_id"]
        sample_id = request.path_params["sample_id"]
        if_last_modified_at = get_if_last_modified_at(request)

        field = data.get("field")
        detection_id = data.get("detection_id")

        if not field or not detection_id:
            raise HTTPException(
                status_code=400,
                detail="Both 'field' and 'detection_id' are required",
            )

        sample = get_sample(dataset_id, sample_id, if_last_modified_at)

        try:
            label_field = sample[field]
        except KeyError as err:
            raise HTTPException(
                status_code=404,
                detail=f"Field '{field}' not found on sample",
            ) from err

        if label_field is None:
            raise HTTPException(
                status_code=404,
                detail=f"Field '{field}' is empty on sample",
            )

        detections = getattr(label_field, "detections", None)
        if detections is None:
            raise HTTPException(
                status_code=400,
                detail=f"Field '{field}' is not a Detections field",
            )

        detection = next(
            (d for d in detections if str(d.id) == detection_id),
            None,
        )

        if detection is None:
            raise HTTPException(
                status_code=404,
                detail=f"Detection '{detection_id}' not found in '{field}'",
            )

        if detection.mask_path is None:
            raise HTTPException(
                status_code=400,
                detail="Detection has no mask_path — nothing to commit",
            )

        if detection.mask is None:
            raise HTTPException(
                status_code=400,
                detail="Detection has no in-database mask to commit",
            )

        mask_path = detection.mask_path

        try:
            detection.export_mask(mask_path, update=True, overwrite_path=True)
            etag = save_sample(sample, if_last_modified_at)
        except DbVersionMismatchError:
            raise
        except Exception as err:
            logger.exception("Failed to commit mask to %s", mask_path)
            raise HTTPException(
                status_code=500,
                detail=f"Failed to write mask to '{mask_path}': {err}",
            ) from err

        logger.info(
            "Committed mask for detection %s to %s",
            detection_id,
            mask_path,
        )

        return JSONResponse(
            {"committed": True, "mask_path": mask_path},
            headers={"ETag": etag},
        )

SampleRoutes = [
    ("/dataset/{dataset_id}/sample/{sample_id}", Sample),
    (
        "/dataset/{dataset_id}/sample/{sample_id}/{field_path}/{field_id}",
        SampleField,
    ),
    (
        "/dataset/{dataset_id}/sample/{sample_id}/commit-mask",
        CommitMask,
    ),
]
