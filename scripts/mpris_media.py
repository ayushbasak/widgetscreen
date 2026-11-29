#!/usr/bin/env python3
import sys
import os
import json
import subprocess
import base64
import time

# Ensure DBus and XDG environment are present if running from a headless or minimal subshell
uid = os.getuid() if hasattr(os, "getuid") else 1000
if "XDG_RUNTIME_DIR" not in os.environ:
    os.environ["XDG_RUNTIME_DIR"] = f"/run/user/{uid}"
if "DBUS_SESSION_BUS_ADDRESS" not in os.environ:
    bus_path = f"/run/user/{uid}/bus"
    if os.path.exists(bus_path):
        os.environ["DBUS_SESSION_BUS_ADDRESS"] = f"unix:path={bus_path}"
if "DISPLAY" not in os.environ and "WAYLAND_DISPLAY" not in os.environ:
    os.environ["DISPLAY"] = ":0"

# Security constraints for local file artwork resolution
SAFE_ART_DIRS = (
    "/tmp",
    "/var/tmp",
    f"/run/user/{uid}",
    os.path.expanduser("~/.cache"),
)
ALLOWED_IMAGE_EXTS = (".png", ".jpg", ".jpeg", ".webp")
MAX_ART_SIZE = 5 * 1024 * 1024  # 5MB max

def get_system_volume():
    """Attempt to get current system audio volume using wpctl or amixer."""
    try:
        res = subprocess.run(
            ["wpctl", "get-volume", "@DEFAULT_AUDIO_SINK@"],
            capture_output=True,
            text=True,
            timeout=1
        )
        if res.returncode == 0 and res.stdout:
            # Output format: "Volume: 0.75" or "Volume: 0.75 [MUTED]"
            parts = res.stdout.strip().split()
            if len(parts) >= 2 and parts[0].startswith("Volume:"):
                return float(parts[1])
    except Exception:
        pass

    try:
        res = subprocess.run(
            ["amixer", "sget", "Master"],
            capture_output=True,
            text=True,
            timeout=1
        )
        if res.returncode == 0 and res.stdout:
            import re
            m = re.search(r"\[(\d+)%\]", res.stdout)
            if m:
                return float(m.group(1)) / 100.0
    except Exception:
        pass

    return 0.75

def set_system_volume(vol_float):
    """Set system audio volume using wpctl or amixer."""
    clamped = max(0.0, min(1.0, float(vol_float)))
    success = False
    try:
        res = subprocess.run(
            ["wpctl", "set-volume", "@DEFAULT_AUDIO_SINK@", f"{clamped:.2f}"],
            capture_output=True,
            timeout=1
        )
        if res.returncode == 0:
            success = True
    except Exception:
        pass

    try:
        percent = int(clamped * 100)
        res = subprocess.run(
            ["amixer", "sset", "Master", f"{percent}%"],
            capture_output=True,
            timeout=1
        )
        if res.returncode == 0:
            success = True
    except Exception:
        pass

    return success

def format_app_name(raw_name):
    clean = raw_name.replace("org.mpris.MediaPlayer2.", "")
    first_part = clean.split(".")[0].lower()
    mapping = {
        "brave": "Brave",
        "chromium": "Chromium",
        "chrome": "Google Chrome",
        "google_chrome": "Google Chrome",
        "firefox": "Firefox",
        "spotify": "Spotify",
        "vlc": "VLC Media Player",
        "mpv": "MPV",
        "rhythmbox": "Rhythmbox",
        "audacious": "Audacious",
        "clementine": "Clementine",
    }
    return mapping.get(first_part, first_part.capitalize())

def resolve_art_url(raw_url):
    """If artUrl is a local file URI, safely validate path and convert to base64 data URI."""
    if not raw_url:
        return ""
    if raw_url.startswith("file://"):
        try:
            from urllib.parse import unquote, urlparse
            parsed_path = unquote(urlparse(raw_url).path)
            local_path = os.path.abspath(parsed_path)
        except Exception:
            local_path = os.path.abspath(raw_url.replace("file://", ""))

        # 1. Verify extension is a recognized image
        ext = os.path.splitext(local_path)[1].lower()
        if ext not in ALLOWED_IMAGE_EXTS:
            return ""

        # 2. Path Traversal & Sensitive File Protection:
        # Only permit reading from safe temporary / cache directories
        is_safe_dir = any(local_path.startswith(safe_dir) for safe_dir in SAFE_ART_DIRS)
        if not is_safe_dir:
            return ""

        # 3. Check existence, file type, and size limit
        if os.path.exists(local_path) and os.path.isfile(local_path):
            try:
                if os.path.getsize(local_path) > MAX_ART_SIZE:
                    return ""
                with open(local_path, "rb") as f:
                    encoded = base64.b64encode(f.read()).decode("ascii")
                    mime = "image/png" if ext == ".png" else "image/webp" if ext == ".webp" else "image/jpeg"
                    return f"data:{mime};base64,{encoded}"
            except Exception:
                pass
        return ""
    return raw_url

