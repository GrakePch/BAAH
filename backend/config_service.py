from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any

from fastapi import HTTPException, status

from modules.configs.MyConfig import MyConfigger
from modules.configs.defaultSettings import defaultSoftwareDict, defaultUserDict
from modules.configs.settingMaps import server2activity, server2pic, server2respond
from modules.AllTask.myAllTask import task_instances_map
from modules.utils import connect_to_device, screen_shot_to_global, screencut_tool

from .security import normalize_config_name, normalize_language, safe_config_path


DEFAULT_CONFIG_JSON_NAME = "config.json"

FIELD_SECTIONS: list[dict[str, Any]] = [
    {
        "id": "basic",
        "titleKey": "BAAH",
        "type": "basic",
        "descriptionKey": "BAAH_desc",
        "fields": [
            "SERVER_TYPE",
            "TARGET_IP_PATH",
            "TARGET_PORT",
            "ADB_DIRECT_USE_SERIAL_NUMBER",
            "ADB_SEIAL_NUMBER",
            "TARGET_EMULATOR_PATH",
            "NEXT_CONFIG",
        ],
    },
    {
        "id": "emulator",
        "titleKey": "setting_emulator",
        "type": "basic",
        "fields": [
            "BIG_UPDATE",
            "BIG_UPDATE_TYPE",
            "BIG_UPDATE_API",
            "CLOSE_EMULATOR_FINISH",
            "CLOSE_EMULATOR_ERROR",
            "CLOSE_GAME_FINISH",
            "CLOSE_GAME_ERROR",
            "CLOSE_BAAH_FINISH",
            "CLOSE_BAAH_ERROR",
            "GAME_LOGIN_TIMEOUT",
            "MAX_RESTART_EMULATOR_TIMES",
        ],
    },
    {
        "id": "other",
        "titleKey": "setting_other",
        "type": "basic",
        "fields": [
            "RUN_UNTIL_TRY_TIMES",
            "RUN_UNTIL_WAIT_TIME",
            "TIME_AFTER_CLICK",
            "RESPOND_Y",
            "LOCK_SERVER_TO_RESPOND_Y",
            "SCREENSHOT_METHOD",
            "ADB_PATH",
            "SCREENSHOT_NAME",
            "PIC_PATH",
            "GRID_SOL_PATH",
            "ACTIVITY_PATH",
            "KILL_PORT_IF_EXIST",
            "USE_MEMORY_IMAGE",
            "ARIA2_PATH",
            "ARIA2_THREADS",
            "ARIA2_MAX_TRIES",
            "ARIA2_FAILURED_WAIT_TIME",
        ],
    },
    {
        "id": "crash",
        "titleKey": "setting_crash_report_manager",
        "type": "basic",
        "fields": [],
        "softwareFields": ["ENABLE_CRASH_REPORT", "SAVE_LOG_TO_FILE", "SAVE_ERR_CUSTOM_LOG"],
    },
    {
        "id": "task_order",
        "titleKey": "setting_task_order",
        "type": "daily",
        "fields": [
            "TASK_ORDER",
            "TASK_ACTIVATE",
            "PRE_COMMAND",
            "POST_COMMAND",
            "RETRY_WHEN_ERROR",
            "RETRY_WHEN_ERROR_FROM_LAST_TASK",
        ],
    },
    {
        "id": "vpn",
        "titleKey": "setting_vpn",
        "type": "daily",
        "fields": ["USE_VPN", "CLOSE_VPN", "OBJ_ACTIONS_VPN_START", "OBJ_ACTIONS_VPN_SHUT"],
    },
    {
        "id": "notification",
        "titleKey": "setting_notification",
        "type": "daily",
        "fields": [
            "NOTI_WHEN_SUCCESS",
            "NOTI_WHEN_ERROR",
            "ENABLE_MAIL_NOTI",
            "MAIL_USER",
            "MAIL_PASS",
            "ADVANCED_EMAIL",
            "SENDER_EMAIL",
            "RECEIVER_EMAIL",
            "MAIL_HOST",
            "ENABLE_HTTP_NOTI",
            "TARGET_HTTP_TOKEN",
            "TARGET_HTTP_URL",
            "CUSTOM_EMAIL",
        ],
    },
    {
        "id": "login",
        "titleKey": "task_login_game",
        "type": "daily",
        "fields": ["USE_OBJ_FLOW_WHEN_LOGIN", "OBJ_FLOW_WHEN_LOGIN"],
    },
    {
        "id": "cafe",
        "titleKey": "task_cafe",
        "type": "daily",
        "fields": [
            "CAFE_COLLECT",
            "CAFE_TOUCH",
            "CAFE_TOUCH_WAY_DIFF",
            "CAFE_CAMERA_FULL",
            "CAFE1_INVITE_SEQ",
            "CAFE2_INVITE_SEQ",
            "CAFE1_BUY_INVITE_TICKET",
            "CAFE2_BUY_INVITE_TICKET",
            "CAFE1_BUY_INVITE_SEQ",
            "CAFE2_BUY_INVITE_SEQ",
            "CAFE_INVITE_SAME_NAME_DELAY",
            "CAFE_INVITE_SAME_NAME_DELAY_REVERSE",
        ],
    },
    {"id": "timetable", "titleKey": "task_timetable", "type": "daily", "fields": ["TIMETABLE_TASK", "SMART_TIMETABLE", "TIMETABLE_WEIGHT_OF_REWARD", "TIMETABLE_WEIGHT_OF_HEART", "TIMETABLE_WEIGHT_OF_LOCK", "TIMETABLE_SPECIAL_STUDENT_PIC"]},
    {"id": "craft", "titleKey": "task_craft", "type": "daily", "fields": ["CRAFT_TIMES", "CRAFT_USE_QUICK"]},
    {"id": "shop", "titleKey": "task_shop", "type": "daily", "fields": ["SHOP_NORMAL_SWITCH", "SHOP_NORMAL_REFRESH_TIME", "SHOP_NORMAL_BUYALL", "SHOP_NORMAL", "SHOP_CONTEST_SWITCH", "SHOP_CONTEST_REFRESH_TIME", "SHOP_CONTEST_BUYALL", "SHOP_CONTEST"]},
    {"id": "buy_ap", "titleKey": "task_buy_ap", "type": "daily", "fields": ["BUY_AP_MAX_PRICE", "BUY_AP_ADD_TIMES"]},
    {"id": "wanted", "titleKey": "task_wanted", "type": "daily", "descriptionKey": "config_desc_times", "fields": ["WANTED_HIGHEST_LEVEL"]},
    {"id": "special", "titleKey": "task_special", "type": "daily", "descriptionKey": "config_desc_times", "fields": ["SPEICAL_EVENT_STATUS", "SPECIAL_HIGHTEST_LEVEL"]},
    {"id": "exchange", "titleKey": "task_exchange", "type": "daily", "descriptionKey": "config_desc_times", "fields": ["EXCHANGE_EVENT_STATUS", "EXCHANGE_HIGHEST_LEVEL"]},
    {
        "id": "event",
        "titleKey": "task_event",
        "type": "daily",
        "descriptionKey": "config_desc_times",
        "fields": [
            "ACTIVITY_AUTO_TEAM",
            "AUTO_EVENT_STORY_PUSH",
            "AUTO_PUSH_EVENT_QUEST",
            "RAISE_ERROR_IF_CANNOT_PUSH_EVENT_QUEST",
            "EVENT_QUEST_LEVEL",
        ],
    },
    {"id": "exam", "titleKey": "task_exam", "type": "daily", "fields": ["EXAM_TARGET_LEVEL", "EXAM_TEAM_COUNT", "EXAM_ALLOW_FALLBACK", "IS_EXAM_STUDENT_HELP", "EXAM_HELP_STUDENT_IS_SUPPORT", "EXAM_HELP_STUDENT"]},
    {"id": "assault", "titleKey": "task_assault", "type": "daily", "fields": ["AUTO_ASSAULT_LEVEL", "ASSAULT_NO_TEAM_EXCEPT", "IS_AUTO_ASSAULT_STUDENT_HELP", "AUTO_ASSAULT_HELP_STUDENT_IS_SUPPORT", "AUTO_ASSAULT_HELP_STUDENT", "IS_AUTO_ASSAULT_AUTO_TEAM"]},
    {"id": "grand_assault", "titleKey": "task_grand_assault", "type": "daily", "fields": ["AUTO_GRAND_ASSAULT_LEFT_LEVEL", "AUTO_GRAND_ASSAULT_MIDDLE_LEVEL", "AUTO_GRAND_ASSAULT_RIGHT_LEVEL", "GRAND_ASSAULT_NO_FIGHT", "GRAND_ASSAULT_NO_TEAM_EXCEPT"]},
    {"id": "oneclick_raid", "titleKey": "task_oneclick_raid", "type": "daily", "fields": ["DO_ONE_CLICK_RAID_ONLY_DURING_EVENT", "DO_ONE_CLICK_RAID_ONLY_DURING_NORMAL_TRIPLE", "DO_ONE_CLICK_RAID_ONLY_DURING_HARD_TRIPLE", "ONE_CLICK_RAID"]},
    {"id": "hard", "titleKey": "task_hard", "type": "daily", "descriptionKey": "config_desc_times", "fields": ["HARD", "HARD_QUEST_EVENT_STATUS", "PUSH_HARD_USE_SIMPLE", "PUSH_HARD_QUEST", "PUSH_HARD_QUEST_LEVEL"]},
    {"id": "normal", "titleKey": "task_normal", "type": "daily", "descriptionKey": "config_desc_times", "fields": ["NORMAL", "NORMAL_QUEST_EVENT_STATUS", "PUSH_NORMAL_USE_SIMPLE", "PUSH_NORMAL_QUEST", "PUSH_NORMAL_QUEST_LEVEL"]},
    {"id": "user_task", "titleKey": "task_user_def_task", "type": "daily", "fields": ["USER_DEF_TASKS", "USE_OBJ_USER_DEFINE_TASK", "OBJ_USER_DEFINE_TASK"]},
    {"id": "quick_run", "titleKey": "config_quick_call_task", "type": "quick", "descriptionKey": "config_desc_quick_call_task", "fields": []},
    {
        "id": "explore",
        "titleKey": "setting_explore",
        "type": "quick",
        "fields": [
            "EXPLORE_AUTO_TEAM",
            "EXPLORE_RAINBOW_TEAMS",
            "TEAM_SET_STRENGTH",
            "PUSH_NORMAL_USE_SIMPLE",
            "PUSH_NORMAL_QUEST",
            "PUSH_NORMAL_QUEST_LEVEL",
            "PUSH_HARD_USE_SIMPLE",
            "PUSH_HARD_QUEST",
            "PUSH_HARD_QUEST_LEVEL",
        ],
    },
]


