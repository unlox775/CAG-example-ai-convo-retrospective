# AI Convo Retro — Makefile
# Run from project root: make <target>

ifneq (,$(wildcard .env))
include .env
export
endif

PWD := $(shell pwd)
NODE := node
RETROS_DIR ?= $(PWD)/retros
MODE := $(or $(MODE),cursor)
CONVO_ID := $(CONVO_ID)
SOURCE_PATH := $(SOURCE_PATH)
SLUG := $(SLUG)
CHUNK := $(CHUNK)
OUTPUT := codex-retro-output.txt
OUTPATH := $(PWD)/$(OUTPUT)

export RETROS_DIR MODE CONVO_ID SOURCE_PATH

.PHONY: help install agent-extract-convo extract-convo list-convos resolve-name resolve-chunk validate-retrospective cat-summaries

help:
	@echo "AI Convo Retro — targets"
	@echo ""
	@echo "You run:"
	@echo "  make agent-extract-convo MODE=cursor   Interactive: pick convo, extract, spawn Codex for full retro"
	@echo "  make agent-extract-convo MODE=codex"
	@echo "  make agent-extract-convo MODE=cursor-online"
	@echo ""
	@echo "Agent/script runs:"
	@echo "  make extract-convo CONVO_ID=<id> MODE=<mode>     Extract conversation to retros/"
	@echo "  make resolve-name CONVO_ID=<id> SLUG=<slug>      Rename folder after CAG #1"
	@echo "  make resolve-chunk CONVO_ID=<id> CHUNK=<N>       Register chunk summary after CAG #2"
	@echo "  make validate-retrospective CONVO_ID=<id>        Validate final retrospective"
	@echo "  make cat-summaries CONVO_ID=<id>             Output concatenated chunk summaries (for CAG #3)"
	@echo ""
	@echo "Helpers:"
	@echo "  make list-convos MODE=<mode>                     List available conversations"

install:
	npm install

# List conversations (unretroed only by default)
list-convos:
	@$(NODE) bin/list-convos.js

# Extract: non-interactive. Requires CONVO_ID or SOURCE_PATH.
extract-convo:
	@[ -n "$(CONVO_ID)" ] || [ -n "$(SOURCE_PATH)" ] || { echo "Error: CONVO_ID= or SOURCE_PATH= required"; exit 1; }
	@CONVO_ID="$(CONVO_ID)" SOURCE_PATH="$(SOURCE_PATH)" MODE="$(MODE)" $(NODE) bin/extract.js

# Resolve CAG #1: rename folder with slug
resolve-name:
	@[ -n "$(CONVO_ID)" ] || { echo "Error: CONVO_ID= required"; exit 1; }
	@[ -n "$(SLUG)" ] || { echo "Error: SLUG= required"; exit 1; }
	@CONVO_ID="$(CONVO_ID)" SLUG="$(SLUG)" RETROS_DIR="$(RETROS_DIR)" $(NODE) bin/resolve-name.js

# Resolve CAG #2: register chunk summary
resolve-chunk:
	@[ -n "$(CONVO_ID)" ] || { echo "Error: CONVO_ID= required"; exit 1; }
	@[ -n "$(CHUNK)" ] || { echo "Error: CHUNK= required"; exit 1; }
	@CONVO_ID="$(CONVO_ID)" CHUNK="$(CHUNK)" RETROS_DIR="$(RETROS_DIR)" $(NODE) bin/resolve-chunk.js

# Validate final retrospective
validate-retrospective:
	@[ -n "$(CONVO_ID)" ] || { echo "Error: CONVO_ID= required"; exit 1; }
	@CONVO_ID="$(CONVO_ID)" RETROS_DIR="$(RETROS_DIR)" $(NODE) bin/validate-retrospective.js

cat-summaries:
	@[ -n "$(CONVO_ID)" ] || { echo "Error: CONVO_ID= required"; exit 1; }
	@CONVO_ID="$(CONVO_ID)" RETROS_DIR="$(RETROS_DIR)" $(NODE) bin/cat-chunk-summaries.js

# Agentic flow: pick convo, extract, spawn Codex
# DEBUG=1 to see picker progress (set before running)
agent-extract-convo:
	@mkdir -p retros
	@echo "Listing unretroed $(MODE) conversations..."
	@echo "Running picker (select a conversation when prompted)..."
	@CHOICE=$$(./bin/pick-convo.sh) || { echo "Picker failed or no selection"; exit 1; }; \
	  eval $$CHOICE && echo "Selected: CONVO_ID=$$CONVO_ID" && \
	  EXTRACT_JSON=$$(CONVO_ID="$$CONVO_ID" SOURCE_PATH="$$SOURCE_PATH" MODE="$(MODE)" $(NODE) bin/extract.js 2>/dev/null) && \
	  FOLDER_BASE=$$(echo "$$EXTRACT_JSON" | $(NODE) -e "let d=''; process.stdin.on('data',c=>d+=c); process.stdin.on('end',()=>{try{const j=JSON.parse(d); console.log(j.folder_basename||j.temp_folder||'');}catch(e){}})" 2>/dev/null) && \
	  echo "Extracted to retros/$$FOLDER_BASE" && \
	  rm -f "$(OUTPATH)" && \
	  codex exec -C $(PWD) -s workspace-write -c approval_policy=never -c 'sandbox_workspace_write.network_access=true' -o "$(OUTPATH)" \
	    "Run the AI Convo Retro flow. Read AGENTS-AI-CONVO-RETRO.md first. CONVO_ID=$$CONVO_ID RETRO_DIR=$(RETROS_DIR)/$$FOLDER_BASE MODE=$(MODE). Extract is done. Process CAG #1: read chunks/chunk_001.md, propose a slug. Then loop CAG #2 for each chunk. Finally CAG #3: write final_retrospective.md. Follow the composite agentic flow."
	@echo "--- Codex output ---"
	@cat "$(OUTPATH)" 2>/dev/null || true
