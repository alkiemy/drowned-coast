# /// script
# requires-python = ">=3.11"
# dependencies = ["mcp==1.29.0"]
# ///
"""Example MCP client and repeatable check for the Blender pipeline."""
import asyncio
import os
from pathlib import Path
import sys
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client


async def main():
    server = Path(__file__).with_name("server.py").resolve()
    env = {"BLENDER_BIN": os.environ["BLENDER_BIN"]} if "BLENDER_BIN" in os.environ else None
    params = StdioServerParameters(command=sys.executable, args=[str(server)], env=env)
    async with stdio_client(params) as streams:
        async with ClientSession(*streams) as session:
            await session.initialize()
            tools = (await session.list_tools()).tools
            print("MCP connected:", [tool.name for tool in tools], flush=True)
            for action in sys.argv[1:] or ["inspect_library"]:
                result = await session.call_tool(action, {})
                if result.isError:
                    raise RuntimeError(result.content[0].text)
                print(action, result.content[0].text, flush=True)


if __name__ == "__main__":
    asyncio.run(main())