INTERNAL_CONFIG_FIELDS = {
    "ACTIVITY_PATH",
    "BIG_UPDATE_API",
    "CAFE_INVITE",
    "CLOSE_EMULATOR_BAAH",
    "CONTEST_LEVEL_PRIORITY",
    "CONTEST_RANK_PRIORITY",
    "DO_POST_ALL_TASK",
    "GRID_SOL_PATH",
    "OPEN_GAME_APP_TASK",
    "PIC_PATH",
    "USER_STORAGE_FILE_NAME",
    "USE_MEMORY_IMAGE",
    "VPN_CLOSE_CONFIG",
    "VPN_CONFIG",
}


FIELD_LABEL_KEYS = {
    "SERVER_TYPE": "setting_server",
    "TARGET_IP_PATH": "config_ip_root",
    "TARGET_PORT": "config_emulator_port",
    "ADB_DIRECT_USE_SERIAL_NUMBER": "adb_direct_use_serial",
    "ADB_SEIAL_NUMBER": "adb_serial",
    "TARGET_EMULATOR_PATH": "config_emulator_path",
    "NEXT_CONFIG": "config_next_config",
    "BIG_UPDATE": "config_big_update",
    "BIG_UPDATE_TYPE": "big_update_type",
    "BIG_UPDATE_API": "big_update_type_api",
    "CLOSE_EMULATOR_FINISH": "config_close_emulator_when_finish",
    "CLOSE_EMULATOR_ERROR": "config_close_even_if_error",
    "CLOSE_GAME_FINISH": "config_close_game_when_finish",
    "CLOSE_GAME_ERROR": "config_close_even_if_error",
    "CLOSE_BAAH_FINISH": "config_close_BAAH_when_finish",
    "CLOSE_BAAH_ERROR": "config_close_even_if_error",
    "GAME_LOGIN_TIMEOUT": "config_login_timeout",
    "MAX_RESTART_EMULATOR_TIMES": "config_max_emulator_restart_times",
    "RUN_UNTIL_TRY_TIMES": "config_run_until_try_times",
    "RUN_UNTIL_WAIT_TIME": "config_run_until_wait_time",
    "TIME_AFTER_CLICK": "config_wait_time_after_click",
    "RESPOND_Y": "config_response_y",
    "LOCK_SERVER_TO_RESPOND_Y": "config_bind_response_to_server",
    "SCREENSHOT_METHOD": "config_screenshot_mode",
    "ADB_PATH": "config_adb_path",
    "SCREENSHOT_NAME": "config_screenshot_name",
    "KILL_PORT_IF_EXIST": "config_kill_port",
    "ARIA2_PATH": "aria2_path",
    "ARIA2_THREADS": "aria2_thread",
    "ARIA2_MAX_TRIES": "aria2_max_tries",
    "ARIA2_FAILURED_WAIT_TIME": "aria2_failured_wait_time",
    "USE_VPN": "setting_vpn",
    "CLOSE_VPN": "vpn_stop_desc",
    "OBJ_ACTIONS_VPN_START": "vpn_desc",
    "OBJ_ACTIONS_VPN_SHUT": "vpn_stop_desc",
    "NOTI_WHEN_SUCCESS": "desc_noti_when_success",
    "NOTI_WHEN_ERROR": "desc_noti_when_error",
    "ENABLE_MAIL_NOTI": "email_notification_desc",
    "MAIL_USER": "email_account",
    "MAIL_PASS": "email_pwd",
    "ADVANCED_EMAIL": "config_email_advaned",
    "SENDER_EMAIL": "config_email_sender",
    "RECEIVER_EMAIL": "config_email_receiver",
    "MAIL_HOST": "config_email_smtp",
    "ENABLE_HTTP_NOTI": "config_api_noti",
    "TARGET_HTTP_TOKEN": "config_api_noti_token",
    "TARGET_HTTP_URL": "config_api_noti_url",
    "CUSTOM_EMAIL": "desc_noti_content_diy",
    "USE_OBJ_FLOW_WHEN_LOGIN": "desc_flow_when_login_game",
    "OBJ_FLOW_WHEN_LOGIN": "desc_flow_when_login_game",
    "CAFE_COLLECT": "cafe_collect_desc",
    "CAFE_TOUCH": "cafe_touch_desc",
    "CAFE_TOUCH_WAY_DIFF": "enable_diff_touch",
    "CAFE_CAMERA_FULL": "config_camera_full",
    "CAFE1_INVITE_SEQ": "cafe_invite_desc",
    "CAFE2_INVITE_SEQ": "cafe_invite_desc",
    "CAFE1_BUY_INVITE_TICKET": "buy_ticket",
    "CAFE2_BUY_INVITE_TICKET": "buy_ticket",
    "CAFE1_BUY_INVITE_SEQ": "cafe_invite_desc",
    "CAFE2_BUY_INVITE_SEQ": "cafe_invite_desc",
    "CAFE_INVITE_SAME_NAME_DELAY": "config_cafe_samename_defer",
    "CAFE_INVITE_SAME_NAME_DELAY_REVERSE": "config_reversed",
    "TIMETABLE_TASK": "task_timetable",
    "SMART_TIMETABLE": "config_smart_timetable_desc",
    "TIMETABLE_WEIGHT_OF_REWARD": "config_weight_of_rewards",
    "TIMETABLE_WEIGHT_OF_HEART": "config_weight_of_hearts",
    "TIMETABLE_WEIGHT_OF_LOCK": "config_weight_of_lock",
    "TIMETABLE_SPECIAL_STUDENT_PIC": "config_timetable_special_student_pic",
    "CRAFT_TIMES": "config_craft_max_times",
    "CRAFT_USE_QUICK": "config_use_quick_craft",
    "SHOP_NORMAL_SWITCH": "config_shop_normal_switch",
    "SHOP_NORMAL_REFRESH_TIME": "config_refresh",
    "SHOP_NORMAL_BUYALL": "config_shop_normal_buyall",
    "SHOP_NORMAL": "config_shop_normal",
    "SHOP_CONTEST_SWITCH": "config_shop_contest_switch",
    "SHOP_CONTEST_REFRESH_TIME": "config_refresh",
    "SHOP_CONTEST_BUYALL": "config_shop_contest_buyall",
    "SHOP_CONTEST": "config_shop_contest",
    "BUY_AP_MAX_PRICE": "config_buy_ap_max_price",
    "BUY_AP_ADD_TIMES": "config_buy_ap_add_times",
    "WANTED_HIGHEST_LEVEL": "task_wanted",
    "SPEICAL_EVENT_STATUS": "config_event_status",
    "SPECIAL_HIGHTEST_LEVEL": "task_special",
    "EXCHANGE_EVENT_STATUS": "config_event_status",
    "EXCHANGE_HIGHEST_LEVEL": "task_exchange",
    "ACTIVITY_AUTO_TEAM": "config_auto_team",
    "AUTO_EVENT_STORY_PUSH": "config_auto_event_story",
    "AUTO_PUSH_EVENT_QUEST": "config_auto_event_push",
    "RAISE_ERROR_IF_CANNOT_PUSH_EVENT_QUEST": "raise_error_if_can_not_push_event_level",
    "EVENT_QUEST_LEVEL": "task_event",
    "EXAM_TARGET_LEVEL": "config_level",
    "EXAM_TEAM_COUNT": "desc_exam_times",
    "EXAM_ALLOW_FALLBACK": "desc_exam_allow_fallback",
    "IS_EXAM_STUDENT_HELP": "config_need_exam_helper",
    "EXAM_HELP_STUDENT_IS_SUPPORT": "config_exam_helper_is_support",
    "EXAM_HELP_STUDENT": "config_exam_helper_student",
    "AUTO_ASSAULT_LEVEL": "desc_assault",
    "ASSAULT_NO_TEAM_EXCEPT": "error_if_assault_no_team",
    "IS_AUTO_ASSAULT_STUDENT_HELP": "config_need_assault_helper",
    "AUTO_ASSAULT_HELP_STUDENT_IS_SUPPORT": "config_assault_helper_is_support",
    "AUTO_ASSAULT_HELP_STUDENT": "config_assault_helper_student",
    "IS_AUTO_ASSAULT_AUTO_TEAM": "config_auto_team",
    "AUTO_GRAND_ASSAULT_LEFT_LEVEL": "desc_grand_assault_left_level",
    "AUTO_GRAND_ASSAULT_MIDDLE_LEVEL": "desc_grand_assault_middle_level",
    "AUTO_GRAND_ASSAULT_RIGHT_LEVEL": "desc_grand_assault_right_level",
    "GRAND_ASSAULT_NO_FIGHT": "desc_grand_assault_no_fight",
    "GRAND_ASSAULT_NO_TEAM_EXCEPT": "error_if_grand_assault_no_team",
    "DO_ONE_CLICK_RAID_ONLY_DURING_EVENT": "config_event_status",
    "DO_ONE_CLICK_RAID_ONLY_DURING_NORMAL_TRIPLE": "config_event_status",
    "DO_ONE_CLICK_RAID_ONLY_DURING_HARD_TRIPLE": "config_event_status",
    "ONE_CLICK_RAID": "desc_one_click_raid",
    "HARD": "task_hard",
    "HARD_QUEST_EVENT_STATUS": "config_event_status",
    "NORMAL": "task_normal",
    "NORMAL_QUEST_EVENT_STATUS": "config_event_status",
    "PUSH_HARD_USE_SIMPLE": "config_use_simple_explore",
    "PUSH_HARD_QUEST": "config_push_hard_desc",
    "PUSH_HARD_QUEST_LEVEL": "config_level",
    "PUSH_NORMAL_USE_SIMPLE": "config_use_simple_explore",
    "PUSH_NORMAL_QUEST": "config_push_normal_desc",
    "PUSH_NORMAL_QUEST_LEVEL": "config_level",
    "USER_DEF_TASKS": "task_user_def_task",
    "USE_OBJ_USER_DEFINE_TASK": "flow_mode",
    "OBJ_USER_DEFINE_TASK": "flow_mode",
    "EXPLORE_AUTO_TEAM": "config_auto_team",
    "EXPLORE_RAINBOW_TEAMS": "config_rainbow_teams_desc",
    "TEAM_SET_STRENGTH": "desc_team_strength",
    "PRE_COMMAND": "config_pre_command",
    "POST_COMMAND": "config_post_command",
    "RETRY_WHEN_ERROR": "desc_rerun_when_script_error",
    "RETRY_WHEN_ERROR_FROM_LAST_TASK": "desc_rerun_start_from_lastpoint",
    "TASK_ORDER": "setting_task_order",
    "TASK_ACTIVATE": "button_enable",
    "LANGUAGE": "text_language",
    "DARK_MODE": "text_theme",
    "ENABLE_CRASH_REPORT": "config_crash_report",
    "SAVE_LOG_TO_FILE": "config_output_log",
    "SAVE_ERR_CUSTOM_LOG": "config_output_err_log",
}


