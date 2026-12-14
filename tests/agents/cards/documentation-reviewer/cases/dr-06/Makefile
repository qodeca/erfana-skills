PYTHON ?= python3

.PHONY: check package

check:
	$(PYTHON) -m py_compile backupctl.py

package: check
	mkdir -p dist
	tar -czf dist/backupctl.tar.gz backupctl.py conf
