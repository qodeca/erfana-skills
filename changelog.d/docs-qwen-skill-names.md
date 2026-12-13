### Fixed

- **The help pages now name skills correctly on Qwen Code.** They told you to type `/issue`, which does
  not start the skill there. Skills keep the prefix (`/erfana:issue`), and only the commands go without
  it (`/doc-update`). Tested with every skill and command on Qwen Code 0.29.7 and 0.29.10.
