import ctypes
import time

import psutil

from database import add_usage


def get_foreground_app():
    """
    Return the executable name of the focused Windows app.
    This does not read keystrokes, screenshots, window text, or page contents.
    """
    try:
        user32 = ctypes.windll.user32
        window_handle = user32.GetForegroundWindow()
        if not window_handle:
            return None

        process_id = ctypes.c_ulong()
        user32.GetWindowThreadProcessId(
            window_handle,
            ctypes.byref(process_id),
        )
        if not process_id.value:
            return None

        return psutil.Process(process_id.value).name().lower()

    except (OSError, psutil.Error, AttributeError):
        return None


def start_monitor():
    while True:
        app_name = get_foreground_app()
        if app_name:
            add_usage(app_name, 1)
        time.sleep(1)