def _new_config() -> MyConfigger:
    return MyConfigger()


def _ensure_user_config_folder() -> Path:
    folder = Path(MyConfigger.USER_CONFIG_FOLDER)
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def list_configs() -> list[str]:
    folder = _ensure_user_config_folder()
    names = sorted(path.name for path in folder.iterdir() if path.is_file() and path.suffix == ".json")
    if not names:
        (folder / DEFAULT_CONFIG_JSON_NAME).write_text("{}", encoding="utf-8")
        names.append(DEFAULT_CONFIG_JSON_NAME)
    return names


def create_config(name: str) -> dict[str, Any]:
    file_name = normalize_config_name(name)
    folder = _ensure_user_config_folder()
    target = safe_config_path(str(folder), file_name)
    if target.exists():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "config_exists", "message": "Config already exists", "details": {"name": file_name}},
        )
    target.write_text("{}", encoding="utf-8")
    return {"name": file_name}


def copy_config(source_name: str, target_name: str) -> dict[str, Any]:
    folder = _ensure_user_config_folder()
    source = safe_config_path(str(folder), source_name)
    target_file_name = normalize_config_name(target_name)
    target = safe_config_path(str(folder), target_file_name)
    if not source.exists():
        raise HTTPException(status_code=404, detail={"code": "config_not_found", "message": "Source config not found", "details": {"name": source.name}})
    if target.exists():
        raise HTTPException(status_code=409, detail={"code": "config_exists", "message": "Target config already exists", "details": {"name": target.name}})
    target.write_text(source.read_text(encoding="utf-8"), encoding="utf-8")
    return {"name": target.name, "copiedFrom": source.name}


