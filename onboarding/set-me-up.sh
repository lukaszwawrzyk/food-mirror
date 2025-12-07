#!/bin/bash

set -e

(
	cd .git/hooks
	ln -sf ../../tools/precommit.py pre-commit
)

if ! command -v gcc &>/dev/null; then
	echo "GCC nie jest zainstalowany. Instalowanie build-essential..."
	apt update
	apt install -y build-essential unzip
fi

if ! command -v ffprobe &>/dev/null; then
	echo "ffmpeg nie jest zainstalowany. Instalowanie build-essential..."
	sudo apt update
	sudo apt install ffmpeg
fi

target_path="/usr/local/bin/bazel"

arch=$(uname -m)
if [[ "$arch" == "x86_64" ]]; then
	arch="amd64"
elif [[ "$arch" == "aarch64" ]]; then
	arch="arm64"
else
	echo "Nieobsługiwana architektura: $arch"
	exit 1
fi

os=$(uname -s | tr '[:upper:]' '[:lower:]')

latest_version=$(curl -s https://api.github.com/repos/bazelbuild/bazelisk/releases/latest | grep '"tag_name":' | cut -d '"' -f 4)

if command -v bazel &>/dev/null; then
	echo "Bazelisk jest już zainstalowany."
	exit 0
fi

if ! touch "$target_path" &>/dev/null; then
	echo "Błąd: Brak uprawnień do zapisu w $target_path"
	echo "Uruchom ponownie skrypt z sudo:"
	echo "  sudo $0"
	exit 1
fi
rm "$target_path"

curl -Lo "$target_path" "https://github.com/bazelbuild/bazelisk/releases/download/$latest_version/bazelisk-$os-$arch"

chmod +x "$target_path"

echo "Bazelisk $latest_version został pomyślnie zainstalowany w $target_path"

pnpm install