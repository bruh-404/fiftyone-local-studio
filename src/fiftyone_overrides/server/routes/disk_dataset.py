"""
FiftyOne Server routes for homepage dataset inspection, folder browsing, and disk import.
"""

import asyncio
from starlette.endpoints import HTTPEndpoint
from starlette.requests import Request
from starlette.responses import JSONResponse

from fiftyone.server import decorators
from fiftyone.server.disk_sync import (
    SUPPORTED_FORMATS,
    apply_dataset_sync_action,
    check_dataset_sync_status,
    crop_dataset_sample,
    get_dataset_analytics,
    get_dataset_facets,
    get_dataset_numeric_bounds,
    get_sample_crop_info,
    get_sample_position,
    import_dataset_from_folder,
    inspect_dataset_folder,
    list_datasets_summary,
    list_directory_entries,
)
from fiftyone.server.duplicate_finder import (
    cancel_duplicate_job,
    get_duplicate_capabilities,
    get_duplicate_job_status,
    get_max_setup_status,
    start_duplicate_scan_job,
    start_max_setup_job,
)
from fiftyone.server.safe_shutdown import (
    estimate_save_plan,
    get_save_job_status,
    record_client_heartbeat,
    record_client_tab_close,
    start_save_job,
)


class DiskDatasetFormats(HTTPEndpoint):
    @decorators.route
    async def get(self, request: Request) -> JSONResponse:
        return JSONResponse({"formats": SUPPORTED_FORMATS})


class DiskDatasetList(HTTPEndpoint):
    @decorators.route
    async def get(self, request: Request) -> JSONResponse:
        datasets = await asyncio.to_thread(list_datasets_summary)
        return JSONResponse({"datasets": datasets})


class DiskDatasetBrowse(HTTPEndpoint):
    @decorators.route
    async def get(self, request: Request) -> JSONResponse:
        path = request.query_params.get("path")
        res = await asyncio.to_thread(list_directory_entries, path)
        return JSONResponse(res)


class DiskDatasetInspect(HTTPEndpoint):
    @decorators.route
    async def post(self, request: Request, data: dict) -> JSONResponse:
        folder_path = data.get("folder_path", "")
        dataset_type = data.get("dataset_type", "auto")
        res = await asyncio.to_thread(
            inspect_dataset_folder, folder_path, dataset_type
        )
        return JSONResponse(res)


class DiskDatasetImport(HTTPEndpoint):
    @decorators.route
    async def post(self, request: Request, data: dict) -> JSONResponse:
        folder_path = data.get("folder_path", "")
        dataset_type = data.get("dataset_type", "auto")
        dataset_name = data.get("dataset_name") or None
        auto_sync = bool(data.get("auto_sync", True))
        overwrite = bool(data.get("overwrite", False))

        try:
            res = await asyncio.to_thread(
                import_dataset_from_folder,
                folder_path,
                dataset_name,
                dataset_type,
                auto_sync,
                overwrite,
            )
            return JSONResponse(res)
        except ValueError as exc:
            return JSONResponse(
                {"ok": False, "error": str(exc)},
                status_code=400,
            )


class DiskDatasetFacets(HTTPEndpoint):
    @decorators.route
    async def get(self, request: Request) -> JSONResponse:
        dataset_name = request.query_params.get("dataset", "")
        ensure_meta = request.query_params.get("ensure_meta", "") in ("1", "true", "yes")
        res = await asyncio.to_thread(get_dataset_facets, dataset_name, ensure_meta)
        return JSONResponse(res)


class DiskDatasetAnalytics(HTTPEndpoint):
    @decorators.route
    async def get(self, request: Request) -> JSONResponse:
        dataset_name = request.query_params.get("dataset", "")
        try:
            res = await asyncio.to_thread(get_dataset_analytics, dataset_name)
            return JSONResponse(res)
        except ValueError as exc:
            return JSONResponse({"error": str(exc)}, status_code=404)


class DiskDatasetSamplePosition(HTTPEndpoint):
    @decorators.route
    async def post(self, request: Request, data: dict) -> JSONResponse:
        dataset_name = data.get("dataset", "")
        sample_id = data.get("sample_id", "")
        stages = data.get("view") or None
        filters = data.get("filters") or None
        saved_view_slug = data.get("saved_view_slug") or None
        include_window = bool(data.get("include_window", True))
        res = await asyncio.to_thread(
            get_sample_position,
            dataset_name,
            sample_id,
            stages,
            filters,
            saved_view_slug,
            include_window,
        )
        return JSONResponse(res)