def rename_config(source_name: str, target_name: str) -> dict[str, Any]:
    folder = _ensure_user_config_folder()
    source = safe_config_path(str(folder), source_name)
    target = safe_config_path(str(folder), target_name)
    if not source.exists():
        raise HTTPException(status_code=404, detail={"code": "config_not_found", "message": "Config not found", "details": {"name": source.name}})
    if target.exists():
        raise HTTPException(status_code=409, detail={"code": "config_exists", "message": "Target config already exists", "details": {"name": target.name}})
    source.rename(target)
    return {"name": target.name, "renamedFrom": source.name}


def get_config(name: str) -> dict[str, Any]:
    file_name = normalize_config_name(name)
    if file_name not in list_configs():
        raise HTTPException(status_code=404, detail={"code": "config_not_found", "message": "Config not found", "details": {"name": file_name}})
    config = _new_config()
    config.parse_user_config(file_name)
    return {
        "name": file_name,
        "config": config.userconfigdict,
        "storage": config.userstoragedict,
        "softwareConfig": config.softwareconfigdict,
        "texts": config.languagepackagedict,
        "schema": build_schema(config),
    }


def _apply_server_mapping(config_dict: dict[str, Any]) -> None:
    server_name = config_dict.get("SERVER_TYPE")
    if server_name in server2pic:
        config_dict["PIC_PATH"] = server2pic[server_name]
    if server_name in server2activity:
        config_dict["ACTIVITY_PATH"] = server2activity[server_name]
    if config_dict.get("LOCK_SERVER_TO_RESPOND_Y") and server_name in server2respond:
        config_dict["RESPOND_Y"] = server2respond[server_name]


