# /// script
# requires-python = ">=3.11"
# dependencies = ["mcp==1.29.0"]
# ///
"""Project-scoped Blender MCP. Use stdio, no socket or general code execution."""
import os
from pathlib import Path
import subprocess
import tempfile
from mcp.server.fastmcp import FastMCP

ROOT = Path(__file__).resolve().parents[2]
mcp = FastMCP("Drowned Coast Blender")


def run(*args):
    process = subprocess.run(args, cwd=ROOT, text=True, capture_output=True, timeout=300)
    if process.returncode:
        raise RuntimeError((process.stdout + process.stderr)[-2000:])
    return process.stdout


def blender(action, *args):
    log = run(os.getenv("BLENDER_BIN", "blender"), "--background", "--factory-startup",
              "--disable-autoexec", "-t", "4", "--python-exit-code", "1", "--python",
              "tools/blender/workshop.py", "--", action, *args)
    return next(s[7:] for s in log.splitlines() if s.startswith("RESULT "))


@mcp.tool()
def inspect_library() -> str:
    """Open the editable Blender source and list named objects with triangle counts."""
    return blender("inspect")


@mcp.tool()
def build_library() -> str:
    """Recreate the editable .blend and Godot GLB from recipes. Replaces manual edits."""
    with tempfile.TemporaryDirectory() as folder:
        mesh = Path(folder) / "components.json"
        run("node", "tools/blender/source.mjs", str(mesh))
        return blender("build", str(mesh))


@mcp.tool()
def export_library() -> str:
    """Export the edited art/Coast.blend to godot/assets/Coast.glb."""
    return blender("export")


@mcp.tool()
def render_library() -> str:
    """Render the keeper's station and cutter in Blender to .tools/workshop.png."""
    return blender("render")


if __name__ == "__main__":
    mcp.run(transport="stdio")