class DiskDatasetSyncStatus(HTTPEndpoint):
    @decorators.route
    async def get(self, request: Request) -> JSONResponse:
        dataset_name = request.query_params.get("dataset", "")
        folder_path = request.query_params.get("folder_path")
        dataset_type = request.query_params.get("dataset_type", "auto")
        include_disabled = request.query_params.get("include_disabled", "").lower() in (
            "1",
            "true",
            "yes",
        )
        res = await asyncio.to_thread(
            check_dataset_sync_status,
            dataset_name,
            folder_path,
            dataset_type,
            include_disabled,
        )
        return JSONResponse(res)


class DiskDatasetSyncApply(HTTPEndpoint):
    @decorators.route
    async def post(self, request: Request, data: dict) -> JSONResponse:
        dataset_name = data.get("dataset", "")
        action = data.get("action", "")
        folder_path = data.get("folder_path")
        dataset_type = data.get("dataset_type", "auto")
        try:
            res = await asyncio.to_thread(
                apply_dataset_sync_action,
                dataset_name,
                action,
                folder_path,
                dataset_type,
            )
            return JSONResponse(res)
        except ValueError as exc:
            return JSONResponse({"ok": False, "error": str(exc)}, status_code=400)


class DiskDatasetSampleInfo(HTTPEndpoint):
    @decorators.route
    async def get(self, request: Request) -> JSONResponse:
        dataset_name = request.query_params.get("dataset", "")
        sample_id = request.query_params.get("sample_id", "")
        try:
            res = await asyncio.to_thread(get_sample_crop_info, dataset_name, sample_id)
            return JSONResponse(res)
        except ValueError as exc:
            return JSONResponse({"ok": False, "error": str(exc)}, status_code=400)


class DiskDatasetCropSample(HTTPEndpoint):
    @decorators.route
    async def post(self, request: Request, data: dict) -> JSONResponse:
        try:
            res = await asyncio.to_thread(
                crop_dataset_sample,
                data.get("dataset", ""),
                data.get("sample_id", ""),
                data.get("crop_x", 0),
                data.get("crop_y", 0),
                data.get("crop_w", 0),
                data.get("crop_h", 0),
                data.get("partial_decisions"),
                bool(data.get("dry_run", False)),
            )
            return JSONResponse(res)
        except ValueError as exc:
            return JSONResponse({"ok": False, "error": str(exc)}, status_code=400)


class DiskDatasetNumericBounds(HTTPEndpoint):
    @decorators.route
    async def get(self, request: Request) -> JSONResponse:
        dataset_name = request.query_params.get("dataset", "")
        try:
            res = await asyncio.to_thread(get_dataset_numeric_bounds, dataset_name)
            return JSONResponse(res)
        except ValueError as exc:
            return JSONResponse({"ok": False, "error": str(exc)}, status_code=400)


class DiskDatasetDuplicateCapabilities(HTTPEndpoint):
    @decorators.route
    async def post(self, request: Request, data: dict) -> JSONResponse:
        try:
            res = await asyncio.to_thread(
                get_duplicate_capabilities,
                data.get("dataset", ""),
                data.get("view") or None,
                data.get("filters") or None,
                data.get("saved_view_slug") or None,
            )
            return JSONResponse(res)
        except ValueError as exc:
            return JSONResponse({"ok": False, "error": str(exc)}, status_code=400)


class DiskDatasetDuplicateStart(HTTPEndpoint):
    @decorators.route
    async def post(self, request: Request, data: dict) -> JSONResponse:
        try:
            res = await asyncio.to_thread(
                start_duplicate_scan_job,
                data.get("dataset", ""),
                data.get("mode", "thinking"),
                data.get("view") or None,
                data.get("filters") or None,
                data.get("saved_view_slug") or None,
            )
            return JSONResponse(res)
        except ValueError as exc:
            return JSONResponse({"ok": False, "error": str(exc)}, status_code=400)


class DiskDatasetDuplicateStatus(HTTPEndpoint):
    @decorators.route
    async def get(self, request: Request) -> JSONResponse:
        job_id = request.query_params.get("job_id", "")
        res = get_duplicate_job_status(job_id)
        return JSONResponse(res, status_code=200 if res.get("ok") else 404)


class DiskDatasetDuplicateCancel(HTTPEndpoint):
    @decorators.route
    async def post(self, request: Request, data: dict) -> JSONResponse:
        job_id = data.get("job_id", "")
        res = cancel_duplicate_job(job_id)
        return JSONResponse(res, status_code=200 if res.get("ok") else 404)