def save_config(name: str, data: dict[str, Any]) -> dict[str, Any]:
    file_name = normalize_config_name(name)
    if file_name not in list_configs():
        raise HTTPException(status_code=404, detail={"code": "config_not_found", "message": "Config not found", "details": {"name": file_name}})
    config = _new_config()
    config.parse_user_config(file_name)
    if not isinstance(data.get("config"), dict):
        raise HTTPException(status_code=400, detail={"code": "invalid_config_payload", "message": "Payload must include a config object", "details": {}})
    config.userconfigdict.update(data["config"])
    _apply_server_mapping(config.userconfigdict)
    config.save_user_config(file_name)
    if isinstance(data.get("softwareConfig"), dict):
        config.softwareconfigdict.update(data["softwareConfig"])
        config.save_software_config()
    return get_config(file_name)


def screencut_config_image(name: str) -> dict[str, Any]:
    file_name = normalize_config_name(name)
    if file_name not in list_configs():
        raise HTTPException(status_code=404, detail={"code": "config_not_found", "message": "Config not found", "details": {"name": file_name}})
    config = _new_config()
    config.parse_user_config(file_name)
    try:
        connect_to_device(use_config=config)
        screen_shot_to_global(use_config=config, output_png=True)
        image_path = screencut_tool(
            left_click=True,
            right_click=False,
            img_path=config.userconfigdict["SCREENSHOT_NAME"],
            quick_return=True,
            save_folder_path=config.USER_STORAGE_FOLDER,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail={"code": "screencut_failed", "message": str(exc) or "Screencut failed", "details": {}},
        ) from exc
    if not image_path:
        raise HTTPException(status_code=500, detail={"code": "screencut_empty", "message": "No image was selected", "details": {}})
    return {"path": image_path}


