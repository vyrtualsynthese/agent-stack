.DEFAULT_GOAL := help
.PHONY: help test lint

help: ## List the available commands
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  %-12s %s\n", $$1, $$2}'

test: ## Run the offline test suite
	python3 -m unittest discover -s tests -v

lint: ## Lint the board audit with the pinned ruff
	uvx ruff@0.14.5 check skills/vikunja-board/audit.py
