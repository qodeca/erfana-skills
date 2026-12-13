"""The one error that a user of the program can cause."""


class Refused(Exception):
    """The command cannot be carried out. The message says why."""