def resolve_user_storage_image(image_path: str) -> Path:
    if not image_path:
        raise HTTPException(status_code=400, detail={"code": "missing_image_path", "message": "Image path is required", "details": {}})

    root = (Path.cwd() / MyConfigger.USER_STORAGE_FOLDER).resolve()
    raw_path = Path(image_path)
    candidates = [raw_path.resolve()] if raw_path.is_absolute() else [(Path.cwd() / raw_path).resolve(), (root / raw_path).resolve()]

    for candidate in candidates:
        try:
            if os.path.commonpath([str(root), str(candidate)]) == str(root) and candidate.is_file():
                return candidate
        except ValueError:
            continue

    raise HTTPException(status_code=404, detail={"code": "image_not_found", "message": "Image not found", "details": {"path": image_path}})


def get_software_config() -> dict[str, Any]:
    config = _new_config()
    return {
        "softwareConfig": config.softwareconfigdict,
        "texts": config.languagepackagedict,
        "schema": build_software_schema(config),
    }


def save_software_config(data: dict[str, Any]) -> dict[str, Any]:
    if not isinstance(data.get("softwareConfig"), dict):
        raise HTTPException(status_code=400, detail={"code": "invalid_software_config_payload", "message": "Payload must include a softwareConfig object", "details": {}})
    config = _new_config()
    config.softwareconfigdict.update(data["softwareConfig"])
    config.save_software_config()
    config.parse_software_config(config.SOFTWARE_CONFIG_NAME)
    return {"softwareConfig": config.softwareconfigdict, "texts": config.languagepackagedict, "schema": build_software_schema(config)}


