"""Tools and members."""

from toollib.errors import Refused

GROUPS = ("hand", "garden", "power")


def find_tool(data, code):
    for tool in data["tools"]:
        if tool["code"] == code:
            return tool
    raise Refused(f"there is no tool {code}")


def find_member(data, member_id):
    for member in data["members"]:
        if member["id"] == member_id:
            return member
    raise Refused(f"there is no member {member_id}")


def add_tool(data, code, name, group):
    if any(tool["code"] == code for tool in data["tools"]):
        raise Refused(f"tool {code} exists already")
    data["tools"].append({"code": code, "name": name, "group": group})


def add_member(data, member_id, name):
    if any(member["id"] == member_id for member in data["members"]):
        raise Refused(f"member {member_id} exists already")
    data["members"].append(
        {"id": member_id, "name": name, "email": "", "concession": False}
    )