class DiskDatasetDuplicateSetupMax(HTTPEndpoint):
    @decorators.route
    async def post(self, request: Request, data: dict) -> JSONResponse:
        install_opencv = bool(data.get("install_opencv", False))
        res = start_max_setup_job(install_opencv=install_opencv)
        return JSONResponse({"ok": True, "job": res})


class DiskDatasetDuplicateSetupMaxStatus(HTTPEndpoint):
    @decorators.route
    async def get(self, request: Request) -> JSONResponse:
        res = get_max_setup_status()
        return JSONResponse({"ok": True, "job": res})


class DiskDatasetSavePlan(HTTPEndpoint):
    @decorators.route
    async def get(self, request: Request) -> JSONResponse:
        dataset_name = request.query_params.get("dataset") or None
        res = await asyncio.to_thread(estimate_save_plan, dataset_name)
        return JSONResponse(res)


class DiskDatasetSaveStart(HTTPEndpoint):
    @decorators.route
    async def post(self, request: Request, data: dict) -> JSONResponse:
        dataset_name = data.get("dataset") or None
        shutdown_after = bool(data.get("shutdown_after", False))
        res = start_save_job(
            dataset_name=dataset_name,
            shutdown_after=shutdown_after,
            terminal_echo=True,
        )
        return JSONResponse(res)


class DiskDatasetSaveStatus(HTTPEndpoint):
    @decorators.route
    async def get(self, request: Request) -> JSONResponse:
        job_id = request.query_params.get("job_id", "")
        res = get_save_job_status(job_id)
        return JSONResponse(res, status_code=200 if res.get("ok") else 404)


class DiskDatasetClientHeartbeat(HTTPEndpoint):
    @decorators.route
    async def post(self, request: Request, data: dict) -> JSONResponse:
        tab_id = str(data.get("tab_id") or "")
        dataset_name = data.get("dataset") or None
        res = record_client_heartbeat(tab_id, dataset_name)
        return JSONResponse(res)


class DiskDatasetClientTabClose(HTTPEndpoint):
    async def post(self, request: Request) -> JSONResponse:
        import json as _json

        data: dict = {}
        try:
            raw = await request.body()
            if raw:
                data = _json.loads(raw.decode("utf-8", errors="ignore"))
        except Exception:
            data = {}
        tab_id = str(data.get("tab_id") or "")
        dataset_name = data.get("dataset") or None
        res = record_client_tab_close(tab_id, dataset_name)
        return JSONResponse(res)


DiskDatasetRoutes = [
    ("/disk-dataset/formats", DiskDatasetFormats),
    ("/disk-dataset/datasets", DiskDatasetList),
    ("/disk-dataset/facets", DiskDatasetFacets),
    ("/disk-dataset/analytics", DiskDatasetAnalytics),
    ("/disk-dataset/sample-position", DiskDatasetSamplePosition),
    ("/disk-dataset/sample-info", DiskDatasetSampleInfo),
    ("/disk-dataset/crop-sample", DiskDatasetCropSample),
    ("/disk-dataset/numeric-bounds", DiskDatasetNumericBounds),
    ("/disk-dataset/duplicates/capabilities", DiskDatasetDuplicateCapabilities),
    ("/disk-dataset/duplicates/start", DiskDatasetDuplicateStart),
    ("/disk-dataset/duplicates/status", DiskDatasetDuplicateStatus),
    ("/disk-dataset/duplicates/cancel", DiskDatasetDuplicateCancel),
    ("/disk-dataset/duplicates/setup-max", DiskDatasetDuplicateSetupMax),
    ("/disk-dataset/duplicates/setup-max-status", DiskDatasetDuplicateSetupMaxStatus),
    ("/disk-dataset/save-plan", DiskDatasetSavePlan),
    ("/disk-dataset/save-start", DiskDatasetSaveStart),
    ("/disk-dataset/save-status", DiskDatasetSaveStatus),
    ("/disk-dataset/client/heartbeat", DiskDatasetClientHeartbeat),
    ("/disk-dataset/client/tab-close", DiskDatasetClientTabClose),
    ("/disk-dataset/sync-status", DiskDatasetSyncStatus),
    ("/disk-dataset/sync-apply", DiskDatasetSyncApply),
    ("/disk-dataset/browse", DiskDatasetBrowse),
    ("/disk-dataset/inspect", DiskDatasetInspect),
    ("/disk-dataset/import", DiskDatasetImport),
]