def get_i18n(language: str) -> dict[str, Any]:
    language_id = normalize_language(language)
    path = Path(MyConfigger.LANGUAGE_PACKAGE_FOLDER) / f"{language_id}.json"
    if not path.exists():
        raise HTTPException(status_code=404, detail={"code": "language_not_found", "message": "Language package not found", "details": {"language": language_id}})
    return json.loads(path.read_text(encoding="utf-8"))


def health_payload() -> dict[str, Any]:
    config = _new_config()
    frontend_dist = Path("frontend") / "dist" / "index.html"
    return {
        "status": "ok",
        "version": config.NOWVERSION,
        "edition": _get_edition(),
        "pid": os.getpid(),
        "cwd": os.getcwd(),
        "frontendBuildAvailable": frontend_dist.exists(),
    }


def _get_edition() -> str:
    import platform

    if platform.system() == "Linux":
        if os.environ.get("BAAH_EDITION") == "container":
            return "linux-container"
        return "linux-other"
    if platform.system() == "Windows":
        if os.path.exists("BAAH.exe"):
            return "windows-pyinstaller"
        return "windows-other"
    return "other"


def _label(config: MyConfigger, key: str) -> str:
    key = FIELD_LABEL_KEYS.get(key, key)
    text = config.get_text(key)
    if text != f"[{key}]":
        return text
    return key