def get_media_status():
    try:
        import dbus
    except ImportError:
        return {
            "hasMedia": False,
            "error": "python-dbus is not installed",
            "activePlayer": None,
            "systemVolume": 0.75,
            "allPlayers": []
        }

    try:
        bus = dbus.SessionBus()
    except Exception as e:
        return {
            "hasMedia": False,
            "error": f"Session bus unreachable: {str(e)}",
            "activePlayer": None,
            "systemVolume": 0.75,
            "allPlayers": []
        }

    try:
        names = bus.list_names()
    except Exception as e:
        return {
            "hasMedia": False,
            "error": f"Failed to list DBus names: {str(e)}",
            "activePlayer": None,
            "systemVolume": 0.75,
            "allPlayers": []
        }

    # Filter MPRIS players
    mpris_names = [n for n in names if n.startswith("org.mpris.MediaPlayer2.")]
    if not mpris_names:
        return {
            "hasMedia": False,
            "activePlayer": None,
            "systemVolume": 0.75,
            "allPlayers": []
        }

    system_vol = get_system_volume()
    players = []

    for name in mpris_names:
        try:
            obj = bus.get_object(name, "/org/mpris/MediaPlayer2")
            props_iface = dbus.Interface(obj, "org.freedesktop.DBus.Properties")

            status = "Stopped"
            try:
                status = str(props_iface.Get("org.mpris.MediaPlayer2.Player", "PlaybackStatus"))
            except Exception:
                pass

            metadata = {}
            try:
                raw_meta = props_iface.Get("org.mpris.MediaPlayer2.Player", "Metadata")
                for k, v in raw_meta.items():
                    key = str(k)
                    if isinstance(v, (dbus.Array, list)):
                        metadata[key] = [str(x) for x in v]
                    elif isinstance(v, (dbus.Int32, dbus.Int64, dbus.UInt32, dbus.UInt64)):
                        metadata[key] = int(v)
                    elif isinstance(v, dbus.Double):
                        metadata[key] = float(v)
                    else:
                        metadata[key] = str(v)
            except Exception:
                pass

            player_vol = system_vol
            try:
                raw_v = props_iface.Get("org.mpris.MediaPlayer2.Player", "Volume")
                player_vol = float(raw_v)
            except Exception:
                pass

            position_us = 0
            try:
                position_us = int(props_iface.Get("org.mpris.MediaPlayer2.Player", "Position"))
            except Exception:
                pass

            title = metadata.get("xesam:title", "")
            artists = metadata.get("xesam:artist", [])
            artist = ", ".join(artists) if isinstance(artists, list) else str(artists)
            album = metadata.get("xesam:album", "")
            raw_art = metadata.get("mpris:artUrl", "")
            art_url = resolve_art_url(raw_art)
            length_us = metadata.get("mpris:length", 0)

            # Duration in seconds
            duration_sec = int(length_us / 1000000) if length_us > 0 else 0
            pos_sec = int(position_us / 1000000) if position_us > 0 else 0

            # Only include if there is some title or playback status
            if title or status in ("Playing", "Paused"):
                players.append({
                    "id": str(name),
                    "appName": format_app_name(str(name)),
                    "status": status,  # "Playing", "Paused", "Stopped"
                    "title": title or "Media Playing",
                    "artist": artist or "System Player",
                    "album": album,
                    "artUrl": art_url,
                    "position": pos_sec,
                    "duration": duration_sec,
                    "volume": player_vol
                })
        except Exception:
            continue

    # Sort players: "Playing" first, then "Paused", then "Stopped"
    status_order = {"Playing": 0, "Paused": 1, "Stopped": 2}
    players.sort(key=lambda p: status_order.get(p["status"], 9))

    active = players[0] if players else None

    return {
        "hasMedia": active is not None,
        "activePlayer": active,
        "systemVolume": system_vol,
        "allPlayers": players
    }

def execute_action(action, player_id=None, value=None):
    try:
        import dbus
    except ImportError:
        return {"success": False, "error": "python-dbus not installed"}

    try:
        bus = dbus.SessionBus()
    except Exception as e:
        return {"success": False, "error": f"Session bus unreachable: {str(e)}"}

    target_name = player_id

    # If no specific player_id provided or "active", pick the top active player
    if not target_name or target_name == "active":
        status_data = get_media_status()
        if status_data.get("activePlayer"):
            target_name = status_data["activePlayer"]["id"]

    if action == "set_volume" and value is not None:
        val_float = float(value)
        set_system_volume(val_float)
        if target_name:
            try:
                obj = bus.get_object(target_name, "/org/mpris/MediaPlayer2")
                props = dbus.Interface(obj, "org.freedesktop.DBus.Properties")
                props.Set("org.mpris.MediaPlayer2.Player", "Volume", dbus.Double(val_float))
            except Exception:
                pass
        return {"success": True, "action": "set_volume", "volume": val_float}

    if not target_name:
        return {"success": False, "error": "No media player found to control"}

    try:
        obj = bus.get_object(target_name, "/org/mpris/MediaPlayer2")
        player_iface = dbus.Interface(obj, "org.mpris.MediaPlayer2.Player")

        if action == "playpause":
            player_iface.PlayPause()
        elif action == "play":
            player_iface.Play()
        elif action == "pause":
            player_iface.Pause()
        elif action == "next":
            player_iface.Next()
        elif action == "previous":
            player_iface.Previous()
        elif action == "stop":
            player_iface.Stop()
        else:
            return {"success": False, "error": f"Unknown action: {action}"}

        return {"success": True, "action": action, "player": target_name}
    except Exception as e:
        return {"success": False, "error": str(e)}

def main():
    if len(sys.argv) < 2 or sys.argv[1] == "status":
        res = get_media_status()
        print(json.dumps(res))
    elif sys.argv[1] == "action":
        action_name = sys.argv[2] if len(sys.argv) > 2 else "playpause"
        player = sys.argv[3] if len(sys.argv) > 3 else "active"
        val = sys.argv[4] if len(sys.argv) > 4 else None
        res = execute_action(action_name, player, val)
        print(json.dumps(res))
    elif sys.argv[1] == "volume":
        val = sys.argv[2] if len(sys.argv) > 2 else "0.75"
        player = sys.argv[3] if len(sys.argv) > 3 else "active"
        res = execute_action("set_volume", player, val)
        print(json.dumps(res))
    else:
        print(json.dumps({"error": f"Unknown command: {sys.argv[1]}"}))

if __name__ == "__main__":
    main()