def _field_type(value: Any, options: Any = None) -> str:
    if isinstance(options, list) and options:
        return "enum"
    if isinstance(value, bool):
        return "boolean"
    if isinstance(value, int) and not isinstance(value, bool):
        return "integer"
    if isinstance(value, float):
        return "number"
    if isinstance(value, list):
        return "array"
    if isinstance(value, dict):
        return "object"
    return "string"


def _field_schema(config: MyConfigger, key: str, value: Any, default_map: dict[str, Any]) -> dict[str, Any]:
    source = default_map.get(key, {})
    options = source.get("s")
    if isinstance(options, str):
        options = [options]
    return {
        "key": key,
        "label": _label(config, key),
        "type": _field_type(value, options),
        "options": options if isinstance(options, list) else None,
        "defaultValue": source.get("d"),
    }


def _is_visible_config_field(key: str) -> bool:
    return key not in INTERNAL_CONFIG_FIELDS


def build_schema(config: MyConfigger) -> dict[str, Any]:
    used_fields: set[str] = set()
    sections: list[dict[str, Any]] = []
    for section in FIELD_SECTIONS:
        fields = []
        for key in section.get("fields", []):
            if key in config.userconfigdict:
                used_fields.add(key)
                if not _is_visible_config_field(key):
                    continue
                fields.append(_field_schema(config, key, config.userconfigdict[key], defaultUserDict))
        sections.append(
            {
                "id": section["id"],
                "title": _label(config, section["titleKey"]),
                "type": section["type"],
                "descriptionKey": section.get("descriptionKey"),
                "fields": fields,
                "softwareFields": section.get("softwareFields", []),
            }
        )
    unmapped = [
        _field_schema(config, key, config.userconfigdict[key], defaultUserDict)
        for key in sorted(defaultUserDict)
        if key in config.userconfigdict and key not in used_fields and _is_visible_config_field(key)
    ]
    if unmapped:
        sections.append({"id": "unmapped", "title": "Unmapped", "type": "basic", "fields": unmapped, "softwareFields": []})
    return {"sections": sections, "taskOptions": _task_options(config)}


def build_software_schema(config: MyConfigger) -> dict[str, Any]:
    fields = [
        _field_schema(config, key, config.softwareconfigdict.get(key, defaultSoftwareDict[key].get("d")), defaultSoftwareDict)
        for key in sorted(defaultSoftwareDict)
    ]
    return {"fields": fields}


TASK_OPTION_EMOJIS = {
    "task_login_game": "🎮",
    "task_clear_momotalk": "💬",
    "task_cafe": "☕",
    "task_cafe_deprecated": "☕",
    "task_timetable": "📅",
    "task_club": "🤝",
    "task_craft": "🛠️",
    "task_shop": "🛒",
    "task_daily_free_award": "🎁",
    "task_buy_ap": "⚡",
    "task_wanted": "💿",
    "task_special": "📋",
    "task_exchange": "🔩",
    "task_contest": "🥊",
    "task_exam": "💯",
    "task_assault": "🏅",
    "task_grand_assault": "🏅",
    "task_event": "⚔️",
    "task_daily": "💎",
    "task_mail": "📬",
    "task_oneclick_raid": "⌛",
    "task_normal": "⌛",
    "task_hard": "⌛",
    "push_normal": "🦽",
    "push_hard": "🦽",
    "push_main_story": "🏙️",
    "task_short_story": "🌆",
    "task_side_story": "🌇",
    "task_event_recap": "🎆",
    "task_solve_challenge": "⛰️",
}


def _task_options(config: MyConfigger) -> list[dict[str, str]]:
    options = []
    for task_name, task_instance in task_instances_map.taskmap.items():
        option = {
            "value": task_name,
            "label": config.get_text(task_instance.i18n_key_name),
            "i18nKey": task_instance.i18n_key_name,
        }
        emoji = TASK_OPTION_EMOJIS.get(task_instance.i18n_key_name)
        if emoji:
            option["emoji"] = emoji
        options.append(option)
    return options
